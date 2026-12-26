// Stickers of the 3D Dranzer G, with our own lettering and phoenix (D-088).
import { adesivoChip, arco, KANA, LETRAS, marca, poli, rad, radial, sangria, svg, duas } from './adesivos-bey.js';

const VERDE = '#1fa257';
const FOGO = ['#f58a1f', '#ec2a1c'];
const AZUL = '#2a3bb0';
const NOME = [...'DRANZER-G'].map((c) => LETRAS[c]);
// Our phoenix as a tribal mark, in a unit circle: a curled neck with flame feathers and one long tail.
const arcoDe = (x, y, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => rad(a0 + ((a1 - a0) * i) / n)).map((a) => [x + Math.cos(a) * r, y + Math.sin(a) * r]);
const FENIX = [
  [...arcoDe(-0.2, 0.02, 0.6, -110, -200, 10), ...arcoDe(-0.2, 0.02, 0.6, -200, -290, 10), [0.12, 0.92], [0.14, 0.52], [0.42, 0.82], [0.36, 0.36], [1, 0.98], [0.58, 0.02], [0.3, -0.12], [0.24, 0.16], ...arcoDe(-0.14, 0.06, 0.36, 20, 215, 14), [-0.28, -0.3]],
  [[-0.46, -0.5], [-0.62, -0.78], [-0.3, -0.72], [-0.28, -0.98], [-0.02, -0.68], [0.42, -0.62], [0.78, -0.2], [0.36, -0.4], [0.1, -0.4], [0.3, -0.18], [-0.02, -0.26], [-0.2, -0.48]],
];
// ドランザー
const ZA = [[[0.05, 0.3], [0.95, 0.3]], [[0.28, 0], [0.28, 0.6]], [[0.68, 0], [0.68, 0.55], [0.35, 1]], [[0.86, -0.02], [0.92, 0.14]], [[1, -0.04], [1.06, 0.12]]];
const RA = KANA[1], TRACO = KANA[3], [DO, , , , N] = KANA;

function adesivoAnel({ anel: { centro, adesivos, letra_g: g, letreiro, marca: m } }) {
  const defs = `<defs>${radial('f', centro, 320, 420, FOGO)}</defs>`;
  const cores = { verde: VERDE, vermelho: 'url(#f)', amarelo: '#efdf2c' };
  const corpo = Object.entries(adesivos).map(([cor, l]) => l.map((p) => poli(p, cores[cor], sangria(cores[cor]))).join('')).join('')
    + poli(g, '#fff', 'stroke="#d9f07a" stroke-width="1.2"')
    + arco(NOME, { centro, ...letreiro, traco: 2.2, ultima: 1.5, cor: '#ffe9c4' }) + marca(FENIX, m.em, m.raio, m.giro);
  return svg(centro, 430, 2048, AZUL, defs + duas(corpo, centro));
}

// In millimeters, seen from below. The blue plates with the phoenix use the empty middle of the drawing.
function adesivoBase({ base: b }) {
  const [r0, r1] = b.adesivo_anel;
  const c = [0, 0];
  const p = (r, a) => [Math.cos(rad(a)) * r, -Math.sin(rad(a)) * r];
  const passos = (a0, a1) => Array.from({ length: 25 }, (_, i) => a0 + ((a1 - a0) * i) / 24);
  const arcos = b.arcos.map(([a0, a1]) => {
    const l = [...passos(a0, a1).map((a) => p(r1, a)), ...passos(a1, a0).map((a) => p(r0, a))];
    return `<polygon points="${l.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(' ')}" fill="url(#f)" stroke="url(#f)" stroke-width="0.25"/>`
      + arco(NOME, { centro: c, ...b.letreiro, angulo: (a0 + a1) / 2, traco: 0.2, ultima: 1.45, cor: '#fff3dc' });
  });
  return svg(c, 13, 2048, AZUL, `<defs>${radial('f', c, r0, r1, FOGO)}</defs>${arcos.join('')}${marca(FENIX, [0, 0], 2.3, 200)}`);
}

export default {
  fera: 'dranzer',
  // The fire around it stays out: on the sticker the bird sits on flat yellow.
  ajuste: (texto) => ['aura', 'fire-back', 'particles', 'glow'].reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto),
  adesivos: (ficha, arte) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), chip: adesivoChip(arte, { aro: VERDE, kana: [DO, RA, N, ZA, TRACO] }) }),
};
