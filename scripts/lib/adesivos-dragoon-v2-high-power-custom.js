// Stickers of the 3D Dragoon V2 High Power Custom (D-088). Ring and chip are the ones of the Dragoon V2.
import { readFileSync } from 'node:fs';
import v2 from './adesivos-dragoon-v2.js';
import { KANA, LETRAS, rad, svg } from './adesivos-bey.js';

const FICHA_V2 = JSON.parse(readFileSync(new URL('../blender/beys/dragoon-v2.json', import.meta.url), 'utf8'));
const L = {
  ...LETRAS, ' ': [],
  B: [[[0, 0], [0.85, 0], [1, 0.15], [1, 0.36], [0.86, 0.48], [1, 0.62], [1, 0.85], [0.85, 1], [0, 1], [0, 0.3]], [[0.2, 0.48], [0.86, 0.48]]],
  C: [[[1, 0], [0.12, 0], [0, 0.15], [0, 1], [1, 1]]],
  D: [[[0.05, 0], [0.8, 0], [1, 0.2], [1, 0.8], [0.8, 1], [0, 1], [0, 0.35]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0.1, 0.5], [0.85, 0.5]]],
  L: [[[0, 0], [0, 1], [1, 1]]],
  M: [[[0, 1], [0, 0], [0.5, 0.6], [1, 0], [1, 1]]],
  R: [[[0, 1], [0, 0], [0.86, 0], [1, 0.14], [1, 0.42], [0.86, 0.56], [0.2, 0.56]], [[0.5, 0.56], [0.98, 1]]],
  S: [[[1, 0], [0.12, 0], [0, 0.12], [0, 0.4], [0.12, 0.5], [0.88, 0.5], [1, 0.6], [1, 0.88], [0.88, 1], [0, 1]]],
  T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
  V: [[[0, 0], [0.4, 1], [1, 0]]],
  Y: [[[0, 0], [0.45, 0.5], [0.45, 1]], [[1, 0], [0.45, 0.5]]],
  2: [[[0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1, 1]]],
};
// Bold slanted letters over an arc, top outward, read clockwise; angles as seen, in degrees.
function texto(s, { raio, altura, traco, angulo, abertura, cor }) {
  const larguras = [...s].map((c) => (c === ' ' ? 0.3 : 1));
  const total = larguras.reduce((a, b) => a + b + 0.36);
  let x = 0;
  return [...s].map((c, i) => {
    const l = L[c].map((t) => {
      const fino = t.slice(1).reduce((a, q, j) => [...a, ...[0.25, 0.5, 0.75, 1].map((u) => [t[j][0] + (q[0] - t[j][0]) * u, t[j][1] + (q[1] - t[j][1]) * u])], [t[0]]);
      return `<polyline points="${mm(fino.map(([u, v]) => p(raio + (0.5 - v) * altura, angulo + abertura / 2 - ((x + u * larguras[i] + 0.28 * (0.5 - v)) * abertura) / total)))}" fill="none" stroke="${cor}" stroke-width="${traco}"/>`;
    }).join('');
    x += larguras[i] + 0.36;
    return l;
  }).join('');
}
const CREME = '#f1e8d4';
const mm = (l) => l.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(' ');
const p = (r, a) => [Math.cos(rad(a)) * r, -Math.sin(rad(a)) * r]; // degrees as seen, y down
const setor = (r0, r1, a0, a1) => {
  const n = 40, g = Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n);
  return mm([...g.map((a) => p(r1, a)), ...g.toReversed().map((a) => p(r0, a))]);
};

// Seen from above.
function disco({ disco: d }) {
  const [r0, r1] = d.adesivos.r;
  return svg([0, 0], 24, 2048, '#b4b5be', d.adesivos.arcos.map(([a0, a1]) => `<polygon points="${setor(r0 - 0.3, r1 + 0.3, a0 - 1, a1 + 1)}" fill="#0b0b0d"/>`
    + texto('RC CONTROL SYSTEM', { ...d.letreiro, angulo: (a0 + a1) / 2, traco: 0.23, cor: '#f1f0ec' })).join(''));
}

// Our dragon torn in flames: head to the left, mane of fire, in a unit box with the flames upward.
const CHAMA = 'M-1 0.98L-0.94 0.3L-0.74 -0.42L-0.62 -0.16L-0.38 -0.92L-0.3 -0.5L-0.06 -1L0.02 -0.62L0.22 -0.86L0.2 -0.5L0.46 -0.4L0.56 -0.02L0.72 -0.4L0.76 0L1 -0.3L0.9 0.4L0.98 0.96L0.62 0.74L0.5 1L0.2 0.8L-0.08 1L-0.3 0.78L-0.62 0.98L-0.76 0.7Z'
  + 'M-0.6 0.66C-0.5 0.3 -0.42 0.12 -0.2 -0.02C-0.02 -0.16 0.2 -0.2 0.3 -0.04C0.12 0 0 0.08 -0.02 0.22C0.06 0.4 0.26 0.38 0.36 0.2C0.4 0.44 0.24 0.62 0 0.6C-0.16 0.58 -0.26 0.5 -0.28 0.36C-0.4 0.46 -0.48 0.56 -0.6 0.66ZM0.52 0.6C0.6 0.44 0.66 0.3 0.68 0.12L0.76 0.42Z';

