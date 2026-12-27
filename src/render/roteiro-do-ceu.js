// The end of the duel (D-255), as a script: at each instant, where the two beasts are, how they are turned, and where the lens is.
// Pure. In metres. Two sets: the dish (`arena`, y from its floor) and the sky (`ceu`, y from the sea of clouds). X goes from the beast
// of the player 1 to the one of the player 2, and Z to the lens.
import { CORPO } from './gesto-da-fera.js';
import { DEITADAS } from './voo-do-dragao.js';
import { CEU } from '../sim/duelo.js';

export const MARCAS = { rompe: 0.9, gira: 2, cerca: CEU.cerca, sobe: 3.55, mergulha: 4.35, encontra: 4.62, chao: 4.68, bate: CEU.bate, dura: CEU.dura }; // s
export const NO_CEU = 3.7; // m: how tall they are up there
const M = MARCAS;
const RAIO = 5; // m of the ring of clouds
const { sin, cos, max, min, hypot, atan2, asin, PI } = Math;
const suave = (x) => { const k = min(1, max(0, x)); return k * k * (3 - 2 * k); };
const entre = (t, a, b) => min(1, max(0, (t - a) / (b - a)));
const mistura = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const sai = (k) => 1 - (1 - k) ** 3;

// Who stands up needs to lean to fly; who already flies lying (dragons, four legs) does not.
export const jeitoDeVoar = (fera) => (DEITADAS.has(fera) ? 'dragao' : { ave: 'ave', quatro: 'quatro' }[CORPO[fera]] ?? 'dois');
const BASE = { dragao: 0, quatro: 0, ave: 0.75, dois: 1 };

// The one that attacks. `s`: -1 when it is of the player 1.
function caca(t, s) {
  if (t < M.rompe) { const k = entre(t, 0.16, M.rompe); return [s * (0.52 - 0.3 * k), 3.4 * k ** 2.4, 0]; }
  const volta = (u) => { // the ring: more than a turn, closer when it strikes, from its own side
    const k = suave(entre(u, M.gira, M.sobe)) * 0.7 + 0.3 * entre(u, M.gira, M.sobe);
    const a = k * PI * 2.375;
    const perto = max(0, 1 - ((u - M.cerca) / 0.3) ** 2);
    const r = RAIO * (1 - 0.56 * suave(perto));
    return [s * r * cos(a), 3.2 + 0.7 * sin(a * 0.5), r * sin(a)];
  };
  if (t < M.gira) { const k = entre(t, M.rompe + 0.12, M.gira); return mistura([s * 1.4, -5, -0.6], volta(M.gira), sai(k)).map((v, i) => v + (i === 1 ? 1.4 * sin(PI * k) : 0)); }
  if (t < M.sobe) return volta(t);
  if (t < M.mergulha) { const k = sai(entre(t, M.sobe, M.mergulha)); return mistura(volta(M.sobe), [s * 0.9, 12, 1.2], k); }
  if (t < M.chao) { const k = entre(t, M.mergulha, M.encontra) ** 2; return mistura([s * 0.9, 12, 1.2], [0, 3.4, 0], k).map((v, i) => (i === 1 ? v - 26 * max(0, t - M.encontra) : v)); }
  const cai = entre(t, M.chao, M.bate) ** 1.3;
  return t < M.bate ? [s * 0.12, 3 * (1 - cai) + 0.28, 0] : [s * (0.12 + 0.3 * suave(entre(t, M.bate + 0.12, M.bate + 0.55))), 0.28 * (1 - suave(entre(t, M.bate + 0.1, M.bate + 0.4))), 0];
}

