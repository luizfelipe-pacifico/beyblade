// Stickers of the 3D Draciel S, with our own lettering and creature, in the pose of the toy (D-088).
import draciel from './adesivos-draciel-f.js';
import { KANA, poli, rad, svg } from './adesivos-bey.js';

const AMARELO = '#f4e40c', LARANJA = '#f28a1e', PRETO = '#15100d', AZUL = '#141f86', BRANCO = '#f3f1ea';
const pts = (l) => l.map((q) => q.join(',')).join(' ');
const linha = (l, cor, w) => `<polyline points="${pts(l)}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const chapa = (l, fill) => `<polygon points="${pts(l)}" fill="${fill}"/>`;
const curva = (l, fill, extra = '', t = 0.3) => {
  const d = l.map((q, i) => {
    const a = l.at(i - 1), b = l[(i + 1) % l.length], m = (p) => q.map((v, j) => (v + (p[j] - v) * t).toFixed(2)).join(' ');
    return `${i ? 'L' : 'M'}${m(a)}Q${q.join(' ')} ${m(b)}`;
  });
  return `<path d="${d.join('')}Z" fill="${fill}" ${extra}/>`;
};

// Sheet in local millimeters (center 3.5, 17.8; half side 7), y outward: the M on the left, the window at x = 7.
function adesivoAnel() {
  const alto = (l) => l.map(([x, y]) => [x, -y]);
  const duplo = (l) => alto([...l, ...l.map(([x, y]) => [-x, y]).reverse()]);
  const m = duplo([[0, 16.05], [1.1, 15.3], [2.42, 16.9], [0.78, 20.55], [1.36, 17.55], [1.12, 17.35], [0, 18.75]]);
  const defs = '<defs><linearGradient id="j" gradientUnits="userSpaceOnUse" x1="0" y1="-14.6" x2="0" y2="-16.1"><stop offset="0.1" stop-color="#ee7d1a"/><stop offset="1" stop-color="#f8c81c"/></linearGradient></defs>';
  const janela = `<g transform="translate(7 0)"><rect x="-3" y="-18" width="6" height="4.5" fill="${PRETO}"/>${chapa(duplo([[1.42, 14.4], [0.98, 16.1]]), 'url(#j)')}</g>`;
  return svg([3.5, -17.8], 7, 1024, AZUL, `${defs}${chapa(m, BRANCO)}${janela}`);
}

// Chip in the px of the reference photo (center 728, 401; radius 383): our Draciel with the raised paw.
const SHI = [[[0.1, 0.1], [0.35, 0.22]], [[0.05, 0.4], [0.3, 0.52]], [[0.15, 1], [0.65, 0.82], [0.95, 0.25]]];
const E = [[[0.05, 0.12], [0.95, 0.12]], [[0.5, 0.12], [0.5, 0.9]], [[0, 0.9], [1, 0.9]]];
const RU = [[[0.3, 0.05], [0.3, 0.7], [0.05, 1]], [[0.6, 0], [0.6, 0.95], [1, 0.6]]];
const S = [[[0.95, 0.2], [0.75, 0], [0.25, 0], [0.05, 0.2], [0.25, 0.45], [0.75, 0.55], [0.95, 0.8], [0.75, 1], [0.25, 1], [0.05, 0.8]]];
const TRES = [[[0.05, 0.1], [0.3, 0], [0.75, 0], [0.92, 0.22], [0.7, 0.47], [0.4, 0.47]], [[0.7, 0.47], [0.95, 0.72], [0.75, 1], [0.25, 1], [0.05, 0.85]]];
const D = [[[0.1, 0], [0.6, 0], [0.95, 0.3], [0.95, 0.7], [0.6, 1], [0.1, 1], [0.1, 0]]];
const ESCURO = '#1d1b1c', CINZA = '#48484a', MEDIO = '#7c7c7e', CLARO = '#d2d1cd', ROXO = '#4a35a8', LILAS = '#8d7bd6';
function adesivoChip() {
  const [cx, cy] = [728, 401];
  const selo = Array.from({ length: 360 }, (_, a) => {
    const r = Math.abs(((a + 45) % 90) - 45 - 0) > 34 ? 262 : 298; // four tabs on the diagonals
    return [cx + Math.cos(rad(a)) * r, cy - Math.sin(rad(a)) * r];
  });
  const f = (l, cor, t) => curva(l, cor, `stroke="${ESCURO}" stroke-width="6" stroke-linejoin="round"`, t);
  const g = (l) => curva(l, CLARO, `stroke="${ESCURO}" stroke-width="4"`);
  const corpo = [
    // Tail, with its pale hooks.
    f([[845, 380], [880, 385], [925, 420], [937, 460], [915, 505], [870, 510], [820, 480], [870, 465], [890, 440], [875, 410]], ROXO), linha([[880, 395], [915, 430], [912, 475]], LILAS, 9),
    g([[840, 375], [875, 370], [880, 395], [850, 415]]), g([[880, 372], [903, 385], [900, 412], [885, 400]]),
    // Horn and back.
    f([[519, 150], [560, 185], [605, 225], [632, 280], [668, 300], [695, 290], [702, 222], [712, 250], [740, 300], [720, 360], [640, 360], [600, 345], [582, 280], [562, 215]], CINZA, 0.12), linha([[540, 172], [585, 220], [608, 268]], CLARO, 14), linha([[592, 290], [625, 330]], ESCURO, 9),
    // Raised paw with four claws.
    f([[705, 265], [735, 210], [790, 190], [850, 205], [890, 260], [880, 310], [830, 345], [770, 340], [715, 315]], CINZA), linha([[730, 280], [790, 318], [850, 305]], MEDIO, 15),
    g([[793, 152], [808, 190], [795, 245], [770, 282], [748, 245], [762, 190]]), g([[815, 280], [825, 215], [860, 200], [892, 225], [898, 262], [850, 262]]),
    g([[852, 305], [875, 268], [915, 275], [938, 320], [900, 318]]), g([[872, 325], [915, 320], [938, 345], [920, 394], [900, 350]]), g([[664, 350], [690, 315], [745, 325], [700, 340]]),
    // Upper arm, body and shell plates.
    f([[735, 340], [820, 345], [815, 395], [775, 410], [735, 385]], CINZA), linha([[750, 362], [808, 366]], CLARO, 9), linha([[755, 388], [800, 390]], CLARO, 6),
    f([[690, 355], [740, 380], [800, 400], [828, 440], [822, 500], [790, 545], [740, 552], [690, 525], [650, 490], [670, 420]], CINZA), curva([[690, 440], [740, 405], [780, 425], [765, 465], [705, 475]], CLARO), linha([[655, 495], [710, 480], [770, 505]], MEDIO, 17), linha([[700, 525], [745, 512], [785, 520]], CLARO, 9), linha([[800, 420], [812, 470]], MEDIO, 9),
    // Arm that leans on the ground, on the left.
    f([[545, 405], [575, 375], [605, 385], [600, 470], [565, 480], [525, 470], [540, 440]], CINZA), linha([[560, 400], [590, 440]], CLARO, 9),
    f([[512, 465], [550, 460], [580, 510], [586, 580], [570, 632], [530, 630], [500, 585], [496, 520]], MEDIO), linha([[522, 480], [508, 545], [520, 600]], CLARO, 14), linha([[560, 490], [566, 570]], ESCURO, 13), g([[522, 612], [560, 598], [585, 585], [582, 625], [545, 636]]),
    // Far foot and head.
    f([[612, 510], [650, 500], [705, 535], [705, 568], [650, 580], [612, 565]], ESCURO), linha([[630, 520], [680, 545]], CLARO, 9), g([[598, 578], [625, 566], [660, 578]]),
    f([[600, 385], [615, 345], [655, 335], [692, 372], [690, 430], [665, 480], [645, 488], [610, 460], [597, 420]], ROXO), linha([[615, 375], [650, 352], [680, 385]], LILAS, 8), linha([[608, 430], [630, 395], [655, 380]], BRANCO, 7), linha([[655, 440], [645, 425], [660, 415], [668, 432], [655, 446]], BRANCO, 6), linha([[640, 485], [672, 468]], '#d79bb4', 7),
    // Near leg with the big claws.
    f([[785, 480], [830, 475], [860, 495], [835, 530], [795, 545], [780, 515]], CINZA), linha([[800, 490], [825, 525]], CLARO, 8),
    f([[810, 540], [850, 492], [905, 495], [945, 540], [945, 590], [900, 620], [845, 610], [812, 580]], MEDIO), linha([[835, 530], [830, 580]], CLARO, 15), curva([[868, 530], [905, 520], [935, 550], [910, 568]], CLARO), linha([[880, 580], [925, 575]], ESCURO, 13),
    g([[868, 610], [885, 596], [905, 612], [900, 636], [880, 630]]), g([[915, 592], [950, 586], [978, 630], [935, 632], [910, 612]]), g([[950, 584], [985, 586], [1002, 604], [970, 608]]),
  ].join('');
  // Lettering on the orange rim, a little turned as on the toy: the code above, the name below.
  const letras = (glifos, a0, passo, r, w, h, traco, vira) => glifos.map((q, i) => {
    const a = a0 + i * passo;
    return `<g transform="translate(${(cx + Math.cos(rad(a)) * r).toFixed(1)} ${(cy - Math.sin(rad(a)) * r).toFixed(1)}) rotate(${vira - a})">${q.map((t) => linha(t.map(([x, y]) => [((x - 0.5) * w).toFixed(1), ((y - 0.5) * h).toFixed(1)]), PRETO, traco)).join('')}</g>`;
  }).join('');
  const texto = letras([S, TRES, TRES, D], 107, -7.2, 342, 36, 34, 8, 90) + letras([KANA[0], KANA[1], SHI, E, RU], 265, 6.6, 342, 34, 40, 7, 270);
  return svg([cx, cy], 390, 1024, LARANJA, `${poli(selo, AMARELO, `stroke="${PRETO}" stroke-width="11" stroke-linejoin="miter"`)}${corpo}${texto}`);
}

export default {
  fera: 'draciel',
  ajuste: (texto) => texto,
  // The label of the Right SG is the same one of the Draciel F, here with its white rim.
  adesivos: () => ({ anel: adesivoAnel(), nucleo: draciel.adesivos().nucleo.replace('</svg>', `<circle r="123" fill="none" stroke="${BRANCO}" stroke-width="4"/></svg>`), chip: adesivoChip() }),
};
