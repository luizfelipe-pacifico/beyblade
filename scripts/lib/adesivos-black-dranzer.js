// Stickers of the 3D Black Dranzer, with our own lettering, mark and phoenix, in the pose of the toy (D-088).
import { arco, LETRAS, poli, rad, sangria, svg, duas } from './adesivos-bey.js';

const VERDE = '#12922a', AMARELO = '#fbe013', VERMELHO = '#ec2f16', PRETO = '#0d0d0c', OURO = '#d9a92c', MARFIM = '#e9d56a';
const L = {
  ...LETRAS,
  R: [[[0, 1], [0, 0.42]], [[0, 0], [1, 0], [1, 0.55], [0.25, 0.55]], [[0.55, 0.55], [1, 1]]],
  A: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0.3, 0.62], [1, 0.62]]],
  N: [[[0, 1], [0, 0], [1, 0], [1, 1]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0.25, 0.5], [0.9, 0.5]]],
  B: [[[0, 0.3], [0, 1], [1, 1], [1, 0.5], [0.3, 0.5]], [[0, 0], [0.95, 0], [0.95, 0.5]]],
  L: [[[0, 0], [0, 1], [1, 1]]], C: [[[1, 0], [0, 0], [0, 1], [1, 1]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]], P: [[[0, 1], [0, 0.35]], [[0, 0], [1, 0], [1, 0.6], [0.2, 0.6]]],
  I: [[[0.5, 0], [0.5, 1]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], ' ': [],
};
const palavra = (s) => [...s].map((c) => L[c]);
const trilha = (l) => `M${l.map(([x, y]) => `${x} ${y}`).join('L')}Z`;

// Yellow at the outer cut fading to green inside, as on the printed sheet: `paradas` in px from the outer edge.
function degrade(id, [cx, cy], r, [a, b]) {
  const passos = [[0, AMARELO], [a, AMARELO], [a + (b - a) * 0.5, '#a3bd1b'], [b, VERDE], [r, VERDE]];
  return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${passos.reverse().map(([d, c]) => `<stop offset="${(1 - d / r).toFixed(4)}" stop-color="${c}"/>`).join('')}</radialGradient>`;
}

// Our phoenix mark, in px of the sheet: long flame tail, crest, curled neck and claw.
const MARCA = [
  [[411, 95], [415, 89], [423, 88], [432, 83], [442, 80], [464, 78], [448, 83], [436, 87], [452, 87], [465, 83], [455, 89], [463, 95], [469, 103], [468, 110], [471, 104], [471, 95], [466, 88], [457, 84], [470, 85], [478, 86], [482, 82], [477, 78], [468, 75], [485, 77], [505, 83], [525, 91], [544, 101], [525, 95], [505, 89], [493, 90], [484, 95], [493, 96], [503, 101], [490, 100], [481, 101], [474, 110], [468, 113], [477, 113], [486, 117], [473, 116], [463, 119], [458, 122], [448, 118], [442, 123], [444, 117], [437, 113], [435, 106], [439, 101], [446, 99], [439, 104], [443, 110], [450, 107], [453, 101], [447, 97], [438, 96], [429, 97], [424, 101], [422, 97], [418, 94]],
  [[450, 124], [457, 122], [462, 126], [471, 124], [464, 129], [460, 132], [462, 128], [456, 127], [453, 129], [452, 133], [448, 128]],
];

function adesivoAnel({ anel: { centro, adesivos, letreiro, balancer, folha: [x0, y0, k] } }) {
  const marca = `<path transform="translate(${x0} ${y0}) scale(${k}) translate(-411 -74)" d="${MARCA.map(trilha).join('')}" fill="#f6f4e2"/>`;
  const defs = `<defs>${degrade('l', [728.4, 380], 321, [12, 46])}${degrade('p', [735, 260], 205, [6, 36])}</defs>`;
  const corpo = poli(adesivos.faixa, 'url(#l)', sangria('url(#l)'))
    + `<clipPath id="asa"><rect x="500" y="40" width="185" height="200"/></clipPath><g clip-path="url(#asa)">${poli(adesivos.faixa, 'url(#p)', sangria('url(#p)'))}</g>`
    + poli(adesivos.amarelo, AMARELO, sangria(AMARELO)) + poli(adesivos.vermelho, VERMELHO, sangria(VERMELHO))
    + arco(palavra('DRANZER-F'), { centro, ...letreiro, traco: 2.7, cor: '#f3f6d8' })
    + arco(palavra('BALANCER'), { centro, ...balancer, traco: 1.7, cor: '#f7dba4' }) + marca;
  return svg(centro, 350, 2048, PRETO, defs + duas(corpo, centro));
}

// In millimeters, seen from below.
function adesivoBase({ base: { adesivo: [r0, r1], letreiro } }) {
  const c = [0, 0];
  const passos = [[r0, VERDE], [r0 + 0.9, VERDE], [r0 + 1.7, '#9dba1b'], [r0 + 2.4, AMARELO], [r1, AMARELO]];
  const grad = `<radialGradient id="b" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r1}">${passos.map(([r, cor]) => `<stop offset="${(r / r1).toFixed(4)}" stop-color="${cor}"/>`).join('')}</radialGradient>`;
  const nomes = [59, 121, 239, 301].map((angulo) => arco(palavra('DRANZER-F'), { centro: c, ...letreiro, angulo, traco: 0.2, cor: '#f3f6d8' })).join('');
  return svg(c, 16, 2048, PRETO, `<defs>${grad}</defs><circle r="${r1 + 0.6}" fill="url(#b)"/>${nomes}`);
}

