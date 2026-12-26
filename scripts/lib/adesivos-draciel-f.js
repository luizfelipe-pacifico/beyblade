// Stickers of the 3D Draciel F, with our own lettering, turtle mark and creature, in the pose of the toy (D-088).
import { arco, KANA, LETRAS, poli, rad, svg } from './adesivos-bey.js';

const VERDE = '#14823b', AMARELO = '#f6d90b', LARANJA = '#e5951c', PRETO = '#17130f', BRANCO = '#f6f3ea', VERMELHO = '#d5261c';
const curva = (l, fill, extra = '', t = 0.3) => {
  const d = l.map((q, i) => {
    const a = l.at(i - 1), b = l[(i + 1) % l.length], m = (p) => q.map((v, j) => (v + (p[j] - v) * t).toFixed(3)).join(' ');
    return `${i ? 'L' : 'M'}${m(a)}Q${q.join(' ')} ${m(b)}`;
  });
  return `<path d="${d.join('')}Z" fill="${fill}" ${extra}/>`;
};
const linha = (l, cor, w) => `<polyline points="${l.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const caminho = (l) => l.map((q) => `M${q.map((v) => v.join(' ')).join('L')}Z`).join('');

// Heavy slanted block letters in a box one unit tall, y down.
const BLOCO = {
  M: [[[-0.1, 1], [0.12, 0], [0.52, 0], [0.55, 0.42], [0.8, 0], [1.24, 0], [1.02, 1], [0.7, 1], [0.8, 0.5], [0.5, 0.95], [0.38, 0.95], [0.32, 0.5], [0.22, 1]]],
  A: [[[-0.12, 1], [0.42, 0], [0.86, 0], [0.96, 1], [0.6, 1], [0.6, 0.84], [0.3, 0.84], [0.24, 1]]],
  X: [[[-0.14, 1], [0.3, 0.48], [0.1, 0], [0.5, 0], [0.62, 0.26], [0.84, 0], [1.24, 0], [0.8, 0.5], [1.02, 1], [0.62, 1], [0.5, 0.74], [0.28, 1]]],
};
const estrela = (x, y, r) => poliFino(Array.from({ length: 10 }, (_, i) => [x + Math.sin(i * Math.PI / 5) * r * (i % 2 ? 0.42 : 1), y - Math.cos(i * Math.PI / 5) * r * (i % 2 ? 0.42 : 1)]), VERMELHO);
const poliFino = (l, fill, extra = '') => `<polygon points="${l.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(' ')}" fill="${fill}" ${extra}/>`;

// Our turtle mark in a unit circle: a round shell in pieces, head raised on the left and flame claws below.
const MARCA = [
  [[-0.98, -0.05], [-0.8, -0.42], [-0.86, -0.7], [-0.6, -0.62], [-0.42, -0.95], [-0.34, -0.62], [-0.1, -0.5], [-0.22, -0.28], [-0.45, -0.3], [-0.52, -0.02], [-0.3, 0.12], [-0.62, 0.22]],
  [[-0.12, -0.78], [0.18, -0.98], [0.2, -0.76], [0.58, -0.84], [0.5, -0.6], [0.86, -0.5], [0.7, -0.3], [0.98, -0.02], [0.7, 0.02], [0.52, -0.28], [0.22, -0.46], [0.06, -0.5]],
  [[-0.2, -0.12], [0.12, -0.3], [0.42, -0.1], [0.5, 0.2], [0.24, 0.4], [0.2, 0.1], [0, 0.02]],
  [[-0.96, 0.32], [-0.6, 0.36], [-0.2, 0.28], [0, 0.52], [0.36, 0.56], [0.66, 0.26], [0.98, 0.2], [0.8, 0.5], [0.86, 0.74], [0.56, 0.72], [0.36, 0.98], [0.16, 0.8], [-0.14, 0.98], [-0.26, 0.76], [-0.62, 0.86], [-0.56, 0.62], [-0.86, 0.58]],
];
const RISCOS = [[[-0.72, -0.2], [-0.6, -0.36]], [[-0.4, 0.56], [-0.1, 0.72]], [[0.4, 0.72], [0.62, 0.52]]];

// Sheet in local millimeters (center 2.6, 17.4; half side 6.2), y outward: plate on the left, side of a beak on the right.
function adesivoAnel() {
  const k = 1.72, letras = [['M', -2.3, 0.1], ['A', -0.72, 0.02], ['X', 0.6, 0]];
  const nome = letras.map(([c, x, y]) => `<path transform="translate(${x} ${y}) scale(${k * 0.93} ${k})" d="${caminho(BLOCO[c])}"/>`).join('');
  // Read from outside: half a turn around the middle of the plate.
  const placa = `<g transform="translate(0 -17.4) rotate(180)"><rect x="-4" y="-4" width="8" height="8" fill="url(#c)"/>`
    + `<g transform="translate(0 -1.72)"><g fill="${PRETO}" stroke="${PRETO}" stroke-width="0.3" stroke-linejoin="miter">${nome}</g><g fill="${BRANCO}">${nome}</g>${estrela(0.05, 1.02, 0.36)}</g>`
    + `<g transform="translate(0.05 1.28) scale(1.2 1.08)"><path d="${caminho(MARCA)}" fill="${BRANCO}"/>${RISCOS.map((l) => linha(l, '#2a5cae', 0.13)).join('')}</g></g>`;
  const bico = `<rect x="5" y="-20.6" width="4" height="5.6" fill="${AMARELO}"/>` + poliFino([[4.8, -15], [4.8, -16.75], [7.2, -16.85], [8.9, -17.5], [8.9, -15]], PRETO);
  const defs = '<defs><linearGradient id="c" gradientUnits="userSpaceOnUse" x1="0" y1="-2.6" x2="0" y2="2.8"><stop offset="0.05" stop-color="#eef3f4"/><stop offset="0.3" stop-color="#a9d0e2"/><stop offset="0.5" stop-color="#2489c4"/><stop offset="0.72" stop-color="#2459ab"/><stop offset="1" stop-color="#2f3596"/></linearGradient></defs>';
  return svg([2.6, -17.4], 6.2, 1024, VERDE, defs + placa + bico);
}

// Right Spin label: red arrow that runs out of a black band, green seal with the R.
const EXTRA = {
  I: [[[0.5, 0], [0.5, 1]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]], P: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]]], ' ': [],
};
const palavra = (s) => [...s].map((c) => EXTRA[c] ?? LETRAS[c]);
function adesivoNucleo() {
  const p = (r, a) => [Math.cos(rad(a)) * r, -Math.sin(rad(a)) * r];
  const setor = (ra, rb, a0, a1) => [...Array.from({ length: 41 }, (_, i) => p(rb, a0 + ((a1 - a0) * i) / 40)), ...Array.from({ length: 41 }, (_, i) => p(ra, a1 + ((a0 - a1) * i) / 40))];
  const faixa = Array.from({ length: 30 }, (_, i) => poli(setor(66, 104, 10 + i * 7, 17.6 + i * 7), i < 12 ? VERMELHO : `rgb(${[213 - (i - 12) * 10.5, 38 - (i - 12) * 1.2, 28 - (i - 12) * 0.8].map((v) => Math.max(17, Math.round(v))).join(',')})`)).join('');
  // 右回転 in strokes, on the white wedge.
  const kanji = [[[[0, 0.28], [1, 0.28]], [[0.45, 0], [0.05, 0.75]], [[0.3, 0.52], [0.9, 0.52], [0.9, 1], [0.3, 1], [0.3, 0.52]]],
    [[[0.05, 0.05], [0.95, 0.05], [0.95, 1], [0.05, 1], [0.05, 0.05]], [[0.33, 0.35], [0.67, 0.35], [0.67, 0.7], [0.33, 0.7], [0.33, 0.35]]],
    [[[0, 0.2], [0.45, 0.2]], [[0.05, 0.4], [0.42, 0.4], [0.42, 0.62], [0.05, 0.62], [0.05, 0.4]], [[0.23, 0], [0.23, 1]], [[0, 0.8], [0.45, 0.8]], [[0.6, 0.15], [0.95, 0.15]], [[0.55, 0.42], [1, 0.42]], [[0.75, 0.42], [0.6, 0.95], [0.98, 0.85]]]];
  const texto = kanji.map((c, i) => c.map((t) => linha(t.map(([x, y]) => [-36 + i * 25 + x * 21, 78 + y * 24]), '#3b2a78', 3.6)).join('')).join('');
  return svg([0, 0], 128, 1024, AMARELO, faixa + poli(setor(104, 128, 128, 214), PRETO) + poli(setor(66, 128, 220, 226), PRETO) + poli(setor(66, 128, 231, 235), PRETO)
    + poli([p(56, 14), p(116, 14), p(88, -24)], VERMELHO) + poli(setor(52, 128, 240, 300), '#eee9df')
    + `<circle r="54" fill="${AMARELO}"/><circle r="46" fill="#2c7a35"/><path d="M-24 32V20H-17V-22H-24V-34H16L25 -25V-6L17 2L25 10V32H9V12H-3V32ZM-3 -20V-6H10V-20Z" fill="${AMARELO}" stroke="${PRETO}" stroke-width="3.5" fill-rule="evenodd"/>`
    + arco(palavra('RIGHT SPIN'), { centro: [0, 0], raio: 85, angulo: 135, abertura: 142, altura: 25, traco: 5.5, cor: BRANCO })
    + arco(palavra('SPIN GEAR'), { centro: [0, 0], raio: 113, angulo: 171, abertura: 66, altura: 11, traco: 2.6, cor: BRANCO })
    + arco(palavra('SPIN GEAR').reverse().map((g) => g.map((t) => t.map(([x, y]) => [1 - x, 1 - y]))), { centro: [0, 0], raio: 69, angulo: 270, abertura: 42, altura: 8, traco: 2.2, cor: VERMELHO, italico: 0 }) + texto);
}

// Chip: our Draciel drawn in the pose of the toy, in px of the reference photo (center 725, 398; radius 418).
const SHI = [[[0.1, 0.1], [0.35, 0.22]], [[0.05, 0.4], [0.3, 0.52]], [[0.15, 1], [0.65, 0.82], [0.95, 0.25]]];
const E = [[[0.05, 0.12], [0.95, 0.12]], [[0.5, 0.12], [0.5, 0.9]], [[0, 0.9], [1, 0.9]]];
const RU = [[[0.3, 0.05], [0.3, 0.7], [0.05, 1]], [[0.6, 0], [0.6, 0.95], [1, 0.6]]];
const CINZA = '#4a4642', MEDIO = '#7d7872', CLARO = '#c9c5bd', ROXO = '#6b2f8e', LILAS = '#a072bd', ESCURO = '#221e1d';
const contorno = `stroke="${ESCURO}" stroke-width="5" stroke-linejoin="round"`;
function adesivoChip() {
  const selo = [];
  for (let a = 0; a < 360; a += 1) {
    const r = a >= 57 && a < 135 ? 340 : a >= 135 && a < 146 ? 312 : a >= 146 && a < 216 ? 336 : a >= 216 && a < 230 ? 308 : a >= 230 && a < 326 ? 342 : a >= 326 || a < 40 ? 346 : 318;
    selo.push([733 + Math.cos(rad(a)) * r, 401 - Math.sin(rad(a)) * r]);
  }
  const forma = (l, cor, t) => curva(l, cor, contorno, t);
  const garras = (l) => l.map((q) => curva(q, CLARO, `stroke="${ESCURO}" stroke-width="3"`)).join('');
  const corpo = [
    // Tail with the pale hooks, and the back fin.
    forma([[925, 150], [960, 178], [985, 235], [996, 300], [988, 365], [940, 350], [955, 290], [950, 220]], ROXO), linha([[948, 185], [970, 260], [968, 340]], LILAS, 7),
    garras([[[975, 150], [990, 185], [972, 200], [962, 178]], [[920, 235], [950, 245], [955, 268], [925, 265]], [[1005, 205], [1020, 240], [992, 262], [985, 240], [1005, 232]]]),
    forma([[805, 228], [860, 200], [918, 198], [890, 235], [872, 280], [840, 262]], MEDIO, 0.15),
    // Arm on the left, with the open paw.
    forma([[640, 280], [600, 262], [560, 238], [500, 228], [450, 240], [400, 262], [386, 300], [398, 345], [440, 345], [500, 335], [560, 325], [620, 340]], CINZA),
    linha([[455, 262], [520, 252], [585, 275]], MEDIO, 13), linha([[560, 280], [575, 318]], ESCURO, 6), linha([[588, 282], [602, 322]], ESCURO, 6),
    garras([[[456, 258], [410, 268], [420, 288], [452, 284]], [[415, 285], [378, 320], [402, 318], [425, 302]], [[405, 318], [392, 352], [416, 345], [420, 322]], [[432, 325], [452, 368], [448, 335]]]),
    // Horn, body and shell plates.
    forma([[636, 22], [668, 70], [700, 150], [745, 215], [765, 280], [660, 275], [645, 170], [648, 90]], CINZA, 0.12), linha([[655, 80], [680, 150], [695, 215]], CLARO, 13), linha([[665, 105], [672, 200]], ESCURO, 7),
    forma([[740, 215], [800, 222], [860, 275], [912, 335], [935, 380], [925, 450], [880, 520], [800, 562], [745, 560], [690, 520], [655, 450], [690, 400], [735, 330]], CINZA),
    linha([[775, 245], [820, 290], [880, 345]], MEDIO, 16), linha([[790, 300], [835, 345], [888, 372]], CLARO, 7),
    forma([[700, 425], [752, 398], [808, 420], [795, 458], [740, 462]], CLARO, 0.2), forma([[690, 455], [740, 470], [768, 500], [752, 560], [715, 535]], MEDIO),
    ...[830, 858, 886].map((x) => curva([[x, 372], [x + 22, 370], [x + 24, 404], [x + 2, 410]], CLARO, `stroke="${ESCURO}" stroke-width="4"`)),
    // Head: purple helmet with a pale crest line, eye and jaw.
    forma([[622, 335], [650, 292], [700, 268], [745, 275], [768, 335], [735, 380], [700, 400], [690, 425], [655, 442], [625, 425], [612, 380]], ROXO), linha([[640, 345], [672, 305], [735, 290]], LILAS, 8), linha([[650, 350], [660, 322], [700, 300]], CLARO, 4),
    linha([[700, 335], [712, 348], [722, 332], [735, 345], [748, 330], [760, 342]], BRANCO, 6), curva([[658, 382], [676, 368], [686, 380], [670, 396]], BRANCO, `stroke="${ESCURO}" stroke-width="3"`), linha([[668, 384], [674, 380]], VERMELHO, 7), linha([[655, 440], [690, 408]], ESCURO, 5),
    // Hind leg on the left.
    forma([[610, 490], [650, 480], [695, 510], [690, 560], [680, 600], [640, 612], [560, 622], [530, 608], [565, 560], [595, 535]], CINZA), linha([[600, 500], [575, 560], [562, 600]], CLARO, 13), linha([[640, 520], [645, 540]], CLARO, 13), linha([[672, 512], [680, 535]], CLARO, 11), curva([[640, 605], [688, 560], [690, 590], [665, 612]], ROXO),
    garras([[[565, 585], [522, 608], [550, 614], [575, 600]]]),
    // Right side: shoulder, thigh and the big foot.
    forma([[905, 360], [950, 350], [995, 375], [1022, 430], [1012, 500], [975, 540], [930, 500], [925, 440]], MEDIO), linha([[965, 375], [990, 425], [985, 490]], CLARO, 13), linha([[1005, 415], [1005, 480]], ESCURO, 8),
    forma([[875, 470], [900, 452], [935, 460], [920, 492], [885, 495]], ROXO), curva([[905, 445], [935, 420], [966, 425], [950, 452]], CLARO, `stroke="${ESCURO}" stroke-width="3"`),
    forma([[765, 535], [840, 525], [850, 565], [800, 575], [760, 562]], MEDIO), linha([[785, 545], [830, 545]], CLARO, 9),
    forma([[850, 545], [900, 515], [960, 520], [998, 580], [1010, 630], [985, 672], [930, 680], [880, 655], [845, 615]], CINZA), linha([[875, 580], [880, 625]], CLARO, 15),
    curva([[885, 520], [915, 512], [945, 545], [965, 490], [980, 500], [978, 560], [990, 610], [945, 630], [930, 580]], CLARO, `stroke="${ESCURO}" stroke-width="3"`), linha([[940, 565], [950, 615]], ESCURO, 5), curva([[842, 612], [870, 640], [885, 660], [850, 642]], ROXO),
    garras([[[895, 645], [925, 638], [942, 665], [930, 685], [900, 675]], [[940, 635], [968, 628], [1000, 660], [985, 680], [955, 670]], [[985, 628], [1010, 628], [1032, 658], [1005, 662]]]),
  ].join('');
  const kana = [KANA[0], KANA[1], SHI, E, RU].map((g, i) => {
    const a = 257.5 + i * 6.6;
    return `<g transform="translate(${(732 + Math.cos(rad(a)) * 377).toFixed(1)} ${(396 - Math.sin(rad(a)) * 377).toFixed(1)}) rotate(${270 - a})">${g.map((t) => linha(t.map(([x, y]) => [((x - 0.5) * 34).toFixed(1), ((y - 0.5) * 40).toFixed(1)]), PRETO, 7)).join('')}</g>`;
  }).join('');
  return svg([725, 398], 427, 1024, AMARELO, `${poli(selo, LARANJA, `stroke="${PRETO}" stroke-width="13" stroke-linejoin="miter"`)}${corpo}${kana}`);
}

export default {
  fera: 'draciel',
  ajuste: (texto) => texto,
  adesivos: () => ({ anel: adesivoAnel(), nucleo: adesivoNucleo(), chip: adesivoChip() }),
};
