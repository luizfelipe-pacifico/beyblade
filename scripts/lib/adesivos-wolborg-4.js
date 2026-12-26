// Stickers of the 3D Wolborg 4, with our own lettering and wolf (D-088).
import { adesivoChip, arco, KANA, LETRAS, marca, poli, rad, radial, sangria, svg } from './adesivos-bey.js';

const AZUL = ['#1c8ad2', '#4a2bb0'];
const FOGO = ['#ff4413', '#941c10'];
const PRATA = '#c6c7c5';
const L = {
  ...LETRAS,
  B: [[[0, 0], [0.9, 0], [0.9, 0.45], [1, 0.55], [1, 1], [0, 1], [0, 0]], [[0, 0.5], [0.9, 0.5]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.52], [0.8, 0.52]]],
  I: [[[0.5, 0], [0.5, 1]]],
  L: [[[0, 0], [0, 1], [1, 1]]],
  M: [[[0, 1], [0, 0], [0.5, 0.55], [1, 0], [1, 1]]],
  P: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]],
  T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
  V: [[[0, 0], [0.35, 1], [1, 0]]],
  W: [[[0, 0], [0, 1], [1, 1], [1, 0]], [[0.5, 0.25], [0.5, 1]]],
  Y: [[[0, 0], [0.1, 0.5], [0.9, 0.5], [1, 0]], [[0.5, 0.5], [0.5, 1]]],
  ' ': [],
};
const glifos = (s) => [...s].map((c) => L[c]);
// Our wolf in a unit circle: long snout to the left, pointed ear and a mane of four flames.
const LOBO = [
  [[-1, 0.16], [-0.78, -0.02], [-0.5, -0.2], [-0.36, -0.42], [-0.44, -0.74], [-0.14, -0.5], [0.12, -0.78], [0.5, -0.92], [1, -0.88], [0.56, -0.7], [0.34, -0.5], [0.72, -0.62], [1, -0.5], [0.62, -0.42], [0.4, -0.22], [0.7, -0.24], [0.9, -0.06], [0.58, -0.08], [0.4, 0.12], [0.62, 0.3], [0.56, 0.62], [0.24, 0.9], [0.36, 0.56], [0.2, 0.34], [0.04, 0.6], [-0.16, 0.74], [-0.1, 0.5], [-0.34, 0.66], [-0.66, 0.6], [-0.5, 0.42], [-0.74, 0.44], [-0.62, 0.3], [-0.9, 0.36]],
  [[-0.42, -0.06], [-0.16, -0.2], [-0.2, -0.02]],
];
// Straight text, italic, centred at (0, y).
const texto = (s, y, h, w, traco, cor = '#fff') => {
  const passo = w * 1.32, x0 = -(s.length * passo - w * 0.32) / 2;
  return glifos(s).map((g, i) => g.map((t) => `<polyline points="${t.map(([u, v]) => `${(x0 + i * passo + u * w + 0.2 * h * (0.5 - v)).toFixed(3)},${(y + v * h).toFixed(3)}`).join(' ')}" fill="none" stroke="${cor}" stroke-width="${traco}"/>`).join('')).join('');
};

function adesivoAnel({ anel: { centro, adesivos, amarelo, letreiro } }) {
  const [cx, cy] = centro;
  const defs = `<defs>${radial('a', centro, 232, 322, AZUL)}${radial('f', centro, 196, 285, FOGO)}</defs>`;
  const um = poli(adesivos.azul, 'url(#a)', sangria('url(#a)')) + poli(adesivos.vermelho, 'url(#f)', sangria('url(#f)')) + poli(adesivos.fogo, 'url(#f)', sangria('url(#f)'))
    + poli(amarelo, '#ecd512', `stroke="${PRATA}" stroke-width="1.6" stroke-linejoin="round"`)
    + arco(glifos('WOLBORG'), { centro, ...letreiro, traco: 2, folga: 0.42, cor: '#f6e3c8' })
    + marca(LOBO, [cx + 3, cy - 275], 22, 0) + `<g transform="translate(${cx + 3.5} 0)">${texto('WOLF', 155.5, 9, 10.4, 2.7)}</g>`;
  return svg(centro, 360, 2048, PRATA, defs + [0, 120, 240].map((g) => `<g transform="rotate(${g} ${cx} ${cy})">${um}</g>`).join(''));
}

