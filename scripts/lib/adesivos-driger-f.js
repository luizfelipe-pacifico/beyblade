// Stickers of the 3D Driger F, after the printed A-24 sheet, with our own lettering, mark and tiger (D-088).
import { KANA, LETRAS, poli, rad, svg } from './adesivos-bey.js';
import irma from './adesivos-draciel-f.js';

const PRETO = '#1f1110', BRANCO = '#dcd9d0', AMARELO = '#e3dc0c', CREME = '#f4ecdc';
const OURO = '#c99a22', OURO_CLARO = '#e9cc62', OURO_ESCURO = '#8a6414', VERDE = '#56751c', PELO = '#ddd4d0', SOMBRA = '#a59483', TRACO = '#2a1d14', LARANJA = '#d8701a';
const L = {
  D: [[[0, 1], [0, 0], [0.8, 0], [1, 0.2], [1, 0.8], [0.8, 1], [0, 1], [0, 0.7]]], R: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0.3, 0.55]], [[0.55, 0.55], [1, 1]]],
  I: [[[0.5, 0], [0.5, 1]]], G: [[[1, 0], [0, 0], [0, 1], [1, 1], [1, 0.5], [0.5, 0.5]]], E: LETRAS.E,
};
const NOME = [['D', 1], ['R', 1], ['I', 0.2], ['G', 1], ['E', 0.95], ['R', 1]];
const linha = (l, cor, w, extra = '') => `<polyline points="${l.map((q) => q.map((v) => (+v).toFixed(3)).join(',')).join(' ')}" fill="none" stroke="${cor}" stroke-width="${w}" ${extra}/>`;

// The name bent over an arc of the sheet, y up, top outward.
function letreiro({ raio, angulo, abertura, altura }, traco, cor) {
  const folga = 0.34;
  const passo = abertura / (NOME.reduce((s, [, w]) => s + w + folga, 0) - folga);
  let x = 0;
  return NOME.map(([letra, w]) => {
    const s = L[letra].map((t) => linha(t.flatMap((q, j) => (j ? [0.25, 0.5, 0.75, 1].map((u) => [t[j - 1][0] + (q[0] - t[j - 1][0]) * u, t[j - 1][1] + (q[1] - t[j - 1][1]) * u]) : [q])).map(([u, v]) => {
      const a = rad(angulo + abertura / 2 - (x + (letra === 'I' ? 0.5 : u) * w + 0.32 * (0.5 - v)) * passo);
      const r = raio + altura * (0.5 - v);
      return [Math.cos(a) * r, -Math.sin(a) * r];
    }), cor, traco)).join('');
    x += w + folga;
    return s;
  }).join('');
}

// Ring sheet, in mm of the quarter with the fang up (y down here).
const MARCA = [[-7.9, 19.35], [-9.6, 15.3], [-9.3, 14.72], [-8.15, 15.02], [-7.08, 13.8], [-7.85, 11.12], [-8.72, 10.72], [-10.05, 11.85], [-8.7, 11.88], [-8.22, 13.35], [-9.65, 13.9], [-9.6, 12.65], [-11.95, 11.7], [-10.55, 13.45], [-10.68, 15.2]];
// Our tiger head for the root of the fang, mane to the wind; px of our drawing, 27 per mm.
const TIGRE = [
  [[175, 226], [188, 227], [191, 222], [201, 217], [202, 211], [197, 206], [210, 209], [214, 203], [225, 199], [250, 196], [229, 203], [225, 209], [236, 206], [254, 204], [240, 208], [233, 214], [232, 219], [242, 220], [235, 225], [230, 230], [226, 224], [224, 233], [219, 241], [212, 245], [206, 246], [207, 250], [203, 252], [200, 247], [193, 239], [187, 240], [185, 246], [188, 254], [181, 247], [177, 238]],
  [[226, 238], [228, 247], [224, 257], [219, 263], [211, 261], [217, 260], [218, 256], [214, 252], [211, 254], [201, 257], [196, 260], [192, 255], [199, 253], [206, 251], [216, 247], [222, 244]],
  [[193, 228], [200, 226], [204, 219], [204, 226], [199, 230]], [[200, 234], [207, 232], [209, 224], [211, 231], [208, 237], [202, 237]], [[202, 241], [210, 240], [217, 232], [215, 222], [221, 228], [219, 236], [213, 242], [205, 243]],
];
const cabeca = (cor) => `<path fill="${cor}" fill-rule="evenodd" d="${TIGRE.map((l) => `M${l.map(([x, y]) => `${(-5.35 + (x - 175) / 27).toFixed(3)} ${(-16.35 + (y - 226) / 27).toFixed(3)}`).join('L')}Z`).join('')}"/>`;
const vira = (l) => l.map(([x, y]) => [x, -y]);
const pol = (l, cor, borda = 0.18) => `<path d="M${vira(l).map((q) => q.join(' ')).join('L')}Z" fill="${cor}" stroke="${cor}" stroke-width="${borda}" stroke-linejoin="round"/>`;

