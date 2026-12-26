// Shared tools for the sticker sheets drawn in millimeters, y up, in the same axes as the part (D-088).
import { rad, svg } from './adesivos-bey.js';

const S = [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]];
// Letters as strokes in a 1 × 1 box, y down.
export const ABC = {
  A: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0.3, 0.62], [1, 0.62]]], B: [[[0, 0], [0.85, 0], [0.95, 0.12], [0.95, 0.38], [0.85, 0.48], [0, 0.48]], [[0.85, 0.48], [1, 0.6], [1, 0.88], [0.88, 1], [0, 1], [0, 0]]],
  C: [[[1, 0], [0, 0], [0, 1], [1, 1]]], D: [[[0, 1], [0, 0], [0.8, 0], [1, 0.2], [1, 0.8], [0.8, 1], [0, 1], [0, 0.7]]], E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.85, 0.5]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.85, 0.5]]], G: [[[1, 0], [0, 0], [0, 1], [1, 1], [1, 0.5], [0.5, 0.5]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  I: [[[0.5, 0], [0.5, 1]]], K: [[[0, 0], [0, 1]], [[1, 0], [0.1, 0.5], [1, 1]]], L: [[[0, 0], [0, 1], [1, 1]]], M: [[[0, 1], [0, 0], [0.5, 0.55], [1, 0], [1, 1]]], N: [[[0, 1], [0, 0], [1, 1], [1, 0]]],
  O: [[[0, 0.1], [0.1, 0], [1, 0], [1, 0.9], [0.9, 1], [0, 1], [0, 0.1]]], P: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]]], R: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0.3, 0.55]], [[0.55, 0.55], [1, 1]]],
  S, T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], U: [[[0, 0], [0, 1], [1, 1], [1, 0]]], V: [[[0, 0], [0.5, 1], [1, 0]]], W: [[[0, 0], [0.25, 1], [0.5, 0.4], [0.75, 1], [1, 0]]], Y: [[[0, 0], [0.5, 0.5], [1, 0]], [[0.5, 0.5], [0.5, 1]]], Z: [[[0, 0], [1, 0], [0, 1], [1, 1]]],
  '^': [[[0, 1], [0.5, 0], [1, 1]], [[0.24, 0.68], [0.76, 0.68]]], // pointed A
  J: [[[1, 0], [1, 1], [0, 1], [0, 0.6]]], Q: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], [[0.6, 0.6], [1.1, 1.1]]], X: [[[0, 0], [1, 1]], [[1, 0], [0, 1]]],
  0: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]], 1: [[[0.2, 0.15], [0.55, 0], [0.55, 1]]], 2: [[[0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1, 1]]], 4: [[[0.75, 1], [0.75, 0], [0, 0.7], [1, 0.7]]],
  '-': [[[0.1, 0.5], [0.9, 0.5]]], '.': [[[0.45, 0.95], [0.55, 0.95]]], ' ': [],
};
const largura = (c) => ({ I: 0.25, 1: 0.5, '.': 0.2, ' ': 0.6 })[c] ?? 1;
const n = (v) => (+v).toFixed(3);

// Filled outline; `sangria` widens it in its own colour, so that the die cut never shows a gap.
export const forma = (l, cor, sangria = 0.2) => `<path d="M${l.map(([x, y]) => `${n(x)} ${n(-y)}`).join('L')}Z" fill="${cor}" stroke="${cor}" stroke-width="${sangria}" stroke-linejoin="round"/>`;
export const risco = (l, cor, w, ponta = 'butt') => `<polyline points="${l.map(([x, y]) => `${n(x)},${n(-y)}`).join(' ')}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="${ponta}" stroke-linejoin="miter"/>`;
export const giros = (corpo, graus) => graus.map((g) => `<g transform="rotate(${-g})">${corpo}</g>`).join('');
export const radial = (id, r, paradas, [x, y] = [0, 0]) => `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n(x)}" cy="${n(-y)}" r="${r}">${paradas.map(([d, c]) => `<stop offset="${n(d / r)}" stop-color="${c}"/>`).join('')}</radialGradient></defs>`;
export const linear = (id, [x0, y0], [x1, y1], paradas) => `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(x0)}" y1="${n(-y0)}" x2="${n(x1)}" y2="${n(-y1)}">${paradas.map(([d, c]) => `<stop offset="${d}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;

function letras(texto, folga, italico, onde, traco, cor) {
  const cs = [...texto], total = cs.reduce((s, c) => s + largura(c) + folga, -folga);
  let x = 0;
  return cs.map((c) => {
    const w = largura(c);
    const s = ABC[c].map((t) => risco(t.flatMap((q, j) => (j ? [0.25, 0.5, 0.75, 1].map((u) => q.map((v, k) => t[j - 1][k] + (v - t[j - 1][k]) * u)) : [q])).map(([u, v]) => onde((x + ('I1.'.includes(c) ? 0.5 : u) * w + italico * (0.5 - v)) / total - 0.5, 0.5 - v)), cor, traco, 'square')).join('');
    x += w + folga;
    return s;
  }).join('');
}
// Word bent over an arc: `angulo` is its middle; `dentro` reads with the top of the letters inward.
export const letreiro = (texto, { raio, angulo, abertura, altura, traco = altura * 0.2, cor = '#fff', folga = 0.34, italico = 0.25, dentro = false }) => letras(texto, folga, italico, (u, v) => {
  const s = dentro ? -1 : 1, a = rad(angulo - s * u * abertura), r = raio + s * v * altura;
  return [Math.cos(a) * r, Math.sin(a) * r];
}, traco, cor);
export const palavra = (texto, { em: [x, y], giro = 0, largura: w, altura, traco = altura * 0.2, cor = '#fff', folga = 0.34, italico = 0.25 }) => letras(texto, folga, italico, (u, v) => {
  const c = Math.cos(rad(giro)), s = Math.sin(rad(giro)), [a, b] = [u * w, v * altura];
  return [x + a * c - b * s, y + a * s + b * c];
}, traco, cor);

export const folha = (meio, fundo, corpo) => svg([0, 0], meio, 2048, fundo, corpo);
// Recolours a finished sticker of a sister bey.
export const trocar = (texto, cores) => Object.entries(cores).reduce((s, [a, b]) => s.replaceAll(a, b), texto);
