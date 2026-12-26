// Stickers of the 3D Dragoon F, with our own lettering, dragon mark and creature, in the pose of the toy (D-088).
import { arco, KANA, LETRAS, poli, rad, svg } from './adesivos-bey.js';

const AMARELO = '#ffe311', LARANJA = '#fb5514', PRETO = '#15100f', BRANCO = '#f7f5ee', VERMELHO = '#d02a20', VERDE = '#0f9a45';
const DRAGOON = [...'DRAGOON'].map((c) => LETRAS[c]);
const pts = (l) => l.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(' ');
const fino = (l, fill, extra = '') => `<polygon points="${pts(l)}" fill="${fill}" ${extra}/>`;
const linha = (l, cor, w, ponta = 'round') => `<polyline points="${pts(l)}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="${ponta}" stroke-linejoin="round"/>`;
const curva = (l, fill, extra = '', t = 0.3) => {
  const d = l.map((q, i) => {
    const a = l.at(i - 1), b = l[(i + 1) % l.length], m = (p) => q.map((v, j) => (v + (p[j] - v) * t).toFixed(2)).join(' ');
    return `${i ? 'L' : 'M'}${m(a)}Q${q.join(' ')} ${m(b)}`;
  });
  return `<path d="${d.join('')}Z" fill="${fill}" ${extra}/>`;
};
// `arco` rounds to a tenth: the lettering in millimeters is drawn a hundred times larger.
const letreiroMm = ({ raio, altura, traco, ...o }) => `<g transform="scale(0.01)">${arco(DRAGOON, { centro: [0, 0], raio: raio * 100, altura: altura * 100, traco: traco * 100, cor: BRANCO, italico: 0.04, ...o })}</g>`;
const caminho = (l) => l.map((q) => `M${pts(q).replaceAll(' ', 'L')}Z`).join('');

// Our dragon head mark: mane streaks to the left, one eye, snout down and spikes behind (110 units per mm).
const CABECA = [
  [[462, 238], [560, 224], [650, 230], [690, 262], [728, 272], [735, 250], [700, 232], [750, 216], [800, 264], [808, 242], [775, 194], [830, 235], [855, 290], [872, 350], [902, 415], [892, 436], [850, 398], [822, 392], [836, 440], [800, 426], [770, 455], [745, 490], [715, 478], [672, 500], [648, 478], [625, 430], [570, 378], [602, 376], [655, 420], [664, 398], [645, 358], [612, 345], [590, 310], [545, 320], [572, 295], [520, 284], [422, 274], [500, 262], [590, 268], [625, 287], [640, 270], [590, 250], [530, 243]],
  [[690, 330], [712, 312], [745, 320], [790, 345], [802, 380], [775, 402], [735, 380], [702, 356]],
].map((l) => l.map(([x, y]) => [(x - 990) / 110, -(20 - (y - 220) / 110)]));

// Sheet in millimeters, seen from above: the four quarters of the ring.
function adesivoAnel({ anel: { adesivos: a } }) {
  const cima = (l) => l.map(([x, y]) => [x, -y]);
  const tinta = 'stroke-width="0.5" stroke-linejoin="round"';
  const quarto = (azul, i) => `<g>${fino(cima(azul), 'url(#a)', `stroke="url(#a)" ${tinta}`)}${fino(cima(azul), 'url(#b)', `stroke="url(#b)" ${tinta}`)}${fino(cima(a.faixa), BRANCO)}`
    + `${fino(cima(a.verde), VERDE, `stroke="${VERDE}" ${tinta}`)}<path d="${caminho(CABECA)}" fill="${BRANCO}" fill-rule="evenodd"/>`
    + `${letreiroMm({ ...a.letreiro, ...(i % 2 ? a.letreiro_braco : {}), traco: 0.14 })}</g>`;
  const defs = '<defs><linearGradient id="a" gradientUnits="userSpaceOnUse" x1="-9.5" y1="-10.5" x2="-0.8" y2="-18.6"><stop offset="0.1" stop-color="#2d1a86"/><stop offset="0.36" stop-color="#28268f"/><stop offset="0.55" stop-color="#1857ab"/><stop offset="0.8" stop-color="#1478c2"/><stop offset="1" stop-color="#1a93d8"/></linearGradient>'
    + '<radialGradient id="b" gradientUnits="userSpaceOnUse" cx="-8.4" cy="-19.8" r="5"><stop offset="0.1" stop-color="#1a1b6e"/><stop offset="1" stop-color="#1a1b6e" stop-opacity="0"/></radialGradient></defs>';
  return svg([0, 0], 22.5, 2048, BRANCO, defs + [0, 90, 180, 270].map((g, i) => `<g transform="rotate(${g})">${quarto(a.azul[i % 2], i)}</g>`).join(''));
}

