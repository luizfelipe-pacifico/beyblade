// Stickers of the 3D Dragoon S, with our own lettering and creature, in the pose of the toy (D-088).
import { arco, KANA, LETRAS, rad, svg } from './adesivos-bey.js';
import dragoonF from './adesivos-dragoon-f.js';

const AZUL = '#0b87c9', AMARELO = '#f9e81f', PRETO = '#120f10', BRANCO = '#f4f1e8', VERDE = '#0a8a3c', VERMELHO = '#d8261b', LARANJA = '#e8761f';
const pts = (l) => l.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(' ');
const chapa = (l, fill, extra = '') => `<polygon points="${pts(l)}" fill="${fill}" ${extra}/>`;
const linha = (l, cor, w, ponta = 'round') => `<polyline points="${pts(l)}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="${ponta}" stroke-linejoin="round"/>`;
const curva = (l, fill, extra = '', t = 0.3) => {
  const d = l.map((q, i) => {
    const a = l.at(i - 1), b = l[(i + 1) % l.length], m = (p) => q.map((v, j) => (v + (p[j] - v) * t).toFixed(2)).join(' ');
    return `${i ? 'L' : 'M'}${m(a)}Q${q.join(' ')} ${m(b)}`;
  });
  return `<path d="${d.join('')}Z" fill="${fill}" ${extra}/>`;
};
const polar = (r, g) => [Math.cos(rad(g)) * r, -Math.sin(rad(g)) * r];

// Sheet in millimeters, seen from above: black end, white bar, red band and hook, orange at the corner.
function adesivoAnel({ anel: { adesivos: a } }) {
  const cima = (l) => l.map(([x, y]) => [x, -y]);
  const forma = cima(a.vermelho), l = a.letreiro;
  const borda = (cor) => `stroke="${cor}" stroke-width="0.5" stroke-linejoin="round"`;
  const texto = `<g transform="scale(0.01)">${arco([...'DRAGOON'].map((c) => LETRAS[c]), { ...l, centro: [0, 0], raio: l.raio * 100, altura: l.altura * 100, traco: 9.5, cor: BRANCO, italico: 0.04 })}</g>`;
  const um = chapa(forma, 'url(#r)', borda('url(#r)')) + chapa(forma, 'url(#c)') + chapa(cima(a.branco), BRANCO) + texto + chapa(cima(a.verde), VERDE, borda(VERDE));
  const defs = `<defs><linearGradient id="r" gradientUnits="userSpaceOnUse" x1="-9.6" y1="-10" x2="-5.0" y2="-13.4"><stop offset="0" stop-color="${PRETO}"/><stop offset="0.3" stop-color="#43100f"/><stop offset="0.75" stop-color="#b41c17"/><stop offset="1" stop-color="${VERMELHO}"/></linearGradient>`
    + `<radialGradient id="c" gradientUnits="userSpaceOnUse" cx="0.4" cy="-13" r="4.2"><stop offset="0" stop-color="${LARANJA}"/><stop offset="1" stop-color="${VERMELHO}" stop-opacity="0"/></radialGradient></defs>`;
  return svg([0, 0], 22.5, 2048, BRANCO, defs + [0, 90, 180, 270].map((g) => `<g transform="rotate(${g})">${um}</g>`).join(''));
}