function adesivoAnel({ anel: a }) {
  const [cx, cy, meio] = a.folha;
  const paradas = [[0, '#1d0f0e'], [0.2, '#24100f'], [0.36, '#5a0f0d'], [0.6, '#96130f'], [0.85, '#bd1a0f'], [1, '#c81d0f']].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  return svg([cx, -cy], meio, 2048, '#a3a1a5', `<defs><linearGradient id="v" gradientUnits="userSpaceOnUse" x1="-6.2" y1="-15.6" x2="1.6" y2="-20.4">${paradas}</linearGradient></defs>`
    + pol(a.vermelho, 'url(#v)') + pol(a.branco, BRANCO) + pol(MARCA, PRETO, 0.02) + pol(a.amarelo, AMARELO) + cabeca(CREME) + letreiro(a.letreiro, 0.135, CREME));
}

// Base sheet, in mm, seen from below: the four panels are the same, a quarter turn apart.
function adesivoBase({ base: { adesivo: [, r1] } }) {
  const f = ([x, y]) => { // yellow F under the name, on the arc
    const a = rad(44.5 - x * 5.6 - (0.5 - y) * 2.4), r = 12.05 + (0.5 - y) * 1.2;
    return [Math.cos(a) * r, -Math.sin(a) * r];
  };
  const um = letreiro({ raio: 13.75, angulo: 45, abertura: 28.5, altura: 1.02 }, 0.25, CREME)
    + [[[0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.85, 0.5]]].map((t) => linha(t.map(f), '#e6cf16', 0.34)).join('');
  const defs = `<defs><radialGradient id="b" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r1}">${[[0.77, '#2a0908'], [0.83, '#5e0d0e'], [0.89, '#a51217'], [0.94, '#cf141b'], [1, '#d5151c']].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient></defs>`;
  return svg([0, 0], 16, 2048, '#d5151c', `${defs}<circle r="16" fill="url(#b)"/>${[0, 90, 180, 270].map((g) => `<g transform="rotate(${g})">${um}</g>`).join('')}`);
}

// Right SG label of the Draciel F with the arrow of the A-24 photo, whose head ends beside the white wedge.
function adesivoNucleo(base) {
  const p = (r, a) => [Math.cos(rad(a)) * r, -Math.sin(rad(a)) * r];
  const volta = (r, a0, a1) => Array.from({ length: 31 }, (_, i) => p(r, a0 + ((a1 - a0) * i) / 30));
  const setor = (ra, rb, a0, a1) => [...volta(rb, a0, a1), ...volta(ra, a1, a0)];
  const seta = poli(setor(56, 128, -59, 14), '#f6d90b') + poli(setor(66, 104, -16, 14.5), '#d5261c') + poli([p(56, -14), p(116, -14), p(88, -52)], '#d5261c');
  return base.replace(/<\/svg>\s*$/, `${seta}</svg>`);
}

