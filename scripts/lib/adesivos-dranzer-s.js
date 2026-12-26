// Stickers of the 3D Dranzer S, after the toy (A-2), with our own lettering and phoenix (D-088).
import { readFileSync } from 'node:fs';
import { arco, LETRAS, poli, rad, svg } from './adesivos-bey.js';
import dranzerF from './adesivos-dranzer-f.js';

const AZUL = '#0e3f94', VERDE = '#36a03c', AMARELO = '#f8e41a', PRETO = '#14140f';
const VERMELHO = '#dd3018', RUBRO = '#a81a10', CHAMA = '#ee5a2a', OURO = '#c9a83e', SOMBRA = '#7d6a22', BRANCO = '#fbf8f1', CINZA = '#b9c3c9', GARRA = '#55573a';
const L = {
  ...LETRAS,
  R: [[[0, 1], [0, 0.42]], [[0, 0], [1, 0], [1, 0.55], [0.25, 0.55]], [[0.55, 0.55], [1, 1]]],
  A: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0.3, 0.62], [1, 0.62]]],
  N: [[[0, 1], [0, 0], [1, 0], [1, 1]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0.2, 0.5], [0.9, 0.5]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]],
};
const NOME = [...'DRANZER-S'].map((c) => L[c]);
const linha = (l, cor, w) => `<polyline points="${l.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ponto = ([cx, cy], r, a) => [cx + Math.cos(rad(a)) * r, cy - Math.sin(rad(a)) * r];
const degrade = (id, r, paradas) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}">${paradas.map(([d, c]) => `<stop offset="${(d / r).toFixed(4)}" stop-color="${c}"/>`).join('')}</radialGradient>`;

// Tenths of a millimeter, seen from above: the fire goes from red on the ring to yellow at the edge of the blades.
function adesivoAnel({ anel: { adesivos, olho, letreiro } }) {
  const px = (l) => l.map(([x, y]) => [x * 10, -y * 10]);
  const fogo = px(adesivos.fogo);
  const um = poli(fogo, 'url(#f)', 'stroke="url(#f)" stroke-width="8" stroke-linejoin="round"')
    + arco(NOME, { centro: [0, 0], ...letreiro, traco: 2.3, cor: '#fdf1ea' })
    + poli(px(olho), '#f4dd22', `stroke="${PRETO}" stroke-width="3"`);
  const defs = `<defs>${degrade('f', 215, [[125, '#e0242c'], [152, '#e42f28'], [165, '#e9582a'], [179, '#ee862d'], [192, '#f2ac30'], [203, '#f5d52c'], [211, '#f7e42a']])}</defs>`;
  return svg([0, 0], 230, 2048, AZUL, `${defs}${um}<g transform="rotate(180)">${um}</g>`);
}

// Seen from below, one ring of fire: the geometry cuts the four panels.
function adesivoBase({ base: { letreiro: { centros, ...letras }, adesivo } }) {
  const [r0, r1] = adesivo.map((v) => v * 10);
  const defs = `<defs>${degrade('b', r1 + 3, [[r0, '#e3201f'], [r0 + 11, '#e8351f'], [r0 + 22, '#f37a28'], [r1, '#f79d30']])}</defs>`;
  return svg([0, 0], 160, 2048, AZUL, `${defs}<circle r="${r1 + 3}" fill="url(#b)"/><circle r="${r0 - 3}" fill="${AZUL}"/>`
    + centros.map((angulo) => arco(NOME, { centro: [0, 0], ...letras, angulo, traco: 1.9, cor: '#fdefe4' })).join(''));
}

// Drawn corners, slightly round: a curve cuts part of each side.
function macia(l, fill, extra = '', t = 0.3) {
  const d = l.map((q, i) => {
    const m = (p) => q.map((v, j) => (v + (p[j] - v) * t).toFixed(1)).join(' ');
    return `${i ? 'L' : 'M'}${m(l.at(i - 1))}Q${q.join(' ')} ${m(l[(i + 1) % l.length])}`;
  });
  return `<path d="${d.join('')}Z" fill="${fill}" ${extra}/>`;
}