// Right Spin label: red arrow over yellow, green seal with the R.
function adesivoNucleo() {
  // Only the rim shows around the chip: black with four short cream marks, as in the photo from above.
  const marcas = [[42, 58], [130, 151], [-48, -31], [222, 235]];
  const p = (r, a) => [Math.cos(rad(a)) * r, -Math.sin(rad(a)) * r];
  const setor = (ra, rb, a0, a1) => {
    const n = 40, l = [];
    for (let i = 0; i <= n; i++) l.push(p(rb, a0 + ((a1 - a0) * i) / n));
    for (let i = n; i >= 0; i--) l.push(p(ra, a0 + ((a1 - a0) * i) / n));
    return l;
  };
  return svg([0, 0], 128, 1024, PRETO, poli(setor(0, 124, -58, 238), AMARELO) + poli(setor(68, 124, 118, 212), VERMELHO)
    + poli(setor(68, 107, -30, 120), VERMELHO) + poli([p(56, -18), p(118, -26), p(98, -56)], VERMELHO) + poli(setor(60, 124, 216, 224), VERMELHO)
    + `<circle r="52" fill="${VERDE}"/><path d="M-26 34V-30H20L28 -20V-2L20 6L28 14V34H10V12H-8V34ZM-8 -14V-4H10V-14Z" fill="${AMARELO}" stroke="${PRETO}" stroke-width="5" fill-rule="evenodd"/>`
    + arco(palavra('RIGHT SPIN'), { centro: [0, 0], raio: 88, angulo: 126, abertura: 138, altura: 25, traco: 5.5, cor: '#fbf3ea' })
    + arco(palavra('SPIN GEAR'), { centro: [0, 0], raio: 115, angulo: 174, abertura: 62, altura: 9, traco: 2.4, cor: '#fbf3ea' })
    + '<circle r="123" fill="none" stroke="#0d0d0c" stroke-width="12"/>' + marcas.map(([a, b]) => poli(setor(116, 128, a, b), '#e6dcae')).join(''));
}

