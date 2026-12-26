// Stickers of the 3D Draciel V, with our own bars and turtle mark (D-088).
import { adesivoChip, KANA, poli, svg } from './adesivos-bey.js';

const PRETO = '#17181a';
const BRANCO = '#f2f1ec';
const SOL = ['#f6d51f', '#ee9a24'];

// Our mark in a unit circle: a round shell with the head, the eye and the claws cut in dark lines.
const CASCO = Array.from({ length: 40 }, (_, i) => (i * Math.PI) / 20).map((a, i) => [Math.cos(a) * (i % 5 === 2 ? 1.12 : 0.94), Math.sin(a) * (i % 5 === 2 ? 1.12 : 0.94)]);
const CORTES = [
  [[-1.1, 0.02], [-0.5, -0.12], [-0.15, 0.1], [-0.48, 0.16], [-0.72, 0.34], [-1.1, 0.24]],
  [[-0.5, -0.46], [-0.18, -0.54], [0.0, -0.36], [-0.28, -0.3]],
  [[0.1, -1.1], [0.2, -0.6], [0.5, -0.24], [0.16, -0.36], [-0.04, -0.7]],
  [[0.62, -0.9], [0.56, -0.5], [0.8, -0.1], [0.44, -0.34], [0.42, -0.74]],
  [[1.1, 0.14], [0.6, 0.12], [0.14, 0.4], [0.5, 0.36], [1.05, 0.36]],
  [[0.74, 0.86], [0.44, 0.6], [0.02, 0.62], [0.3, 0.74], [0.5, 1.04]],
  [[-0.1, 1.1], [-0.08, 0.72], [-0.42, 0.46], [-0.26, 0.74], [-0.36, 1.05]],
];

// One head, seen from above, with the tip of the bey to the right: x is the distance to the axis.
function adesivoAnel({ anel: { uv_centro: cx, uv_meio: m } }) {
  const ret = (x0, x1, y0, y1, cor) => poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], cor);
  const sol = [1, -1].map((s) => {
    const p = (l) => l.map(([x, y]) => [x, y * s]);
    return poli(p([[403, 41], [372, 41], [388, 63], [403, 63]]), SOL[1]) + poli(p([[403, 41], [434, 41], [418, 63], [403, 63]]), SOL[0]);
  }).join('');
  const riscos = [[455, 10], [446.5, 13], [438, 16.5], [429.5, 20], [420, 24]].map(([x, h], i) => ret(x - 2.6 - i * 0.2, x + 2.6, -h, h, BRANCO)).join('');
  const d = [CASCO, ...CORTES].map((l) => `M${l.map(([x, y]) => `${(388.5 - x * 21).toFixed(1)},${(y * 23).toFixed(1)}`).join('L')}Z`).join('');
  const redondo = `<clipPath id="e"><ellipse cx="388.5" cy="0" rx="23" ry="25"/></clipPath>`;
  return svg([cx, 0], m, 2048, PRETO, `${sol}${ret(340, 480, 31.5, 35, BRANCO)}${ret(340, 480, -35, -31.5, BRANCO)}${riscos}${redondo}<path d="${d}" fill="${BRANCO}" fill-rule="evenodd" clip-path="url(#e)"/>${ret(cx - m, cx + m, -m, -120, '#f7dc1c')}`);
}

// ドラシエル
const SHI = [[[0.1, 0.1], [0.35, 0.22]], [[0.05, 0.4], [0.3, 0.52]], [[0.15, 1], [0.65, 0.82], [0.95, 0.25]]];
const E = [[[0.05, 0.15], [0.95, 0.15]], [[0.5, 0.15], [0.5, 0.9]], [[0, 0.9], [1, 0.9]]];
const RU = [[[0.3, 0.05], [0.3, 0.7], [0.05, 1]], [[0.55, 0], [0.55, 0.95], [0.95, 0.6]]];

export default {
  fera: 'draciel',
  ajuste: (texto) => ['aura', 'glow', 'particles', 'ground', 'shield-back', 'shield-front'].reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto),
  adesivos: (ficha, arte) => ({
    anel: adesivoAnel(ficha),
    // Yellow rim, orange disc and black lettering, as on this toy.
    chip: adesivoChip(arte, { aro: '#f3df1b', kana: [KANA[0], KANA[1], SHI, E, RU] }).replace('fill="#f7d90f"', 'fill="#ee7d1c"').replaceAll('stroke="#fff" stroke-width="2.6"', 'stroke="#1a1a14" stroke-width="2.4"'),
  }),
};