// Rounded shape: a curve cuts part of each side.
function macia(l, fill, extra = '', t = 0.35) {
  const d = l.map((q, i) => {
    const m = (p) => q.map((v, j) => (v + (p[j] - v) * t).toFixed(1)).join(' ');
    return `${i ? 'L' : 'M'}${m(l.at(i - 1))}Q${q.join(' ')} ${m(l[(i + 1) % l.length])}`;
  });
  return `<path d="${d.join('')}Z" fill="${fill}" ${extra}/>`;
}
const T = `stroke="${TRACO}" stroke-width="7" stroke-linejoin="round"`;
const C = [705, 683], RAIO = 709; // px of our drawing
const I = [[[0.85, 0], [0.5, 0.35], [0.05, 0.6]], [[0.52, 0.35], [0.52, 1]]];
const GA = [[[0.05, 0.3], [0.78, 0.3], [0.7, 0.95], [0.52, 0.9]], [[0.4, 0], [0.36, 0.5], [0.05, 1]], [[0.84, 0], [0.9, 0.14]], [[0.97, -0.04], [1.03, 0.1]]];
const [DO, RA, , BARRA] = KANA;
const CODIGO = [
  [[[1, 0.3], [0.8, 0.02], [0.3, 0.02], [0, 0.35], [0, 0.7], [0.3, 1], [0.8, 1], [0.95, 0.85], [0.95, 0.58], [0.55, 0.58]]],
  [[[0, 0], [1, 0], [1, 0.25]], [[0.2, 0], [0.2, 1]], [[0, 1], [1, 1], [1, 0.75]], [[0.2, 0.5], [0.7, 0.5]]],
  [[[0, 0], [0.8, 0], [1, 0.15], [1, 0.4], [0.8, 0.52], [0.2, 0.52]], [[0.2, 0], [0.2, 1]], [[0, 1], [0.42, 1]], [[0.55, 0.52], [0.8, 1], [1.05, 1]]],
  [[[0.7, 1], [0.7, 0], [0, 0.68], [1, 0.68]], [[0.45, 1], [0.95, 1]]],
];
// Letters around the seal: `baixo` reads from below.
const emArco = (glifos, raio, angulo, passo, [w, h], traco, baixo) => glifos.map((g, i) => {
  const a = angulo + (i - (glifos.length - 1) / 2) * passo;
  const [x, y] = [C[0] + Math.sin(rad(a)) * raio, C[1] - Math.cos(rad(a)) * raio];
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${baixo ? a - 180 : a})">${g.map((t) => linha(t.map(([u, v]) => [(u - 0.5) * w, (v - 0.5) * h]), PRETO, traco)).join('')}</g>`;
}).join('');

