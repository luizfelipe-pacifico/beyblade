// Stickers of the 3D Dragoon V2, with our own lettering, dragon marks and flames (D-088).
import { arco, dragaoDoChip, duas, KANA, LETRAS, poli, rad, radial, sangria, svg } from './adesivos-bey.js';

const L = {
  ...LETRAS,
  M: [[[0, 1], [0, 0], [0.5, 0.55], [1, 0], [1, 1]]], W: [[[0, 0], [0.15, 1], [0.5, 0.35], [0.85, 1], [1, 0]]], I: [[[0.5, 0], [0.5, 1]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], L: [[[0, 0], [0, 1], [1, 1]]],
  S: [[[1, 0.12], [0.8, 0], [0.2, 0], [0, 0.14], [0, 0.36], [0.2, 0.48], [0.8, 0.52], [1, 0.64], [1, 0.86], [0.8, 1], [0.2, 1], [0, 0.88]]], K: [[[0, 0], [0, 1]], [[1, 0], [0, 0.55]], [[0.3, 0.4], [1, 1]]], V: [[[0, 0], [0.5, 1], [1, 0]]], ' ': [],
  1: [[[0.3, 0.2], [0.55, 0], [0.55, 1]]], 2: [[[0, 0.2], [0.2, 0], [0.8, 0], [1, 0.25], [0, 1], [1, 1]]], 3: [[[0, 0.08], [0.8, 0], [1, 0.25], [0.5, 0.48], [1, 0.72], [0.8, 1], [0, 0.92]]],
  5: [[[1, 0], [0.1, 0], [0.05, 0.45], [0.8, 0.42], [1, 0.7], [0.8, 1], [0, 0.92]]], 6: [[[0.8, 0], [0.1, 0.5], [0, 0.75], [0.25, 1], [0.8, 1], [1, 0.72], [0.8, 0.48], [0.1, 0.55]]],
};
const letras = (s) => [...s].map((c) => L[c]);
const DRAGOON = letras('DRAGOON');
// この面下向きで, 反発!!, 引き合う!!: strokes in a 1 × 1 box.
const J = {
  ko: [[[0.2, 0.15], [0.8, 0.2]], [[0.15, 0.6], [0.3, 0.88], [0.9, 0.88]]], no: [[[0.55, 0.15], [0.35, 0.8], [0.08, 0.65], [0.3, 0.2], [0.8, 0.2], [0.95, 0.55], [0.6, 0.95]]],
  men: [[[0, 0.05], [1, 0.05]], [[0.5, 0.05], [0.4, 0.25]], [[0.08, 0.25], [0.92, 0.25], [0.92, 1], [0.08, 1], [0.08, 0.25]], [[0.36, 0.25], [0.36, 1]], [[0.64, 0.25], [0.64, 1]]],
  shita: [[[0, 0.08], [1, 0.08]], [[0.5, 0.08], [0.5, 1]], [[0.55, 0.35], [0.85, 0.55]]], muku: [[[0.5, 0], [0.38, 0.2]], [[0.08, 1], [0.08, 0.22], [0.92, 0.22], [0.92, 1]], [[0.33, 0.45], [0.67, 0.45], [0.67, 0.75], [0.33, 0.75], [0.33, 0.45]]],
  ki: [[[0.1, 0.2], [0.85, 0.12]], [[0.1, 0.42], [0.9, 0.34]], [[0.4, 0], [0.75, 0.62]], [[0.15, 0.7], [0.4, 0.98], [0.8, 0.92]]], de: [[[0.05, 0.15], [0.95, 0.1], [0.45, 0.45], [0.5, 0.85], [0.85, 0.95]], [[0.75, 0.4], [0.82, 0.55]]],
  han: [[[0.05, 0.05], [0.95, 0.05]], [[0.2, 0.05], [0.18, 0.6], [0, 1]], [[0.35, 0.32], [0.85, 0.32], [0.35, 1]], [[0.42, 0.45], [0.95, 1]]], hatsu: [[[0.1, 0.1], [0.4, 0.08], [0, 0.45]], [[0.6, 0], [0.98, 0.42]], [[0.25, 0.42], [0.75, 0.42]], [[0.1, 0.64], [0.9, 0.64]], [[0.38, 0.42], [0.35, 0.75], [0.05, 1]], [[0.62, 0.42], [0.62, 0.98], [0.95, 0.95]]],
  hiku: [[[0.05, 0.05], [0.5, 0.05], [0.5, 0.35], [0.1, 0.35], [0.05, 0.6], [0.5, 0.6], [0.45, 0.98], [0.25, 0.92]], [[0.85, 0], [0.85, 1]]], au: [[[0, 0.42], [0.5, 0], [1, 0.42]], [[0.3, 0.42], [0.7, 0.42]], [[0.2, 0.6], [0.8, 0.6], [0.8, 1], [0.2, 1], [0.2, 0.6]]],
  u: [[[0.35, 0.02], [0.65, 0.12]], [[0.15, 0.38], [0.6, 0.28], [0.85, 0.5], [0.45, 1]]], ex: [[[0.35, 0], [0.35, 0.68]], [[0.35, 0.86], [0.35, 1]], [[0.7, 0], [0.7, 0.68]], [[0.7, 0.86], [0.7, 1]]],
};
const REPELE = ['ko', 'no', 'men', 'shita', 'muku', 'ki', 'de', 'han', 'hatsu', 'ex'].map((c) => J[c]);
const ATRAI = ['ko', 'no', 'men', 'shita', 'muku', 'ki', 'de', 'hiku', 'ki', 'au', 'u', 'ex'].map((c) => J[c]);
// `arco` rounds to a tenth of a unit: lettering in millimeters is drawn 20 times larger and scaled back.
const arcoMm = (g, o) => `<g transform="scale(0.05)">${arco(g, { ...o, raio: o.raio * 20, altura: o.altura * 20, traco: o.traco * 20 })}</g>`;
const linear = (id, [x1, y1], [x2, y2], cores) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${cores.map(([p, c]) => `<stop offset="${p}" stop-color="${c}"/>`).join('')}</linearGradient>`;
// ノーマルバージョン
const NORMAL = [[[[0.8, 0], [0.55, 0.65], [0.1, 1]]], KANA[3], [[[0.05, 0.15], [0.95, 0.15], [0.45, 0.7]], [[0.3, 0.5], [0.65, 0.95]]], [[[0.3, 0.1], [0.28, 0.6], [0.05, 1]], [[0.55, 0], [0.55, 0.95], [1, 0.55]]],
  [[[0.3, 0.2], [0.05, 0.95]], [[0.6, 0.2], [0.9, 0.95]], [[0.8, 0], [0.86, 0.15]], [[0.97, 0], [1.03, 0.15]]], KANA[3], [[[0.15, 0.1], [0.4, 0.22]], [[0.05, 0.42], [0.3, 0.54]], [[0.15, 1], [0.65, 0.82], [0.95, 0.3]], [[0.75, 0], [0.82, 0.15]]],
  [[[0.2, 0.35], [0.8, 0.35], [0.8, 1], [0.2, 1]], [[0.25, 0.67], [0.8, 0.67]]], KANA[4]];
const BRANCO = '#ecebec';

// Our claw mark on the flame: a long blade with the curled dragon at its foot (pixels of the ring photo).
const LAMINA = 'M762 178C786 198 812 222 827 243C836 256 842 270 848 280L853 276C856 290 855 306 850 318C846 327 840 333 833 334L838 325L828 331L829 324L818 333L806 330L810 322L802 317L808 310L799 303L805 296L797 286L804 276C803 256 798 238 789 222C781 206 772 192 762 178Z';
const OLHOS = 'M816 255C826 252 836 260 834 270L828 264L829 275C821 278 814 272 814 264ZM812 292C819 284 829 287 830 296L824 293C817 294 817 301 822 303L830 301C831 309 823 314 815 310C809 306 808 298 812 292ZM836 285L842 292L837 303L834 294ZM826 318L836 309L834 319Z';

// Clouds of one colour, for the printed fire: noise cut into blots by the alpha.
const nuvem = (id, fx, fy, semente, [r, g, b], ganho, corte) => `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="3" seed="${semente}"/><feColorMatrix values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${ganho} 0 0 0 ${corte}"/></filter>`;

function anel({ anel: a }) {
  const c = a.centro;
  const defs = linear('f', [668, 72], [828, 372], [[0, '#f2d21c'], [0.12, '#f0b81e'], [0.2, '#ee6a22'], [0.38, '#ec5a25'], [0.55, '#dd2f22'], [0.82, '#c51f20'], [1, '#c02022']])
    + linear('d', [485, 0], [700, 0], [[0, '#141012'], [0.36, '#1d0f12'], [0.62, '#a01a22'], [0.76, '#d81f28'], [1, '#df2029']])
    + `<clipPath id="c"><polygon points="${a.chama.map((p) => p.join(',')).join(' ')}"/></clipPath>`
    + linear('t', [745, 190], [805, 345], [[0, '#000'], [0.4, '#888'], [1, '#fff']]) + linear('u', [690, 80], [790, 280], [[0, '#fff'], [0.6, '#bbb'], [1, '#000']])
    + '<mask id="mt" maskUnits="userSpaceOnUse" x="640" y="50" width="240" height="340"><rect x="640" y="50" width="240" height="340" fill="url(#t)"/></mask><mask id="mu" maskUnits="userSpaceOnUse" x="640" y="50" width="240" height="340"><rect x="640" y="50" width="240" height="340" fill="url(#u)"/></mask>'
    + nuvem('n1', 0.026, 0.03, 11, [0.055, 0.03, 0.035], 5.5, -2.75) + nuvem('n2', 0.05, 0.014, 4, [0.98, 0.66, 0.16], 4.5, -2.25) + nuvem('n3', 0.045, 0.016, 23, [0.8, 0.16, 0.1], 4.5, -2.2);
  const camada = (f, m) => `<g mask="url(#${m})"><rect x="640" y="50" width="240" height="340" filter="url(#${f})"/></g>`;
  const chama = poli(a.chama, 'url(#f)', sangria('url(#f)')) + `<g clip-path="url(#c)">${camada('n3', 'mu')}${camada('n2', 'mu')}${camada('n1', 'mt')}</g>`
    + `<path d="${LAMINA}" fill="#f7f5f2"/><path d="${OLHOS}" fill="#b81d20"/>`
    + arco(DRAGOON, { centro: [762, 268], raio: 95, angulo: -52, abertura: 24, altura: 8, traco: 1.2, folga: 0.42, cor: '#f3e3e0' });
  const verde = poli(a.verde, '#17804b', sangria('#17804b'));
  const modulo = chama + verde;
  const faixa = poli(a.dragoon, 'url(#d)', sangria('url(#d)')) + '<path d="M500 233L510 301" stroke="#f3f0ea" stroke-width="7"/>'
    + arco(DRAGOON, { centro: c, ...a.letreiro, traco: 2.3, cor: '#f6eceb' });
  return svg(c, 600, 2048, BRANCO, `<defs>${defs}</defs>${duas(faixa, c)}${[0, 90, 180, 270].map((g) => `<g transform="rotate(${g} ${c.join(' ')})">${modulo}</g>`).join('')}`);
}

const AZUL = ['#1b96dc', '#3a2c8c'];
// Our little flying dragon: head to the left, raised wing of plumes and a torn tail.
const DRAGAOZINHO = 'M-0.95 0.05L-0.6 -0.2L-0.32 -0.18C-0.3 -0.5 -0.2 -0.75 0 -1C-0.02 -0.72 0.02 -0.55 0.1 -0.42C0.15 -0.65 0.28 -0.82 0.48 -0.95C0.38 -0.68 0.38 -0.5 0.42 -0.32C0.55 -0.45 0.72 -0.5 0.95 -0.5C0.72 -0.3 0.6 -0.1 0.52 0.12C0.68 0.12 0.82 0.18 0.95 0.3C0.65 0.3 0.45 0.4 0.3 0.6C0.2 0.75 0.1 0.88 -0.1 0.98C0 0.75 0 0.6 -0.05 0.45C-0.2 0.6 -0.38 0.68 -0.6 0.7C-0.42 0.52 -0.34 0.38 -0.32 0.2C-0.5 0.22 -0.7 0.18 -0.95 0.05Z';
const texto = (l) => l.map((q) => q.map((n) => n.toFixed(3)).join(',')).join(' ');

// In millimeters, seen from below: x = axis of the latches, y down.
function base({ base: b }) {
  const um = b.adesivo.map(([x, y]) => [y, x]);
  const { raio, angulo, abertura, altura } = b.letreiro;
  const quatro = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => {
    const g = (Math.atan2(-sy * Math.sin(rad(90 - angulo)), sx * Math.cos(rad(90 - angulo))) * 180) / Math.PI;
    return `<polygon points="${texto(um.map(([x, y]) => [x * sx, y * sy]))}" fill="url(#a)" stroke="url(#a)" stroke-width="0.25"/>`
      + arcoMm(DRAGOON, { centro: [0, 0], raio, abertura, altura, angulo: g, traco: 0.17, cor: '#f4f6fb', folga: 0.42 });
  });
  return svg([0, 0], 17, 2048, BRANCO, `<defs>${radial('a', [0, 0], 9.6, 12.2, AZUL)}</defs>${quatro.join('')}`);
}

