// Stickers of the 3D Galeon 2 EG, with our own lettering and lion (D-088). The base has none in the anime.
import { adesivoMotor, arco, LETRAS, poli, rad, sangria, svg } from './adesivos-bey.js';

const AMARELO = '#fbe30c';
const L = [[[0.05, 0], [0.05, 1], [1, 1]]];
const NOME = [...'GALEON'].map((c) => (c === 'L' ? L : LETRAS[c]));
const ponto = (r, a) => [Math.cos(rad(a)) * r, Math.sin(rad(a)) * r];

// One third of the ring in pixels of the straightened photo: the wing, the flame of the head and the eye.
function adesivoAnel({ anel: a }) {
  const [cx, cy] = a.centro;
  const borda = (cor) => sangria(cor).replace('width="5"', 'width="4"');
  const paradas = (l) => l.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  const defs = `<defs><radialGradient id="a" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="500">${paradas([[0.62, '#3a1430'], [0.7, '#74295a'], [0.8, '#c24a8c'], [0.88, '#c24d8a'], [1, '#7d2f62']])}</radialGradient>`
    + `<linearGradient id="c" gradientUnits="userSpaceOnUse" x1="915" y1="470" x2="1075" y2="610">${paradas([[0.05, '#3f2288'], [0.35, '#6b2c93'], [0.58, '#b8429c'], [1, '#f08ab0']])}</linearGradient>`
    + `<linearGradient id="d" gradientUnits="userSpaceOnUse" x1="950" y1="520" x2="1070" y2="600">${paradas([[0.2, AMARELO], [0.6, '#f9b52c'], [1, '#f6a13c']])}</linearGradient>`
    + '<pattern id="r" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="1.7" cy="1.7" r="0.95" fill="#2a0d22"/></pattern>'
    + `<radialGradient id="m" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="500">${paradas([[0.62, '#fff'], [0.78, '#555'], [0.86, '#222'], [1, '#999']])}</radialGradient><mask id="n"><rect x="500" y="60" width="640" height="640" fill="url(#m)"/></mask></defs>`;
  const texto = { centro: a.centro, ...a.letreiro, italico: 0.36, folga: 0.34 };
  const letras = (cor, traco, dx, dy) => `<g transform="translate(${dx} ${dy})">${arco(NOME, { ...texto, traco, cor })}</g>`;
  const corpo = poli(a.adesivo_asa, 'url(#a)', borda('url(#a)')) + `<g mask="url(#n)" opacity="0.8">${poli(a.adesivo_asa, 'url(#r)')}</g>`
    + a.raios.map((q) => poli(q, AMARELO)).join('')
    + [2, 4, 6].map((d) => letras('#140a10', 6.6, d * 0.5, d)).join('') + letras('#f7f3ec', 6.2, 0, 0)
    + poli(a.chama, 'url(#c)', borda('url(#c)')) + poli(a.chama_amarela, 'url(#d)', 'stroke="#c8701c" stroke-width="0.8"')
    + poli(a.olho, AMARELO, borda(AMARELO));
  const [q, meio] = a.quadro;
  return svg(q, meio, 2048, '#c24a8c', defs + corpo);
}

// ガルオン
const KANA = [
  [[[0.05, 0.3], [0.78, 0.3], [0.7, 0.95], [0.52, 0.9]], [[0.4, 0], [0.36, 0.5], [0.05, 1]], [[0.84, 0], [0.9, 0.14]], [[0.97, -0.04], [1.03, 0.1]]],
  [[[0.25, 0.1], [0.24, 0.6], [0.02, 0.98]], [[0.58, 0.02], [0.58, 0.95], [1, 0.6]]],
  [[[0.05, 0.3], [0.95, 0.3]], [[0.65, 0], [0.65, 1], [0.48, 0.92]], [[0.6, 0.34], [0.05, 0.85]]],
  [[[0.08, 0.1], [0.35, 0.28]], [[0.05, 0.98], [0.55, 0.85], [0.95, 0.3]]],
];

