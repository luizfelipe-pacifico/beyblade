// Zona de choque (D-209): antes de as feras saírem, um círculo acende no piso. A primeira jogada que der certo ali dentro
// (crítico, leitura ou pancada forte) vale o dobro e enche um pouco a barra da fera de quem acertou; depois o círculo apaga.
// Ringue: com as duas dentro, uma parede de luz as prende por 3 s, e a jogada que decide vale mais. Zona que ninguém toma volta maior.
// Só estar nele não rende nada: quem entra primeiro vira alvo, quem foge entrega. Só regras; o desenho é do render.
import { ARENA_RADIUS as R, DT, PHYSICS as P } from './constants.js';

export const ZONA = {
  primeira: 9, espera: 6, avisa: 2.6, dura: 9, raio: 0.27, // s; raio em fração da arena
  onde: [0.6, 0.4, 0.66, 0.34], // distância do meio, em rodízio: nunca o centro, onde alguém já costuma estar
  ringue: 3, muro: 1.12, segura: 26, dobro: 1.6, // s; raio do muro sobre o da zona; quanto ele freia quem sai (1/s); quanto vale a jogada nele
  cresce: 0.16, maximo: 2, // por zona perdida, no tamanho e no prêmio; quantas acumula
  barra: 0.12, folego: 0.5, giro: 0.016, empurra: 420, leitura: 0.4, // a leitura já tem o prêmio dela: inteira aqui, a defesa e a resistência venciam tudo
  forte: 0.45,
};
const fera = (b) => b.effects.some((e) => e.fx === 'fera');
export const naZona = (Z, x, y, folga = 0) => Math.hypot(x - Z.x, y - Z.y) <= Z.r + folga;

// Golpe manjado não toma a zona: repetir a mesma investida nela vencia sempre (D-142).
const gasto = (b) => { const u = b.acoes.at(-1)?.tipo; return b.acoes.filter((a) => a.tipo === u).length > 2; };

// Quem fez a jogada deste tick, e onde. A leitura vem antes: aparar a pancada forte leva a zona do atacante.
function jogada(state, Z) {
  const dentro = (e) => naZona(Z, e.x, e.y);
  const certa = state.events.find((e) => e.type === 'leitura' && dentro(e)) ?? state.events.find((e) => e.type === 'critical' && dentro(e));
  if (certa?.type === 'critical' && gasto(state.beys[certa.slot])) return null;
  if (certa) return { slot: certa.slot, vale: certa.type === 'leitura' ? ZONA.leitura : 1 };
  const h = state.events.find((e) => e.type === 'hit' && e.impact > P.strongImpact * ZONA.forte * (Z.ringue > 0 ? 0.6 : 1) && dentro(e));
  if (!h) return null;
  // É de quem chegou batendo: a mais rápida antes do choque. Pelo empurrão, a pesada ganhava sempre.
  const [a, b] = Z.antes ?? [0, 0];
  const slot = a > b ? 0 : 1;
  return Math.abs(a - b) < 0.08 * Math.max(a, b) || gasto(state.beys[slot]) ? null : { slot, vale: 1 };
}

// O muro devolve quem tenta sair; a bey ainda anda por dentro como quiser.
function prender(state, Z) {
  const r = Z.r * ZONA.muro;
  for (const b of state.beys) {
    const [dx, dy] = [b.x - Z.x, b.y - Z.y];
    const d = Math.hypot(dx, dy);
    if (d <= r || b.state !== 'active') continue;
    const [nx, ny] = [dx / d, dy / d];
    const fora = b.vx * nx + b.vy * ny;
    if (fora > 0) { b.vx -= 1.5 * fora * nx; b.vy -= 1.5 * fora * ny; }
    const volta = (d - r) * Math.min(1, ZONA.segura * DT);
    b.x -= nx * volta;
    b.y -= ny * volta;
  }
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
    state.zona = { x: Math.cos(ang) * d, y: Math.sin(ang) * d, r: ZONA.raio * R * (1 + ZONA.cresce * (state.zonaVale ?? 0)), t: 0, acesa: false, n, vale: 1 + ZONA.cresce * 1.5 * (state.zonaVale ?? 0), ringue: 0 };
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
  // As duas dentro: o ringue fecha, uma vez por zona.
  if (!Z.fechou && state.beys.every((b) => naZona(Z, b.x, b.y) && !b.voo && b.alto <= 0)) {
    Object.assign(Z, { fechou: true, ringue: ZONA.ringue });
    state.events.push({ type: 'ringue', x: Z.x, y: Z.y });
  }
  if (Z.ringue > 0) {
    Z.ringue -= DT;
    Z.t = Math.min(Z.t, ZONA.dura - Z.ringue);
    prender(state, Z);
    if (Z.ringue <= 0) state.events.push({ type: 'ringueAbre' });
  }
  const certa = jogada(state, Z);
  Z.antes = state.beys.map((b) => Math.hypot(b.vx, b.vy));
  if (certa) {
    const { slot: quem } = certa;
    const vale = certa.vale * Z.vale * (Z.ringue > 0 ? ZONA.dobro : 1);
    const [b, o] = [state.beys[quem], state.beys[1 - quem]];
    const d = Math.hypot(o.x - b.x, o.y - b.y) || 1;
    b.special = Math.min(1, b.special + ZONA.barra * vale);
    b.folego = Math.min(1, b.folego + ZONA.folego * vale);
    o.spin = Math.max(0.01, o.spin - ZONA.giro * vale);
    o.vx += ((o.x - b.x) / d) * ZONA.empurra * Math.min(2, vale + 0.4);
    o.vy += ((o.y - b.y) / d) * ZONA.empurra * Math.min(2, vale + 0.4);
    const v = Math.hypot(o.vx, o.vy);
    const teto = P.maxSpeed * 2.4; // o mesmo do choque: somado a uma pancada forte, passava de 5,5 m/s
    if (v > teto) { o.vx *= teto / v; o.vy *= teto / v; }
    state.events.push({ type: 'zonaTomada', slot: quem, x: Z.x, y: Z.y, ringue: Z.ringue > 0 });
    state.zonaVale = 0;
  } else if (Z.t < ZONA.dura) return;
  else {
    state.zonaVale = Math.min(ZONA.maximo, (state.zonaVale ?? 0) + 1);
    state.events.push({ type: 'zonaApaga', perdida: true });
  }
  state.zona = null;
  state.zonaEspera = ZONA.espera;
}