// The one that is hit.
function presa(t, s, aparou) {
  if (t < M.rompe) { const k = entre(t, 0.2, M.rompe); return [-s * (0.5 + 0.1 * k), 4.6 * (1 - (1 - k) ** 1.7), 0]; }
  if (t < M.gira) { const k = sai(entre(t, M.rompe, M.gira)); return [-s * 1.6 * (1 - k), -4.5 + 7.6 * k, 0]; }
  if (t < M.encontra) { const g = suave(entre(t, M.cerca, M.cerca + 0.25)) * (1 - suave(entre(t, M.cerca + 0.25, M.mergulha))); return [-s * 0.7 * g, 3.1 - 0.3 * g + 0.1 * sin(t * 2.3), -0.5 * g]; }
  if (t < M.chao) return [0, 3.1 - 26 * (t - M.encontra), 0];
  const cai = entre(t, M.chao, M.bate) ** 1.3;
  if (t < M.bate) return [-s * 0.1, 2.7 * (1 - cai), 0];
  return [-s * (0.1 + (aparou ? 0.45 : 0.26) * sai(entre(t, M.bate + 0.06, M.bate + 0.7))), 0, 0];
}

const giroPara = (d) => atan2(d[0], d[2]);

/**
 * @param {number} t s since the start of the scene @param {{ vence: 0 | 1, feras: string[], aparou?: boolean, domina?: boolean }} o
 * @returns {{ lugar: 'arena' | 'ceu', feras: object[], lente: { de: number[], para: number[], fov: number } }} the beasts in the order of
 *   the players: p (the middle of the body in the sky and in the air, the feet on the dish), olha (yaw), inclina, rola, voa, golpe...
 */
export function roteiroDoCeu(t, { vence, feras, aparou = false, domina = false }) {
  const s = vence ? 1 : -1;
  const lugar = t < M.rompe || t >= M.chao ? 'arena' : 'ceu';
  const [w, l] = [caca(t, s), presa(t, s, aparou)];
  const corta = [M.rompe, M.chao].find((c) => t < c && t + 0.02 >= c);
  const e = 0.02;
  const rumo = (f) => { const [a, b] = corta ? [f(t - e), f(t)] : [f(t), f(t + e)]; return b.map((v, i) => (v - a[i]) / e); };
  const vw = rumo((x) => caca(x, s));
  const forca = hypot(...vw);
  const jeito = jeitoDeVoar(feras[vence]);
  const para = l.map((v, i) => v - w[i]);
  const eu = { p: w, olha: giroPara(para), inclina: 0, rola: 0, voa: 0, deita: 1, passo: 0, corre: 0, golpe: null, k: 0, rugido: 0, apanha: 0, guarda: 0 };
  const ele = { ...eu, p: l, olha: giroPara(para.map((v) => -v)) };
  if (t < M.rompe) {
    const k = entre(t, 0.02, 0.5);
    Object.assign(eu, { golpe: 'soco', k: min(0.999, k), inclina: -0.35 * suave(k), voa: suave(k), rugido: suave(entre(t, 0.15, 0.4)) });
    Object.assign(ele, { apanha: suave(entre(t, 0.14, 0.2)), inclina: -0.9 * suave(entre(t, 0.18, 0.6)), voa: 0.4 });
  } else if (t < M.chao) {
    const sobe = asin(max(-1, min(1, vw[1] / (forca || 1))));
    const voando = suave(forca / 6);
    const soco = entre(t, M.cerca - 0.2, M.cerca + 0.4);
    const mergulho = suave(entre(t, M.mergulha - 0.12, M.mergulha + 0.08));
    Object.assign(eu, {
      olha: hypot(vw[0], vw[2]) > 1.5 ? giroPara(vw) : eu.olha,
      inclina: BASE[jeito] * voando - 0.85 * sobe * (1 - mergulho) + 1.35 * mergulho,
      rola: t > M.gira && t < M.sobe ? -s * 0.7 * voando : 0,
      voa: jeito === 'ave' ? 1 - 0.95 * mergulho : 1, // the bird closes its wings and drops
      passo: jeito === 'quatro' ? 1 : 0, corre: jeito === 'quatro' ? 1 : 0,
      golpe: soco > 0 && soco < 1 ? 'soco' : t > M.encontra - 0.09 ? 'soco' : null, k: soco > 0 && soco < 1 ? soco : 0.3,
      rugido: max(suave(entre(t, M.sobe + 0.3, M.sobe + 0.6)), 0.5 * mergulho),
    });
    if (jeito === 'dragao') eu.rola += 5 * mergulho * (t - M.mergulha + 0.12) * s; // the dragon falls as a drill
    const dor = suave(entre(t, M.cerca, M.cerca + 0.05)) * (1 - suave(entre(t, M.cerca + 0.3, M.sobe + 0.3)));
    const pego = suave(entre(t, M.encontra - 0.02, M.encontra + 0.02));
    Object.assign(ele, { voa: 1, inclina: t < M.gira ? -0.8 * (1 - suave(entre(t, M.gira - 0.5, M.gira))) : -0.5 * dor - 1.1 * pego * (aparou ? 0.4 : 1), rola: 0.5 * dor * s, apanha: max(dor, pego, t < M.gira - 0.3 ? 0.7 : 0), guarda: aparou ? suave(entre(t, M.mergulha, M.mergulha + 0.12)) : 0 });
  } else {
    const chao = entre(t, M.bate, M.dura);
    const levanta = suave(entre(t, M.bate + 0.12, M.bate + 0.45));
    Object.assign(eu, { inclina: (1.1 - (jeito === 'dragao' ? 0.1 : 0)) * (1 - levanta), voa: t < M.bate ? (jeito === 'ave' ? 0.1 : 1) : max(0, 1 - levanta), golpe: levanta < 1 ? 'soco' : null, k: 0.34 + 0.6 * levanta, rugido: suave(entre(t, M.bate + 0.5, M.bate + 0.75)), olha: s > 0 ? -PI / 2 : PI / 2 });
    const caida = aparou ? 0.12 * (1 - suave(entre(chao, 0.2, 0.6))) : 1.25 * (1 - (domina ? 0 : 0.75 * suave(entre(chao, 0.55, 1))));
    Object.assign(ele, { inclina: t < M.bate ? (aparou ? -0.4 : -1.25) : -caida, apanha: aparou ? 0.25 * (1 - chao) : 1 - 0.6 * chao, guarda: aparou ? 1 - suave(entre(chao, 0.5, 0.8)) : 0, voa: 0, some: domina ? suave(entre(chao, 0.45, 0.95)) : 0, olha: s > 0 ? PI / 2 : -PI / 2 });
  }
  return { lugar, feras: vence ? [ele, eu] : [eu, ele], lente: lente(t, s, w, l) };
}

