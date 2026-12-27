// Estratégia da batalha (D-142, docs/jogo/ESTRATEGIA.md). O que decide a rodada é ler o outro jogador, não o atributo:
// cada ação vence uma e perde de outra, custa fôlego, e repetir a mesma perde força. Quem erra a leitura fica
// exposto por um instante, e é nesse instante que a pancada tira giro de verdade.
//
//   investida rápida  interrompe quem carrega          perde do aparo
//   investida cheia   quebra o escudo, maior pancada   perde da esquiva, do aparo e da rápida
//   pisão (pulo)      quebra a guarda                  perde da esquiva
//   guarda na hora    apara a investida                perde do pisão
//   esquiva na hora   deixa a cheia e o pisão no vazio não rende contra a rápida
import { anotar, marcarMomento, peloHabito } from './habitos.js';
import { respiroDaFase } from './virada.js';
import { ARENA_RADIUS, DT, ESTRATEGIA as E, PHYSICS as P, TURBO } from './constants.js';

export const estrategiaNova = () => ({ folego: 1, cansada: false, exposta: 0, pressa: 0, bote: null, acoes: [], guardaHa: Infinity, semGuarda: Infinity });

const limitar = (v) => Math.min(1, Math.max(0, v));
const outra = (state, b) => state.beys[1 - b.slot];

// Sem fôlego a ação ainda sai, mas fraca: devolve false. Fica cansada até recuperar um pouco.
export function gastarFolego(state, b, custo) {
  const tinha = !b.cansada && b.folego >= custo;
  b.folego = limitar(b.folego - custo);
  if (!tinha && !b.cansada) {
    b.cansada = true;
    state.events.push({ type: 'cansou', slot: b.slot });
  }
  return tinha;
}

// Golpe manjado: quanto vale a ação agora, pelas últimas que a bey fez.
export function frescor(b, tipo) {
  const iguais = b.acoes.filter((a) => a.tipo === tipo).length;
  return Math.max(E.manjadoMinimo, 1 - iguais * (b.tipo === 'balance' ? E.manjadoEquilibrio : E.manjado));
}
// Quem largou o controle não lê jogada nenhuma (D-208). `parada`: segundos sem comando.
export const semLeitor = (b) => (b.parada ?? 0) > E.semLeitor.apos;
export function registrarAcao(state, b, tipo) {
  const forca = semLeitor(outra(state, b)) ? 1 : frescor(b, tipo);
  anotar(state, b, tipo);
  b.acoes = [...b.acoes, { tipo, t: E.memoria }].slice(-E.fila);
  if (forca <= E.avisaManjado) state.events.push({ type: 'manjado', slot: b.slot, acao: tipo, forca });
  return forca;
}

export function abrirGuarda(state, b, segundos) {
  if (b.state !== 'active') return;
  b.exposta = Math.max(b.exposta, segundos * (E.firmeza[b.tipo] ?? 1));
  Object.assign(b, { attackCharge: 0, perfectWindow: 0, guard: false, guardCharge: 0, bote: null });
}

// Quem acertou a leitura ganha a abertura do outro, fôlego e barra da fera.
function ler(state, quem, alvo, tipo, segundos) {
  alvo.pressa = alvo.turbo ?? 0; // vinha acelerando: a punição dói mais (D-149)
  const pesa = peloHabito(state, quem, alvo);
  const habito = pesa > 1 ? state.events.at(-1).type : null;
  abrirGuarda(state, alvo, segundos * pesa);
  marcarMomento(state, alvo, 'apanhou');
  marcarMomento(state, quem, 'acertou');
  quem.folego = limitar(quem.folego + E.premioFolego);
  quem.special = limitar(quem.special + E.premioFera);
  state.events.push({ type: 'leitura', tipo, habito, slot: quem.slot, alvo: alvo.slot, x: (quem.x + alvo.x) / 2, y: (quem.y + alvo.y) / 2 });
}