// Base, seen from below: four mirrored sectors; the word (without the A, as on the toy) runs
// counterclockwise with its top inward on all of them.
function adesivoBase({ base: { adesivo: { raios: [r0, r1], x, y, barra }, letreiro: l } }) {
  const passos = (a, b) => Array.from({ length: 31 }, (_, i) => a + ((b - a) * i) / 30);
  const lim = (r) => [(Math.asin(y / r) * 180) / Math.PI, (Math.acos(x / r) * 180) / Math.PI];
  const setor = [...passos(...lim(r1)).map((g) => polar(r1, g)), ...passos(...lim(r0).reverse()).map((g) => polar(r0, g))];
  const [gb, wb] = barra, c = Math.cos(rad(gb)), s = Math.sin(rad(gb));
  const faixa = [[r0 - 0.4, -wb / 2], [r1 + 0.4, -wb / 2], [r1 + 0.4, wb / 2], [r0 - 0.4, wb / 2]].map(([u, v]) => [u * c - v * s, -(u * s + v * c)]);
  const um = chapa(setor, 'url(#b)', 'stroke="url(#b)" stroke-width="0.4"') + chapa(faixa, BRANCO);
  const glifos = [...'DRGOON'].map((q) => LETRAS[q]), passo = l.abertura / (glifos.length * 1.3 - 0.3);
  const palavra = (meio) => glifos.map((g, i) => g.map((t) => {
    const fino = t.slice(1).reduce((a, q, j) => [...a, ...[0.25, 0.5, 0.75, 1].map((u) => [t[j][0] + (q[0] - t[j][0]) * u, t[j][1] + (q[1] - t[j][1]) * u])], [t[0]]);
    return linha(fino.map(([u, v]) => polar(l.raio - l.altura / 2 + l.altura * v, meio - l.abertura / 2 + (i * 1.3 + u + 0.05 * (0.5 - v)) * passo)), BRANCO, 0.12, 'square');
  }).join('')).join('');
  // Black end by the latch, red in the middle, orange beside the axis: it follows the angle.
  const defs = `<defs><linearGradient id="b" gradientUnits="userSpaceOnUse" x1="11.4" y1="-5.6" x2="1.6" y2="-12.4"><stop offset="0" stop-color="${PRETO}"/><stop offset="0.13" stop-color="${PRETO}"/><stop offset="0.3" stop-color="#8f1712"/><stop offset="0.5" stop-color="${VERMELHO}"/><stop offset="0.72" stop-color="#dc3a1b"/><stop offset="1" stop-color="#ee9a24"/></linearGradient></defs>`;
  return svg([0, 0], 14.5, 2048, BRANCO, defs + [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([u, v]) => `<g transform="scale(${u} ${v})">${um}</g>`).join('')
    + [l.angulo, 180 - l.angulo, 180 + l.angulo, -l.angulo].map(palavra).join(''));
}