// Chip in px of the reference (center 700, 430; radius 141.5). ブラックドランザー
const KANA = {
  BU: [[[0, 0.15], [0.8, 0.15], [0.65, 0.7], [0.2, 1]], [[0.8, -0.1], [0.86, 0.05]], [[0.97, -0.12], [1.03, 0.03]]],
  RA: [[[0.15, 0.08], [0.85, 0.08]], [[0.05, 0.38], [0.95, 0.38], [0.8, 0.75], [0.35, 1]]],
  TSU: [[[0.15, 0.45], [0.25, 0.65]], [[0.45, 0.4], [0.52, 0.6]], [[0.85, 0.4], [0.75, 0.78], [0.4, 1]]],
  KU: [[[0.35, 0], [0.05, 0.45]], [[0.3, 0.2], [0.85, 0.2], [0.65, 0.7], [0.2, 1]]],
  DO: [[[0.3, 0], [0.3, 1]], [[0.3, 0.35], [0.8, 0.6]], [[0.65, 0.05], [0.72, 0.22]], [[0.85, 0], [0.92, 0.17]]],
  N: [[[0.08, 0.1], [0.35, 0.28]], [[0.05, 0.98], [0.55, 0.85], [0.95, 0.3]]],
  ZA: [[[0.05, 0.3], [0.95, 0.3]], [[0.28, 0], [0.28, 0.6]], [[0.68, 0], [0.68, 0.55], [0.35, 1]], [[0.86, -0.02], [0.92, 0.14]]],
  O: [[[0.05, 0.5], [0.95, 0.5]]],
};
const CORTES = [[68, 84], [-27, -8], [244, 260], [150, 166]]; // notches of the yellow seal
const AVE = [[624, 385], [632, 379], [655, 358], [690, 342], [716, 333], [745, 338], [770, 347], [793, 363], [806, 379], [809, 400], [806, 442], [796, 480], [778, 503], [750, 518], [722, 525], [700, 520], [660, 521], [636, 527], [612, 516], [601, 502], [599, 478], [596, 458], [604, 436], [618, 440], [642, 462], [655, 436], [646, 414], [626, 414], [618, 402]];
const VAZIOS = [
  [[628, 417], [645, 415], [651, 424], [655, 434], [640, 462], [632, 466], [636, 452], [643, 440], [634, 428]],
  [[716, 432], [728, 424], [736, 428], [746, 414], [760, 413], [764, 428], [757, 444], [735, 452], [719, 455]],
  [[762, 441], [752, 462], [735, 478], [716, 487], [715, 473], [735, 458]],
  [[698, 415], [717, 418], [708, 426]],
  [[786, 395], [800, 402], [810, 420], [810, 448], [796, 447], [788, 480], [797, 482], [785, 503], [760, 520], [735, 532], [700, 540], [684, 540], [676, 531], [640, 524], [680, 513], [700, 509], [715, 502], [728, 508], [722, 525], [745, 519], [765, 506], [766, 497], [778, 492], [781, 470], [782, 435], [797, 441], [796, 422], [784, 410], [798, 415]],
  [[655, 487], [685, 483], [680, 492], [688, 502], [662, 503]], [[690, 475], [704, 473], [704, 487], [690, 485]],
  [[737, 510], [739, 497], [750, 490], [755, 495], [750, 505]],
  [[607, 458], [612, 468], [628, 473], [640, 486], [622, 478], [625, 489], [645, 506], [625, 501], [617, 487], [615, 500], [608, 486]],
  [[747, 335], [764, 344], [748, 343]], [[780, 375], [790, 378], [798, 388]], [[659, 476], [682, 474], [676, 481], [662, 480]],
];
const CRINA = [[618, 402], [612, 385], [620, 368], [634, 356], [648, 350], [658, 338], [674, 327], [672, 338], [688, 346], [664, 356], [645, 368], [632, 380], [627, 394]];
const CABECA = [[573, 422], [576, 430], [596, 422], [610, 437], [624, 448], [636, 453], [643, 443], [636, 430], [622, 426], [618, 402], [627, 392], [642, 400], [655, 398], [649, 388], [631, 378], [612, 385], [606, 398], [594, 406], [600, 412]];