// In millimeters, seen from below.
function base({ base: b }) {
  const { r: [r0, r1], arco: [a0, a1], letreiro, marca: [rm, am, tam] } = b.adesivo;
  const paineis = [[a0, a1], [180 - a1, 180 - a0], [180 + a0, 180 + a1], [360 - a1, 360 - a0]].map(([g0, g1]) => {
    const inicio = (g0 + g1) / 2 + (am - (a0 + a1) / 2);
    const [x, y] = p(rm, inicio);
    // The flames point to the tip, so the mark is upside down in relation to the letters.
    return `<polygon points="${setor(r0 - 0.4, r1 + 0.4, g0 - 1.5, g1 + 1.5)}" fill="${CREME}"/>`
      + `<path transform="translate(${x.toFixed(3)} ${y.toFixed(3)}) rotate(${(270 - inicio).toFixed(2)}) scale(${tam} ${(tam * 0.62).toFixed(3)})" d="${CHAMA}" fill="#d8232a" fill-rule="evenodd"/>`
      + texto('RC BEYBLADE DRAGOONV2', { ...letreiro, angulo: (g0 + g1) / 2, traco: 0.155, cor: '#17151a' });
  }).join('');
  const azul = `<circle r="14.6" fill="#1d3796"/>${[0, 180].map((g) => texto('BEYBLADE', { ...b.letreiro_azul, angulo: g, traco: 0.19, cor: '#eceff6' })).join('')}`;
  const { r: [v0, v1], letreiro: lv } = b.vermelho;
  const vermelho = [90, 270].map((g) => `<polygon points="${setor(v0 - 0.5, v1 + 0.2, g - 52, g + 52)}" fill="#d2212b"/>`
    + texto('RC FLAT BASE', { ...lv, angulo: g, traco: 0.19, cor: '#fbf0e6' })).join('');
  return svg([0, 0], 20, 2048, CREME, paineis + azul + vermelho);
}

function nucleo() {
  const linha = (y, l) => `<g transform="translate(0 ${y})">${l}</g>`;
  // Three lines of tiny print: marks only, it cannot be read at this size on the toy either.
  const miudo = [0, 1, 2].map((i) => `<path d="M-43 ${50 + i * 7.4}H${[36, 41, 41][i]}" stroke="#c9574f" stroke-width="3.4" stroke-dasharray="${['3.2 1.3 2.4 1.4', '2.2 1.2 3.4 1.3', '2.8 1.4 2 1.2'][i]}"/>`).join('');
  const numero = '<path d="M-57 -49H-14V-22H-46V-3H-4" fill="none" stroke="#1c2f86" stroke-width="16"/><path d="M4 -49H49Q46 -34 34 -24Q26 -14 25 5" fill="none" stroke="#1c2f86" stroke-width="16"/>';
  const mhz = linha(16, '<path d="M-52 27V0H-45L-35 17L-25 0H-18V27H-25V11L-32 23H-38L-45 11V27ZM-10 0H-3V10H14V0H21V27H14V16H-3V27H-10ZM30 7H55V12L40 21.5H55V27H29V21.5L44 12.5H30Z" fill="#1c2f86"/>');
  return svg([0, 0], 128, 1024, CREME, `<circle r="130" fill="${CREME}"/><circle r="84" fill="#f0ece0" stroke="#0d0d10" stroke-width="12"/>${numero}${mhz}${miudo}`);
}

// Underside of the chip: rays and the name ドラグーン. Seen from below.
function chipFundo() {
  const raios = [[90, 13, 48, 5], [127, 14, 52, 6], [180, 6, 52, 3], [0, 6, 46, 3], [225, 6, 50, 2.6], [270, 6, 50, 3.4], [315, 6, 50, 2.6]]
    .map(([g, fora, r0, dentro]) => `<polygon transform="rotate(${-g})" points="${r0},${-dentro} 122,${-fora} 124,0 122,${fora} ${r0},${dentro}" fill="#141416"/>`).join('');
  const nome = KANA.map((g, i) => g.map((t) => `<polyline points="${mm(t.map(([x, y]) => [(i - 2.5) * 17.5 + x * 14.5, (y - 0.5) * 16]))}" fill="none" stroke="#141416" stroke-width="2.4"/>`).join('')).join('');
  return svg([0, 0], 128, 512, '#ebe0ca', raios + nome);
}

export default {
  fera: v2.fera,
  ajuste: v2.ajuste,
  adesivos: (ficha, arte) => {
    const { anel, chip } = v2.adesivos(FICHA_V2, arte);
    return { anel, chip, chip_fundo: chipFundo(), disco: disco(ficha), nucleo: nucleo(), base: base(ficha) };
  },
};
