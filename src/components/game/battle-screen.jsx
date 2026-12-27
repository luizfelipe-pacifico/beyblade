'use client';

import { tempoDeEscolher } from '@/sim/duelo';
import { AMBIENTE } from '@/sim/ambiente';
import { fechaAPartida, VIRADA } from '@/sim/virada';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from 'cn';
import beys from '@/content/beys.generated.json';
import { roster, beySprite } from '@/content/roster';
import { regrasDe, resolverArena } from '@/content/cenarios';
import { mecanismoNaTela } from '@/sim/mecanismos';
import { createMatch, launchView, NEUTRAL_INPUT, proximaRodada, recomecarRodada, stepMatch } from '@/sim/match';
import { criarAula, licaoDe, LICOES, passarAula } from '@/game/aula';
import { BONECO, criarBoneco, MAX_GRAVACAO, quadroDaGravacao } from '@/sim/boneco';
import { equipeDeTres } from '@/content/sorteio';
import { limparRegras, partidaDe } from '@/game/regras';
import { criarTrio, fecharRodada } from '@/game/trio';
import { uiSounds } from '@/audio/ui-sounds';
import { createCpu } from '@/sim/ai';
import { DT, FERA, PHYSICS } from '@/sim/constants';
import { colors, feras } from '@/design/tokens';
import './battle.css';
import { InputManager } from '@/input/manager';
import { entregar, guardar } from '@/input/frame';
import { feraDaBey, nomeDoGolpe, videoDaFera } from '@/content/especiais';
import { avisoDaEstrategia, costumeDe, criarFila } from '@/content/leituras';
import { comandoNaArena } from '@/game/camera-batalha';
import { criarMemoria, lembrar, porQue } from '@/game/por-que';
import { ArenaRenderer } from '@/render/arena-renderer';
import { Batalha3D } from '@/render/batalha-3d';
import { JANELA } from '@/render/beys-por-cima';
import { FIM } from '@/content/palco-menu';
import { BATALHA, CORPO_A_CORPO, createSounds, vozDaFera } from '@/audio/sounds';
import { abafarMusica, musicaDasFeras, tocarMusica } from '@/audio/music';
import { criarComentarista } from '@/game/comentarista';
import { AulaFim } from './aula';
import { Comentario } from './comentario';
import { Vinil } from './vinil';
import { criarIntensidade } from '@/audio/intensidade';
import { somDaBatida } from '@/audio/batida';
import { RITMOS, ajustes, aoMudarAjustes, efeitos } from '@/game/ajustes';
import { impedeArsenal } from '@/sim/arsenal';
import { golpesDe, impedimento } from '@/sim/golpes';
import { vidroQuebrando } from '@/audio/sfx';
import { Announcement } from './announcement';
import { FERAS_3D } from '@/content/feras-3d';
import { FURACOES_DA_DRAGOON, PODERES, TECNICA_DA_FERA } from '@/content/poderes';
import { seguraMais } from '@/game/carregamento';
import { CarregandoCena } from './carregando';
import { Contagem } from './contagem';
import { EscolhaDoTrio } from './escolha-trio';
import { AvisoDaJogada, FaixaDaRodada, NomeDoGolpe, PainelDaBatalha, VideoEspecial } from './battle-hud';
import { Pausa } from './pausa';
import { MarcaNaLente, MARCAS } from './marca-na-lente';
import { Resultado } from './resultado';

const TESTE_AO_VIVO = ['tyson-granger', 'kai-hiwatari', 'ray-kon', 'max-tate', 'tala'];
const MAX_FRAME = 0.25;
const HUD_INTERVAL = 0.1;
// Câmera lenta curta quando a fera sai (só no tempo do loop; a simulação continua determinística).
const SLOW_MS = 900;
const SLOW_RATE = 0.35;
const GUARDANDO = 'Guardando a partida';
const ESPERA_3D = 25_000; // depois disso, a batalha segue no desenho 2D
const FERA_SAI_MS = 1000;
const FERA_VOLTA_MS = 600;
const corDaFera = (p) => feras[p.fera]?.campo ?? colors.ataque;

function hudSnapshot(state) {
  return {
    phase: state.phase,
    round: state.round,
    wins: [...state.wins],
    alvo: state.partida.alvo,
    feras: state.partida.feras,
    treinando: state.treino ? { ...state.treinando } : null,
    rounds: [...state.rounds],
    beys: state.beys.map((b) => ({
      spin: state.phase === 'launch' ? 1 : Math.max(0, b.spin),
      special: b.special,
      state: b.state,
      engineGear: b.engineGear,
      egUsed: b.egUsed,
      egCd: b.egCd,
      mecanismo: mecanismoNaTela(b),
      embalo: b.embalo.valor,
      padrao: b.padrao.nivel,
      tipo: b.tipo,
      dir: b.dir,
      fera: b.effects.find((e) => e.fx === 'fera')?.t ?? 0,
      feraTotal: FERA.seconds,
      superUsado: b.superUsed,
      laco: Boolean(b.laco),
      virada: b.virada > 0 ? b.virada / VIRADA.dura : 0,
      ambiente: state.ambiente?.slot === b.slot ? { nome: AMBIENTE[state.ambiente.id]?.nome, resta: state.ambiente.t / state.ambiente.total } : null,
      suprema: state.suprema?.slot === b.slot ? state.suprema.t / state.suprema.total : 0,
      escudo: b.shield,
      escudoQuebrado: b.shieldBroken,
      folego: b.folego,
      cansada: b.cansada,
      exposta: b.exposta > 0,
      aberta: b.exposta,
      tecnica: b.comando?.ativo ?? false,
      soltouTecnica: b.soltouTecnica ?? false,
      fila: b.comando?.fila.map((x) => x.d) ?? [],
      motivos: golpesDe(state, b).map((g) => impedimento(b, g)),
      arsenal: { espera: Math.ceil(b.arsenalEspera), motivo: impedeArsenal(b) },
    })),
    duelo: state.duelo ? { etapa: state.duelo.etapa, resta: state.duelo.etapa === 'escolhe' ? Math.max(0, 1 - state.duelo.t / tempoDeEscolher(state.duelo)) : 1, tudo: state.duelo.tudo, vence: state.duelo.vence ?? null, t: state.duelo.t, defendeu: state.duelo.defendeu ?? null, placar: [...state.duelo.placar], prontos: state.duelo.escolhas.map(Boolean), usou: state.beys.map((b) => b.duelou ?? null), fez: state.duelo.fez, ponto: state.duelo.ponto, igual: state.duelo.igual } : null,
    lancamento: launchView(state),
    restante: state.phase === 'battle' ? Math.max(0, Math.ceil(state.partida.segundos - state.phaseTicks * DT)) : state.phase === 'launch' ? state.partida.segundos : null,
  };
}

// Personagem do roster com a bey escolhida (b1/b2 = id em beys.generated.json). Só vale bey do próprio
// personagem; qualquer outra coisa cai na bey padrão dele. Na partida de três, vale bey emprestada (D-163).
function comBey(personagem, beyId, emprestada = false) {
  const escolhida = beyId && (emprestada ? beys[beyId] : beys[beyId]?.dono === personagem.slug) ? beys[beyId] : null;
  const def = escolhida ?? beys[personagem.beySlug];
  const beySlug = def.id ?? personagem.beySlug;
  const feraSlug = feraDaBey(beySlug);
  return { ...personagem, beySlug, bey: def.nome, tipo: def.tipo, especial: def.especial, feraSlug, arteFera: feraSlug ?? personagem.arteFera, sprite: def.sprite ?? beySprite(personagem.beySlug) };
}