// Our phoenix in the pose of the toy: open wing on the left, head turned to it, small wing and two feather tails.
const C = [649, 409];
const ASA = [[655, 440], [600, 462], [560, 450], [545, 432], [505, 422], [500, 398], [470, 392], [462, 368], [432, 352], [430, 330], [462, 330], [425, 285], [424, 240], [452, 262], [436, 205], [446, 186], [474, 232], [458, 158], [466, 142], [496, 198], [490, 108], [504, 92], [524, 172], [534, 178], [545, 105], [572, 66], [582, 78], [562, 140], [560, 210], [606, 266], [645, 285], [648, 318], [620, 326], [616, 372], [650, 395]];
const PENAS = [[[600, 300], [560, 252], [530, 190]], [[592, 322], [530, 268], [492, 205]], [[590, 345], [520, 298], [462, 246]], [[590, 366], [520, 330], [440, 292]], [[594, 386], [530, 362], [468, 340]], [[602, 404], [550, 392], [505, 380]], [[612, 424], [570, 418], [530, 410]]];
const ASINHA = [[790, 90], [812, 120], [826, 142], [838, 128], [850, 160], [848, 190], [856, 240], [846, 285], [832, 330], [812, 362], [790, 340], [792, 290], [820, 246], [806, 190], [786, 150]];
const CORPO = [[705, 338], [738, 330], [745, 400], [742, 455], [790, 462], [785, 560], [752, 640], [700, 692], [640, 712], [580, 718], [520, 738], [478, 732], [468, 706], [505, 716], [520, 690], [512, 630], [545, 588], [575, 560], [580, 505], [596, 465], [655, 440], [672, 408], [706, 385]];
const CRINA = [[668, 252], [690, 262], [712, 258], [722, 280], [750, 282], [764, 310], [790, 318], [800, 350], [812, 372], [806, 398], [828, 408], [822, 430], [832, 446], [790, 452], [770, 462], [742, 440], [730, 400], [736, 362], [716, 334], [688, 328], [672, 300]];
const CAUDA = (l) => macia(l, VERMELHO, `stroke="${PRETO}" stroke-width="4"`);