// In millimeters, seen from below.
function adesivoBase({ base: b }) {
  const [r0, r1] = b.adesivo_anel;
  const c = [0, 0];
  const passos = (a0, a1) => Array.from({ length: 25 }, (_, i) => a0 + ((a1 - a0) * i) / 24);
  const p = (r, a) => [Math.cos(rad(a)) * r, -Math.sin(rad(a)) * r];
  return svg(c, 13, 2048, '#17181a', b.arcos.map(([a0, a1]) => {
    const l = [...passos(a0 - 4, a1 + 4).map((a) => p(r1 + 0.2, a)), ...passos(a1 + 4, a0 - 4).map((a) => p(r0 - 0.2, a))];
    return `<polygon points="${l.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(' ')}" fill="#17181a"/>`
      + arco(glifos('BEYBLADE WOLBORG IV'), { centro: c, raio: b.letreiro.raio, altura: b.letreiro.altura, abertura: b.letreiro.abertura, angulo: (a0 + a1) / 2 + b.letreiro.desvio, traco: 0.17, folga: 0.45, cor: '#f3f4f2' });
  }).join(''));
}

// In millimeters from the axis (x outward): red triangle on the spoke, blue half going down the cone.
function adesivoPonta({ ponta: { vermelho, azul } }) {
  const ponto = ([x, y]) => `${x},${-y}`;
  const grade = (id, x0, x1, [a, b]) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x0}" x2="${x1}" y1="0" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const chapa = (l, id) => `<polygon points="${l.map(ponto).join(' ')}" fill="url(#${id})" stroke="url(#${id})" stroke-width="0.3"/>`;
  return svg([17.6, 0], 6.9, 1024, '#4a3ab4', `<defs>${grade('r', 11.5, 17, ['#6e140e', '#f03a16'])}${grade('z', 18.4, 23.6, ['#4638b8', '#1f86d0'])}</defs>`
    + chapa(vermelho, 'r') + chapa(azul.map(([x, y]) => [x + 17.4, y]), 'z') + `<path d="M17.4 -3.2V3.2" stroke="#e8a08c" stroke-width="0.09"/>`
    + `<g transform="translate(19.6 0) rotate(90)">${marca(LOBO, [0, 0], 1.45, 0)}</g>`
    + `<g transform="translate(17.4 0) rotate(90)">${texto('SYSTEM', -4.6, 0.52, 0.48, 0.14)}${texto('EG', -5.85, 0.9, 1.1, 0.32)}</g>`);
}

// Right-spin arrow around the label of the engine gear.
function adesivoMotor() {
  const p = (r, g) => [Math.cos(rad(g)) * r, -Math.sin(rad(g)) * r].map((v) => v.toFixed(1)).join(' ');
  const seta = (a0, a1) => `<path d="M${p(82, a0)}A82 82 0 0 1 ${p(82, a1)}" fill="none" stroke="#dfe3e4" stroke-width="14"/><path d="M${p(98, a1)}L${p(82, a1 - 24)}L${p(68, a1)}Z" fill="#dfe3e4"/>`;
  // Yellow marks in the place of the three characters of the toy.
  const selo = (x) => `<g transform="translate(${x} 8)" fill="none" stroke="#e9d42a" stroke-width="3.4"><path d="M0 0H20V20H0ZM0 10H20M10 -4V24"/></g>`;
  return svg([0, 0], 128, 512, '#3a5cb0', seta(150, 48) + seta(-30, -128)
    + `<path d="M-60 -76H62V-42H-66Z" fill="#dfe3e4" stroke="#1d2350" stroke-width="3"/>${texto('EG', -70, 22, 38, 9, '#2b2f78')}`
    + texto('ENGINE GEAR', -34, 12, 8.6, 2.8, '#dfe3e4') + selo(-42) + selo(-10) + selo(22) + texto('RIGHT SPIN', 42, 11, 8.4, 2.6, '#dfe3e4'));
}

// ウルボーグ
const U = [[[0.5, 0], [0.5, 0.2]], [[0.1, 0.45], [0.1, 0.2], [0.9, 0.2], [0.85, 0.55], [0.4, 1]]];
const RU = [[[0.3, 0.05], [0.3, 0.55], [0.05, 0.98]], [[0.6, 0], [0.6, 0.95], [1, 0.55]]];
const BO = [[[0.05, 0.28], [0.9, 0.28]], [[0.48, 0], [0.48, 1]], [[0.22, 0.5], [0.05, 0.85]], [[0.74, 0.5], [0.92, 0.85]], [[0.8, -0.04], [0.86, 0.1]], [[0.96, -0.06], [1.02, 0.08]]];

export default {
  fera: 'wolborg',
  // The mist and the snow around it stay out: on the sticker the wolf sits on flat yellow.
  ajuste: (texto_) => ['aura', 'ground', 'trail', 'breath', 'particles'].reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto_).replace('viewBox="0 0 512 512"', 'viewBox="58 58 396 396"'),
  adesivos: (ficha, arte) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), ponta: adesivoPonta(ficha), motor: adesivoMotor(), chip: adesivoChip(arte, { aro: '#4a3fae', kana: [U, RU, BO, KANA[3], KANA[2]] }) }),
};
