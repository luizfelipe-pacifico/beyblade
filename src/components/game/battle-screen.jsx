'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from 'cn';
import beys from '@/content/beys.generated.json';
import { roster, beySprite } from '@/content/roster';
import { regrasDe, resolverArena } from '@/content/cenarios';
import { createMatch, launchView, NEUTRAL_INPUT, stepMatch } from '@/sim/match';
import { uiSounds } from '@/audio/ui-sounds';
import { createCpu } from '@/sim/ai';
import { DT, FERA, FINISHES, PHYSICS, ROUND_SECONDS, ROUNDS_TO_WIN } from '@/sim/constants';
import { colors, feras } from '@/design/tokens';
import './battle.css';
import { InputManager } from '@/input/manager';
import { entregar, guardar } from '@/input/frame';
import { feraDaBey, nomeDoGolpe, videoDaFera } from '@/content/especiais';
import { avisoDaEstrategia } from '@/content/leituras';
import { comandoNaArena } from '@/game/camera-batalha';
import { ArenaRenderer } from '@/render/arena-renderer';
import { Batalha3D } from '@/render/batalha-3d';
import { BATALHA, createSounds } from '@/audio/sounds';
import { tocarMusica } from '@/audio/music';
import { ajustes, aoMudarAjustes, efeitos } from '@/game/ajustes';
import { golpesDe, impedimento } from '@/sim/golpes';
import { vidroQuebrando } from '@/audio/sfx';
import { Button } from '@/components/ui/button';
import { Announcement } from './announcement';
import { FERAS_3D } from '@/content/feras-3d';
import { PODERES, TECNICA_DA_FERA } from '@/content/poderes';
import { FeraField } from './fera-field';
import { seguraMais } from '@/game/carregamento';
import { CarregandoCena, Girando } from './carregando';
import { Contagem } from './contagem';
import { AvisoDaJogada, FaixaDaRodada, NomeDoGolpe, PainelDaBatalha, VideoEspecial } from './battle-hud';
import { Pausa } from './pausa';
import { RoundRow } from './round-row';
import { TitleCard } from './title-card';
import { ControlHint } from './pad-glyph';

const MAX_FRAME = 0.25;
const HUD_INTERVAL = 0.1;
const RESULT_LOCK_MS = 900;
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
    rounds: [...state.rounds],
    beys: state.beys.map((b) => ({
      spin: state.phase === 'launch' ? 1 : Math.max(0, b.spin),
      special: b.special,
      state: b.state,
      engineGear: b.engineGear,
      egUsed: b.egUsed,
      egCd: b.egCd,
      embalo: b.embalo.valor,
      fera: b.effects.find((e) => e.fx === 'fera')?.t ?? 0,
      feraTotal: FERA.seconds,
      superUsado: b.superUsed,
      escudo: b.shield,
      escudoQuebrado: b.shieldBroken,
      folego: b.folego,
      cansada: b.cansada,
      exposta: b.exposta > 0,
      tecnica: b.comando?.ativo ?? false,
      fila: b.comando?.fila.map((x) => x.d) ?? [],
      motivos: golpesDe(state, b).map((g) => impedimento(b, g)),
    })),
    lancamento: launchView(state),
    restante: state.phase === 'battle' ? Math.max(0, Math.ceil(ROUND_SECONDS - state.phaseTicks * DT)) : state.phase === 'launch' ? ROUND_SECONDS : null,
  };
}

// Personagem do roster com a bey escolhida (b1/b2 = id em beys.generated.json). Só vale bey do próprio
// personagem; qualquer outra coisa cai na bey padrão dele.
function comBey(personagem, beyId) {
  const escolhida = beyId && beys[beyId]?.dono === personagem.slug ? beys[beyId] : null;
  const def = escolhida ?? beys[personagem.beySlug];
  const beySlug = def.id ?? personagem.beySlug;
  const feraSlug = feraDaBey(beySlug);
  return { ...personagem, beySlug, bey: def.nome, tipo: def.tipo, especial: def.especial, feraSlug, arteFera: feraSlug ?? personagem.arteFera, sprite: def.sprite ?? beySprite(personagem.beySlug) };
}

