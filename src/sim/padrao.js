// Padrão de movimento (D-189, D-190): cada tipo tem o seu jeito de mandar na arena, e quem o mantém enche a barra da fera,
// recupera fôlego e giro e fica mais forte. Ataque corre em volta e corta o meio, no sentido em que gira; defesa e
// resistência tomam o centro e ficam nele apanhando. Determinístico, sem DOM.
import { ARENA_RADIUS as R, PADRAO as P, RECUPERA } from './constants.js';
import { noChao } from './eixo.js';

export const padraoNovo = () => ({ nivel: 0, fica: 0, posse: 0, giro: 0 });

const meio = (b) => Math.hypot(b.x, b.y);

// A bey está no centro e é a dona dele: a outra não está mais perto do meio do que ela.
export const comOCentro = (b, o) => b.state === 'active' && noChao(b) && meio(b) < P.centro * R && !(o.state === 'active' && meio(o) < meio(b));

// Sentido natural: a bey que gira para a direita corre em volta para a direita (D-189).
export const aFavor = (b) => (b.x * b.vy - b.y * b.vx) * b.dir >= 0;

function premiar(state, b, feito, favor) {
  const v = P.vale[feito] * (P.tipo[b.tipo] ?? P.tipo.balance)[feito] * (favor ? 1 : P.contra);
  const p = b.padrao;
  b.special = Math.min(1, b.special + P.barra * v);
  b.folego = Math.min(1, b.folego + P.folego * v);
  const giro = b.spin < RECUPERA.abaixo ? Math.min(P.giro * v, P.giroMaximo - p.giro) : 0; // com giro cheio não há o que recuperar
  b.spin = Math.min(1, b.spin + giro);
  p.giro += giro;
  p.nivel = Math.min(1, p.nivel + P.sobe * v);
  p.fica = P.fica;
  state.events.push({ type: 'padrao', slot: b.slot, feito, favor, nivel: p.nivel });
}

// `fez`: o traçado que o embalo acabou de completar ('volta', 'petala' ou null).
export function seguirPadrao(state, b, o, fez, h) {
  const p = b.padrao;
  if (fez) premiar(state, b, fez, fez === 'petala' || aFavor(b));
  p.posse = comOCentro(b, o) ? p.posse + h : Math.max(0, p.posse - 2 * h);
  if (p.posse >= P.posse) { p.posse = 0; premiar(state, b, 'posse', true); }
  p.fica = Math.max(0, p.fica - h);
  if (!p.fica) p.nivel = Math.max(0, p.nivel - P.perde * h);
}

// Quem mantém o padrão bate mais forte (ataque e equilíbrio) ou aguenta mais (defesa, resistência e equilíbrio).
export function forcaDoPadrao(b) {
  const { bate, aguenta } = P.efeito[b.tipo] ?? P.efeito.balance;
  return { dmgOut: 1 + bate * b.padrao.nivel, dmgIn: 1 - aguenta * b.padrao.nivel, knockIn: 1 - aguenta * b.padrao.nivel };
}