function suporte({ suporte: s }, azul, fundo) {
  const e = fundo ? 1 : -1; // y of the drawing grows downward; the lower face is mirrored
  const p = (r, g) => [Math.cos(rad(g)) * r, Math.sin(rad(g)) * r * e];
  const cores = azul ? [[0, '#33297f'], [0.3, '#2c3c9c'], [0.55, '#1e84cf'], [1, '#1c9ade']] : [[0, '#cf2127'], [0.32, '#dc3a26'], [0.6, '#ef8a24'], [1, '#f5b52a']];
  const corpo = s.barbatanas.map((b, i) => {
    const id = `s${i}`;
    const em = p(16.75, b + 11.5);
    return `<defs>${linear(id, p(16, b), p(18.2, b + 29), cores)}</defs><polygon points="${texto(s.adesivo.map(([r, g]) => p(r, b + g)))}" fill="url(#${id})" stroke="url(#${id})" stroke-width="0.4"/>`
      + arcoMm(DRAGOON, { centro: [0, 0], raio: 15.35, angulo: -e * (b + 11.5), abertura: 14.5, altura: 0.7, traco: 0.1, folga: 0.42, italico: 0.1, cor: '#fbf6f2' })
      + `<g transform="translate(${em.map((n) => n.toFixed(2)).join(' ')}) rotate(${(e * (b + 9) + 90).toFixed(1)}) scale(1.05)"><path d="${DRAGAOZINHO}" fill="#fbf6f2"/></g>`;
  });
  return svg([0, 0], 22, 1024, azul ? '#1e84cf' : '#dc3a26', corpo.join(''));
}