function adesivoChip() {
  const selo = Array.from({ length: 360 }, (_, i) => i).map((g) => {
    const r = Math.abs((g % 90) - 45) < 8.5 ? 537 : 588;
    return [692 + Math.cos(rad(g)) * r, 680 - Math.sin(rad(g)) * r];
  });
  const corpo = poli(selo, '#1f9fdc', 'stroke="#17201f" stroke-width="22"')
    // Tail ring and hind leg
    + linha([[1115, 305], [1160, 330], [1210, 390], [1250, 450], [1275, 530], [1282, 620], [1255, 688], [1205, 695], [1160, 665], [1130, 610]], TRACO, 44, 'stroke-linecap="round" stroke-linejoin="round"')
    + linha([[1115, 305], [1160, 330], [1210, 390], [1250, 450], [1275, 530], [1282, 620], [1255, 688], [1205, 695], [1160, 665], [1130, 610]], OURO, 32, 'stroke-linecap="round" stroke-linejoin="round"')
    + linha([[1110, 300], [1155, 328], [1204, 392], [1243, 452], [1267, 532], [1273, 615]], OURO_CLARO, 10, 'stroke-linecap="round"')
    + macia([[1200, 700], [1195, 780], [1180, 870], [1140, 910], [1160, 790]], OURO_ESCURO, T)
    + macia([[1040, 760], [1090, 740], [1160, 770], [1170, 850], [1150, 960], [1140, 1010], [1080, 1015], [1040, 1030], [1005, 1010], [1030, 970], [1080, 950], [1065, 860]], PELO, T)
    + macia([[1120, 780], [1160, 790], [1155, 930], [1135, 1000], [1105, 960]], SOMBRA)
    + macia([[1060, 470], [1130, 440], [1240, 420], [1170, 470], [1130, 540], [1120, 620], [1060, 640], [1010, 570], [1000, 520], [1070, 530]], OURO, T) + macia([[1075, 480], [1190, 440], [1110, 520], [1085, 560], [1060, 540]], OURO_CLARO)
    + macia([[895, 900], [960, 860], [1010, 850], [1080, 780], [1050, 870], [990, 950], [930, 1000], [840, 1000], [870, 930]], OURO, T) + macia([[930, 890], [1000, 870], [960, 930], [900, 970]], OURO_CLARO)
    // Left foreleg and horn
    + macia([[230, 770], [190, 850], [140, 880], [70, 900], [62, 930], [120, 970], [190, 990], [230, 940], [240, 880], [340, 850], [300, 790]], PELO, T) + linha([[100, 935], [130, 965]], TRACO, 5) + linha([[145, 925], [165, 975]], TRACO, 5)
    + macia([[490, 225], [400, 262], [330, 290], [265, 325], [245, 370], [250, 450], [240, 520], [212, 560], [208, 600], [215, 640], [300, 650], [330, 600], [325, 560], [345, 480], [380, 440], [395, 390], [445, 350], [385, 345], [400, 310], [440, 270]], OURO, T, 0.2)
    + macia([[420, 262], [330, 305], [275, 340], [265, 440], [290, 470], [310, 380], [370, 310]], OURO_CLARO) + linha([[390, 350], [335, 380], [310, 460], [300, 560]], OURO_ESCURO, 12)
    // Back with the green stripes
    + macia([[345, 520], [380, 470], [400, 390], [430, 340], [480, 290], [540, 262], [620, 252], [700, 270], [770, 310], [740, 480], [600, 560], [480, 640], [400, 640], [325, 600]], PELO, T)
    + macia([[420, 400], [480, 350], [528, 325], [528, 400], [545, 440], [490, 440], [465, 480], [470, 540], [430, 570], [405, 540], [415, 470]], VERDE) + macia([[565, 352], [620, 312], [690, 285], [755, 300], [730, 350], [690, 370], [640, 430], [600, 450], [622, 380]], VERDE)
    + macia([[350, 590], [420, 570], [470, 545], [440, 600], [380, 610]], VERDE)
    // Haunch and far shoulder
    + macia([[790, 520], [860, 440], [910, 420], [960, 440], [1000, 480], [1040, 540], [1060, 620], [1110, 640], [1120, 700], [1080, 760], [1000, 830], [900, 870], [760, 880], [700, 700]], PELO, T)
    + macia([[1000, 560], [1050, 630], [1110, 650], [1100, 720], [1000, 820], [900, 860], [900, 800], [1010, 740]], SOMBRA) + macia([[890, 430], [955, 520], [940, 560], [910, 500]], VERDE)
    // Blade of the back
    + macia([[1135, 125], [1070, 100], [980, 100], [900, 120], [830, 155], [800, 190], [785, 260], [760, 310], [700, 380], [640, 440], [580, 520], [580, 640], [640, 680], [690, 640], [760, 600], [800, 500], [860, 440], [920, 390], [960, 340], [1000, 340], [1045, 268], [980, 245], [935, 240], [970, 180], [1040, 150]], OURO, T, 0.2)
    + macia([[840, 165], [806, 210], [795, 290], [735, 385], [650, 455], [690, 480], [760, 440], [800, 360], [840, 260], [890, 170]], OURO_CLARO) + macia([[930, 270], [1020, 272], [980, 320], [900, 380], [830, 440], [850, 350]], '#a87d1a') + linha([[950, 200], [900, 290], [845, 360], [820, 440], [785, 530]], OURO_ESCURO, 13)
    + macia([[560, 560], [620, 500], [700, 520], [722, 600], [690, 700], [690, 830], [600, 820], [560, 740], [550, 640]], OURO, T) + macia([[600, 570], [645, 520], [682, 540], [680, 620], [645, 700], [642, 800], [605, 800], [582, 730], [578, 640]], LARANJA, `stroke="${OURO_ESCURO}" stroke-width="8"`)
    + macia([[470, 830], [540, 740], [600, 815], [690, 830], [660, 925], [590, 940], [530, 910]], SOMBRA, T)
    // The big foreleg and its paw
    + macia([[760, 640], [820, 600], [900, 588], [980, 620], [1010, 700], [990, 790], [900, 850], [890, 910], [830, 1000], [838, 1080], [800, 1150], [768, 1250], [690, 1278], [620, 1260], [540, 1262], [470, 1250], [380, 1225], [310, 1180], [272, 1120], [285, 1060], [330, 1040], [420, 1050], [520, 1030], [600, 980], [640, 920], [690, 800], [700, 720]], PELO, T, 0.25)
    + macia([[880, 860], [820, 990], [832, 1085], [790, 1150], [765, 1245], [700, 1265], [730, 1150], [760, 1040], [800, 940]], SOMBRA)
    + [[[440, 1062], [390, 1062], [363, 1120], [380, 1185], [425, 1232]], [[565, 1062], [512, 1080], [490, 1140], [505, 1212], [545, 1258]], [[695, 1070], [630, 1080], [603, 1130], [612, 1205], [650, 1265]]].map((l) => linha(l, '#5d4c3c', 11, 'stroke-linejoin="round"')).join('')
    + [[330, 1165], [445, 1195], [565, 1205]].map(([x, y]) => macia([[x, y], [x + 60, y - 20], [x + 75, y + 40], [x + 40, y + 48]], SOMBRA)).join('')
    + macia([[768, 750], [810, 680], [870, 640], [920, 640], [970, 670], [1000, 725], [1060, 735], [1085, 690], [1112, 650], [1100, 720], [1040, 785], [990, 765], [960, 700], [900, 670], [840, 685]], VERDE) + macia([[700, 920], [760, 860], [810, 800], [860, 780], [893, 805], [895, 850], [870, 905], [850, 850], [800, 860]], VERDE)
    + macia([[770, 1090], [840, 1010], [860, 1000], [835, 1060]], '#cfc4ba')
    // Head: fur, helmet, face
    + macia([[215, 620], [262, 625], [285, 690], [300, 760], [285, 800], [250, 765], [222, 700]], LARANJA, T) + linha([[235, 650], [262, 700], [272, 770]], OURO_CLARO, 9)
    + macia([[330, 600], [420, 640], [480, 620], [525, 640], [535, 720], [505, 800], [450, 835], [400, 855], [340, 835], [300, 785], [282, 700], [298, 640]], PELO, T)
    + macia([[480, 640], [530, 560], [575, 520], [575, 620], [555, 720], [500, 760], [520, 690]], SOMBRA, T)
    + macia([[298, 600], [330, 602], [352, 660], [420, 645], [480, 600], [520, 500], [600, 425], [625, 398], [605, 465], [560, 525], [540, 600], [490, 655], [440, 690], [370, 700], [310, 685]], OURO, T, 0.2) + macia([[360, 672], [430, 660], [490, 615], [530, 520], [590, 455], [545, 530], [510, 610], [440, 675], [375, 688]], OURO_CLARO)
    + macia([[345, 730], [400, 700], [440, 730], [430, 775], [380, 780]], '#f7f3f1')
    + macia([[312, 700], [352, 696], [345, 716]], VERDE) + macia([[448, 692], [492, 700], [502, 742], [468, 728]], VERDE) + `<circle cx="333" cy="706" r="6" fill="${TRACO}"/><circle cx="470" cy="706" r="7" fill="${TRACO}"/>`
    + macia([[312, 742], [350, 734], [366, 746], [338, 766]], '#b5473c', `stroke="${TRACO}" stroke-width="4"`) + macia([[325, 782], [380, 794], [442, 778], [450, 812], [405, 848], [360, 832]], '#5a1f22', `stroke="${TRACO}" stroke-width="5"`) + macia([[385, 806], [418, 784], [438, 802], [412, 836]], '#e87a86')
    + linha([[338, 788], [345, 808], [354, 792]], '#fff', 6) + macia([[360, 865], [425, 880], [385, 930], [318, 942], [350, 910]], OURO, T)
    + emArco(CODIGO, 646, -1.5, 6.6, [58, 60], 14) + emArco([DO, RA, I, GA, BARRA], 640, 181, -5.9, [56, 66], 13, true);
  return svg(C, RAIO, 1024, '#f3efe6', corpo);
}

export default {
  fera: 'driger',
  ajuste: (texto) => texto,
  // Same Right SG label as the Draciel F.
  adesivos: (ficha, arte) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), nucleo: adesivoNucleo(irma.adesivos(ficha, arte).nucleo), chip: adesivoChip() }),
};