// Yellow disc with four notches on a blue rim; the lion crosses the edge.
// Our lion: black, seen from the front, with a mane of white and lavender fire.
const juba = (cx, cy, r0, r1, n, torce, cor) => poli(Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / n) * 180, r = i % 2 ? r0 : r1 * (1 - 0.16 * ((i * 7) % 5) / 4);
  return [cx + Math.cos(rad(a + (i % 2 ? 0 : torce))) * r, cy + Math.sin(rad(a + (i % 2 ? 0 : torce))) * r];
}), cor);
const PRETO = '#17131c';
const caminho = (d, cor, extra = '') => `<path d="${d}" fill="${cor}" ${extra}/>`;
const pata = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${caminho('M-9 -24C-14 -8 -20 0 -19 8L-15 14L-10 9L-6 16L-1 10L4 16L8 9L13 12C15 2 10 -8 9 -24Z', PRETO)}${caminho('M-6 -10L0 -22L4 -8L-1 2Z', '#d8402e')}${caminho('M-8 -14L-3 -26L-2 -12ZM5 -10L8 -24L10 -8Z', '#e9c62e')}</g>`;
const LEAO = [
  caminho('M46 -78C84 -66 80 -44 66 -30C52 -14 62 -2 82 4', 'none', `stroke="${PRETO}" stroke-width="4"`),
  juba(84, 22, 9, 25, 9, 14, '#8d80c6') + juba(80, 34, 7, 19, 8, -12, '#f4f1fd') + juba(62, 48, 5, 15, 7, 12, '#d9d2f2'),
  caminho('M-22 -92C14 -100 42 -84 48 -58C52 -36 48 -8 60 10L70 16L62 24L52 20L44 26L36 20C38 4 28 -18 22 -34L-10 -30Z', PRETO),
  caminho('M-60 -10L-34 6L-58 18L-66 26L-83 26L-80 6ZM-16 -8L18 -30L26 8L20 36L-4 36L-14 18Z', PRETO),
  juba(-38, -26, 44, 70, 19, 7, '#7c6fbb') + juba(-39, -24, 38, 62, 17, -7, '#b4a8de') + juba(-38, -26, 30, 54, 16, 8, '#f8f6ff') + juba(-37, -20, 24, 37, 13, -8, '#a69ad6'),
  pata(-74, 34, 0.95) + pata(8, 54, 1.25),
  caminho('M-54 -44L-36 -56L-20 -44L-14 -22L-22 -2L-34 8L-48 0L-58 -22Z', PRETO),
  caminho('M-46 -6L-28 -8L-26 2L-34 9L-44 5Z', '#c5221f') + caminho('M-44 -6L-42 0L-39 -6ZM-33 -7L-31 -1L-28 -8Z', '#fff'),
  caminho('M-37 -78L-26 -58L-33 -36L-42 -36L-48 -58Z', '#dfbe35') + caminho('M-37 -70L-31 -57L-36 -42L-43 -57Z', '#1f7f76') + caminho('M-37 -54L-33 -44L-37 -38L-41 -45Z', '#d8402e'),
  caminho('M-55 -30L-42 -24L-52 -21ZM-17 -31L-30 -24L-20 -22Z', '#f2d531'),
].join('');

// Yellow disc with four notches on a blue rim; the lion crosses the edge.
function adesivoChip() {
  const degraus = [[-62, 96], [-32, 104], [40, 96], [62, 104], [122, 96], [212, 104], [230, 96]];
  const passos = [];
  degraus.forEach(([g, r], i) => {
    const fim = degraus[i + 1]?.[0] ?? degraus[0][0] + 360;
    for (let v = g; v < fim + 3; v += 3) passos.push(ponto(r, Math.min(v, fim)));
  });
  const letras = KANA.map((g, i) => g.map((t) => `<polyline points="${t.map(([x, y]) => [((i - 2) * 13 + x * 10.5).toFixed(1), (y * 10.5 - Math.abs(i - 1.5) ** 2 * 0.6).toFixed(1)].join(',')).join(' ')}" fill="none" stroke="#fff" stroke-width="2.3"/>`).join('')).join('');
  return svg([0, 0], 128, 1024, '#1b67b4', `${poli(passos, AMARELO, 'stroke="#0b0b10" stroke-width="4"')}${LEAO}<g transform="translate(0 109.5)">${letras}</g>`);
}

// Right-spin engine gear: same print as the red one, in blue, with 右回転 and "right spin" in yellow.
const KANJI = [
  [[[0, 0.25], [1, 0.25]], [[0.5, 0], [0.35, 0.45], [0, 0.85]], [[0.35, 0.5], [0.9, 0.5], [0.9, 1], [0.35, 1], [0.35, 0.5]]],
  [[[0.05, 0.05], [0.95, 0.05], [0.95, 1], [0.05, 1], [0.05, 0.05]], [[0.32, 0.33], [0.68, 0.33], [0.68, 0.7], [0.32, 0.7], [0.32, 0.33]]],
  [[[0, 0.15], [0.45, 0.15]], [[0.22, 0], [0.22, 1]], [[0.05, 0.35], [0.4, 0.35], [0.4, 0.6], [0.05, 0.6], [0.05, 0.35]], [[0, 0.8], [0.45, 0.8]], [[0.58, 0.15], [0.95, 0.15]], [[0.52, 0.45], [1, 0.45]], [[0.72, 0.45], [0.58, 0.92], [0.95, 0.88]], [[0.86, 0.7], [1, 1]]],
];
const LATINO = { R: LETRAS.R, I: [[[0.5, 0], [0.5, 1]]], G: LETRAS.G, H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]], P: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]]], N: LETRAS.N, ' ': [] };
function motor() {
  const linha = (glifos, y, k, traco) => `<g transform="translate(${-glifos.length * k * 0.62} ${y})">${glifos.map((g, i) => g.map((t) => `<polyline points="${t.map(([x, v]) => `${(i * k * 1.25 + x * k).toFixed(1)},${(v * k * 1.1).toFixed(1)}`).join(' ')}" fill="none" stroke="#e8dc3a" stroke-width="${traco}"/>`).join('')).join('')}</g>`;
  const base = adesivoMotor();
  const fim = base.lastIndexOf('<g transform="translate(');  // drops "LEFT SPIN"
  return `${base.slice(0, fim).replaceAll('#d3191f', '#12309a').replaceAll('#5a0a0d', '#0a1a52')}${linha(KANJI, 24, 21, 3.4)}${linha([...'RIGHT SPIN'].map((c) => LATINO[c]), 58, 9, 2.2)}</svg>`;
}

export default {
  fera: 'galeon',
  ajuste: (texto) => texto, // the chip has its own lion, drawn above
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), chip: adesivoChip(), motor: motor() }),
};
