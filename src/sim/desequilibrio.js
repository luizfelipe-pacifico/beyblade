// Desequilíbrio (D-167, docs/jogo/POSTURA.md): pancada muito forte, ou no ponto fraco do tipo, tira a bey do eixo. Ela
// cambaleia, anda sem obedecer direito e queima mais giro até se aprumar. Quanto mais forte, mais tempo e mais torta.
import { firmeza } from './firmeza.js';
import { ARENA_RADIUS as R, DT, PHYSICS as P, TILT } from './constants.js';

export const BAMBO = {
  minimo: 0.42, // força de 0 a 1 abaixo da qual a bey nem sente
  minimoFraco: 0.3, // no ponto fraco, bem menos já desequilibra
  fraco: 1.5,
  passa: 0.27, // por segundo: o máximo dura cerca de 3,5 s
  calma: 1.7, // sem mexer no direcional nem acelerar, apruma mais rápido
  pressa: 0.6, // forçando, demora mais
  gasta: 0.007, // giro por segundo, no máximo
  dano: 0.6, // a mais na pancada em quem já cambaleia
  piora: 0.45, // quanto a pancada nova soma
  acorda: 0.6, // e quanto mais rápido ela se apruma depois de cada uma dessas
  desvia: 4.2, // rad/s que o rumo balança
  comando: 0.6, // parte do direcional que se perde
  inclina: 0.55, // rad, o eixo rodando em volta
};
// Onde cada tipo é mais fácil de derrubar do eixo.
export const PONTO_FRACO = { attack: 'costas', defense: 'cima', stamina: 'baixo', balance: 'aberta' };

export function desequilibrar(state, b, forca, onde) {
  if (b.state !== 'active' || b.invuln > 0) return 0;

  const fraco = PONTO_FRACO[b.tipo] === onde || (b.tipo === 'balance' && b.exposta > 0);
  forca /= Math.max(1, firmeza(b)) ** (fraco ? 0 : 0.35); // pesada, girando muito e plantada, custa mais a tombar; no ponto fraco, nada disso ajuda (D-195)
  const minimo = fraco ? BAMBO.minimoFraco : BAMBO.minimo;
  const k = Math.min(1, ((forca - minimo) / (1 - minimo)) * (fraco ? BAMBO.fraco : 1)) * (b.guard ? 0.4 : 1);
  if (k <= 0.05) return 0;
  const antes = b.bambo;
  if (antes < 0.05) Object.assign(b, { bamboT: 0, bamboA: null, acorda: 1 });
  b.bambo = Math.min(1, Math.max(antes, k) + 0.35 * Math.min(antes, k));
  if (antes < 0.1 || k > 0.5) state.events.push({ type: 'desequilibrou', slot: b.slot, forca: b.bambo, fraco, x: b.x, y: b.y });
  return k;
}