// Chip: our Dragoon in the pose of the toy, in px of the reference sheet (center 488, 527; radius 480).
const ESCURO = '#1d1a3c', ROXO = '#4a45a8', LILAS = '#8f8fd6', ASA = '#eef0f4', CINZA = '#a9b0cc', TEAL = '#86c3c4', TEAL_ESCURO = '#3f7f93', OURO = '#dd9a3c';
const K = [[[0, 0], [0, 1]], [[1, 0], [0.1, 0.5], [1, 1]]], T = [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], UM = [[[0.25, 0.1], [0.6, 0], [0.6, 1]]];
function adesivoChip() {
  const c = [488, 527];
  const volta = (r, a0, a1) => Array.from({ length: 31 }, (_, i) => polar(r, a0 + ((a1 - a0) * i) / 30)).map(([x, y]) => [c[0] + x, c[1] + y]);
  // Yellow seal with a small notch on each side of the four diagonals.
  const dente = [[232, -316], [207, -292]], quina = [[287, -202], [311, -232]];
  const canto = (sx, sy) => [...dente, ...quina].map(([x, y]) => [c[0] + sx * x, c[1] + sy * y]);
  const selo = [...volta(392, 126, 54), ...canto(1, 1), ...volta(392, 36, -36), ...canto(1, -1).reverse(), ...volta(392, -54, -126), ...canto(-1, -1), ...volta(392, -144, -216), ...canto(-1, 1).reverse()];
  const f = (l, cor, t = 0.25, w = 6) => curva(l, cor, `stroke="${ESCURO}" stroke-width="${w}" stroke-linejoin="round"`, t);
  const corpo = [
    // Spiky blue back that curls on the right, and the tail below.
    f([[600, 455], [660, 452], [690, 475], [703, 505], [728, 520], [718, 545], [735, 572], [715, 595], [718, 630], [690, 645], [680, 675], [645, 680], [615, 700], [575, 690], [535, 695], [505, 670], [515, 600], [560, 540]], ROXO, 0.1), linha([[640, 480], [690, 550], [665, 630], [590, 660]], LILAS, 11), linha([[545, 600], [570, 640], [540, 665]], ESCURO, 9),
    f([[285, 605], [250, 625], [240, 660], [228, 695], [245, 725], [238, 760], [262, 785], [275, 815], [310, 818], [340, 835], [380, 832], [420, 840], [470, 828], [540, 805], [565, 770], [560, 735], [530, 715], [490, 712], [440, 712], [405, 735], [395, 770], [425, 785], [470, 775], [455, 745], [500, 750], [510, 780], [450, 803], [380, 795], [330, 770], [315, 720], [330, 660], [370, 625], [330, 600]], ROXO, 0.12),
    curva([[300, 625], [262, 670], [252, 730], [275, 790], [320, 812], [330, 790], [312, 740], [318, 680], [365, 628], [340, 612]], TEAL, `stroke="${TEAL_ESCURO}" stroke-width="4"`), ...[[258, 700, 312, 706], [258, 745, 314, 738], [280, 786, 326, 768], [272, 655, 324, 668]].map(([a, b, d, e]) => linha([[a, b], [d, e]], TEAL_ESCURO, 5)),
    curva([[402, 745], [435, 735], [440, 770], [412, 782]], TEAL), linha([[560, 790], [610, 765], [650, 735]], ESCURO, 6),
    // Horns and mane.
    f([[425, 290], [440, 220], [470, 165], [512, 135], [498, 185], [492, 225], [530, 228], [570, 195], [650, 182], [610, 205], [588, 240], [600, 262], [660, 262], [690, 300], [660, 320], [650, 440], [580, 440], [500, 400], [440, 370]], ROXO, 0.12), linha([[450, 280], [465, 215], [495, 165]], LILAS, 11), linha([[520, 260], [560, 225], [600, 208]], LILAS, 9), linha([[415, 230], [412, 290]], ESCURO, 5),
    ...[[[470, 345], [540, 300], [620, 282], [695, 292], [620, 315], [540, 345], [490, 375]], [[485, 380], [560, 352], [640, 345], [708, 352], [640, 372], [560, 385], [495, 400]], [[490, 402], [560, 405], [640, 415], [698, 430], [630, 442], [550, 432], [490, 418]], [[482, 415], [530, 445], [575, 468], [610, 480], [555, 492], [505, 465], [470, 430]], [[455, 325], [490, 280], [535, 258], [510, 290], [480, 335]]].map((l) => f(l, ASA, 0.25, 4)),
    ...[[[540, 322], [640, 298]], [[560, 368], [650, 357]], [[560, 420], [640, 428]]].map((l) => linha(l, CINZA, 6)),
    // Dark torso that ties neck, chest and hip.
    f([[405, 420], [470, 405], [520, 450], [560, 530], [545, 610], [505, 690], [450, 705], [405, 640], [375, 560], [385, 480]], ROXO, 0.2), linha([[500, 470], [535, 540], [515, 620]], ESCURO, 9),
    // Raised claw on the left and the head, with the snout to the left, brow, eye and open jaw.
    f([[505, 322], [470, 302], [440, 312], [418, 338], [388, 362], [392, 380], [428, 380], [412, 396], [440, 412], [480, 415], [505, 385]], CINZA, 0.15), linha([[425, 335], [455, 328], [482, 312]], ASA, 8), linha([[438, 350], [462, 344]], ESCURO, 15), linha([[441, 350], [456, 346]], AMARELO, 7), linha([[428, 381], [462, 376], [478, 362]], ESCURO, 6),
    f([[310, 370], [345, 345], [378, 365], [385, 400], [410, 425], [390, 445], [345, 418], [312, 405]], LILAS), ...[[[372, 355], [380, 325], [358, 300], [338, 292]], [[330, 352], [318, 322], [295, 305]], [[312, 368], [290, 345], [280, 348]], [[306, 385], [262, 385]], [[312, 402], [275, 415]]].map((l) => linha(l, ESCURO, 13) + linha(l, ASA, 7)), linha([[340, 372], [360, 390]], ESCURO, 9),
    // Long whisker blades that cross the body.
    f([[380, 432], [320, 460], [265, 500], [225, 545], [188, 580], [240, 555], [290, 505], [350, 475], [400, 462]], ASA, 0.25, 4),
    // Orb, chest and belly.
    f([[290, 540], [315, 508], [355, 500], [388, 530], [385, 580], [350, 610], [305, 605], [286, 575]], OURO), linha([[310, 540], [345, 525]], '#f8dfa4', 14), linha([[340, 585], [365, 560]], '#a85f23', 9),
    f([[385, 510], [430, 495], [460, 520], [455, 570], [430, 600], [400, 590], [382, 555]], TEAL), f([[455, 560], [490, 540], [505, 580], [490, 630], [460, 665], [435, 645], [440, 600]], OURO), linha([[450, 600], [485, 590]], '#8a4c1d', 6), linha([[448, 630], [475, 625]], '#8a4c1d', 6),
    f([[400, 590], [425, 600], [430, 650], [455, 690], [500, 650], [520, 600], [530, 640], [495, 690], [470, 720], [430, 705], [410, 650]], CINZA),
    f([[330, 665], [365, 645], [410, 660], [415, 690], [380, 690], [345, 705]], ASA), linha([[345, 675], [325, 700]], ESCURO, 6), linha([[368, 680], [350, 715]], ESCURO, 6),
    f([[375, 425], [410, 435], [470, 475], [540, 520], [620, 575], [680, 640], [722, 705], [650, 635], [590, 590], [520, 548], [440, 505], [400, 470]], ASA, 0.2, 5), linha([[420, 455], [520, 520], [620, 590]], CINZA, 7), linha([[560, 600], [580, 572]], AMARELO, 10),
    // Leg and the spread foot.
    f([[455, 715], [500, 715], [505, 770], [500, 810], [530, 830], [545, 860], [505, 850], [490, 915], [478, 852], [440, 868], [455, 830], [478, 805], [472, 760]], CINZA, 0.15, 5), linha([[485, 730], [490, 800]], ASA, 7),
  ].join('');
  const letra = (g, x, y, w, h, giro, t) => `<g transform="translate(${x} ${y}) rotate(${giro})">${g.map((q) => linha(q.map(([u, v]) => [(u - 0.5) * w, (v - 0.5) * h]), PRETO, t, 'square')).join('')}</g>`;
  const codigo = [[T, 416, 102, -7], [K, 455, 98, -3], [LETRAS.O, 517, 98, 3], [UM, 556, 102, 7]].map(([g, x, y, q]) => letra(g, x, y, 28, 36, q, 9)).join('');
  const nome = KANA.map((g, i) => letra(g, 488 + (i - 2) * 42, 966 - Math.abs(i - 2) ** 2 * 3.8, 32, 36, (2 - i) * 5, 7)).join('');
  return svg(c, 480, 1024, AZUL, `${chapa(selo, AMARELO, `stroke="${PRETO}" stroke-width="15" stroke-linejoin="miter"`)}${corpo}${codigo}${nome}`);
}

export default {
  fera: 'dragoon',
  ajuste: (texto) => texto,
  // The Left SG is the same part of the Dragoon F, with the same label.
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), nucleo: dragoonF.adesivos({ anel: { adesivos: { azul: [[], []], faixa: [], verde: [], letreiro: {}, letreiro_braco: {} } }, base: { adesivo: [], letreiro: {} } }).nucleo, chip: adesivoChip() }),
};
