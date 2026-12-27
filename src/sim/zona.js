// Zona de choque (D-209): antes de as feras saírem, um círculo acende no piso. A primeira jogada que der certo ali dentro
// (crítico, leitura ou pancada forte) vale o dobro e enche um pouco a barra da fera de quem acertou; depois o círculo apaga.
// Só estar nele não rende nada: quem entra primeiro vira alvo, quem foge entrega. Só regras; o desenho é do render.
import { ARENA_RADIUS as R, DT, PHYSICS as P } from './constants.js';

export const ZONA = {
  primeira: 9, espera: 6, avisa: 2.6, dura: 9, raio: 0.27, // s; raio em fração da arena
  onde: [0.6, 0.4, 0.66, 0.34], // distância do meio, em rodízio: nunca o centro, onde alguém já costuma estar
  barra: 0.18, folego: 0.5, giro: 0.016, empurra: 420, leitura: 0.4, // a leitura já tem o prêmio dela: inteira aqui, a defesa e a resistência venciam tudo
  forte: 0.45,
};
const fera = (b) => b.effects.some((e) => e.fx === 'fera');
export const naZona = (Z, x, y, folga = 0) => Math.hypot(x - Z.x, y - Z.y) <= Z.r + folga;

// Quem fez a jogada deste tick, e onde. A leitura vem antes: aparar a pancada forte leva a zona do atacante.
function jogada(state, Z) {
  const dentro = (e) => naZona(Z, e.x, e.y);
  const certa = state.events.find((e) => e.type === 'leitura' && dentro(e)) ?? state.events.find((e) => e.type === 'critical' && dentro(e));
  if (certa) return { slot: certa.slot, vale: certa.type === 'leitura' ? ZONA.leitura : 1 };
  const h = state.events.find((e) => e.type === 'hit' && e.impact > P.strongImpact * ZONA.forte && dentro(e));
  if (!h) return null;
  // É de quem chegou batendo: a mais rápida antes do choque. Pelo empurrão, a pesada ganhava sempre.
  const [a, b] = Z.antes ?? [0, 0];
  return Math.abs(a - b) < 0.08 * Math.max(a, b) ? null : { slot: a > b ? 0 : 1, vale: 1 };
}

export function passoDaZona(state) {
  if (state.treino || state.phase !== 'battle') return;
  const Z = state.zona;
  if (state.beys.some((b) => b.state !== 'active' || fera(b))) { // com fera em campo, o palco é dela
    if (Z) { state.zona = null; state.events.push({ type: 'zonaApaga' }); }
    state.zonaEspera = ZONA.espera;
    return;
  }
  if (!Z) {
    state.zonaEspera = (state.zonaEspera ?? ZONA.primeira) - DT;
    if (state.zonaEspera > 0) return;
    const n = state.zonas = (state.zonas ?? 0) + 1;
    const ang = n * 2.399963 + state.round * 1.3 + (state.seed ?? 0) % 6.28;
    const d = ZONA.onde[n % ZONA.onde.length] * R;
    state.zona = { x: Math.cos(ang) * d, y: Math.sin(ang) * d, r: ZONA.raio * R, t: 0, acesa: false, n };
    state.events.push({ type: 'zonaAvisa', x: state.zona.x, y: state.zona.y });
    return;
  }
  Z.t += DT;
  if (!Z.acesa) {
    if (Z.t < ZONA.avisa) return;
    Z.acesa = true;
    Z.t = 0;
    state.events.push({ type: 'zonaAcende', x: Z.x, y: Z.y });
  }
  const certa = jogada(state, Z);
  Z.antes = state.beys.map((b) => Math.hypot(b.vx, b.vy));
  if (certa) {
    const { slot: quem, vale } = certa;
    const [b, o] = [state.beys[quem], state.beys[1 - quem]];
    const d = Math.hypot(o.x - b.x, o.y - b.y) || 1;
    b.special = Math.min(1, b.special + ZONA.barra * vale);
    b.folego = Math.min(1, b.folego + ZONA.folego * vale);
    o.spin = Math.max(0.01, o.spin - ZONA.giro * vale);
    o.vx += ((o.x - b.x) / d) * ZONA.empurra;
    o.vy += ((o.y - b.y) / d) * ZONA.empurra;
    state.events.push({ type: 'zonaTomada', slot: quem, x: Z.x, y: Z.y });
  } else if (Z.t < ZONA.dura) return;
  else state.events.push({ type: 'zonaApaga' });
  state.zona = null;
  state.zonaEspera = ZONA.espera;
}