// Antes do movimento: balança o rumo e o eixo, cobra giro e apruma.
export function passoDoDesequilibrio(b, inp) {
  if (b.state !== 'active' || b.bambo <= 0) { b.bambo = 0; return; }
  const forcando = Math.hypot(inp?.move?.x ?? 0, inp?.move?.y ?? 0) > 0.4 || inp?.held?.acelera;
  b.bambo = Math.max(0, b.bambo - BAMBO.passa * (forcando ? BAMBO.pressa : BAMBO.calma) * (0.5 + 0.5 * b.spin) * b.acorda * DT);
  b.bamboT += DT;
  b.spin -= BAMBO.gasta * b.bambo * DT;
  const t = b.bamboT;
  const gira = b.bambo * BAMBO.desvia * (0.62 * Math.sin(5.3 * t) + 0.38 * Math.sin(8.9 * t + 1.3)) * DT;
  const [c, s] = [Math.cos(gira), Math.sin(gira)];
  [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c];
  // O tombo da pancada vem primeiro; depois o eixo roda a partir de onde ele parou.
  const eixo = Math.min(TILT.max, BAMBO.inclina * b.bambo);
  if (b.alto > 0 || t < 0.12 || Math.hypot(b.tx, b.ty) >= eixo) { b.bamboA = null; return; }
  b.bamboA = (b.bamboA ?? Math.atan2(b.ty, b.tx)) + b.dir * 7.5 * DT;
  [b.tx, b.ty] = [Math.cos(b.bamboA) * eixo, Math.sin(b.bamboA) * eixo];
}
// Pancada em quem já está cambaleando (D-171): dói mais e desequilibra mais; o tranco a apruma mais depressa, mas a queda
// maior já custou mais giro do que ela gastaria sozinha. Devolve quanto o dano multiplica.
export function pancadaNoBambo(state, b, forca) {
  const antes = b.bambo;
  if (antes < 0.1 || b.guard || b.invuln > 0) return 1;
  b.bambo = Math.min(1, antes + BAMBO.piora * Math.min(1, forca));
  b.acorda = Math.min(3, b.acorda + BAMBO.acorda * Math.min(1, forca));
  state.events.push({ type: 'desequilibrou', slot: b.slot, forca: b.bambo, fraco: false, denovo: true, x: b.x, y: b.y });
  return 1 + BAMBO.dano * antes;
}
export const comandoQueSobra = (b) => 1 - BAMBO.comando * b.bambo;

// Jogada para o canto (D-169): quem leva um empurrão forte não volta na mesma hora. Precisa correr em volta da arena, no
// sentido em que foi jogada, até se aprumar; só então o direcional para o meio e a investida voltam.
export const VOLTA = {
  empurrao: 1.15, // de maxSpeed: cerca de um em cada dez choques; menos que isso não tira do traçado
  arco: [0.7, 2.6], // rad em volta do centro, do empurrão fraco ao forte
  tempo: 2.4, // s, no máximo
  perto: 0.3, // da arena: quem ficou no meio não precisa de volta
  puxa: 0.8, // direcional que a própria bey faz, em volta
};
export function jogadaParaOCanto(state, b, empurrao) {
  const k = empurrao / P.maxSpeed;
  if (k < VOLTA.empurrao || b.guard || b.invuln > 0 || b.state !== 'active') return;
  if (b.x * b.vx + b.y * b.vy <= 0) return; // foi para dentro
  const lado = b.x * b.vy - b.y * b.vx;
  const f = Math.min(1, (k - VOLTA.empurrao) / 0.7);
  const novo = VOLTA.arco[0] + (VOLTA.arco[1] - VOLTA.arco[0]) * f;
  b.attackCharge = 0;
  b.volta = { falta: Math.max(b.volta?.falta ?? 0, novo), t: 0, sentido: b.volta?.sentido ?? (Math.sign(lado) || b.dir), ang: Math.atan2(b.y, b.x) };
}
export function passoDaVolta(b) {
  const v = b.volta;
  if (!v) return;
  v.t += DT;
  const a = Math.atan2(b.y, b.x);
  v.falta -= Math.max(0, Math.atan2(Math.sin(a - v.ang), Math.cos(a - v.ang)) * v.sentido);
  v.ang = a;
  if (v.falta <= 0 || v.t > VOLTA.tempo || b.state !== 'active' || (v.t > 0.5 && Math.hypot(b.x, b.y) < VOLTA.perto * R)) b.volta = null;
}
// O direcional enquanto dá a volta: segue em volta do centro; o jogador ainda abre ou fecha um pouco.
export function guiaDaVolta(b, move) {
  const r = Math.hypot(b.x, b.y) || 1;
  const [ux, uy] = [b.x / r, b.y / r];
  const radial = Math.max(-0.25, Math.min(0.25, move.x * ux + move.y * uy)) - (r > 0.8 * R ? 0.25 : 0);
  return { x: -uy * b.volta.sentido * VOLTA.puxa + ux * radial, y: ux * b.volta.sentido * VOLTA.puxa + uy * radial };
}