// Drawn corners, slightly round: a curve cuts the last third of each side.
function macia(l, fill, extra = '') {
  const t = 0.34, d = l.map((q, i) => {
    const a = l.at(i - 1), b = l[(i + 1) % l.length], m = (p) => q.map((v, j) => (v + (p[j] - v) * t).toFixed(1)).join(' ');
    return `${i ? 'L' : 'M'}${m(a)}Q${q.join(' ')} ${m(b)}`;
  });
  return `<path d="${d.join('')}Z" fill="${fill}" ${extra}/>`;
}

function adesivoChip() {
  const selo = [];
  for (let a = 0; a < 360; a += 2) {
    const corte = CORTES.some(([i, f]) => (a >= i && a <= f) || (a - 360 >= i && a - 360 <= f));
    selo.push([700 + Math.cos(rad(a)) * (corte ? 100 : 109), 430 - Math.sin(rad(a)) * (corte ? 100 : 109)]);
  }
  const linha = (l, cor, w) => `<polyline points="${l.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Feathers of the wing and of the tail, thin and barely lighter than the black.
  const penas = Array.from({ length: 8 }, (_, i) => linha([[650 + i * 4, 380 - i * 3], [700 + i * 6, 366 - i * 3.6], [752 + i * 4, 378 - i * 3], [792 + i * 1.5, 420 - i * 5]], '#45443a', 1.1)).join('')
    + Array.from({ length: 4 }, (_, i) => linha([[770 - i * 4, 440 + i], [768 - i * 5, 470 + i], [748 - i * 6, 495 + i]], '#45443a', 1.1)).join('');
  const costelas = [[[658, 410], [662, 428], [656, 440]], [[678, 414], [676, 428], [666, 440]], [[686, 414], [690, 426], [684, 434]]].map((l) => linha(l, '#8d7a35', 1.2)).join('');
  const kana = ['BU', 'RA', 'TSU', 'KU', 'DO', 'RA', 'N', 'ZA', 'O'].map((n, i) => {
    const a = 268 + i * 7; // reads along the lower right edge
    return `<g transform="translate(${(700 + Math.cos(rad(a)) * 127).toFixed(2)} ${(430 - Math.sin(rad(a)) * 127).toFixed(2)}) rotate(${270 - a})">${KANA[n].map((t) => linha(t.map(([x, y]) => [((x - 0.5) * 12).toFixed(2), ((y - 0.5) * 12).toFixed(2)]), '#fbe3a2', 1.9)).join('')}</g>`;
  }).join('');
  const corpo = `<circle cx="700" cy="430" r="150" fill="${VERMELHO}"/>` + poli(selo, AMARELO, `stroke="${PRETO}" stroke-width="4.5"`)
    + macia(AVE, PRETO, `stroke="${PRETO}" stroke-width="2"`) + penas + VAZIOS.map((q) => macia(q, AMARELO)).join('') + costelas
    + macia(CRINA, MARFIM, `stroke="${PRETO}" stroke-width="1.6"`) + macia(CABECA, OURO, `stroke="${PRETO}" stroke-width="1.6"`)
    + linha([[576, 425], [596, 417]], '#f3e3a8', 5) + linha([[626, 432], [632, 438], [637, 447]], PRETO, 2.4) + linha([[610, 412], [618, 418]], PRETO, 2.2)
    + linha([[655, 394], [690, 391], [718, 395]], '#c98a2b', 3) + linha([[662, 440], [680, 448], [698, 455]], '#c98a2b', 2.6)
    + linha([[709, 472], [708, 490], [724, 498]], '#8b5a1c', 5) + linha([[708, 490], [688, 492], [682, 500]], '#8b5a1c', 5)
    + [[684, 502], [691, 506], [699, 506], [722, 504]].map(([x, y]) => linha([[x, y - 3], [x - 2, y + 4]], '#f4f0df', 3)).join('') + kana;
  // Name at the bottom, as in the original art that replaces this one (D-092); the sheet turns it back (giro_arte).
  return svg([700, 430], 141.5, 1024, VERMELHO, `<g transform="rotate(28 700 430)">${corpo}</g>`);
}

export default {
  fera: 'black-dranzer',
  ajuste: (texto) => texto,
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), nucleo: adesivoNucleo(), chip: adesivoChip() }),
};