// A investida saiu. Devolve a força dela (0 a 1), já com fôlego e golpe manjado.
export function armarInvestida(state, b, carga) {
  const tipo = carga >= E.cargaCheia ? 'cheia' : 'rapida';
  const inteira = gastarFolego(state, b, tipo === 'cheia' ? E.custo.cheia : E.custo.rapida);
  const forca = registrarAcao(state, b, tipo) * (inteira ? 1 : E.fraca);
  b.bote = { tipo, t: E.boteDura, forca };
  return forca;
}

// Pulo na direção da outra bey, ou com a outra de guarda: vira pisão e mira onde ela vai estar.
export function armarPisao(state, b, move) {
  const o = outra(state, b);
  const inteira = gastarFolego(state, b, E.custo.pulo);
  const [dx, dy] = [o.x - b.x, o.y - b.y];
  const d = Math.hypot(dx, dy) || 1;
  const quer = (move.x * dx + move.y * dy) / d;
  if (!inteira || o.state !== 'active' || d > E.pisaoAlcance * ARENA_RADIUS || !(quer > 0.4 || (o.guard && quer > -0.3))) return false;
  b.vx = dx / P.jumpTime + o.vx;
  b.vy = dy / P.jumpTime + o.vy;
  const v = Math.hypot(b.vx, b.vy);
  const teto = P.maxSpeed * 1.2;
  if (v > teto) { b.vx *= teto / v; b.vy *= teto / v; }
  b.bote = { tipo: 'pisao', t: P.jumpTime + 0.05, forca: registrarAcao(state, b, 'pisao') };
  return true;
}

// Caiu em cima. Devolve a força do pisão (0 se a outra escapou) e o giro extra da punição.
export function resolverPisao(state, b, o) {
  const forca = b.bote?.tipo === 'pisao' ? b.bote.forca : 1;
  b.bote = null;
  if (o.invuln > 0) { registrarAcao(state, o, 'esquiva'); ler(state, o, b, 'esquiva', E.abre.esquiva); return { forca: 0, extra: 0 }; }
  if (o.guard) {
    o.shield = 0;
    ler(state, b, o, 'pisao', E.abre.pisao);
    return { forca, extra: 0 };
  }
  return { forca, extra: punir(state, b, o, forca) };
}

function punir(state, quem, alvo, forca) {
  if (alvo.exposta <= 0) return 0;
  alvo.exposta = 0;
  const pressa = 1 + TURBO.contra * alvo.pressa;
  alvo.pressa = 0;
  quem.special = limitar(quem.special + E.premioFera);
  state.events.push({ type: 'punicao', slot: quem.slot, alvo: alvo.slot, forca, x: alvo.x, y: alvo.y });
  // O atributo pesa pouco aqui, de propósito: quem leu certo com a bey mais fraca também tira muito giro.
  // No redemoinho da Draciel o contra-ataque dói mais (D-148).
  return (alvo.sofre?.contra ?? 1) * pressa * E.punicao * forca * (E.contragolpe[quem.tipo] ?? 1) * (0.9 + 0.2 * quem.atk) * (1.05 - 0.1 * alvo.def);
}

