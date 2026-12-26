// Stickers of the 3D Galeon 2 (D-088): the ring is the one of the Galeon 2 EG; the chip has our lion with a mane
// of flames and the Spin Gear the MW mark. The SG Semi-Flat Base has no sticker.
import eg from './adesivos-galeon-2-eg.js';
import { svg } from './adesivos-bey.js';

// Tongues of fire around a point, longer and darker outside; a fixed sequence, so the art never changes.
// Each layer: [how many, inner radius, outer radius, colour].
function chamas(cx, cy, camadas, semente, k = 1) {
  const acaso = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  return camadas.map(([n, r0, r1, cor]) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 360 + acaso() * 8, tam = (r1 - r0) * (0.9 + acaso() * 1.1), vira = (acaso() - 0.4) * 15 * k, meia = (2.4 + acaso() * 2.8) * k;
    return `<path transform="translate(${cx} ${cy}) rotate(${a.toFixed(1)}) translate(${r0} 0)" d="M${-7 * k} ${-meia.toFixed(1)}Q${(tam * 0.6).toFixed(1)} ${(-meia - 1.5 * k).toFixed(1)} ${tam.toFixed(1)} ${vira.toFixed(1)}Q${(tam * 0.4).toFixed(1)} ${(vira * 0.2 + 0.5).toFixed(1)} ${-7 * k} ${meia.toFixed(1)}Z" fill="${cor}" stroke="#54469a" stroke-width="0.45"/>`;
  }).join('')).join('');
}
const LILAS = '#7d70bf', CLARO = '#b3a9e0', BRANCO = '#faf8ff';
const JUBA = [[46, 40, 52, LILAS], [52, 36, 48, BRANCO], [40, 31, 42, CLARO], [44, 27, 39, BRANCO], [30, 22, 32, LILAS], [38, 17, 29, BRANCO], [26, 13, 22, CLARO], [26, 9, 17, BRANCO], [20, 5, 13, '#6757ab']];
const FUMACA = [[70, 34, LILAS, 13], [64, 44, BRANCO, 12], [80, 20, BRANCO, 13], [76, 30, CLARO, 10], [87, 8, BRANCO, 8], [52, 50, CLARO, 8]];
const fumaca = () => FUMACA.map(([x, y, cor, r], i) => chamas(x, y, [[13, r * 0.35, r * 0.8, cor], [9, r * 0.1, r * 0.45, i % 2 ? LILAS : BRANCO]], 31 + i, 0.6)).join('');

// The spiky mane and tail of the EG drawing give way to flames; body, paws and face stay.
function chip(desenho) {
  const corpo = desenho.indexOf('<path d="M-22 -92C'), rabo = desenho.lastIndexOf('<path', corpo - 1);
  const fogo = desenho.indexOf('<polygon', rabo), juba = desenho.indexOf('<polygon', corpo), patas = desenho.indexOf('<g transform="translate(-74 34)');
  return desenho.slice(0, fogo) + desenho.slice(corpo, juba) + chamas(-37, -22, JUBA, 11) + fumaca() + desenho.slice(patas);
}

const TRACOS = {
  M: 'M0 9V0L4 5L8 0V9', E: 'M7 0H0V9H7M0 4.5H6', T: 'M0 0H8M4 0V9', A: 'M0 9L4 0L8 9M2 6H6', L: 'M0 0V9H7', W: 'M0 0L2 9L4 3L6 9L8 0', I: 'M4 0V9', G: 'M8 1H0V9H8V5H4', H: 'M0 0V9M8 0V9M0 4.5H8', ' ': '',
};
// メタルウェイト
const KANA = ['M8 0Q6 7 0 10M1 3L8 8', 'M4 0Q3 4 0 6M3 2H9Q8 8 2 11M3 5L7 7', 'M2 1Q2 7 0 10M6 0V9Q9 8 10 5', 'M5 -1V2M1 5V2H9Q9 8 3 11', 'M2 4H8M5 4V9M1 9H9', 'M8 0Q5 4 0 6M5 3V11', 'M3 0V10M3 4L8 6'];
function nucleo() {
  const M = 'M0 60V0H20L28 34L36 0H56V60H43V18L33 60H23L13 18V60Z';
  const kana = KANA.map((d, i) => `<path transform="translate(${-66 + i * 19} 24) scale(1.35)" d="${d}" fill="none" stroke="#2b1c72" stroke-width="2.3"/>`).join('');
  let x = -61;
  const latim = [...'METAL WEIGHT'].map((c) => {
    const d = `<path transform="translate(${c === 'I' ? x - 4.6 : x} 48) scale(1.15 1.25)" d="${TRACOS[c]}" fill="none" stroke="#2b1c72" stroke-width="2.9"/>`;
    x += { I: 4.6, ' ': 6 }[c] ?? 12.2;
    return d;
  }).join('');
  return svg([0, 0], 128, 512, '#2f7fd0', `<circle r="106" fill="#f6f3ec"/><g fill="#e2331f" transform="skewX(-6)"><path transform="translate(-86 -56) scale(1.5 1.12)" d="${M}"/><path transform="translate(91 11) scale(-1.5 -1.12)" d="${M}"/></g><g transform="skewX(-12)">${kana}</g>${latim}`);
}

export default {
  ...eg,
  adesivos: (ficha, arte) => {
    const { anel, chip: desenho } = eg.adesivos(ficha, arte);
    return { anel, chip: chip(desenho), nucleo: nucleo() };
  },
};
