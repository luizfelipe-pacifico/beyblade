// Stickers of the 3D Driger G, with our own lettering and tiger (D-088).
import { adesivoChip, KANA, LETRAS, marca, poli, rad, radial, sangria, svg } from './adesivos-bey.js';

const AZUL = ['#0868c4', '#2c1a86'];
const VERMELHO = '#d3171a';
const VINHO = '#3a110e';
const AMARELO = '#e8dc22';
// Letters and their widths: narrow I, a half space before the large G.
const NOME = [['D', 1], ['R', 1], ['I', 0.2], ['G', 1], ['E', 0.95], ['R', 1], [' ', 0.12], ['G', 1.35]];
const GLIFOS = { ...LETRAS, I: [[[0.5, 0], [0.5, 1]]], ' ': [] };
// Our tiger: a tribal head with the mane torn by the wind, in a unit circle and facing left.
const TIGRE = [
  [[-0.9, -0.44], [-0.6, -0.36], [-0.32, -0.52], [-0.12, -0.55], [-0.2, -0.86], [0.08, -0.58], [0.34, -0.7], [0.68, -0.62], [1.12, -0.34], [0.7, -0.44], [0.46, -0.42], [0.8, -0.3], [1.02, -0.08], [0.64, -0.22], [0.46, -0.16], [0.42, -0.04], [0.68, -0.02], [0.4, 0.1], [0.24, 0.1], [0.12, 0.22], [0.12, 0.4], [0.02, 0.62], [-0.2, 0.74], [-0.42, 0.72], [-0.58, 0.58], [-0.36, 0.58], [-0.3, 0.44], [-0.48, 0.38], [-0.7, 0.4], [-0.8, 0.22], [-0.95, -0.02], [-0.98, -0.26]],
  [[-0.76, -0.08], [-0.6, -0.08], [-0.52, 0.06], [-0.58, 0.18], [-0.7, 0.14]],
  [[-0.42, -0.32], [-0.2, -0.38], [-0.28, -0.24]],
  [[-0.38, -0.12], [-0.12, -0.14], [0.02, -0.26], [-0.02, -0.08], [-0.28, 0]],
  [[-0.38, 0.06], [-0.08, 0.04], [0.12, -0.12], [0.06, 0.08], [-0.18, 0.16]],
  [[-0.36, 0.24], [-0.08, 0.24], [0.1, 0.14], [0, 0.32], [-0.24, 0.34]],
];

function letreiro({ raio, angulo, altura, abertura }, traco) {
  const folga = 0.3;
  const passo = abertura / (NOME.reduce((s, [, w]) => s + w + folga, 0) - folga);
  let x = 0;
  return NOME.map(([letra, w]) => {
    const alto = w > 1 ? 1.2 : 1;
    const linhas = GLIFOS[letra].map((t) => {
      const l = t.flatMap((q, j) => (j ? [0.25, 0.5, 0.75, 1].map((u) => [t[j - 1][0] + (q[0] - t[j - 1][0]) * u, t[j - 1][1] + (q[1] - t[j - 1][1]) * u]) : [q])).map(([u, v]) => {
        const a = rad(angulo + abertura / 2 - (x + (letra === 'I' ? 0.5 : u) * w + 0.3 * (0.5 - v)) * passo);
        const r = raio + altura * alto * (0.5 - v);
        return [(Math.cos(a) * r).toFixed(3), (-Math.sin(a) * r).toFixed(3)].join(',');
      });
      return `<polyline points="${l.join(' ')}" fill="none" stroke="#f1eff5" stroke-width="${traco * (w > 1 ? 1.25 : 1)}" stroke-linejoin="miter"/>`;
    });
    x += w + folga;
    return linhas.join('');
  }).join('');
}

// Millimeters of the sheet, y up → y down. The three claws share the same drawing.
const virar = (l) => l.map(([x, y]) => [x * 10, -y * 10]);
const borda = (cor) => sangria(cor).replace('width="5"', 'width="4"');

function adesivoAnel({ anel: a }) {
  const [[cx, cy], meio] = a.quadro;
  const defs = `<defs>${radial('a', [0, 0], 132, 176, AZUL)}<linearGradient id="v" gradientUnits="userSpaceOnUse" x1="20" y1="-160" x2="108" y2="-200"><stop offset="0.25" stop-color="${VINHO}"/><stop offset="1" stop-color="${VERMELHO}"/></linearGradient></defs>`;
  const { em: [mx, my], raio, giro } = a.marca;
  const corpo = [['vermelho', 'url(#v)'], ['azul', 'url(#a)'], ['amarelo', AMARELO]].map(([n, cor]) => poli(virar(a[n]), cor, borda(cor))).join('')
    + a.emblema.map((l) => poli(virar(l), '#f0e9e2')).join('')
    + `<g transform="scale(10)">${letreiro(a.letreiro, 0.2)}</g>` + marca(TIGRE, [mx * 10, -my * 10], raio * 10, giro);
  return svg([cx * 10, -cy * 10], meio * 10, 2048, '#2c1a86', defs + corpo);
}

// Seen from below. The marks of the two sides mirror each other, as on the toy.
function adesivoBase({ base: b }) {
  const [r0, r1] = b.gradiente;
  const defs = `<defs>${radial('a', [0, 0], r0 * 10, r1 * 10, AZUL)}${radial('v', [0, 0], 138, 160, [VERMELHO, '#9c1512'])}</defs>`;
  const { em: [mx, my], raio, giro } = b.marca;
  const flanco = poli(virar(b.vermelho.map(([x, y]) => [-x, y])), 'url(#v)', borda('url(#v)'));
  const lado = `${flanco}${marca(TIGRE, [-mx * 10, -my * 10], raio * 10, giro)}`;
  const meia = `${poli(virar(b.azul), 'url(#a)', borda('url(#a)'))}${lado}<g transform="scale(-1 1)">${lado}</g><g transform="scale(10)">${letreiro(b.letreiro, 0.21)}</g>`;
  return svg([0, 0], b.quadro * 10, 2048, '#2c1a86', defs + [0, 180].map((g) => `<g transform="rotate(${g})">${meia}</g>`).join(''));
}

// ドライガー
const I = [[[0.85, 0], [0.5, 0.35], [0.05, 0.6]], [[0.52, 0.35], [0.52, 1]]];
const GA = [[[0.05, 0.3], [0.78, 0.3], [0.7, 0.95], [0.52, 0.9]], [[0.4, 0], [0.36, 0.5], [0.05, 1]], [[0.84, 0], [0.9, 0.14]], [[0.97, -0.04], [1.03, 0.1]]];
const [DO, RA, , TRACO] = KANA;

export default {
  fera: 'driger',
  // The glow and the sparks stay out: on the sticker the tiger sits on flat yellow.
  ajuste: (texto) => ['aura', 'particles'].reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto).replaceAll('url(#dr-halo)', 'none'),
  adesivos: (ficha, arte) => ({
    anel: adesivoAnel(ficha),
    base: adesivoBase(ficha),
    chip: adesivoChip(arte, { aro: '#dc2620', kana: [DO, RA, I, GA, TRACO] }).replaceAll('stroke="#fff" stroke-width="2.6"', 'stroke="#1c0b08" stroke-width="2.6"'),
  }),
};