function adesivoChip() {
  const selo = Array.from({ length: 180 }, (_, i) => i * 2).map((a) => {
    const d = Math.abs(((a % 180) + 180) % 180 - 90); // the four notches sit on the diagonals
    return ponto(C, d > 28 && d < 40 ? 286 : d >= 40 && d < 58 ? 270 : 312, a);
  });
  const traco = `stroke="${PRETO}" stroke-width="4" stroke-linejoin="round"`;
  const KANA = {
    DO: [[[0.3, 0], [0.3, 1]], [[0.3, 0.35], [0.8, 0.6]], [[0.65, 0.05], [0.72, 0.22]], [[0.85, 0], [0.92, 0.17]]],
    RA: [[[0.15, 0.08], [0.85, 0.08]], [[0.05, 0.38], [0.95, 0.38], [0.8, 0.75], [0.35, 1]]],
    N: [[[0.08, 0.1], [0.35, 0.28]], [[0.05, 0.98], [0.55, 0.85], [0.95, 0.3]]],
    ZA: [[[0.05, 0.3], [0.95, 0.3]], [[0.28, 0], [0.28, 0.6]], [[0.68, 0], [0.68, 0.55], [0.35, 1]], [[0.86, -0.02], [0.92, 0.14]]],
    O: [[[0.05, 0.5], [0.95, 0.5]]],
    D: L.D, R: L.R, Z: L.Z, 2: [[[0, 0.2], [0.2, 0], [0.8, 0], [1, 0.2], [1, 0.4], [0, 1], [1, 1]]],
  };
  const texto = (nomes, meio, passo, lado, larg, vira) => nomes.map((n, i) => {
    const a = meio + (i - (nomes.length - 1) / 2) * passo;
    const [x, y] = ponto(C, 353, a);
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(vira - a).toFixed(1)})">${KANA[n].map((t) => linha(t.map(([u, v]) => [((u - 0.5) * larg).toFixed(1), ((v - 0.5) * lado).toFixed(1)]), PRETO, 6)).join('')}</g>`;
  }).join('');
  const olho = ([x, y], g) => `<ellipse cx="${x}" cy="${y}" rx="24" ry="11" fill="${BRANCO}" stroke="${CINZA}" stroke-width="3" transform="rotate(${g} ${x} ${y})"/>`;
  const corpo = poli(selo, AMARELO, `stroke="${PRETO}" stroke-width="13" stroke-linejoin="miter"`)
    // Long tail behind everything, in a loop over the head.
    + linha([[570, 480], [530, 430], [525, 330], [560, 240], [640, 205], [715, 225], [765, 290], [785, 380]], PRETO, 44) + linha([[570, 480], [530, 430], [525, 330], [560, 240], [640, 205], [715, 225], [765, 290], [785, 380]], VERMELHO, 37)
    + linha([[620, 228], [680, 222], [735, 250], [765, 300]], RUBRO, 13)
    + CAUDA([[600, 512], [540, 520], [505, 528], [470, 520], [430, 536], [408, 578], [416, 612], [450, 600], [490, 596], [520, 565], [590, 540]]) + olho([466, 566], -14)
    + CAUDA([[815, 455], [842, 590], [866, 592], [850, 630], [842, 690], [800, 726], [756, 750], [750, 690], [772, 640], [784, 590], [806, 540]]) + olho([798, 666], -78)
    + macia(ASINHA, VERMELHO, traco) + macia([[856, 186], [848, 240], [812, 330], [790, 340], [784, 304], [816, 272]], OURO, `stroke="${SOMBRA}" stroke-width="3"`)
    + macia(CORPO, VERMELHO, traco)
    + macia([[720, 480], [776, 480], [770, 560], [720, 640], [650, 700], [590, 708], [690, 610], [735, 540]], RUBRO) + macia([[540, 612], [575, 590], [600, 650], [580, 700], [530, 710]], CHAMA)
    + macia(ASA, VERMELHO, traco) + PENAS.map((l) => linha(l, RUBRO, 7)).join('')
    + macia([[540, 160], [552, 208], [600, 262], [646, 284], [650, 316], [622, 320], [612, 370], [640, 392], [664, 412], [652, 444], [606, 458], [622, 425], [598, 392], [596, 330], [606, 296], [566, 240]], OURO, `stroke="${SOMBRA}" stroke-width="3"`)
    + [[[534, 350], [580, 354]], [[562, 400], [578, 398]], [[594, 426], [606, 420]]].map((l) => linha(l, '#e6d9a0', 9)).join('')
    // Collar, chest and the marks of the thighs.
    + [[[600, 466], [640, 490], [690, 500], [742, 470]], [[598, 478], [612, 512]], [[632, 460], [660, 510]], [[690, 420], [712, 440], [738, 440]], [[700, 400], [720, 416], [738, 412]]].map((l) => linha(l, OURO, 9)).join('')
    + `<circle cx="692" cy="470" r="9" fill="#2aa84a"/>`
    + [[[566, 600], [580, 626], [566, 654]], [[612, 632], [572, 634]], [[728, 500], [742, 508], [764, 490]], [[742, 494], [736, 520]]].map((l) => linha(l, BRANCO, 11)).join('')
    // Claws.
    + [[[634, 556], [660, 582], [704, 576]], [[612, 622], [640, 650], [690, 630]], [[640, 580], [650, 606]]].map((l) => linha(l, PRETO, 32) + linha(l, GARRA, 25)).join('')
    + [[[704, 582], [714, 600]], [[660, 596], [664, 612]], [[686, 640], [696, 658]], [[656, 662], [664, 684]], [[624, 660], [628, 686]]].map((l) => linha(l, '#d8dadb', 12)).join('')
    + macia(CRINA, BRANCO, `stroke="${PRETO}" stroke-width="3"`, 0.12) + [[[744, 330], [766, 380], [774, 440]], [[768, 340], [790, 390], [806, 432]], [[742, 380], [752, 430]]].map((l) => linha(l, CINZA, 6)).join('')
    // Head: gold crest and open beak toward the wing.
    + macia([[646, 336], [668, 326], [706, 334], [716, 352], [700, 362], [676, 366], [686, 350], [660, 348]], '#d9822c', `stroke="${PRETO}" stroke-width="3"`)
    + macia([[664, 322], [700, 300], [738, 282], [762, 238], [758, 280], [784, 280], [744, 302], [712, 324], [690, 332]], OURO, `stroke="${SOMBRA}" stroke-width="3"`) + `<circle cx="694" cy="330" r="5" fill="${PRETO}"/>`
    + texto(['D', 'R', 'Z', '2'], 90, -6.6, 32, 29, 90) + texto(['DO', 'RA', 'N', 'ZA', 'O'], 270, 6, 36, 34, 270);
  return svg(C, 396, 1024, VERDE, corpo);
}

const fichaF = JSON.parse(readFileSync(new URL('../blender/beys/dranzer-f.json', import.meta.url), 'utf8'));
export default {
  fera: 'dranzer',
  ajuste: (texto) => texto,
  // The Right Spin label is the same on every Right SG: the one of the Dranzer F.
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), nucleo: dranzerF.adesivos(fichaF).nucleo, chip: adesivoChip() }),
};