// modo (D-035): versus | cpu | arcade | treino. Fora do versus o P2 é da máquina (a IA ainda não
// existe: fica neutro); cpuNivel fica guardado no estado para ela.
export function BattleScreen({ p1, p2, b1, b2, arena, cpu = false, modo = 'versus', etapa = 0, cpuNivel = 1, regras, aula: comAula = false }) {
  const router = useRouter();
  const treino = modo === 'treino';
  const arcade = modo === 'arcade';
  const p2Maquina = cpu || modo !== 'versus';
  // Volta à grade do mesmo modo, sem passar de novo pelas regras (D-162).
  const sair = () => router.push(comAula ? '/' : arcade ? `/arcade?etapa=${etapa}` : `/personagens?modo=${modo}&pular=1`);
  const paraArcade = (winner) => router.push(`/arcade?etapa=${etapa}&resultado=${winner === 1 ? 'vitoria' : 'derrota'}`);
  const partidaRegras = partidaDe(limparRegras(regras));
  const troca = partidaRegras.troca && !treino && !arcade;
  const bladers = [roster.find((r) => r.slug === p1) ?? roster[0], roster.find((r) => r.slug === p2) ?? roster[1]];
  const equipes = troca ? [b1, b2].map((b, i) => equipeDeTres(beys, bladers[i].slug, b)) : null;
  const [dupla, setDupla] = useState(null); // as beys desta rodada, na partida de três
  const [escolhendo, setEscolhendo] = useState(null);
  const trioRef = useRef(null);
  trioRef.current ??= criarTrio();
  const elencoDa = (ids) => bladers.map((p, i) => comBey(p, ids[i], troca));
  const personagens = elencoDa(troca ? dupla ?? equipes.map((e) => e[0]) : [b1, b2]);
  // Treino (D-164): o loop lê a ref; a tela, o estado.
  const [opcoesTreino, setOpcoesTreino] = useState({ boneco: 'parado', nivel: 3, giro: false, barra: true, dados: true });
  const treinoRef = useRef(opcoesTreino);
  const gravadoRef = useRef([]);
  const controleRef = useRef(null);
  const [gravando, setGravando] = useState(null);
  // Aprender a jogar (D-267): o loop anda na aula; a tela só mostra a lição.
  const aulaRef = useRef(null);
  const [aula, setAula] = useState(null);
  const mudarTreino = (novo) => {
    treinoRef.current = { ...treinoRef.current, ...novo };
    setOpcoesTreino(treinoRef.current);
    controleRef.current?.treino(treinoRef.current);
  };
  const tipos = personagens.map((p) => p.tipo);
  const canvasRef = useRef(null);
  const [partida, setPartida] = useState(0);
  const [hud, setHud] = useState(null);
  const [anuncio, setAnuncio] = useState(null);
  const [pausado, setPausado] = useState(false);
  const [fim, setFim] = useState(null);
  const [acabando, setAcabando] = useState(false); // a câmera está nos bladers, antes do painel
  const [salvo, setSalvo] = useState(null);
  const [feraFase, setFeraFase] = useState([null, null]);
  const [sem3d, setSem3d] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [cenarioNome, setCenarioNome] = useState('');
  const [combo, setCombo] = useState(null);
  const [fala, setFala] = useState(null); // o comentarista (D-248)
  const [marca, setMarca] = useState(null); // garra, corte ou geada na lente (D-228)
  const [leitura, setLeitura] = useState(null); // aviso curto da jogada (D-142)
  const ocupadaRef = useRef(false); // há um aviso na tela
  useEffect(() => { ocupadaRef.current = Boolean(anuncio || leitura); }, [anuncio, leitura]);
  const [fixo, setFixo] = useState(null); // golpe deixado à vista pela lista de golpes
  const [especial, setEspecial] = useState(null); // vídeo do ataque especial na tela
  const encerrarRef = useRef(() => {});
  const [emUso, setEmUso] = useState(['teclado', 'teclado']); // o aparelho que cada um está usando, para as dicas (D-265)
  const inputRef = useRef(null);
  const feraRefs = [useRef(null), useRef(null)];
  const janelaRef = useRef(null); // moldura da janela das beys (D-244)
  const faseDa = (slot, fase) => setFeraFase((f) => f.map((x, i) => (i === slot ? fase : x)));
  // O loop e os botões da pausa leem o mesmo valor: o estado do React sozinho não chega ao loop.
  const pausaRef = useRef(false);
  const definirPausa = (v) => {
    pausaRef.current = v;
    setPausado(v);
  };

  const novaPartida = () => {
    trioRef.current = criarTrio();
    setDupla(null);
    setPartida((n) => n + 1);
  };
  const beysEscolhidas = (t) => {
    trioRef.current = fecharRodada(t);
    const ids = equipes.map((e, i) => e[t.escolha[i]]);
    setEscolhendo(null);
    setDupla(ids);
    controleRef.current?.trocar(ids);
  };

  useEffect(() => {
    // Partida de três beys: a primeira rodada só monta depois da escolha (D-163).
    if (troca && !dupla) { setFim(null); setHud(null); setEscolhendo({ wins: [0, 0], rodada: 1 }); return undefined; }
    let elenco = personagens; // muda a cada rodada na partida de três
    const defs = elenco.map((p) => beys[p.beySlug]);
    // Cenário sorteado a cada partida quando a seleção manda "aleatoria" (D-039).
    const cen = resolverArena(arena);
    setCenarioNome(cen?.nome ?? '');
    const state = createMatch({ beys: defs, seed: Date.now() >>> 0, treino, regras: regrasDe(cen), partida: partidaRegras });
    state.cpuNivel = cpuNivel;
    // CPU no P2 (D-051); no treino o P2 é o boneco (D-164).
    const cpuP2 = p2Maquina && !treino ? createCpu({ slot: 1, nivel: cpuNivel, seed: state.rng }) : null;
    // Só no desenvolvimento: deixa os scripts de verificação (Electron) mexerem no estado.
    // `auto=1` põe a CPU também no P1, para assistir a partidas inteiras (D-158, npm run assistir).
    const auto = process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).has('auto');
    const cpuP1 = auto ? createCpu({ slot: 0, nivel: cpuNivel, seed: state.rng + 1 }) : null;
    if (process.env.NODE_ENV === 'development') window.__batalha = state;
    if (auto) window.__diario = [];
    const reduzMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let vivo = true;
    let boneco = null;
    let gravacao = null; // quadros gravados até agora, ou null fora da gravação
    const aplicarTreino = (o) => {
      Object.assign(state.treinando, { giro: o.giro, barra: o.barra, repete: o.boneco !== 'cpu' });
      boneco = criarBoneco({ modo: o.boneco, nivel: o.nivel, seed: state.rng, gravacao: gravadoRef.current });
    };
    const pararGravacao = () => {
      if (!gravacao) return;
      gravadoRef.current = gravacao;
      gravacao = null;
      setGravando(null);
      mudarTreino({ boneco: gravadoRef.current.length ? 'gravacao' : 'parado' });
    };
    if (comAula) {
      aulaRef.current = criarAula();
      setAula({ i: 0, feito: 0 });
      mudarTreino({ boneco: licaoDe(aulaRef.current).boneco, giro: true, dados: false });
    }
    if (treino) aplicarTreino(treinoRef.current);
    let renderer = null;
    let pronto = sem3d;
    let limite3d = 0;
    if (!sem3d) {
      const cair = (erro) => { if (vivo) { console.warn('[3D] batalha no desenho 2D', erro); setSem3d(true); } };
      try {
        renderer = new Batalha3D(canvasRef.current, { personagens: elenco.map((p) => ({ slug: p.slug, bey: p.beySlug, sprite: p.sprite })), perseguir: p2Maquina, movimentoReduzido: reduzMovimento });
        if (process.env.NODE_ENV === 'development') window.__cena = renderer;
        limite3d = setTimeout(() => cair(new Error('demorou para carregar')), ESPERA_3D);
        const inicioDaCarga = performance.now();
        renderer.carregar(cen?.slug).then(() => new Promise((r) => { setTimeout(r, seguraMais(performance.now() - inicioDaCarga)); })).then(() => {
          clearTimeout(limite3d);
          if (!vivo) return;
          pronto = true;
          setCarregando(false);
        }, (e) => { clearTimeout(limite3d); cair(e); });
      } catch (e) { cair(e); }
      if (!renderer) return () => { vivo = false; };
    } else {
      renderer = new ArenaRenderer(canvasRef.current, elenco.map((p) => p.sprite), elenco.map(corDaFera), cen);
      setCarregando(false);
    }
    // Configurações valem na hora, até no meio da pausa (D-144).
    const aplicarAjustes = () => {
      renderer.semTremor = !ajustes().tremor;
      renderer.semTomadas = !ajustes().cinema;
    };
    aplicarAjustes();
    const pararAjustes = aoMudarAjustes(aplicarAjustes);
    // O vídeo do especial para a luta: `cena` guarda quem golpeia até ele acabar.
    let cena = null;
    const avisado = [false, false]; // "Embalo cheio!" aparece uma vez por embalo
    encerrarRef.current = () => {
      if (!cena) return;
      const { slot, nome } = cena;
      cena = null;
      input.soltarAntes();
      setEspecial(null);
      clearTimeout(anuncioTimer);
      setAnuncio({ golpe: nome, slot, id: ++avisos });
      anuncioTimer = setTimeout(() => setAnuncio(null), 1500);
      input.rumble(slot, 1, 1, 500);
    };
    // Deixa os dois vídeos prontos antes de precisar deles.
    for (const p of elenco) if (p.feraSlug) fetch(videoDaFera(p.feraSlug)).catch(() => {});
    let lentoAte = 0;
    let bateEm = 0; // próxima batida do coração
    let congelaAte = 0;
    let guardados = [null, null]; // apertos à espera do próximo tick da simulação
    const ritmo = (now) => (now < congelaAte ? 0.04 : now < lentoAte ? SLOW_RATE : 1);
    // Ritmo escolhido pelo jogador (D-265): só na luta. O duelo e as cenas já têm o tempo deles; o teste automático, o de sempre.
    const andamento = () => (state.phase === 'battle' && !state.duelo && !auto ? RITMOS[ajustes().ritmo] : 1);
    const feraTimers = [0, 0];
    const input = new InputManager({ sozinho: p2Maquina });
    inputRef.current = input;
    const montarSons = () => createSounds({
      ...BATALHA,
      ...CORPO_A_CORPO,
      ...Object.assign({}, ...elenco.map((p, i) => (p.feraSlug ? vozDaFera(p.feraSlug, i) : {}))),
      ...Object.fromEntries(elenco.map((p, i) => [`entrada${i}`, p.feraSlug ? `/audio/trilha/entrada-${p.feraSlug}.ogg` : BATALHA.choqueForte])), // o toque do vídeo (D-239)
    });
    let sons = montarSons();
    // Uma fera acerta a outra (D-255): o esforço vem um instante antes, o soco no contato e a dor logo depois.
    const espancar = (quem, forca = 1) => { sons.play(`esforco${quem}`, 0.55 * forca); sons.play('soco', 0.9 * forca); setTimeout(() => sons.play(`dor${1 - quem}`, 0.7 * forca), 90); };
    tocarMusica('batalha');
    const comentarista = criarComentarista({ lutadores: elenco.map((p) => ({ nome: p.nome, bey: p.bey, fera: p.feraSlug, tipo: p.tipo })), forcaMaxima: PHYSICS.maxImpact });
    let falaTimer = 0;
    const intensidade = criarIntensidade();
    let intensa = false;
    let bateuEm = -Infinity;
    const inicio = performance.now();
    let prev = state.beys.map((b) => ({ x: b.x, y: b.y, angle: b.angle }));
    let acc = 0;
    let last = performance.now();
    let hudTimer = HUD_INTERVAL;
    let raf = 0;
    pausaRef.current = false;
    let anuncioTimer = 0;
    let fimEm = 0;
    let fimTimer = 0;
    let abrirFim = null;
    let comboTimer = 0;
    let leituraTimer = 0;
    let lembreteAte = 0;
    const costumes = criarFila();
    const dizer = (aviso, tom) => {
      clearTimeout(leituraTimer);
      setLeitura({ ...aviso, tom, id: ++avisos });
      leituraTimer = setTimeout(() => setLeitura(null), aviso.ms + (aviso.sub ? 700 : 0));
    };

    let avisos = 0; // dois avisos no mesmo quadro tinham a mesma chave com a hora do relógio
    let falhou = false; // o desenho falhou: avisa uma vez só
    let soEleAte = 0; // reta final e última chance falam sozinhas: os outros avisos esperam (O-78)
    const mostrar = (titulo, sub, ms = 1200) => {
      if (state.phase === 'battle' && performance.now() < soEleAte) return;
      clearTimeout(anuncioTimer);
      setAnuncio({ titulo, sub, id: ++avisos });
      anuncioTimer = setTimeout(() => setAnuncio(null), ms);
    };
    const contar = (contagem, ms) => {
      clearTimeout(anuncioTimer);
      setAnuncio({ contagem });
      anuncioTimer = setTimeout(() => setAnuncio(null), ms);
    };
    const semAvisos = () => {
      clearTimeout(anuncioTimer);
      clearTimeout(leituraTimer);
      setAnuncio(null);
      setLeitura(null);
    };
    controleRef.current = {
      treino: aplicarTreino,
      gravar: () => { gravacao = []; semAvisos(); setGravando(MAX_GRAVACAO * DT); },
      recomecar: () => { gravacao = null; setGravando(null); semAvisos(); acc = 0; recomecarRodada(state); state.events.forEach(onEvent); },
      // As beys escolhidas para a próxima rodada: troca os modelos com a luta parada e só então segue.
      trocar: async (ids) => {
        elenco = elencoDa(ids);
        pronto = false;
        setCarregando(true);
        semAvisos();
        sons.stopAll();
        sons = montarSons();
        for (const p of elenco) if (p.feraSlug) fetch(videoDaFera(p.feraSlug)).catch(() => {});
        if (renderer.trocarBeys) await renderer.trocarBeys(elenco.map((p) => ({ slug: p.slug, bey: p.beySlug, sprite: p.sprite }))).catch((e) => { if (vivo) console.warn('[3D] troca de beys', e); });
        else renderer.trocarFiguras?.(elenco.map((p) => p.sprite), elenco.map(corDaFera));
        if (!vivo) return;
        proximaRodada(state, elenco.map((p) => beys[p.beySlug]));
        prev = state.beys.map((b) => ({ x: b.x, y: b.y, angle: b.angle }));
        acc = 0;
        state.events.forEach(onEvent);
        input.soltarAntes();
        pronto = true;
        setCarregando(false);
      },
    };
    const vibrar = (forca, ms) => [0, 1].forEach((slot) => input.rumble(slot, forca, forca * 0.6, ms));

    const memoria = criarMemoria();
    function onEvent(e) {
      lembrar(memoria, e, state.tick, nomeDoGolpe);
      const nome = (w) => elenco[w - 1].nome;
      // Leitura, punição, fôlego e golpe manjado (D-142): plano de câmera, ritmo e aviso.
      const ritmo = (plano) => {
        if (!plano || reduzMovimento) return;
        lentoAte = Math.max(lentoAte, performance.now() + (plano.congela ?? 0) + (plano.lento ?? 0));
        congelaAte = Math.max(congelaAte, performance.now() + (plano.congela ?? 0));
      };
      ritmo(renderer.evento?.(e, state));
      const aviso = avisoDaEstrategia(e, { nomes: elenco.map((p) => p.nome), humano: (i) => i === 0 || !p2Maquina, sozinho: p2Maquina });
      // Fora do meio da tela, para não cobrir a jogada; os lembretes não se repetem a cada golpe.
      const lembrete = e.type === 'manjado' || e.type === 'cansou';
      if (aviso?.antes) {
        soEleAte = performance.now() + aviso.ms + 700;
        clearTimeout(anuncioTimer);
        setAnuncio(null);
      }
      if (e.type === 'costume') costumes.por(e.slot, aviso, performance.now());
      else if (aviso && state.phase === 'battle' && (aviso.antes || performance.now() >= soEleAte) && !(lembrete && performance.now() < lembreteAte)) {
        if (lembrete) lembreteAte = performance.now() + 12000;
        dizer(aviso, lembrete ? 'lembrete' : 'jogada');
      }
      if (e.type === 'leitura' || e.type === 'punicao') {
        input.rumble(e.alvo, 1, 0.8, e.type === 'punicao' ? 320 : 160);
      }
      switch (e.type) {
        case 'roundStart':
          // Rodada nova: as beys são recriadas sem a fera.
          feraTimers.forEach(clearTimeout);
          setFeraFase([null, null]);
          setMarca(null);
          renderer.iniciarRodada?.();
          avisado.fill(false);
          renderer.placar?.({ wins: state.wins, total: state.partida.alvo });
          break;
        case 'countdown':
          if (e.n === 3) sons.play('contagem', 0.8);
          contar(e.n, 1100); // passa de 1 s: as faixas dos olhos não saem entre os números
          break;
        case 'launchAngle':
          uiSounds.move();
          break;
        case 'launchTip':
          uiSounds.ponta();
          break;
        case 'launchReady':
          uiSounds.confirm();
          input.rumble(e.slot, 0.3, 0.2, 60);
          break;
        case 'launchUndo':
          uiSounds.back();
          break;
        case 'go':
          renderer.largar?.();
          vibrar(0.6, 250);
          contar(0, 900);
          break;
        case 'chargeFull':
          renderer.flash(e.slot);
          input.rumble(e.slot, 0.6, 0.3, 90);
          break;
        case 'attack':
          input.rumble(e.slot, 0.2 + 0.4 * e.charge, 0.5, 80);
          // Soltou no estalo: a investida perfeita está armada (o crítico ainda depende do choque).
          break;
        case 'shieldBreak':
          renderer.quebrarEscudo(e.slot);
          vidroQuebrando();
          input.rumble(e.slot, 0.9, 0.5, 220);
          // O aviso entra depois dos cacos, para não cobrir o vidro quebrando.
          setTimeout(() => mostrar('Escudo quebrou!', `${elenco[e.slot].nome} fica sem defesa até recarregar`, 1100), 450);
          break;
        case 'critical':
          renderer.spawnSparks(e.x, e.y, 1, 0, 1400);
          renderer.flash(e.slot);
          vibrar(1, 320);
          renderer.tomar?.('critico', { slot: e.slot, x: e.x, y: e.y });
          if (!reduzMovimento) lentoAte = performance.now() + 450;
          mostrar('Crítico!', `${elenco[e.slot].nome} acertou em cheio`, 1200);
          break;
        case 'jump':
        case 'dodge':
          input.rumble(e.slot, 0.15, 0.35, 60);
          break;
        case 'ponta': // a ponta mudou no meio da luta (D-254); a que vai e volta sozinha só aparece no painel
          input.rumble(e.slot, 0.4, 0.6, 140);
          renderer.flash(e.slot);
          if (e.motivo === 'giro' || e.motivo === 'mandou') uiSounds.ponta(); // a que só inclina não troca peça
          if (e.motivo === 'giro' || e.motivo === 'mandou') mostrar(/^Esferas/.test(e.nome) ? 'As esferas mudaram!' : 'Trocou de ponta!', `${elenco[e.slot].bey}, ${e.nome.toLowerCase()}: ${e.dica}`, 1300);
          break;
        case 'mola':
          input.rumble(e.slot, 0.5, 0.5, 180);
          renderer.flash(e.slot);
          break;
        case 'engineGear':
          input.rumble(e.slot, 0.7, 0.7, 250);
          mostrar('Engine Gear!', `${elenco[e.slot].bey} inverte o sentido`, 1100);
          break;
        case 'trilhoEntra': // trilho e redemoinho do estádio (D-259)
          input.rumble(e.slot, 0.2, 0.6, 140);
          break;
        case 'ricochete':
          sons.play('mergulho', 0.45);
          input.rumble(e.slot, 0.8, 0.5, 200);
          break;
        case 'rochaSobe': // a rocha do meio (D-263)
          input.rumble(e.slot, 0.2, 0.5, 120);
          break;
        case 'rochaDesce':
          sons.play('mergulho', 0.4);
          input.rumble(e.slot, 0.6, 0.5, 180);
          break;
        case 'trilhoSai':
        case 'ciclone':
          sons.play('mergulho', 0.35);
          input.rumble(e.slot, 0.6, 0.4, 180);
          break;
        case 'zonaAvisa':
          break;
        case 'zonaAcende':
          break;
        case 'ringue':
          break;
        case 'zonaTomada':
          input.rumble(e.slot, 0.9, 0.6, 260);
          break;
        case 'esquentou':
          vibrar(0.4, 200);
          break;
        case 'retaFinal':
          vibrar(0.7, 350);
          break;
        case 'viradaAbre':
          input.rumble(e.slot, 0.8, 0.2, 500);
          break;
        case 'virada':
          if (!reduzMovimento) lentoAte = performance.now() + 450;
          input.rumble(e.slot, 1, 1, 500);
          renderer.tomar?.('critico', { slot: 1 - e.slot, x: e.x, y: e.y });
          break;
        case 'dueloComeca': // as feras se pegam no meio da arena (D-204)
          vibrar(0.8, 350);
          break;
        case 'dueloPronto':
          input.rumble(e.slot, 0.3, 0.3, 60);
          break;
        case 'dueloTudo': // 1 a 1: o mundo some e sobra o coração (D-223)
          bateEm = 0;
          vibrar(0.5, 200);
          break;
        case 'dueloBloqueio': // o ataque morre no escudo: seco e curto (O-110)
          sons.play(`esforco${1 - e.slot}`, 0.45);
          sons.play('soco', 0.45);
          vibrar(0.35, 90);
          break;
        case 'dueloPancada': { // no instante do contato, não quando a escolha aparece (D-215)
          const leve = !e.fez.includes('ataque') && e.slot === null;
          vibrar(leve ? 0.3 : 0.6, 160);
          if (e.slot !== null) espancar(e.slot, e.tudo ? 1 : 0.85); else if (!leve) { sons.play('soco', 0.8); sons.play('esforco0', 0.5); sons.play('esforco1', 0.5); }
          if (e.tudo) { ritmo({ congela: 130, lento: 620 }); vibrar(1, 420); }
          break;
        }
        case 'dueloCeu': // quem venceu leva a outra para cima das nuvens (D-255)
          if (!e.curto) espancar(e.slot);
          vibrar(0.7, 300);
          break;
        case 'dueloCerca':
          espancar(e.slot);
          ritmo({ congela: 70 });
          vibrar(0.7, 200);
          break;
        case 'dueloMergulha': // o tempo estica: é a chance de quem perdeu
          sons.play('mergulho', 0.7);
          sons.play(`esforco${e.slot}`, 0.6);
          ritmo({ lento: 420 });
          input.rumble(1 - e.slot, 0.4, 0.4, 400);
          break;
        case 'dueloAparou':
          input.rumble(e.slot, 0.6, 0.2, 90);
          break;
        case 'dueloQueda':
          sons.play('queda', 1);
          sons.play(e.aparou ? `esforco${1 - e.slot}` : `dor${1 - e.slot}`, 0.75);
          ritmo({ congela: 140, lento: 260 });
          vibrar(1, 450);
          break;
        case 'dueloFim':
          if (e.slot === null) { mostrar('Empate de feras!', 'Nenhuma cedeu', 1500); break; }
          input.rumble(1 - e.slot, 1, 1, 450);
          mostrar('Venceu o duelo!', `${elenco[e.slot].nome}: laço completo, o modo supremo está pronto${e.domina ? '. A fera rival voltou para o bit' : e.aparou ? `. ${elenco[1 - e.slot].nome} defendeu a queda` : ''}`, 2200);
          break;
        case 'laco':
          input.rumble(e.slot, 0.5, 0.8, 250);
          break;
        case 'suprema': // a fera de corpo inteiro (D-205)
          vibrar(1, 500);
          mostrar(`${FERAS_3D[elenco[e.slot].feraSlug]?.nome ?? 'Fera'} suprema!`, `${e.faz}. ${elenco[1 - e.slot].nome}: saia da marca ou bata na bey`, 2800);
          break;
        case 'supremaArma':
          input.rumble(1 - e.slot, 0.5, 0.2, 200);
          break;
        case 'supremaBate':
          vibrar(e.pegou ? 1 : 0.5, e.pegou ? 350 : 160);
          sons.play(`esforco${e.slot}`, 0.6);
          sons.play(e.pegou ? 'queda' : 'soco', 0.8);
          break;
        case 'supremaSente':
          sons.play(`dor${e.slot}`, 0.7);
          mostrar('A fera sentiu!', e.patas ? 'Golpe nas patas' : 'Golpe na bey dela', 1000);
          break;
        case 'ambienteAviso': // a arena mudou de dono: o que fazer (D-198, O-44)
          setMarca(MARCAS[state.ambiente?.id] ? { tipo: MARCAS[state.ambiente.id], id: ++avisos } : null);
          mostrar(`${e.nome}!`, `${elenco[1 - e.slot].nome}: ${e.sai.charAt(0).toLowerCase()}${e.sai.slice(1)}`, 2300);
          break;
        case 'suspiroFim': // a luz volta com a pancada, em câmera lenta (D-235)
          if (e.bateu) { vibrar(0.8, 260); if (!reduzMovimento) lentoAte = performance.now() + 900; }
          break;
        case 'ambientePulso':
          if (!e.pegou) break;
          renderer.spawnSparks(e.x, e.y, 0.8, 0, 1400);
          input.rumble(1 - e.slot, 0.7, 0.7, 180);
          break;
        case 'contraAmbiente':
          renderer.spawnSparks(e.x, e.y, 1, 0, 1700);
          for (const i of [0, 1]) input.rumble(i, 1, 1, 300);
          break;
        case 'reversao':
          input.rumble(0, 0.8, 0.8, 260);
          input.rumble(1, 0.8, 0.8, 260);
          mostrar('Reversão!', e.perseguida ? 'Pegou de frente quem perseguia' : 'A engrenagem bateu ao contrário', 1200);
          break;
        case 'hit': {
          e.embalo.forEach((v, i) => {
            if (v < 0.6) return;
            avisado[i] = false;
            renderer.pancadaComEmbalo?.(e.x, e.y, i, Math.min(1, v));
            if (v >= 1 && e.impact > PHYSICS.strongImpact && !reduzMovimento) {
              lentoAte = performance.now() + 380;
              renderer.tomar?.('embalo', { slot: i, x: e.x, y: e.y });
            }
            input.rumble(1 - i, 1, 1, 320);
          });
          const forca = Math.min(1, e.impact / PHYSICS.maxImpact);
          // Pancada forte congela a luta por um instante: o golpe pesa mais.
          if (forca > 0.55 && !reduzMovimento) congelaAte = Math.max(congelaAte, performance.now() + 40 + 50 * forca);
          renderer.spawnSparks(e.x, e.y, e.nx, e.ny, e.impact);
          ritmo(renderer.feraBate?.(state, forca, e.x, e.y));
          state.beys.forEach((b, i) => { if (b.guard) renderer.bateuNoEscudo?.(i, i ? -e.nx : e.nx, i ? -e.ny : e.ny); });
          { const som = somDaBatida(e.impact, performance.now() - bateuEm); if (som) { bateuEm = performance.now(); sons.play(som.id, som.volume); } }
          vibrar(forca, 60 + 120 * forca);
          break;
        }
        case 'upper':
        case 'smash':
          renderer.golpe?.(e.type, e.alvo, e.forca);
          if (e.forca > 0.45) {
            mostrar(e.type === 'upper' ? 'Upper!' : 'Smash!', null, 700);
            input.rumble(e.alvo, 0.9, 0.6, 200);
          }
          break;
        case 'contato':
          // Raspão: faísca pequena, sem som nem vibração (aconteceria várias vezes por segundo).
          renderer.spawnSparks(e.x, e.y, e.nx, e.ny, 120 + 260 * e.forca);
          break;
        case 'wall':
          renderer.spawnSparks(e.x, e.y, -e.x, -e.y, e.impact * 0.5);
          break;
        case 'fera':
          input.rumble(e.slot, 0.8, 0.8, 300);
          renderer.invocar(e.slot);
          renderer.tomar?.('fera', { slot: e.slot });
          if (!reduzMovimento) lentoAte = performance.now() + SLOW_MS;
          clearTimeout(feraTimers[e.slot]);
          faseDa(e.slot, 'sai');
          feraTimers[e.slot] = setTimeout(() => faseDa(e.slot, 'ativa'), FERA_SAI_MS);
          mostrar(`${(FERAS_3D[elenco[e.slot].feraSlug]?.nome ?? 'Fera bit').replace(/ \(.*/, '')}!`, PODERES[elenco[e.slot].feraSlug] ? `${PODERES[elenco[e.slot].feraSlug].nome}: ${PODERES[elenco[e.slot].feraSlug].faz}` : `${Math.round((FERA.boost - 1) * 100)}% mais força, por ${e.segundos} s`, 2600);
          break;
        case 'embalo':
          if (e.valor >= 1 && !avisado[e.slot] && !(e.slot === 1 && p2Maquina)) {
            avisado[e.slot] = true;
            mostrar('Embalo cheio!', e.traco === 'volta' ? 'Mergulhe no oponente antes de sair pela borda' : 'A próxima pancada bate mais forte', 1300);
          }
          break;
        case 'special':
          if (!e.fera) { // sem a fera não há vídeo: o golpe sai na hora (D-182)
            clearTimeout(anuncioTimer);
            setAnuncio({ golpe: nomeDoGolpe(e.nome), slot: e.slot, id: ++avisos });
            anuncioTimer = setTimeout(() => setAnuncio(null), 1200);
            input.rumble(e.slot, 0.8, 0.8, 300);
            break;
          }
          cena = { slot: e.slot, nome: nomeDoGolpe(e.nome), desde: performance.now() };
          clearTimeout(anuncioTimer);
          setAnuncio(null);
          setEspecial({ fera: elenco[e.slot].feraSlug, parado: reduzMovimento, id: ++avisos });
          if (!reduzMovimento) sons.play(`entrada${e.slot}`, 0.75);
          break;
        case 'golpe': // segundo golpe ou técnica do tipo: sai na hora, sem vídeo (D-143)
          clearTimeout(anuncioTimer);
          setAnuncio({ golpe: e.nome, slot: e.slot, menor: true, id: ++avisos });
          anuncioTimer = setTimeout(() => setAnuncio(null), 900);
          input.rumble(e.slot, 0.6, 0.6, 180);
          break;
        case 'golpeNegado':
        case 'golpeErrado':
          if (e.slot === 1 && p2Maquina) break;
          uiSounds.back();
          break;
        case 'golpePasso':
          if (e.forma === 'garras') renderer.cortar?.(e.slot);
          break;
        case 'golpeAcerta':
          renderer.spawnSparks(e.x, e.y, 1, 0, 500 + 900 * e.forca);
          input.rumble(e.alvo, 0.5 + 0.5 * e.forca, 0.6, 90 + 160 * e.forca);
          if (e.forca > 0.9 && !reduzMovimento) congelaAte = performance.now() + 90;
          break;
        case 'poderSolta': // o poder da fera em campo (D-148)
        case 'poderAcerta':
          renderer.poder?.(e.slot, e.x, e.y, e.type === 'poderAcerta');
          if (e.type === 'poderSolta') break;
          input.rumble(e.alvo, 0.5, 0.3, 90);
          break;
        case 'costas': // pegou quem corria inclinado (D-151)
          renderer.golpe?.('upper', e.alvo, 0.5 + 0.5 * e.forca);
          input.rumble(e.alvo, 1, 0.7, 260);
          if (e.forca > 0.3) mostrar('Pelas costas!', `${elenco[e.alvo].bey} corria inclinada e tropeçou`, 900);
          break;
        case 'montou':
          mostrar('Montou!', `Em cima de ${elenco[e.alvo].bey}, uma tira o giro da outra`, 1000);
          break;
        case 'raspa':
          renderer.spawnSparks(e.x, e.y, 1, 0, 420);
          input.rumble(e.alvo, 0.4, 0.5, 90);
          break;
        case 'derrubou':
          renderer.spawnSparks(e.x, e.y, 1, 0, 900);
          input.rumble(e.alvo, 0.8, 0.5, 200);
          break;
        case 'disputaComeca': // sem aviso na tela, de propósito: quem está atento percebe (D-154)
          vibrar(0.7, 300);
          break;
        case 'disputaToque':
          input.rumble(e.slot, 0.3, 0.5, 50);
          break;
        case 'disputaFim':
          renderer.spawnSparks(e.x, e.y, 1, 0, 1500);
          if (e.slot === null) break;
          if (!reduzMovimento) lentoAte = performance.now() + 500;
          renderer.tomar?.('critico', { slot: e.slot, x: e.x, y: e.y });
          input.rumble(1 - e.slot, 1, 1, 450);
          mostrar(`${elenco[e.slot].nome} venceu na força!`, `${elenco[1 - e.slot].bey} voou longe`, 1300); // de quem foi (O-31)
          break;
        case 'tecnicaFera': // o acelerador com a fera em campo (D-156)
          renderer.poder?.(e.slot, e.x, e.y, true);
          input.rumble(e.slot, 0.8, 0.8, 300);
          clearTimeout(anuncioTimer);
          setAnuncio({ golpe: (e.gigante ? FURACOES_DA_DRAGOON.gigante : e.invertido ? FURACOES_DA_DRAGOON.invertido : TECNICA_DA_FERA[elenco[e.slot].feraSlug]).nome, slot: e.slot, menor: true, id: ++avisos }); // pequeno: quem voa precisa ver a mira
          anuncioTimer = setTimeout(() => setAnuncio(null), 900);
          break;
        case 'tecnicaAcerta':
          renderer.poder?.(e.slot, e.x, e.y, true);
          renderer.golpe?.('upper', e.alvo, e.forca);
          input.rumble(e.alvo, 1, 1, 350);
          if (!reduzMovimento) congelaAte = performance.now() + 80;
          break;
        case 'quedaDeFogo':
          renderer.spawnSparks(e.x, e.y, 1, 0, 1600);
          renderer.poder?.(e.slot, e.x, e.y, true);
          vibrar(e.acertou ? 1 : 0.5, 300);
          if (e.acertou && !reduzMovimento) lentoAte = performance.now() + 450;
          break;
        case 'reacao': // os dois poderes se encontraram (D-157)
          clearTimeout(anuncioTimer);
          if (e.enorme) mostrar(`Fusão: ${e.nome}!`, 'As duas feras se misturam e ninguém está a salvo', 2400);
          else { setAnuncio({ golpe: e.nome, slot: null, menor: true, id: ++avisos }); anuncioTimer = setTimeout(() => setAnuncio(null), 1600); }
          for (const i of [0, 1]) input.rumble(i, 1, 1, 420);
          break;
        case 'arsenal': // um dos dez poderes da fera (D-177)
          clearTimeout(anuncioTimer);
          setAnuncio({ golpe: e.nome, slot: e.slot, menor: true, id: ++avisos });
          anuncioTimer = setTimeout(() => setAnuncio(null), 1100);
          input.rumble(e.slot, 0.5, 0.7, 220);
          break;
        case 'pecaNasce':
          break;
        case 'arsenalAcerta':
          input.rumble(e.alvo, 0.5 + 0.5 * e.forca, 0.8, 160 + 200 * e.forca);
          break;
        case 'mureta': // salta da mureta para o céu (D-174)
          renderer.spawnSparks(e.x, e.y, 1, 0, 1800);
          input.rumble(e.slot, 0.8, 0.6, 260);
          break;
        case 'raioCai':
          break;
        case 'reacaoAcerta':
          input.rumble(e.alvo, 0.7, 0.9, 220);
          break;
        case 'desequilibrou': // sente na mão quem perdeu o equilíbrio (D-167)
          input.rumble(e.slot, 0.9 * Math.min(1, e.forca), 0.4, 260 + 300 * Math.min(1, e.forca));
          break;
        case 'turbo': // acelerador no máximo (D-149)
          input.rumble(e.slot, 0.2, 0.5, 120);
          break;
        case 'combo':
          clearTimeout(comboTimer);
          setCombo({ slot: e.slot, n: e.n, id: ++avisos });
          comboTimer = setTimeout(() => setCombo(null), 1300);
          break;
        case 'feraEnd':
          clearTimeout(feraTimers[e.slot]);
          faseDa(e.slot, 'volta');
          feraTimers[e.slot] = setTimeout(() => faseDa(e.slot, null), FERA_VOLTA_MS);
          break;
        case 'ringout':
          break;
        case 'finish': {
          const motivo = porQue(e, state.beys, memoria, state.tick, elenco.map((p) => p.nome));
          const costume = e.winner && !fechaAPartida(state) ? costumeDe(state.habitos, e.winner - 1, nome(e.winner)) : '';
          if (e.winner) input.rumble(e.winner === 1 ? 1 : 0, 1, 1, 450);
          renderer.acabou?.(e.winner, fechaAPartida(state));
          if (fechaAPartida(state) && !reduzMovimento) { congelaAte = performance.now() + 420; lentoAte = performance.now() + 1100; } // o último golpe da partida (D-219)
          clearTimeout(anuncioTimer);
          clearTimeout(leituraTimer);
          setLeitura(null);
          setAnuncio(null);
          // A faixa espera a queda: primeiro se vê a bey que perdeu parar ou voar para fora.
          anuncioTimer = setTimeout(() => {
            setAnuncio({
              faixa: e.winner ? `${nome(e.winner)} vence!` : 'Empate', // com o rosto e a cor de quem venceu, também contra a CPU
              tom: e.winner ? `p${e.winner}` : 'empate',
              sub: `${motivo}${(state.partida.pontos?.[e.finish] ?? 1) > 1 ? ` · ${state.partida.pontos[e.finish]} pontos` : ''}${costume ? `. ${costume}` : ''}`,
              vencedor: e.winner ? elenco[e.winner - 1] : null,
              id: ++avisos,
            });
            anuncioTimer = setTimeout(() => setAnuncio(null), costume ? 3200 : 2000);
          }, reduzMovimento || sem3d ? 0 : 1000);
          break;
        }
        case 'troca':
          setEscolhendo({ wins: [...state.wins], rodada: state.round + 1 });
          break;
        case 'matchEnd':
          // Quem perdeu, quem venceu e só então o painel (D-165).
          fimEm = performance.now();
          abrirFim = () => {
            abrirFim = null;
            clearTimeout(fimTimer);
            renderer.abrirPainel?.();
            setFim({ winner: e.winner, wins: e.wins, rounds: [...state.rounds], cena: renderer.bladers?.length === 2 });
          };
          semAvisos();
          setAcabando(true);
          if (renderer.bladers?.length === 2 && !reduzMovimento) fimTimer = setTimeout(() => abrirFim?.(), FIM.painel * 1000);
          else abrirFim();
          if (!auto) salvar(state, performance.now() - inicio); // a partida de teste não entra nas estatísticas
          else setTimeout(() => { // e emenda em outra, com novos personagens
            if (!vivo) return;
            const q = new URLSearchParams(window.location.search);
            // As feras com mais poder em campo, para ver as fusões; uma em cada três partidas é no gelo (D-157).
            const dois = roster.filter((r) => TESTE_AO_VIVO.includes(r.slug)).sort(() => Math.random() - 0.5);
            for (const k of ['b1', 'b2']) q.delete(k);
            q.set('p1', dois[0].slug);
            q.set('p2', dois[1].slug);
            q.set('arena', Math.random() < 0.34 ? 'lago-baikal' : 'aleatoria');
            window.location.search = q;
          }, 20000);
          break;
        default:
          break;
      }
    }

    function darAula(comando) {
      const a = aulaRef.current;
      const passou = passarAula(a, state, comando, state.events);
      const licao = licaoDe(a);
      if (passou) {
        uiSounds.confirm();
        input.rumble(0, 0.5, 0.5, 160);
        if (licao) mudarTreino({ boneco: licao.boneco });
        else pausaRef.current = true; // a luta espera a escolha do que fazer depois
      }
      const feito = licao?.id === 'mover' ? Math.floor(a.feito * 10) / 10 : a.feito;
      setAula((x) => (x && x.i === a.i && x.feito === feito ? x : { i: a.i, feito }));
    }

    async function salvar(s, durationMs) {
      const body = {
        p1: { name: elenco[0].nome, bey: elenco[0].beySlug.split('@')[0], score: s.wins[0] },
        p2: { name: elenco[1].nome, bey: elenco[1].beySlug.split('@')[0], score: s.wins[1] },
        winner: s.winner,
        targetPoints: s.partida.alvo,
        durationMs: Math.round(durationMs),
        rounds: s.rounds.map((r) => ({ winner: r.winner, finish: r.finish, points: r.pontos })),
      };
      setSalvo(GUARDANDO);
      try {
        const res = await fetch('/api/matches', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        setSalvo(res.ok ? 'Partida salva no histórico.' : 'A partida não entrou no histórico desta vez.');
      } catch {
        setSalvo('A partida não entrou no histórico desta vez.');
      }
    }

    function frame(now) {
      const dtReal = Math.min(MAX_FRAME, (now - last) / 1000);
      last = now;
      // Input lido uma vez por frame; as bordas (pressed) valem só no primeiro tick do frame.
      const noMenu = pausaRef.current;
      const frames = noMenu ? input.pollMenu() : input.poll();
      if (!noMenu) setEmUso((a) => (a[0] === input.devices[0] && a[1] === input.devices[1] ? a : [...input.devices]));
      const any = (acao) => frames.some((f) => f.pressed[acao]);

      if (cena) {
        // O vídeo do ataque especial passa inteiro: nenhum botão o encerra (D-147).
      } else if (state.phase === 'matchOver') {
        // A tela do resultado lê os botões sozinha; antes dela, um aperto pula a cena do fim.
        if (abrirFim && now - fimEm > 800 && (any('confirm') || any('pause'))) abrirFim();
      } else if (pausaRef.current) {
        // A pausa lê o controle e o teclado sozinha (pausa.jsx); aqui só se esvazia o que foi apertado nela.
      } else if (state.phase === 'troca' || !pronto) {
        // A tela da escolha lê os botões sozinha.
      } else if (any('pause')) {
        pararGravacao();
        definirPausa(true);
      }

      const costume = costumes.tirar(now, state.phase === 'battle' && !cena && !pausaRef.current && !ocupadaRef.current && now > soEleAte);
      if (costume) dizer(costume, 'lembrete');

      const parar = () => pausaRef.current || cena !== null || !pronto;
      if (parar()) guardados = [null, null];
      else {
        guardados = frames.map((f, i) => guardar(guardados[i], f));
        acc += dtReal * ritmo(now) * andamento();
        let primeiro = true;
        while (acc >= DT && !cena) {
          prev = state.beys.map((b) => ({ x: b.x, y: b.y, angle: b.angle }));
          // As bordas (pressed) do controle valem só no primeiro tick do frame; a CPU pensa a cada tick e
          // as bordas dela são sempre dela (tirá-las perdia o aperto do lançamento da CPU).
          const olhando = state.phase === 'battle' ? (renderer.cam?.azimute ?? 0) : 0;
          const humanos = noMenu ? [NEUTRAL_INPUT, NEUTRAL_INPUT] : guardados.map((g) => { const f = entregar(g, primeiro); return { ...f, move: comandoNaArena(f.move, olhando), assistido: ajustes().ajuda || Boolean(aulaRef.current) }; });
          let comandos = p2Maquina ? [cpuP1 ? cpuP1.pensar(state) : humanos[0], (cpuP2 ?? boneco)?.pensar(state) ?? NEUTRAL_INPUT] : humanos;
          if (auto && window.__pede) { const { slot, i } = window.__pede; window.__pede = null; const b = state.beys[slot]; Object.assign(b, { arsenalEspera: 0, folego: 1, exposta: 0, golpe: null }); comandos = comandos.map((c, k) => (k === slot ? { ...c, arsenal: i } : c)); } // teste: dispara um poder da fera
          if (treino && treinoRef.current.boneco !== 'cpu') state.disputaEspera = Infinity; // boneco não disputa força: quem treina ganharia sempre
          if (gravacao && state.phase === 'battle') { // quem treina move a bey do boneco, e a dele espera
            gravacao.push(quadroDaGravacao(humanos[0]));
            comandos = [NEUTRAL_INPUT, humanos[0]];
            if (gravacao.length % 6 === 0) setGravando(Math.ceil((MAX_GRAVACAO - gravacao.length) * DT));
            if (gravacao.length >= MAX_GRAVACAO) pararGravacao();
          }
          stepMatch(state, comandos);
          primeiro = false;
          guardados = guardados.map((g) => g && { ...g, tocados: {} });
          acc -= DT;
          for (const e of state.events) onEvent(e);
          if (aulaRef.current) darAula(comandos[0]);
          const dita = comentarista.passar(state, DT);
          if (dita) { clearTimeout(falaTimer); setFala({ ...dita, id: ++avisos }); falaTimer = setTimeout(() => setFala(null), dita.ms); }
          intensa = intensidade.passar(state, state.events, DT);
          if (auto) for (const e of state.events) window.__diario.push({ ...e, tick: state.tick, fase: state.phase });
        }
      }
      const parado = parar();
      // Última chance: só o coração, mais rápido conforme o tempo acaba, também no controle de quem está por um fio (D-210).
      const porUmFio = state.phase === 'battle' && !parado ? state.beys.findIndex((b) => b.virada > 0) : -1;
      const tudo = state.phase === 'battle' && !parado && Boolean(state.duelo?.tudo) && !state.duelo.pegou && !state.duelo.travou;
      const suspiro = state.phase === 'battle' && !parado && Boolean(state.suspiro);
      abafarMusica(porUmFio >= 0 || tudo || suspiro);
      musicaDasFeras(intensa, cena);
      if (suspiro && now >= bateEm) {
        sons.play('coracao', 1);
        vibrar(0.35, 90);
        bateEm = now + 520;
      }
      if (porUmFio >= 0 && !tudo && now >= bateEm) {
        const k = state.beys[porUmFio].virada / VIRADA.dura;
        sons.play('coracao', 1);
        input.rumble(porUmFio, 0.55, 0.1, 120);
        bateEm = now + 420 + 480 * k;
      }
      // Um quadro que falha não para a luta: sem isto, o próximo nunca era pedido e a tela congelava (O-127).
      try { renderer.draw({ beys: prev }, state, parado ? 1 : acc / DT, parado ? 0 : dtReal * ritmo(now) * andamento(), dtReal); } catch (erro) {
        if (!falhou) console.error('Um quadro da batalha não foi desenhado', erro);
        falhou = true;
      }
      // A camada da fera segue a bey: transform direto no elemento, sem passar pelo React.
      if (janelaRef.current) janelaRef.current.style.opacity = renderer.janela ?? 0;
      feraRefs.forEach((ref, i) => {
        const p = sem3d ? renderer.posicao(i) : null;
        if (ref.current && p) ref.current.style.transform = `translate(${p.x}px, ${p.y - p.r}px)`;
      });
      hudTimer += dtReal;
      // Com o modo técnica aberto o painel acompanha os dedos: a sequência acende na hora.
      if (hudTimer >= (state.beys.some((b) => b.comando?.ativo) ? HUD_INTERVAL / 3 : HUD_INTERVAL)) {
        hudTimer = 0;
        // Fora da batalha o relógio fica onde a rodada parou.
        setHud((h) => { const n = hudSnapshot(state); return n.restante === null ? { ...n, restante: h?.restante ?? 0 } : n; });
      }
      raf = requestAnimationFrame(frame);
    }

    const ro = new ResizeObserver(() => renderer.resize());
    ro.observe(canvasRef.current);
    // Janela sem foco pausa a partida (ARCHITECTURE.md §3).
    const pausarNaLuta = () => { if (['launch', 'battle', 'finishing'].includes(state.phase)) definirPausa(true); };
    const onBlur = () => process.env.NODE_ENV !== 'development' && pausarNaLuta(); // em desenvolvimento a batalha segue sem foco (D-158)
    const onSemControle = () => !auto && pausarNaLuta();
    window.addEventListener('blur', onBlur);
    window.addEventListener('gamepaddisconnected', onSemControle); // o controle caiu: ninguém perde a rodada por isso
    setFim(null);
    setAcabando(false);
    setSalvo(null);
    setPausado(false);
    raf = requestAnimationFrame(frame);
    return () => {
      vivo = false;
      clearTimeout(fimTimer);
      controleRef.current = null;
      setGravando(null);
      clearTimeout(limite3d);
      encerrarRef.current = () => {};
      setEspecial(null);
      setAnuncio(null);
      setCarregando(true);
      cancelAnimationFrame(raf);
      if (!sem3d) renderer.dispose();
      feraTimers.forEach(clearTimeout);
      clearTimeout(anuncioTimer);
      clearTimeout(falaTimer);
      setFala(null);
      clearTimeout(comboTimer);
      setCombo(null);
      clearTimeout(leituraTimer);
      setLeitura(null);
      pararAjustes();
      ro.disconnect();
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('gamepaddisconnected', onSemControle);
      input.dispose();
      sons.stopAll();
    };
    // Uma partida nova a cada revanche ou troca de dupla.
  }, [partida, p1, p2, b1, b2, arena, cpu, modo, etapa, cpuNivel, sem3d, troca && !dupla]);

  const trocarAparelhos = (novo) => {
    if (inputRef.current) inputRef.current.aparelhos = novo;
  };

  return (
    <div className="relative h-dvh overflow-hidden bg-tinta">
      {/* Canvas novo ao cair para o 2D: um canvas não troca de tipo de contexto. */}
      <canvas key={`${sem3d}-${partida}`} ref={canvasRef} className="absolute inset-0 h-full w-full transition-opacity duration-300" style={{ opacity: carregando ? 0 : 1 }} aria-label="Arena da batalha" role="img" />
      {escolhendo ? <EscolhaDoTrio key={escolhendo.rodada} trio={trioRef.current} equipes={equipes} bladers={bladers} wins={escolhendo.wins} alvo={partidaRegras.alvo} rodada={escolhendo.rodada} cpuNivel={p2Maquina ? cpuNivel : null} onPronto={beysEscolhidas} /> : null}
      <div ref={janelaRef} aria-hidden="true" className="pointer-events-none absolute border-2 border-white/80 shadow-[0_0_0_2px_rgba(4,8,24,.75)]" style={{ opacity: 0, width: `${JANELA.largura * 100}%`, height: `${JANELA.altura * 100}%`, right: `${JANELA.direita * 100}%`, top: `${JANELA.topo * 100}%` }}>
        <span className="absolute left-0 top-0 bg-tinta/80 px-2 py-0.5 text-xs font-bold text-white">Beys</span>
      </div>
      <CarregandoCena ativo={carregando && !escolhendo} titulo={cenarioNome || 'Preparando a batalha'} arquivos={5} tipos={tipos} />
      {sem3d
        ? personagens.map((p, i) =>
            feraFase[i] && p.arteFera ? (
              <div key={i} ref={feraRefs[i]} className="fera-camada" aria-hidden="true">
                <div className="fera-3d" data-fase={feraFase[i]} style={{ '--fera-cor': corDaFera(p) }}>
                  <img src={`/art/feras/${p.arteFera}/invocacao.svg`} alt="" />
                </div>
              </div>
            ) : null,
          )
        : null}
      {marca && !especial && !acabando ? <MarcaNaLente key={marca.id} tipo={marca.tipo} aoSumir={() => setMarca(null)} /> : null}
      {carregando || escolhendo || acabando ? null : <PainelDaBatalha personagens={personagens} hud={hud} modo={modo} etapa={etapa} aparelhos={emUso} sozinho={p2Maquina} fixo={fixo} combo={combo} aula={aula} treino={treino && !aula ? { boneco: BONECO[opcoesTreino.boneco].nome, mostrar: opcoesTreino.dados, gravando } : null} />}
      <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
        {anuncio?.golpe ? <NomeDoGolpe key={anuncio.id} golpe={anuncio.golpe} slot={anuncio.slot} menor={anuncio.menor} de={anuncio.slot === null ? 'Fusão de poderes' : personagens[anuncio.slot].bey} /> : null}
        {anuncio?.faixa ? <FaixaDaRodada key={anuncio.id} titulo={anuncio.faixa} sub={anuncio.sub} tom={anuncio.tom} vencedor={anuncio.vencedor} /> : null}
        {anuncio?.contagem === undefined ? null : <Contagem n={anuncio.contagem} personagens={personagens} />}
        {anuncio?.titulo ? <Announcement key={anuncio.id} className="anuncio-da-luta" titulo={anuncio.titulo} sub={anuncio.sub} /> : null}
      </div>
      {fala && !aula && !especial && !anuncio?.golpe && !hud?.duelo && !carregando && !escolhendo && !fim ? <Comentario key={fala.id}>{fala.texto}</Comentario> : null}
      {hud?.phase === 'battle' && !especial ? <Vinil /> : null}
      {leitura ? <AvisoDaJogada key={leitura.id} titulo={leitura.titulo} sub={leitura.sub} tom={leitura.tom} /> : null}
      {especial ? <VideoEspecial key={especial.id} fera={especial.fera} parado={especial.parado} volume={0.9 * efeitos()} onFim={() => encerrarRef.current()} /> : null}
      <div>
        {pausado && !fim ? (
          <Pausa
            onContinuar={() => definirPausa(false)}
            onReiniciar={arcade ? null : novaPartida}
            treino={treino && !aula ? { opcoes: opcoesTreino, temGravacao: gravadoRef.current.length > 0, onMudar: mudarTreino, onGravar: () => { controleRef.current?.gravar(); definirPausa(false); }, onRecomecar: () => { controleRef.current?.recomecar(); definirPausa(false); } } : null}
            onSair={sair}
            sairRotulo={aula ? 'Sair da aula' : arcade ? 'Sair para o arcade' : 'Trocar personagens'}
            personagens={personagens}
            teclado={[0, 1].map((i) => inputRef.current?.devices[i] !== 'controle')}
            fixo={fixo}
            onFixar={setFixo}
            onAparelhos={trocarAparelhos}
          />
        ) : null}
        {aula && aula.i >= LICOES.length ? (
          <AulaFim
            onLutar={() => router.push('/personagens?modo=cpu')}
            onTreinar={() => { aulaRef.current = null; setAula(null); inputRef.current?.soltarAntes(); mudarTreino({ boneco: 'parado', giro: false, dados: true }); definirPausa(false); }}
            onSair={sair}
          />
        ) : null}
        {fim ? (
          <Resultado
            personagens={personagens}
            fim={fim}
            salvo={salvo}
            salvando={salvo === GUARDANDO}
            arcade={arcade}
            onArcade={() => paraArcade(fim.winner)}
            onRevanche={novaPartida}
            onTrocar={sair}
          />
        ) : null}
      </div>
    </div>
  );
}