// modo (D-035): versus | cpu | arcade | treino. Fora do versus o P2 é da máquina (a IA ainda não
// existe: fica neutro); cpuNivel fica guardado no estado para ela.
export function BattleScreen({ p1, p2, b1, b2, arena, cpu = false, modo = 'versus', etapa = 0, cpuNivel = 1 }) {
  const router = useRouter();
  const treino = modo === 'treino';
  const arcade = modo === 'arcade';
  const p2Maquina = cpu || modo !== 'versus';
  const sair = () => router.push(arcade ? `/arcade?etapa=${etapa}` : '/personagens');
  const paraArcade = (winner) => router.push(`/arcade?etapa=${etapa}&resultado=${winner === 1 ? 'vitoria' : 'derrota'}`);
  const personagens = [
    comBey(roster.find((r) => r.slug === p1) ?? roster[0], b1),
    comBey(roster.find((r) => r.slug === p2) ?? roster[1], b2),
  ];
  const tipos = personagens.map((p) => p.tipo);
  const canvasRef = useRef(null);
  const [partida, setPartida] = useState(0);
  const [hud, setHud] = useState(null);
  const [anuncio, setAnuncio] = useState(null);
  const [pausado, setPausado] = useState(false);
  const [fim, setFim] = useState(null);
  const [salvo, setSalvo] = useState(null);
  const [feraFase, setFeraFase] = useState([null, null]);
  const [sem3d, setSem3d] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [cenarioNome, setCenarioNome] = useState('');
  const [combo, setCombo] = useState(null);
  const [leitura, setLeitura] = useState(null); // aviso curto da jogada (D-142)
  const [fixo, setFixo] = useState(null); // golpe deixado à vista pela lista de golpes
  const [especial, setEspecial] = useState(null); // vídeo do ataque especial na tela
  const encerrarRef = useRef(() => {});
  const [aparelhos, setAparelhos] = useState(['auto', 'auto']);
  const inputRef = useRef(null);
  const feraRefs = [useRef(null), useRef(null)];
  const faseDa = (slot, fase) => setFeraFase((f) => f.map((x, i) => (i === slot ? fase : x)));
  // O loop e os botões da pausa leem o mesmo valor: o estado do React sozinho não chega ao loop.
  const pausaRef = useRef(false);
  const definirPausa = (v) => {
    pausaRef.current = v;
    setPausado(v);
  };

  useEffect(() => {
    const defs = personagens.map((p) => beys[p.beySlug]);
    // Cenário sorteado a cada partida quando a seleção manda "aleatoria" (D-039).
    const cen = resolverArena(arena);
    setCenarioNome(cen?.nome ?? '');
    const state = createMatch({ beys: defs, seed: Date.now() >>> 0, treino, regras: regrasDe(cen) });
    state.cpuNivel = cpuNivel;
    // CPU no P2 (D-051); no treino o P2 é um boneco parado.
    const cpuP2 = p2Maquina && !treino ? createCpu({ slot: 1, nivel: cpuNivel, seed: state.rng }) : null;
    // Só no desenvolvimento: deixa os scripts de verificação (Electron) mexerem no estado.
    if (process.env.NODE_ENV === 'development') window.__batalha = state;
    const reduzMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let vivo = true;
    let renderer = null;
    let pronto = sem3d;
    let limite3d = 0;
    if (!sem3d) {
      const cair = (erro) => { if (vivo) { console.warn('[3D] batalha no desenho 2D', erro); setSem3d(true); } };
      try {
        renderer = new Batalha3D(canvasRef.current, { personagens: personagens.map((p) => ({ slug: p.slug, bey: p.beySlug, sprite: p.sprite })), perseguir: p2Maquina, movimentoReduzido: reduzMovimento });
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
      renderer = new ArenaRenderer(canvasRef.current, personagens.map((p) => p.sprite), personagens.map(corDaFera), cen);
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
      setAnuncio({ golpe: nome, slot, id: performance.now() });
      anuncioTimer = setTimeout(() => setAnuncio(null), 1500);
      sons.play(`especial${slot}`);
      input.rumble(slot, 1, 1, 500);
    };
    // Deixa os dois vídeos prontos antes de precisar deles.
    for (const p of personagens) if (p.feraSlug) fetch(videoDaFera(p.feraSlug)).catch(() => {});
    let lentoAte = 0;
    let congelaAte = 0;
    let guardados = [null, null]; // apertos à espera do próximo tick da simulação
    const ritmo = (now) => (now < congelaAte ? 0.04 : now < lentoAte ? SLOW_RATE : 1);
    const feraTimers = [0, 0];
    const input = new InputManager({ sozinho: p2Maquina });
    inputRef.current = input;
    setAparelhos(input.aparelhos);
    const sons = createSounds({
      ...BATALHA,
      ...Object.fromEntries(personagens.map((p, i) => [`especial${i}`, p.arteFera ? `/audio/feras/${p.arteFera}/ataque.wav` : BATALHA.choqueForte])),
      ...Object.fromEntries(personagens.map((p, i) => [`invocacao${i}`, p.arteFera ? `/audio/feras/${p.arteFera}/invocacao.wav` : BATALHA.lancamento])),
    });
    if (renderer) renderer.aoEstourar = () => sons.play('choqueLeve', 0.5); // a bey da fera passa do som (D-147)
    tocarMusica('batalha');
    const inicio = performance.now();
    let prev = state.beys.map((b) => ({ x: b.x, y: b.y, angle: b.angle }));
    let acc = 0;
    let last = performance.now();
    let hudTimer = HUD_INTERVAL;
    let raf = 0;
    pausaRef.current = false;
    let fimEm = 0;
    let anuncioTimer = 0;
    let comboTimer = 0;
    let leituraTimer = 0;
    let lembreteAte = 0;

    const mostrar = (titulo, sub, ms = 1200) => {
      clearTimeout(anuncioTimer);
      setAnuncio({ titulo, sub, id: performance.now() });
      anuncioTimer = setTimeout(() => setAnuncio(null), ms);
    };
    const contar = (contagem, ms) => {
      clearTimeout(anuncioTimer);
      setAnuncio({ contagem });
      anuncioTimer = setTimeout(() => setAnuncio(null), ms);
    };
    const vibrar = (forca, ms) => [0, 1].forEach((slot) => input.rumble(slot, forca, forca * 0.6, ms));

    function onEvent(e) {
      const nome = (w) => personagens[w - 1].nome;
      // Leitura, punição, fôlego e golpe manjado (D-142): plano de câmera, ritmo e aviso.
      const plano = renderer.evento?.(e, state);
      if (plano && !reduzMovimento) {
        lentoAte = Math.max(lentoAte, performance.now() + (plano.congela ?? 0) + (plano.lento ?? 0));
        congelaAte = Math.max(congelaAte, performance.now() + (plano.congela ?? 0));
      }
      const aviso = avisoDaEstrategia(e, { nomes: personagens.map((p) => p.nome), humano: (i) => i === 0 || !p2Maquina, sozinho: p2Maquina });
      // Fora do meio da tela, para não cobrir a jogada; os lembretes não se repetem a cada golpe.
      const lembrete = e.type === 'manjado' || e.type === 'cansou';
      if (aviso && !(lembrete && performance.now() < lembreteAte)) {
        if (lembrete) lembreteAte = performance.now() + 12000;
        clearTimeout(leituraTimer);
        setLeitura({ ...aviso, tom: lembrete ? 'lembrete' : 'jogada', id: performance.now() });
        leituraTimer = setTimeout(() => setLeitura(null), aviso.ms + (aviso.sub ? 700 : 0));
      }
      if (e.type === 'leitura' || e.type === 'punicao') {
        sons.play(e.type === 'punicao' ? 'choqueForte' : 'choqueLeve', 1);
        input.rumble(e.alvo, 1, 0.8, e.type === 'punicao' ? 320 : 160);
      }
      switch (e.type) {
        case 'roundStart':
          // Rodada nova: as beys são recriadas sem a fera.
          feraTimers.forEach(clearTimeout);
          setFeraFase([null, null]);
          renderer.iniciarRodada?.();
          avisado.fill(false);
          renderer.placar?.({ wins: state.wins });
          // 1 a 1 no placar: entra a versão mais tensa do tema de batalha.
          tocarMusica(state.wins[0] === 1 && state.wins[1] === 1 ? 'decisiva' : 'batalha');
          break;
        case 'countdown':
          if (e.n === 3) sons.play('contagem', 0.8);
          contar(e.n, 1100); // passa de 1 s: as faixas dos olhos não saem entre os números
          break;
        case 'launchAngle':
          uiSounds.move();
          break;
        case 'launchReady':
          uiSounds.confirm();
          input.rumble(e.slot, 0.3, 0.2, 60);
          break;
        case 'launchUndo':
          uiSounds.back();
          break;
        case 'go':
          sons.play('lancamento');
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
          if (e.perfeita) sons.play('lancamento', 0.5);
          break;
        case 'shieldBreak':
          renderer.quebrarEscudo(e.slot);
          vidroQuebrando();
          input.rumble(e.slot, 0.9, 0.5, 220);
          // O aviso entra depois dos cacos, para não cobrir o vidro quebrando.
          setTimeout(() => mostrar('Escudo quebrou!', `${personagens[e.slot].nome} fica sem defesa até recarregar`, 1100), 450);
          break;
        case 'critical':
          renderer.spawnSparks(e.x, e.y, 1, 0, 1400);
          renderer.flash(e.slot);
          sons.play('choqueForte', 1);
          vibrar(1, 320);
          renderer.tomar?.('critico', { slot: e.slot, x: e.x, y: e.y });
          if (!reduzMovimento) lentoAte = performance.now() + 450;
          mostrar('Crítico!', `${personagens[e.slot].nome} acertou em cheio`, 1200);
          break;
        case 'jump':
        case 'dodge':
          input.rumble(e.slot, 0.15, 0.35, 60);
          break;
        case 'engineGear':
          sons.play('lancamento', 0.7);
          input.rumble(e.slot, 0.7, 0.7, 250);
          mostrar('Engine Gear!', `${personagens[e.slot].bey} recupera giro`, 1100);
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
          renderer.feraBate?.(state, forca, e.x, e.y);
          state.beys.forEach((b, i) => { if (b.guard) renderer.bateuNoEscudo?.(i, i ? -e.nx : e.nx, i ? -e.ny : e.ny); });
          sons.play(e.impact > PHYSICS.strongImpact ? 'choqueForte' : 'choqueLeve', 0.4 + 0.6 * forca);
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
          sons.play(`invocacao${e.slot}`);
          input.rumble(e.slot, 0.8, 0.8, 300);
          renderer.invocar(e.slot);
          renderer.tomar?.('fera', { slot: e.slot });
          if (!reduzMovimento) lentoAte = performance.now() + SLOW_MS;
          clearTimeout(feraTimers[e.slot]);
          faseDa(e.slot, 'sai');
          feraTimers[e.slot] = setTimeout(() => faseDa(e.slot, 'ativa'), FERA_SAI_MS);
          mostrar(`${FERAS_3D[personagens[e.slot].feraSlug]?.nome ?? 'Fera bit'}!`, PODERES[personagens[e.slot].feraSlug] ? `${PODERES[personagens[e.slot].feraSlug].nome}: ${PODERES[personagens[e.slot].feraSlug].faz}` : `${Math.round((FERA.boost - 1) * 100)}% mais força, por ${e.segundos} s`, 2600);
          break;
        case 'embalo':
          if (e.valor >= 1 && !avisado[e.slot] && !(e.slot === 1 && p2Maquina)) {
            avisado[e.slot] = true;
            mostrar('Embalo cheio!', e.traco === 'volta' ? 'Mergulhe no oponente antes de sair pela borda' : 'A próxima pancada bate mais forte', 1300);
          }
          break;
        case 'special':
          cena = { slot: e.slot, nome: nomeDoGolpe(e.nome), desde: performance.now() };
          clearTimeout(anuncioTimer);
          setAnuncio(null);
          setEspecial({ fera: personagens[e.slot].feraSlug, parado: reduzMovimento, id: performance.now() });
          break;
        case 'golpe': // segundo golpe ou técnica do tipo: sai na hora, sem vídeo (D-143)
          clearTimeout(anuncioTimer);
          setAnuncio({ golpe: e.nome, slot: e.slot, menor: true, id: performance.now() });
          anuncioTimer = setTimeout(() => setAnuncio(null), 900);
          sons.play('lancamento', 0.7);
          input.rumble(e.slot, 0.6, 0.6, 180);
          break;
        case 'golpeNegado':
        case 'golpeErrado':
          if (e.slot === 1 && p2Maquina) break;
          uiSounds.back();
          break;
        case 'golpePasso':
          if (e.forma === 'garras') renderer.cortar?.(e.slot);
          sons.play('choqueLeve', 0.35);
          break;
        case 'golpeAcerta':
          renderer.spawnSparks(e.x, e.y, 1, 0, 500 + 900 * e.forca);
          sons.play(e.forca > 0.6 ? 'choqueForte' : 'choqueLeve', 0.5 + 0.5 * e.forca);
          input.rumble(e.alvo, 0.5 + 0.5 * e.forca, 0.6, 90 + 160 * e.forca);
          if (e.forca > 0.9 && !reduzMovimento) congelaAte = performance.now() + 90;
          break;
        case 'poderSolta': // o poder da fera em campo (D-148)
        case 'poderAcerta':
          renderer.poder?.(e.slot, e.x, e.y, e.type === 'poderAcerta');
          if (e.type === 'poderSolta') break;
          sons.play('choqueLeve', 0.5);
          input.rumble(e.alvo, 0.5, 0.3, 90);
          break;
        case 'costas': // pegou quem corria inclinado (D-151)
          renderer.golpe?.('upper', e.alvo, 0.5 + 0.5 * e.forca);
          sons.play('choqueForte', 0.9);
          input.rumble(e.alvo, 1, 0.7, 260);
          if (e.forca > 0.3) mostrar('Pelas costas!', `${personagens[e.alvo].bey} corria inclinada e tropeçou`, 900);
          break;
        case 'montou':
          mostrar('Montou!', `Em cima de ${personagens[e.alvo].bey}, uma tira o giro da outra`, 1000);
          sons.play('choqueForte', 0.6);
          break;
        case 'raspa':
          renderer.spawnSparks(e.x, e.y, 1, 0, 420);
          sons.play('choqueLeve', 0.3);
          input.rumble(e.alvo, 0.4, 0.5, 90);
          break;
        case 'derrubou':
          renderer.spawnSparks(e.x, e.y, 1, 0, 900);
          sons.play('choqueForte', 0.8);
          input.rumble(e.alvo, 0.8, 0.5, 200);
          break;
        case 'disputaComeca': // sem aviso na tela, de propósito: quem está atento percebe (D-154)
          sons.play('choqueForte', 1);
          vibrar(0.7, 300);
          break;
        case 'disputaToque':
          sons.play('choqueLeve', 0.35);
          input.rumble(e.slot, 0.3, 0.5, 50);
          break;
        case 'disputaFim':
          renderer.spawnSparks(e.x, e.y, 1, 0, 1500);
          sons.play('choqueForte', 1);
          if (e.slot === null) break;
          if (!reduzMovimento) lentoAte = performance.now() + 500;
          renderer.tomar?.('critico', { slot: e.slot, x: e.x, y: e.y });
          input.rumble(1 - e.slot, 1, 1, 450);
          mostrar('Venceu na força!', `${personagens[e.slot].nome} jogou ${personagens[1 - e.slot].bey} longe`, 1300);
          break;
        case 'tecnicaFera': // o acelerador com a fera em campo (D-156)
          renderer.poder?.(e.slot, e.x, e.y, true);
          sons.play(`especial${e.slot}`, 0.6);
          input.rumble(e.slot, 0.8, 0.8, 300);
          clearTimeout(anuncioTimer);
          setAnuncio({ golpe: TECNICA_DA_FERA[personagens[e.slot].feraSlug].nome, slot: e.slot, menor: true, id: performance.now() }); // pequeno: quem voa precisa ver a mira
          anuncioTimer = setTimeout(() => setAnuncio(null), 900);
          break;
        case 'tecnicaAcerta':
          renderer.poder?.(e.slot, e.x, e.y, true);
          renderer.golpe?.('upper', e.alvo, e.forca);
          sons.play('choqueForte', 1);
          input.rumble(e.alvo, 1, 1, 350);
          if (!reduzMovimento) congelaAte = performance.now() + 80;
          break;
        case 'quedaDeFogo':
          renderer.spawnSparks(e.x, e.y, 1, 0, 1600);
          renderer.poder?.(e.slot, e.x, e.y, true);
          sons.play('choqueForte', 1);
          vibrar(e.acertou ? 1 : 0.5, 300);
          if (e.acertou && !reduzMovimento) lentoAte = performance.now() + 450;
          break;
        case 'turbo': // acelerador no máximo (D-149)
          sons.play('lancamento', 0.35);
          input.rumble(e.slot, 0.2, 0.5, 120);
          break;
        case 'combo':
          clearTimeout(comboTimer);
          setCombo({ slot: e.slot, n: e.n, id: performance.now() });
          comboTimer = setTimeout(() => setCombo(null), 1300);
          break;
        case 'feraEnd':
          sons.play('contagem', 0.35);
          clearTimeout(feraTimers[e.slot]);
          faseDa(e.slot, 'volta');
          feraTimers[e.slot] = setTimeout(() => faseDa(e.slot, null), FERA_VOLTA_MS);
          break;
        case 'ringout':
          sons.play('ringOut');
          break;
        case 'finish':
          if (e.finish === 'spin') sons.play('parada');
          if (e.winner) input.rumble(e.winner === 1 ? 1 : 0, 1, 1, 450);
          renderer.acabou?.(e.winner);
          clearTimeout(anuncioTimer);
          clearTimeout(leituraTimer);
          setLeitura(null);
          setAnuncio(null);
          // A faixa espera a queda: primeiro se vê a bey que perdeu parar ou voar para fora.
          anuncioTimer = setTimeout(() => {
            setAnuncio({
              faixa: !e.winner ? 'Empate' : p2Maquina ? (e.winner === 1 ? 'Rodada vencida!' : 'Rodada perdida') : `${nome(e.winner)} vence!`,
              tom: !e.winner ? 'empate' : p2Maquina && e.winner === 2 ? 'perdeu' : 'venceu',
              sub: FINISHES[e.finish],
              vencedor: e.winner ? personagens[e.winner - 1] : null,
              id: performance.now(),
            });
            anuncioTimer = setTimeout(() => setAnuncio(null), 2000);
          }, reduzMovimento || sem3d ? 0 : 1000);
          break;
        case 'matchEnd':
          fimEm = performance.now();
          setFim({ winner: e.winner, wins: e.wins, rounds: [...state.rounds] });
          salvar(state, performance.now() - inicio);
          break;
        default:
          break;
      }
    }

    async function salvar(s, durationMs) {
      const body = {
        p1: { name: personagens[0].nome, bey: personagens[0].beySlug.split('@')[0], score: s.wins[0] },
        p2: { name: personagens[1].nome, bey: personagens[1].beySlug.split('@')[0], score: s.wins[1] },
        winner: s.winner,
        targetPoints: ROUNDS_TO_WIN,
        durationMs: Math.round(durationMs),
        rounds: s.rounds.map((r) => ({ winner: r.winner, finish: r.finish, points: r.winner ? 1 : 0 })),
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
      const any = (acao) => frames.some((f) => f.pressed[acao]);

      if (cena) {
        // O vídeo do ataque especial passa inteiro: nenhum botão o encerra (D-147).
      } else if (state.phase === 'matchOver') {
        if (now - fimEm > RESULT_LOCK_MS) {
          // Arcade: o resultado volta para a escada, que decide a próxima luta.
          if (arcade) {
            if (any('confirm')) paraArcade(state.winner);
          } else if (any('confirm')) setPartida((n) => n + 1);
          else if (any('back')) router.push('/personagens');
        }
      } else if (pausaRef.current) {
        // A pausa lê o controle e o teclado sozinha (pausa.jsx); aqui só se esvazia o que foi apertado nela.
      } else if (any('pause')) {
        definirPausa(true);
      }

      const parar = () => pausaRef.current || cena !== null || !pronto;
      if (parar()) guardados = [null, null];
      else {
        guardados = frames.map((f, i) => guardar(guardados[i], f));
        acc += dtReal * ritmo(now);
        let primeiro = true;
        while (acc >= DT && !cena) {
          prev = state.beys.map((b) => ({ x: b.x, y: b.y, angle: b.angle }));
          // As bordas (pressed) do controle valem só no primeiro tick do frame; a CPU pensa a cada tick e
          // as bordas dela são sempre dela (tirá-las perdia o aperto do lançamento da CPU).
          const olhando = state.phase === 'battle' ? (renderer.cam?.azimute ?? 0) : 0;
          const humanos = noMenu ? [NEUTRAL_INPUT, NEUTRAL_INPUT] : guardados.map((g) => { const f = entregar(g, primeiro); return { ...f, move: comandoNaArena(f.move, olhando) }; });
          const comandos = p2Maquina ? [humanos[0], cpuP2 ? cpuP2.pensar(state) : NEUTRAL_INPUT] : humanos;
          stepMatch(state, comandos);
          primeiro = false;
          guardados = guardados.map((g) => g && { ...g, tocados: {} });
          acc -= DT;
          for (const e of state.events) onEvent(e);
        }
      }
      const parado = parar();
      renderer.draw({ beys: prev }, state, parado ? 1 : acc / DT, parado ? 0 : dtReal * ritmo(now), dtReal);
      // A camada da fera segue a bey: transform direto no elemento, sem passar pelo React.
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
    const onBlur = () => ['launch', 'battle', 'finishing'].includes(state.phase) && definirPausa(true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('gamepaddisconnected', onBlur); // o controle caiu: ninguém perde a rodada por isso
    setFim(null);
    setSalvo(null);
    setPausado(false);
    raf = requestAnimationFrame(frame);
    return () => {
      vivo = false;
      clearTimeout(limite3d);
      encerrarRef.current = () => {};
      setEspecial(null);
      setAnuncio(null);
      setCarregando(true);
      cancelAnimationFrame(raf);
      if (!sem3d) renderer.dispose();
      feraTimers.forEach(clearTimeout);
      clearTimeout(anuncioTimer);
      clearTimeout(comboTimer);
      setCombo(null);
      clearTimeout(leituraTimer);
      setLeitura(null);
      pararAjustes();
      ro.disconnect();
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('gamepaddisconnected', onBlur);
      input.dispose();
      sons.stopAll();
    };
    // Uma partida nova a cada revanche ou troca de dupla.
  }, [partida, p1, p2, b1, b2, arena, cpu, modo, etapa, cpuNivel, sem3d]);

  const trocarAparelhos = (novo) => {
    setAparelhos(novo);
    if (inputRef.current) inputRef.current.aparelhos = novo;
  };

  return (
    <div className="relative h-dvh overflow-hidden bg-tinta">
      {/* Canvas novo ao cair para o 2D: um canvas não troca de tipo de contexto. */}
      <canvas key={`${sem3d}-${partida}`} ref={canvasRef} className="absolute inset-0 h-full w-full transition-opacity duration-300" style={{ opacity: carregando ? 0 : 1 }} aria-label="Arena da batalha" role="img" />
      <CarregandoCena ativo={carregando} titulo={cenarioNome || 'Preparando a batalha'} arquivos={5} tipos={tipos} />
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
      {carregando ? null : <PainelDaBatalha personagens={personagens} hud={hud} modo={modo} etapa={etapa} aparelhos={aparelhos} sozinho={p2Maquina} fixo={fixo} combo={combo} />}
      <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
        {anuncio?.golpe ? <NomeDoGolpe key={anuncio.id} golpe={anuncio.golpe} slot={anuncio.slot} menor={anuncio.menor} de={personagens[anuncio.slot].bey} /> : null}
        {anuncio?.faixa ? <FaixaDaRodada key={anuncio.id} titulo={anuncio.faixa} sub={anuncio.sub} tom={anuncio.tom} vencedor={anuncio.vencedor} /> : null}
        {anuncio?.contagem === undefined ? null : <Contagem n={anuncio.contagem} personagens={personagens} />}
        {anuncio?.titulo ? <Announcement key={anuncio.id} titulo={anuncio.titulo} sub={anuncio.sub} /> : null}
      </div>
      {leitura ? <AvisoDaJogada key={leitura.id} titulo={leitura.titulo} sub={leitura.sub} tom={leitura.tom} /> : null}
      {especial ? <VideoEspecial key={especial.id} fera={especial.fera} parado={especial.parado} volume={0.9 * efeitos()} onFim={() => encerrarRef.current()} /> : null}
      <div>
        {pausado && !fim ? (
          <Pausa
            onContinuar={() => definirPausa(false)}
            onReiniciar={arcade ? null : () => setPartida((n) => n + 1)}
            onSair={sair}
            sairRotulo={arcade ? 'Sair para o arcade' : 'Trocar personagens'}
            personagens={personagens}
            teclado={[0, 1].map((i) => inputRef.current?.devices[i] !== 'controle')}
            fixo={fixo}
            onFixar={setFixo}
            onAparelhos={trocarAparelhos}
          />
        ) : null}
        {fim ? (
          <Resultado
            personagens={personagens}
            fim={fim}
            salvo={salvo}
            arcade={arcade}
            onArcade={() => paraArcade(fim.winner)}
            onRevanche={() => setPartida((n) => n + 1)}
            onTrocar={() => router.push('/personagens')}
          />
        ) : null}
      </div>
    </div>
  );
}

function Resultado({ personagens, fim, salvo, arcade, onArcade, onRevanche, onTrocar }) {
  const vencedor = personagens[fim.winner - 1];
  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-tinta/85">
      <FeraField fera={vencedor.fera ?? undefined} className="varredura grid w-[min(44rem,92vw)] gap-6 p-10">
        <span className={cn('w-fit px-2 py-0.5 text-lg font-extrabold text-tinta', fim.winner === 1 ? 'bg-p1' : 'bg-p2')}>P{fim.winner}</span>
        <TitleCard nome={`${vencedor.nome} vence!`} sub={`${vencedor.bey} · ${fim.wins[0]} × ${fim.wins[1]}`} size="lg" as="h2" />
        <div className="grid gap-4 bg-tinta p-5 text-papel">
          <RoundRow rounds={fim.rounds} encerrada feraP1={personagens[0].fera ?? undefined} feraP2={personagens[1].fera ?? undefined} />
          {arcade ? (
            <>
              <Button size="lg" onClick={onArcade} autoFocus className="w-fit">
                Continuar
              </Button>
              <ControlHint pad="cross" tecla="F / K">
                Continuar
              </ControlHint>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-4">
                <Button size="lg" onClick={onRevanche} autoFocus>
                  Revanche
                </Button>
                <Button size="lg" variant="secondary" onClick={onTrocar}>
                  Trocar personagens
                </Button>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <ControlHint pad="cross" tecla="F / K">
                  Revanche
                </ControlHint>
                <ControlHint pad="circle" tecla="G / L">
                  Trocar personagens
                </ControlHint>
              </div>
            </>
          )}
          {salvo === GUARDANDO ? <Girando>{salvo}</Girando> : salvo ? <p className="text-sm text-texto-2">{salvo}</p> : null}
        </div>
      </FeraField>
    </div>
  );
}
