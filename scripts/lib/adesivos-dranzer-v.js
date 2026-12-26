// Stickers of the 3D Dranzer V, with our own lettering and phoenix (D-088).
import { adesivoChip, arco, KANA, LETRAS, poli, rad, sangria, svg } from './adesivos-bey.js';

const VERDE = '#23a53c';
const BRANCO = '#f3efe2';
const V = [[[0, 0], [0, 0.72], [0.4, 1], [1, 0]]];
const N = [[[0, 1], [0, 0], [1, 0], [1, 1]]];
const NOME = [...'DRANZER-V'].map((c) => ({ ...LETRAS, V, N })[c]);
// ドランザー
const ZA = [[[0.05, 0.3], [0.95, 0.3]], [[0.28, 0], [0.28, 0.6]], [[0.68, 0], [0.68, 0.55], [0.35, 1]], [[0.86, -0.02], [0.92, 0.14]], [[1, -0.04], [1.06, 0.12]]];
const [DO, RA, , TRACO, NN] = KANA;
const paradas = (l) => l.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');

// One quarter of the ring, in pixels of the photo: the other three repeat the same drawing.
function adesivoAnel({ anel: a }) {
  const [cx, cy] = a.centro;
  const defs = `<defs><linearGradient id="r" gradientUnits="userSpaceOnUse" x1="0" y1="306" x2="0" y2="494">${paradas([[0, '#e02a18'], [0.36, '#e0301a'], [0.43, '#dc3f1c'], [0.47, '#d8551f'], [0.62, '#dd6b20'], [0.68, '#e07f22'], [0.8, '#e59524'], [0.9, '#e8ab25'], [1, '#ecc02c']])}</linearGradient></defs>`;
  return svg([cx + 235, cy - 22], 170, 2048, '#1f2ba2', defs + poli(a.vermelho, 'url(#r)', sangria('url(#r)')) + poli(a.verde, VERDE, sangria(VERDE)) + poli(a.amarelo, '#e6d722', sangria('#e6d722'))
    + poli(a.fenix, BRANCO) + arco(NOME, { centro: a.centro, ...a.letreiro, traco: 1.45, cor: BRANCO, italico: 0.3, folga: 0.34 }));
}

// In millimeters, seen from below: red outside, orange toward the middle.
function adesivoBase({ base: b }) {
  const E = 40;
  const [r0, r1] = b.adesivo.map((v) => v * E);
  const cores = paradas([[0, '#e8941f'], [r0 / (r1 + 40), '#e8941f'], [(r0 + 28) / (r1 + 40), '#e66a1e'], [(r0 + 50) / (r1 + 40), '#e2331b'], [1, '#df2918']]);
  const defs = `<defs><radialGradient id="f" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r1 + 40}">${cores}</radialGradient></defs>`;
  const { raio, altura, abertura } = b.letreiro;
  const nomes = [34, 146, 214, 326].map((angulo) => arco(NOME, { centro: [0, 0], raio: raio * E, altura: altura * E, abertura, angulo, traco: 6.6, cor: '#fbf1dc', italico: 0.3, folga: 0.34 }));
  return svg([0, 0], 14 * E, 2048, '#1f2ba2', `${defs}<circle r="${r1 + 40}" fill="url(#f)"/>${nomes.join('')}`);
}

// MG over a burst of light, with two lines of small print.
function adesivoNucleo() {
  const raios = Array.from({ length: 28 }, (_, i) => (i * 360) / 28).map((g) => `<path d="M0 0L${Math.cos(rad(g - 3)) * 110} ${Math.sin(rad(g - 3)) * 110}L${Math.cos(rad(g + 3)) * 110} ${Math.sin(rad(g + 3)) * 110}Z" fill="#f3b48e" opacity="0.5"/>`).join('');
  const riscos = [52, 63].map((y, j) => Array.from({ length: 13 - j * 2 }, (_, i) => `<path d="M${-46 + i * 7.2 + j * 6} ${y}h4.600M${-44 + i * 7.2 + j * 6} ${y - 3}v7" stroke="#d9dad2" stroke-width="1.6"/>`).join('')).join('');
  const letra = (d, x) => `<path transform="translate(${x} -40) skewX(-10)" d="${d}" fill="#efe04a" stroke="#4d4a22" stroke-width="2"/>`;
  return svg([0, 0], 100, 512, '#cf4a35', `<defs><radialGradient id="g"><stop offset="0.35" stop-color="#4b4b45"/><stop offset="0.72" stop-color="#7c6a5c"/><stop offset="1" stop-color="#d8553c"/></radialGradient></defs><circle r="100" fill="url(#g)"/>${raios}<path d="M-78 -46H82L74 72H-66Z" fill="#474843" opacity="0.82"/>`
    + letra('M0 78V0H24L36 34L48 0H72V78H53V32L41 66H31L19 32V78Z', -66) + letra('M66 0H10L0 12V66L10 78H66V34H34V48H47V62H19V17H66Z', 14) + riscos);
}

export default {
  fera: 'dranzer',
  // The fire around it stays out: on the sticker the bird sits on flat yellow.
  ajuste: (texto) => ['aura', 'fire-back', 'particles', 'glow'].reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto),
  adesivos: (ficha, arte) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), nucleo: adesivoNucleo(), chip: adesivoChip(arte, { aro: VERDE, kana: [DO, RA, NN, ZA, TRACO] }) }),
};