function disco({ disco: d }, norte) {
  const [r0, r1] = d.adesivo;
  const cor = norte ? '#26307f' : '#cf1f22';
  const c = { centro: [0, 0], raio: (r0 + r1) / 2, cor: '#efe7e2' };
  const glifo = norte ? 'M-0.42 0.5V-0.5L0.42 0.5V-0.5' : 'M0.4 -0.26Q0.36 -0.5 0 -0.5Q-0.4 -0.5 -0.4 -0.24Q-0.4 -0.06 0 0Q0.42 0.06 0.42 0.26Q0.42 0.5 0 0.5Q-0.38 0.5 -0.42 0.24';
  const polos = (m) => [-1, 1].map((s) => `<g transform="rotate(${90 - m - s * 38}) translate(0 ${-c.raio}) scale(1.35)"><path d="${glifo}" fill="none" stroke="${c.cor}" stroke-width="0.32"/></g>`).join('');
  const anelCor = `<circle r="${(r0 + r1) / 2}" fill="none" stroke="${cor}" stroke-width="${r1 - r0 + 0.8}"/>`;
  return svg([0, 0], 17, 1024, cor, anelCor + polos(90) + polos(270)
    + arcoMm(letras('MAGNE WEIGHTDISK'), { ...c, angulo: 90, abertura: 60, altura: 1.05, traco: 0.23, folga: 0.42 })
    + arcoMm(norte ? ATRAI : REPELE, { ...c, angulo: 270, abertura: norte ? 61 : 56, altura: 1.35, traco: 0.17, italico: 0, folga: 0.28 }));
}