// Four mirrored pieces; the lettering is not mirrored: it always reads clockwise, top outward.
function adesivoBase({ base: { adesivo, letreiro: l } }) {
  const defs = '<defs><radialGradient id="p" gradientUnits="userSpaceOnUse" cx="2.5" cy="3.5" r="10.3"><stop offset="0.55" stop-color="#36207f"/><stop offset="0.68" stop-color="#27309a"/><stop offset="0.84" stop-color="#1a63b4"/><stop offset="1" stop-color="#1896d0"/></radialGradient></defs>';
  const um = fino(adesivo, 'url(#p)', 'stroke="url(#p)" stroke-width="0.4" stroke-linejoin="round"');
  const { desvio, ...texto } = l;
  return svg([0, 0], 13.5, 2048, BRANCO, defs + [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => `<g transform="scale(${x} ${y})">${um}</g>`).join('')
    + [90 - desvio, 90 + desvio, 270 - desvio, 270 + desvio].map((angulo) => letreiroMm({ ...texto, angulo, traco: 0.14 })).join(''));
}

// Left Spin label: blue arrow that runs counterclockwise out of a black band, seal with the L.
const EXTRA = {
  L: [[[0, 0], [0, 1], [1, 1]]], F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.8, 0.5]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], I: [[[0.5, 0], [0.5, 1]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]], P: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]]], V: [[[0, 0], [0.45, 1], [1, 0]]], ' ': [],
};
const palavra = (s) => [...s].map((c) => EXTRA[c] ?? LETRAS[c]);
function adesivoNucleo() {
  const p = (r, a) => [Math.cos(rad(a)) * r, -Math.sin(rad(a)) * r];
  const setor = (ra, rb, a0, a1) => [...Array.from({ length: 41 }, (_, i) => p(rb, a0 + ((a1 - a0) * i) / 40)), ...Array.from({ length: 41 }, (_, i) => p(ra, a1 + ((a0 - a1) * i) / 40))];
  const mistura = (t) => [[27, 118, 178], [23, 24, 34]].reduce((a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * t)));
  const faixa = Array.from({ length: 32 }, (_, i) => poli(setor(60, 101, 200 - i * 4.6, 194.6 - i * 4.6), `rgb(${mistura(Math.min(1, Math.max(0, (i - 9) / 15))).join(',')})`)).join('');
  // 左回転 in strokes, on the white wedge.
  const kanji = [[[[0, 0.28], [1, 0.28]], [[0.45, 0], [0.05, 0.95]], [[0.38, 0.55], [0.95, 0.55]], [[0.66, 0.55], [0.66, 0.97]], [[0.28, 0.97], [1, 0.97]]],
    [[[0.05, 0.05], [0.95, 0.05], [0.95, 1], [0.05, 1], [0.05, 0.05]], [[0.33, 0.35], [0.67, 0.35], [0.67, 0.7], [0.33, 0.7], [0.33, 0.35]]],
    [[[0, 0.2], [0.45, 0.2]], [[0.05, 0.4], [0.42, 0.4], [0.42, 0.62], [0.05, 0.62], [0.05, 0.4]], [[0.23, 0], [0.23, 1]], [[0, 0.8], [0.45, 0.8]], [[0.6, 0.15], [0.95, 0.15]], [[0.55, 0.42], [1, 0.42]], [[0.75, 0.42], [0.6, 0.95], [0.98, 0.85]]]];
  const texto = kanji.map((c, i) => c.map((t) => linha(t.map(([x, y]) => [-23 + i * 28 + x * 23, 70 + y * 25]), '#33247c', 4)).join('')).join('');
  return svg([0, 0], 128, 1024, BRANCO, poli(setor(55, 113, 140, 258), AMARELO) + faixa + poli(setor(60, 113, 68, -26), '#171822')
    + poli([p(60, 196), p(101, 196), [-91, 52], [-96, 62], [-34, 88], [-48, 36]], '#1b76b2')
    + poli(setor(60, 113, -28, -48), AMARELO) + poli(setor(60, 113, -32, -40), PRETO)
    + `<circle r="64" fill="${AMARELO}"/><circle r="49" fill="#20488f"/>${poli(setor(50, 70, 246, 300), BRANCO)}<circle r="49" fill="#20488f"/>`
    + `<path d="M-27 -34H-10V22H30V36H-27Z" fill="${AMARELO}" stroke="${PRETO}" stroke-width="3.5"/>`
    + arco(palavra('LEFT SPIN'), { centro: [0, 0], raio: 81, angulo: 52, abertura: 142, altura: 17, traco: 4.4, cor: BRANCO })
    + arco(palavra('REVERSE'), { centro: [0, 0], raio: 105, angulo: 12, abertura: 50, altura: 9, traco: 2, cor: '#c9ccd6' })
    + `<g transform="translate(-16 56)">${palavra('SPIN GEAR').map((g, i) => g.map((t) => linha(t.map(([x, y]) => [i * 7.6 + x * 5.6, y * 7.5]), VERMELHO, 2)).join('')).join('')}</g>` + texto);
}

