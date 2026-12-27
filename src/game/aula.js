// Aprender a jogar (D-267): uma mecânica por vez, contra o boneco do treino (D-164). Puro: a tela entrega o estado, o
// comando de quem joga e os eventos de cada tick, e lê em que lição está. Só passa quem fez; ninguém perde.
import { DT } from '../sim/constants.js';

const JANELA = Math.round(1.6 / DT); // ticks entre a jogada e o efeito dela para um contar pelo outro

const CALMA = 3; // 1/s
const VER_A_FERA = Math.round(4 / DT);
const PARADO = { move: { x: 0, y: 0 } };

// pad e teclas (P1): o que aparece no aviso, pelo aparelho em uso. meta: quantas vezes, ou segundos andando.
export const LICOES = [
  { id: 'mover', boneco: 'parado', meta: 2.5, titulo: 'Ande com a bey', texto: 'Empurre o direcional e faça curvas pela arena.', pad: null, tecla: 'W A S D', acao: 'Analógico esquerdo' },
  { id: 'toque', boneco: 'parado', meta: 2, titulo: 'Ataque rápido', texto: 'Um toque curto: a bey dispara na hora, para onde você aponta.', pad: 'cross', tecla: 'F', acao: 'Toque' },
  { id: 'segurar', boneco: 'parado', meta: 1, titulo: 'Ataque carregado', texto: 'Segure: ela persegue a rival e solta a pancada mais forte. Acerte uma.', pad: 'cross', tecla: 'F', acao: 'Segure' },
  { id: 'defender', boneco: 'rapida', meta: 2, titulo: 'Defenda', texto: 'A rival vai atacar. Segure a defesa na hora da batida.', pad: 'circle', tecla: 'G', acao: 'Segure' },
  { id: 'esquivar', boneco: 'cheia', meta: 1, titulo: 'Esquive', texto: 'Contra o ataque carregado, saia do caminho quando ela disparar. Ela passa e fica aberta.', pad: 'r1', tecla: 'T', acao: 'Toque com o direcional' },
  { id: 'fera', boneco: 'parado', meta: 1, titulo: 'Solte a fera bit', texto: 'A barra da fera está cheia. Aperte os dois juntos.', pad: ['l1', 'r1'], tecla: 'R + T', acao: 'Juntos' },
];

export const criarAula = () => ({ i: 0, feito: 0, carga: -Infinity, esquiva: -Infinity, soltou: Infinity });
export const licaoDe = (aula) => LICOES[aula.i] ?? null; // null: acabou

function quanto(id, aula, state, comando, eventos) {
  const meu = (tipo) => eventos.find((e) => e.type === tipo && e.slot === 0);
  const ataque = meu('attack');
  const leu = (tipo) => eventos.some((e) => e.type === 'leitura' && e.slot === 0 && e.tipo === tipo);
  const bateu = eventos.some((e) => e.type === 'hit');
  switch (id) {
    case 'mover': return Math.hypot(comando.move.x, comando.move.y) > 0.4 ? DT : 0;
    case 'toque': return ataque && ataque.charge < 0.6 ? 1 : 0;
    case 'segurar':
      if (ataque && ataque.charge >= 0.9) aula.carga = state.tick;
      if (!bateu || state.tick - aula.carga > JANELA) return 0;
      aula.carga = -Infinity;
      return 1;
    case 'defender': return (bateu && comando.held.defend) || leu('aparo') ? 1 : 0; // na hora certa vira aparo, e aí não há batida
    case 'esquivar':
      if (meu('dodge')) aula.esquiva = state.tick;
      return state.tick - aula.esquiva <= JANELA && (leu('esquiva') || eventos.some((e) => e.type === 'errou' && e.slot === 1)) ? 1 : 0;
    case 'fera':
      if (meu('fera')) aula.soltou = state.tick;
      return state.tick - aula.soltou >= VER_A_FERA ? 1 : 0; // ela entra em campo antes de a aula acabar
    default: return 0;
  }
}

// Quem solta o direcional para ler o aviso fica perto do centro: sem isto a bey dava voltas na parede e a rival não a alcançava.
function sossegar(b, { move }) {
  if (b.state !== 'active' || b.bote || b.air > 0 || b.solta > 0 || Math.hypot(move.x, move.y) > 0.3) return;
  const k = Math.exp(-CALMA * DT);
  b.vx = b.vx * k - b.x * CALMA * DT;
  b.vy = b.vy * k - b.y * CALMA * DT;
}

// Quem repete a jogada para aprender não cansa nem fica manjado, e o ataque da rival chega: o erro aqui é só do momento.
function facilitar(state, aula, licao, comando) {
  const [eu, rival] = state.beys;
  Object.assign(eu, { folego: 1, cansada: false, acoes: [] });
  sossegar(eu, comando);
  if (licao.boneco === 'parado') sossegar(rival, PARADO);
  if (rival.bote && state.tick - aula.esquiva > JANELA && rival.air <= 0 && !(rival.solta > 0)) {
    const v = Math.hypot(rival.vx, rival.vy);
    const [dx, dy] = [eu.x - rival.x, eu.y - rival.y];
    const d = Math.hypot(dx, dy) || 1;
    if (rival.vx * dx + rival.vy * dy > 0) [rival.vx, rival.vy] = [(dx / d) * v, (dy / d) * v];
  }
}

// Devolve 'passou' quando a lição acabou neste tick. A tela troca o boneco pela lição nova.
export function passarAula(aula, state, comando, eventos) {
  const licao = licaoDe(aula);
  if (!licao || state.phase !== 'battle') return null;
  facilitar(state, aula, licao, comando);
  if (licao.id === 'fera' && aula.soltou === Infinity) state.beys[0].special = 1;
  aula.feito += quanto(licao.id, aula, state, comando, eventos);
  if (aula.feito < licao.meta - 1e-9) return null;
  Object.assign(aula, { i: aula.i + 1, feito: 0 });
  return 'passou';
}