function nucleo() {
  const linha = (s, x0, x1, y, h, w, cor) => letras(s).map((g, i) => {
    const passo = (x1 - x0) / s.length;
    return g.map((t) => `<polyline points="${texto(t.map(([x, y2]) => [x0 + passo * (i + x * 0.74), y + y2 * h]))}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linejoin="round"/>`).join('');
  }).join('');
  const corpo = '<circle r="130" fill="#d8352b"/><circle r="103" fill="#f1ece2"/>'
    + linha('NEO', -36, 50, -87, 20, 7, '#0f6a45')
    + '<path d="M-8 -43H-46Q-61 -43 -61 -31V-25Q-61 -14 -46 -12L-30 -9Q-17 -7 -17 3V8Q-17 18 -31 18H-70" fill="none" stroke="#0b7c49" stroke-width="22"/>'
    + '<path d="M71 -43H34Q16 -43 16 -26V2Q16 18 34 18H60V-11H39" fill="none" stroke="#0b7c49" stroke-width="22"/>'
    + NORMAL.map((g, i) => g.map((t) => `<polyline points="${texto(t.map(([x, y]) => [-61 + i * 14 + x * 10.5, 39 + y * 13]))}" fill="none" stroke="#2f5f9d" stroke-width="2.6"/>`).join('')).join('')
    + linha('NORMAL VERSION', -57, 60, 60, 11, 2.6, '#1f3f95');
  return svg([0, 0], 128, 512, '#d8352b', corpo);
}