// Five framings and no more: from the floor, bursting out of the clouds, the whole ring, over the shoulder of the dive, the floor again.
function lente(t, s, w, l) {
  if (t < M.rompe) return { de: [-s * 0.25, 0.2, 1.45], para: [0, max(0.42, 0.75 * min(w[1], l[1]) + 0.42), 0], fov: 58 + 8 * suave(entre(t, 0.3, M.rompe)) };
  if (t < M.gira) { const k = entre(t, M.rompe, M.gira); return { de: [-s * 1.2, 1.5 + 1.3 * k, 10.5 - 0.8 * k], para: [0.8, 1.2 + 1.7 * sai(k), 0], fov: 46 }; }
  if (t < M.sobe) { const k = entre(t, M.gira, M.sobe); return { de: [-s * (1.2 + 4 * suave(k)), 2.8 + 5 * suave(k), 9.7 + 1.4 * suave(k)], para: [0.8 + l[0] * 0.5, 2.7 - 0.5 * suave(k), 0], fov: 46 + 4 * suave(k) }; }
  if (t < M.chao) { const k = suave(entre(t, M.sobe, M.mergulha - 0.3)); return { de: [w[0] + s * (2.4 + 1.8 * k), w[1] + 2.3 + 0.2 * k, w[2] + 3.4 - 0.6 * k], para: mistura([w[0], w[1], w[2]], l, 0.42 + 0.2 * k), fov: 46 + 24 * suave(entre(t, M.mergulha - 0.1, M.encontra)) }; }
  const k = entre(t, M.bate, M.dura);
  return { de: [-s * (0.55 - 0.5 * suave(k)), 0.24 + 0.1 * k, 1.42], para: [-s * 0.12 * suave(k), t < M.bate ? max(0.36, l[1] * 0.8) : 0.36, 0], fov: 62 - 2 * suave(k) };
}

// Where the winner went: the ring of clouds is made of it.
export const rastroDoCeu = (t, vence) => caca(t, vence ? 1 : -1);