// Choque com a investida de `quem` no ar. dano: multiplica o giro que o alvo perde; extra: giro da punição;
// volta: multiplica o que quem bateu perde (o acerto limpo dói menos nele); aparou: o escudo não gasta.
const NADA = Object.freeze({ dano: 1, extra: 0, volta: 1, aparou: false });
export function resolverChoque(state, quem, alvo, impacto) {
  const g = quem.bote;
  if (!g || g.tipo === 'pisao' || impacto < P.hitEventImpact || alvo.state !== 'active') return NADA;
  if (alvo.bote && alvo.bote.tipo !== 'pisao') { // as duas investiram: ninguém leu ninguém
    state.events.push({ type: 'disputa', x: (quem.x + alvo.x) / 2, y: (quem.y + alvo.y) / 2 });
    alvo.bote = null;
    quem.bote = null;
    return NADA;
  }
  quem.bote = null;
  if (alvo.invuln > 0) {
    if (g.tipo === 'cheia') { registrarAcao(state, alvo, 'esquiva'); ler(state, alvo, quem, 'esquiva', E.abre.esquiva); }
    return { ...NADA, dano: 0 };
  }
  if (alvo.guard) {
    const janela = (alvo.tipo === 'defense' ? E.aparoDefesa : E.aparo) * frescor(alvo, 'aparo');
    if (alvo.cansada || alvo.guardaHa > janela) return NADA;
    registrarAcao(state, alvo, 'aparo');
    ler(state, alvo, quem, 'aparo', E.abre.aparo);
    return { ...NADA, dano: 0, aparou: true };
  }
  if (alvo.exposta > 0) return { ...NADA, dano: g.forca, extra: punir(state, quem, alvo, g.forca), volta: E.voltaLimpo };
  if (g.tipo === 'rapida' && alvo.attackCharge > E.interrompe) ler(state, quem, alvo, 'interrupcao', E.abre.interrupcao);
  marcarMomento(state, alvo, 'apanhou');
  marcarMomento(state, quem, 'acertou');
  // Ninguém respondeu: acerto limpo. Vale pouco, mas ficar só girando perde para quem ataca variando.
  return { ...NADA, dano: g.forca, extra: E.acertoLimpo * g.forca * (g.tipo === 'cheia' ? 1 : 0.6), volta: E.voltaLimpo };
}

// Chamado quando a guarda é decidida: a janela do aparo só abre para quem estava com ela abaixada.
export function erguerGuarda(b) {
  if (b.guard) {
    if (b.semGuarda > 0) b.guardaHa = b.semGuarda >= E.aparoDescanso ? 0 : Infinity;
    else b.guardaHa += DT;
    b.semGuarda = 0;
  } else b.semGuarda += DT;
}

// Um minuto na rodada de 5; em rodada curta, o último quarto (D-162).
const comecoDaReta = ({ partida: { segundos } }) => segundos - Math.min(E.reta, segundos / 4);
export const naReta = (state) => !state.treino && state.phaseTicks * DT >= comecoDaReta(state);

// Um tick da estratégia: fôlego, abertura, investida que errou e esquiva no tempo.
export function passarEstrategia(state) {
  for (const b of state.beys) {
    if (b.state !== 'active') continue;
    const o = outra(state, b);
    b.exposta = Math.max(0, b.exposta - DT);
    b.acoes = b.acoes.filter((a) => (a.t -= DT) > 0);
    // A outra passou raspando enquanto ela esquivava.
    if (b.invuln > 0 && o.bote && o.bote.tipo !== 'rapida' && Math.hypot(o.x - b.x, o.y - b.y) < E.raspao * ARENA_RADIUS) {
      registrarAcao(state, b, 'esquiva');
      ler(state, b, o, 'esquiva', E.abre.esquiva);
    }
    if (b.bote && (b.bote.t -= DT) <= 0) {
      const { tipo } = b.bote;
      b.bote = null;
      if (tipo !== 'rapida') {
        abrirGuarda(state, b, E.abre.errou);
        state.events.push({ type: 'errou', slot: b.slot });
      }
    }
    if (b.guard) continue; // de guarda não se respira
    const parada = Math.hypot(b.vx, b.vy) < 0.35 * P.maxSpeed && Math.hypot(b.x, b.y) < 0.4 * ARENA_RADIUS;
    let k = b.attackCharge > 0 ? E.respiraCarregando : 1;
    if (parada) k *= b.tipo === 'stamina' ? E.respiraMeio * 1.2 : E.respiraMeio;
    if (b.tipo === 'attack' && b.embalo.valor >= 0.5) k *= E.respiraEmbalo;
    if (o.spin - b.spin > E.garraDe) k *= E.garra; // quem está atrás se esforça mais
    k *= Math.max(respiroDaFase(state), naReta(state) ? E.respiraReta : 1);
    b.folego = limitar(b.folego + E.respira * k * DT);
    if (b.cansada && b.folego >= E.descansada) b.cansada = false;
  }
}