// Chip: our Dragoon drawn in the pose of the toy, in px of the reference photo (center 517, 578; radius 488).
const ESCURO = '#120f16', AZUL = '#1b3a78', AZUL_CLARO = '#8fb3e0', TEAL = '#3f7a66', TEAL_CLARO = '#8dc0a6', ASA = '#efe9da', SOMBRA = '#77938a', NOITE = '#1b1d3a';
const contorno = `stroke="${ESCURO}" stroke-width="8" stroke-linejoin="round"`;
function adesivoChip() {
  const forma = (l, cor, t) => curva(l, cor, contorno, t);
  const c = [511, 565], volta = (r, a0, a1) => Array.from({ length: 31 }, (_, i) => rad(a0 + ((a1 - a0) * i) / 30)).map((a) => [c[0] + Math.cos(a) * r, c[1] - Math.sin(a) * r]);
  // Yellow seal in four turns, each one ending in a small step.
  const selo = [...volta(393, 32, -38), [826, 822], [785, 792], ...volta(393, -46, -127), [255, 878], [280, 858], [246, 826], ...volta(393, -139, -218), [212, 312], [226, 326], [318, 262], [294, 238], ...volta(393, 122, 53), [768, 262], [748, 282], [820, 372], [844, 348]];
  const corpo = [
    // Pale mane that flies to the left.
    forma([[330, 290], [250, 320], [190, 370], [150, 430], [132, 490], [145, 522], [178, 515], [192, 470], [215, 420], [290, 350]], ASA), linha([[270, 325], [205, 385], [172, 450], [168, 495]], ESCURO, 6),
    forma([[320, 320], [250, 370], [212, 430], [195, 480], [215, 508], [245, 500], [262, 430], [300, 380]], ASA), linha([[275, 372], [236, 430], [224, 480]], SOMBRA, 9),
    // Arm that comes down on the left and holds the red orb.
    forma([[262, 420], [240, 470], [222, 545], [225, 610], [250, 670], [290, 698], [340, 695], [310, 660], [285, 640], [272, 580], [280, 510], [300, 460]], TEAL), linha([[258, 450], [243, 530], [248, 610], [285, 670]], TEAL_CLARO, 12), linha([[288, 645], [268, 590], [270, 540]], ESCURO, 10),
    // Black back with spikes, all along the right side.
    forma([[560, 225], [612, 240], [600, 262], [660, 268], [655, 240], [690, 275], [740, 300], [790, 350], [785, 380], [822, 410], [815, 440], [842, 480], [838, 520], [850, 560], [832, 580], [842, 625], [820, 650], [815, 700], [805, 740], [785, 770], [770, 700], [775, 600], [760, 480], [720, 380], [650, 320], [570, 280]], ESCURO, 0.08),
    linha([[748, 330], [785, 420], [803, 520], [798, 640]], '#2b3a57', 9), forma([[770, 660], [800, 640], [815, 700], [806, 768], [785, 770], [775, 720]], TEAL),
    // Blue neck in an arch and the lowered head.
    forma([[590, 245], [540, 228], [510, 240], [480, 232], [440, 248], [400, 262], [340, 300], [295, 350], [272, 410], [268, 470], [285, 535], [315, 545], [330, 590], [345, 622], [352, 580], [370, 555], [385, 598], [382, 545], [405, 510], [425, 440], [418, 405], [450, 370], [520, 348], [580, 350], [605, 310]], AZUL, 0.15),
    linha([[395, 385], [440, 352], [500, 330], [585, 326]], AZUL_CLARO, 15), linha([[560, 262], [470, 262], [380, 305], [318, 380], [300, 470]], '#2f62b4', 13), linha([[520, 290], [430, 305], [365, 360], [340, 440], [345, 510]], '#0f1c42', 11), linha([[480, 245], [420, 285]], '#0f1c42', 7), linha([[375, 400], [395, 440], [372, 500]], '#5a7d92', 10), linha([[322, 505], [350, 520], [365, 505]], BRANCO, 6), linha([[335, 548], [350, 545]], VERMELHO, 7),
    // White collar and the green belly.
    forma([[565, 252], [640, 262], [668, 285], [655, 330], [662, 385], [640, 402], [628, 345], [635, 300], [590, 280]], ASA), linha([[652, 285], [640, 335]], TEAL, 11),
    forma([[425, 455], [470, 420], [510, 415], [545, 432], [530, 460], [480, 452]], ASA), forma([[545, 360], [580, 365], [585, 420], [545, 470], [530, 540], [500, 570], [490, 500], [515, 440]], TEAL), linha([[565, 385], [555, 430], [515, 490], [512, 540]], TEAL_CLARO, 10),
    // Tail and the dark arm behind the orb.
    forma([[300, 650], [360, 645], [440, 605], [500, 570], [520, 600], [460, 650], [420, 690], [330, 690]], ESCURO), forma([[440, 620], [490, 580], [505, 600], [470, 640], [462, 690], [430, 690]], TEAL_CLARO),
    // Wings: the big one over the body and two behind it.
    forma([[545, 465], [590, 430], [650, 415], [700, 390], [735, 395], [752, 420], [745, 465], [700, 540], [640, 610], [570, 665], [500, 700], [420, 710], [470, 665], [510, 610], [560, 545]], ASA), forma([[545, 465], [600, 432], [668, 420], [625, 475], [570, 515]], SOMBRA), linha([[690, 412], [650, 470], [590, 530]], ESCURO, 5), forma([[700, 400], [738, 400], [748, 440], [722, 490], [700, 460]], SOMBRA), curva([[490, 700], [530, 640], [560, 665], [640, 612], [600, 670], [540, 705]], '#5f8a7c', `stroke="${ESCURO}" stroke-width="5"`, 0.1),
    forma([[752, 440], [765, 490], [768, 545], [752, 520]], ASA),
    forma([[742, 548], [745, 620], [715, 700], [690, 745], [640, 770], [578, 778], [612, 720], [625, 670], [680, 610]], ASA), curva([[600, 768], [660, 712], [690, 720], [676, 752], [630, 772]], '#5f8a7c'), linha([[722, 590], [690, 650], [650, 700]], '#c9bfa8', 12),
    forma([[765, 590], [780, 660], [765, 730], [715, 792], [722, 700], [745, 690]], ASA),
    // Orb, arm on the left with its claws.
    forma([[302, 706], [335, 680], [395, 665], [420, 690], [400, 726], [340, 735]], '#d9472a'), linha([[335, 705], [370, 690], [395, 685]], '#f39a72', 9),
    forma([[395, 730], [340, 738], [295, 768], [240, 765], [195, 775], [200, 795], [250, 805], [300, 800], [330, 770], [395, 758]], ESCURO), linha([[215, 790], [255, 775]], TEAL, 9), curva([[188, 778], [225, 795], [212, 812]], BRANCO), curva([[212, 795], [248, 818], [232, 828]], BRANCO),
    // Dark legs, feet and the thin tail end.
    forma([[430, 718], [500, 712], [580, 700], [610, 715], [580, 778], [640, 775], [715, 745], [712, 790], [650, 805], [632, 840], [690, 845], [688, 880], [730, 900], [712, 920], [650, 905], [600, 885], [550, 872], [520, 820], [500, 760]], NOITE, 0.12), linha([[520, 745], [530, 800], [560, 850]], '#c98a63', 8), linha([[540, 730], [600, 725]], '#4a3d86', 11), linha([[600, 800], [590, 850]], '#3a4f86', 9),
    curva([[330, 800], [400, 830], [450, 865], [540, 872], [580, 885], [500, 900], [440, 880], [390, 838]], ESCURO), linha([[460, 878], [540, 884]], '#3a62a8', 7),
    ...[[610, 905], [690, 915], [722, 918]].map(([x, y]) => curva([[x - 12, y - 14], [x + 10, y - 10], [x + 4, y + 20]], BRANCO, `stroke="${ESCURO}" stroke-width="3"`)),
  ].join('');
  const kana = KANA.map((g, i) => `<g transform="translate(${365 + i * 51} ${962 + [0, 10, 17, 15, 6][i]}) rotate(${[8, 4, 0, -4, -8][i]})">${g.map((t) => linha(t.map(([x, y]) => [x * 41, y * 42]), PRETO, 9.5, 'butt')).join('')}</g>`).join('');
  return svg([517, 578], 490, 1024, LARANJA, `${fino(selo, AMARELO, `stroke="${PRETO}" stroke-width="18" stroke-linejoin="miter"`)}${corpo}${kana}`);
}

export default {
  fera: 'dragoon',
  ajuste: (texto) => texto,
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), nucleo: adesivoNucleo(), chip: adesivoChip() }),
};
