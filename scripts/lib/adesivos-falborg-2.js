// Stickers of the 3D Falborg 2, in the colours of the anime frame, with our own falcon (D-088).
import { poli, sangria, svg } from './adesivos-bey.js';

const VERMELHO = '#a01f38';
const CORES = { vermelho: VERMELHO, amarelo: '#d3ae1c', branco: '#b9b9b8', lanca: '#d9b41c' };

function adesivoAnel({ anel: { centro, adesivos } }) {
  const [cx, cy] = centro;
  // One traced quarter, repeated on the four blades.
  const corpo = Object.entries(adesivos).map(([n, l]) => poli(l, CORES[n], sangria(CORES[n]))).join('')
    + '<path d="M512 470L606 640" stroke="#4d4513" stroke-width="4" fill="none"/>';
  return svg([cx, cy], 750, 2048, CORES.vermelho, [0, 90, 180, 270].map((g) => `<g transform="rotate(${g} ${cx} ${cy})">${corpo}</g>`).join(''));
}

// Falcon of the frame, in a circle of 128: big raised wing on the left, short one on the right, claws low on the left.
const AVE = [
  ['#0d5c9c', [[-68, 20], [-74, -8], [-62, -44], [-34, -76], [2, -90], [-8, -66], [12, -70], [-2, -46], [16, -46], [2, -22], [-6, 4], [-30, 8], [-44, 16]]],
  ['#0a467c', [[-68, 20], [-58, -14], [-34, -44], [-8, -66], [-24, -34], [-14, -36], [-30, -12], [-20, -12], [-44, 16]]],
  ['#1b64ae', [[24, -8], [40, -30], [62, -40], [88, -36], [94, -18], [70, -6], [48, 2], [26, 8]]],
  ['#1a1d33', [[20, 8], [48, 2], [92, -14], [70, 6], [40, 16], [16, 22]]],
  ['#2b86c8', [[-20, 0], [0, -18], [20, -8], [28, 8], [18, 34], [6, 58], [-14, 48], [-10, 24], [-26, 16]]],
  ['#6fb6df', [[-6, -2], [8, -8], [14, 8], [4, 34], [-4, 22]]],
  ['#1c5d8a', [[-2, 44], [16, 34], [8, 72], [-10, 66], [-14, 48]]],
  ['#c98d2a', [[-36, 14], [-14, 18], [-14, 40], [-28, 52], [-40, 36]]],
  ['#7d4a1c', [[-54, 34], [-38, 28], [-28, 52], [-40, 60], [-52, 54]]],
  ['#d2571f', [[-74, 44], [-54, 34], [-50, 56], [-60, 72], [-66, 58], [-80, 66]]],
  ['#e58b62', [[-50, 56], [-36, 52], [-32, 70], [-44, 84], [-48, 70], [-60, 76]]],
  ['#a01f38', [[-92, 10], [-84, -14], [-76, 6], [-74, 36], [-80, 54], [-88, 40]]],
];

function adesivoChip() {
  // The yellow ends in a small wave at the bottom, as in the frame.
  const borda = Array.from({ length: 120 }, (_, i) => (i * Math.PI) / 60).map((a) => [a, 102 - 9 * Math.max(0, Math.cos((a - 1.45) * 4.2)) * (Math.abs(a - 1.45) < 0.37 ? 1 : 0)]);
  return svg([0, 0], 128, 1024, VERMELHO, `<circle r="130" fill="${VERMELHO}"/>${poli(borda.map(([a, r]) => [Math.cos(a) * r, Math.sin(a) * r]), '#f2d90f', 'stroke="#7c1a1c" stroke-width="4"')}`
    + AVE.map(([cor, l]) => poli(l, cor, 'stroke="#123047" stroke-width="1.2" stroke-linejoin="round"')).join(''));
}

export default {
  fera: 'falborg',
  ajuste: (texto) => texto,
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), chip: adesivoChip() }),
};