// Yellow disk with the black edge broken by eight small teeth, serial number above and the name below.
function chip(dragao) {
  const R = 101;
  const borda = [];
  for (const q of [45, 135, 225, 315]) {
    borda.push([R, q - 13.5], [R + 7, q - 12.6], [R - 5, q - 11.2], [R - 4.5, q], [R - 5, q + 11.2], [R + 7, q + 12.6], [R, q + 13.5]);
    for (let g = q + 18; g < q + 76; g += 4.5) borda.push([R, g]);
  }
  const pontos = borda.map(([r, g]) => [Math.cos(rad(g)) * r, Math.sin(rad(g)) * r]);
  const nome = KANA.map((g, i) => g.map((t) => `<polyline points="${texto(t.map(([x, y]) => [(i - 2.5) * 13.6 + x * 11.4, (y - 0.5) * 12.5 - (i - 2) ** 2 * 1.3]))}" fill="none" stroke="#14202c" stroke-width="3"/>`).join('')).join('');
  return svg([0, 0], 128, 1024, '#0d92d6', `<circle r="131" fill="#0d92d6"/>${poli(pontos, '#f6e81c', 'stroke="#0c0e10" stroke-width="4.5" stroke-linejoin="miter"')}`
    + `<image href="data:image/png;base64,${dragao.toString('base64')}" x="-104" y="-108" width="208" height="208"/>`
    + arco(letras('2162335'), { centro: [0, 0], raio: 113, angulo: 90, abertura: 43, altura: 12.5, traco: 2.1, cor: '#12304a', italico: 0, folga: 0.35 })
    + `<g transform="translate(0 114)">${nome}</g>`);
}

export default {
  fera: 'dragoon',
  ajuste: dragaoDoChip,
  adesivos: (ficha, arte) => ({
    anel: anel(ficha), base: base(ficha), chip: chip(arte), nucleo: nucleo(), disco: disco(ficha, false), disco_fundo: disco(ficha, true),
    suporte_laranja_topo: suporte(ficha, false, false), suporte_azul_topo: suporte(ficha, true, false), suporte_laranja_fundo: suporte(ficha, false, true), suporte_azul_fundo: suporte(ficha, true, true),
  }),
};
