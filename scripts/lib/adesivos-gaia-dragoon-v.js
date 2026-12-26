// Stickers of the 3D Gaia Dragoon V, with our own lettering and dragon (D-088).
import { arco, KANA, LETRAS, poli, rad, sangria, svg } from './adesivos-bey.js';

const AZUL = '#262068'; // the plastic, where no sticker reaches
const linear = (id, [x1, y1], [x2, y2], cores) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${cores.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const I = [[[0.5, 0], [0.5, 1]]];
const G = [[[1, 0.12], [1, 0], [0, 0], [0, 1], [1, 1], [1, 0.52], [0.5, 0.52]]];

// GAIA DRAGOON on a line that rises to the right, each letter in its own width.
function nome([x0, y0], [x1, y1], altura, traco) {
  const glifos = { ...LETRAS, G, I, ' ': [] };
  const larguras = [...'GAIA DRAGOON'].map((c) => ({ I: 0.4, ' ': 0.45 })[c] ?? 1);
  const comp = Math.hypot(x1 - x0, y1 - y0);
  const u = comp / (larguras.reduce((a, b) => a + b) + 0.3 * 11);
  let x = 0;
  const corpo = [...'GAIA DRAGOON'].map((c, i) => {
    const t = glifos[c].map((l) => `<polyline points="${l.map(([a, b]) => `${((x + a * larguras[i]) * u + (1 - b) * 3).toFixed(2)},${((b - 1) * altura).toFixed(2)}`).join(' ')}" fill="none" stroke="#f4eee0" stroke-width="${traco}"/>`).join('');
    x += larguras[i] + 0.3;
    return t;
  }).join('');
  return `<g transform="translate(${x0} ${y0}) rotate(${(Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI})">${corpo}</g>`;
}

// In pixels of the rectified photo the ring was traced on.
function adesivoAnel({ anel: a }) {
  const { centro: c } = a;
  const defs = `<defs>${linear('r', [420, 118], [520, 215], [[0, '#d92a20'], [0.3, '#c0241d'], [0.62, '#5a1713'], [0.88, '#261c18'], [1, '#211815']])}`
    + `${linear('p', [560, 150], [650, 170], [[0, 'rgba(24,17,15,0)'], [1, '#211815']])}`
    + `${linear('y', [255, 315], [560, 250], [[0, '#e2801c'], [0.28, '#e79a1f'], [0.55, '#e6bd1c'], [1, '#e8d21c']])}`
    + `${linear('b', [610, 105], [775, 320], [[0, '#3f9fcd'], [0.35, '#66b4d6'], [0.7, '#a3cddb'], [1, '#dbe9e4']])}`
    + `${linear('l', [600, 90], [780, 240], [[0, '#df8f45'], [0.5, '#dd6f3a'], [1, '#e0682a']])}</defs>`;
  const v = '<path d="M424 172C418 146 440 128 458 142C468 151 470 166 476 184C482 163 487 146 490 112C495 140 494 172 482 206L468 205C466 186 462 168 453 156C444 148 434 154 436 170Z" fill="#e2a021"/>';
  const um = poli(a.vermelho, 'url(#r)', sangria('url(#r)')) + poli([[540, 108], [620, 140], [690, 180], [708, 262], [650, 226], [600, 202], [540, 200]], 'url(#p)')
    + v + nome([399, 204], [568, 157], 14.5, 2.4)
    + poli(a.amarelo, 'url(#y)', sangria('url(#y)'))
    + poli(a.azul, 'url(#b)', sangria('url(#b)')) + poli(a.laranja, 'url(#l)')
    + poli(a.olho, '#79b52b', sangria('#79b52b'));
  return svg(c, 560, 2048, AZUL, defs + [0, 180].map((g) => `<g transform="rotate(${g} ${c[0]} ${c[1]})">${um}</g>`).join(''));
}

// Blades of the Sub-AR: yellow towards the band, orange at the tips.
function adesivoLaminas({ subanel: { centro: c, adesivo } }) {
  const defs = `<defs><radialGradient id="o" gradientUnits="userSpaceOnUse" cx="${c[0]}" cy="${c[1]}" r="450">${[[0.7, '#ead41a'], [0.775, '#e6c61b'], [0.84, '#e4a91d'], [0.9, '#e4951f'], [1, '#e2831f']].map(([o, k]) => `<stop offset="${o}" stop-color="${k}"/>`).join('')}</radialGradient></defs>`;
  return svg(c, 420, 2048, AZUL, defs + [0, 90, 180, 270].map((g) => `<g transform="rotate(${g} ${c[0]} ${c[1]})">${poli(adesivo, 'url(#o)', sangria('url(#o)'))}</g>`).join(''));
}

// Same core as the Dranzer V and the Driger V: MG on a dark plate, over the red burst.
function adesivoNucleo() {
  const raios = Array.from({ length: 28 }, (_, i) => (i * 360) / 28).map((g) => `<path d="M0 0L${Math.cos(rad(g - 3)) * 110} ${Math.sin(rad(g - 3)) * 110}L${Math.cos(rad(g + 3)) * 110} ${Math.sin(rad(g + 3)) * 110}Z" fill="#f3b48e" opacity="0.5"/>`).join('');
  const letra = (d, x) => `<path transform="translate(${x} -40) skewX(-10)" d="${d}" fill="#efe04a" stroke="#4d4a22" stroke-width="2"/>`;
  return svg([0, 0], 100, 512, '#cf4a35', `<circle r="100" fill="#c2452c"/>${raios}<path d="M-78 -46H82L74 72H-66Z" fill="#26211f" opacity="0.85"/>`
    + letra('M0 78V0H24L36 34L48 0H72V78H53V32L41 66H31L19 32V78Z', -66) + letra('M66 0H10L0 12V66L10 78H66V34H34V48H47V62H19V17H66Z', 14));
}

const DIGITOS = {
  8: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], [[0, 0.5], [1, 0.5]]], 2: [[[0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1, 1]]],
  3: [[[0, 0], [1, 0], [1, 1], [0, 1]], [[0.2, 0.5], [1, 0.5]]], 0: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]],
};
// ガイアドラグーン
const GA = [[[0.05, 0.3], [0.78, 0.3], [0.7, 0.95], [0.52, 0.9]], [[0.4, 0], [0.36, 0.5], [0.05, 1]], [[0.84, 0], [0.9, 0.14]], [[0.97, -0.04], [1.03, 0.1]]];
const II = [[[0.85, 0], [0.5, 0.35], [0.05, 0.6]], [[0.52, 0.35], [0.52, 1]]];
const AA = [[[0.05, 0.08], [0.95, 0.08], [0.85, 0.35], [0.6, 0.5]], [[0.5, 0.28], [0.45, 0.65], [0.15, 1]]];
const [DO, RA, GU, TRACO, NN] = KANA;

// Our own drawing of the earth dragon in the pose of the toy: the great claw on top, the pale wing on the
// left, the golden tail closing the circle and the coiled body in the middle. Units: 1/285 of the sticker.
function dragao() {
  const P = '#1b1a1e';
  const f = (d, cor, t = 3) => `<path d="${d}" fill="${cor}" stroke="${P}" stroke-width="${t}" stroke-linejoin="round"/>`;
  const l = (d, cor, t = 3) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${t}" stroke-linecap="round"/>`;
  const [ouro, claro, bronze, lilas, malva, pele, sombra, branco] = ['#e2b518', '#f3d936', '#9a6d12', '#c9bad6', '#8d7ba6', '#8ea696', '#4f6b66', '#f1f0ea'];
  const anelD = f('M98 -170C150 -150 192 -80 197 0C200 70 160 135 85 152C140 118 172 70 172 0C168 -70 130 -122 76 -150Z', ouro) + l('M120 -150C160 -112 184 -56 186 4', claro, 5);
  const asaD = f('M92 -90C122 -66 100 -8 92 48L132 14L118 78L84 132L146 132C182 84 196 26 180 -36C160 -72 124 -92 92 -90Z', lilas) + l('M126 -72C148 -30 140 16 132 14M150 -56C172 -8 160 60 122 120M118 78C140 40 150 0 146 -30', malva, 6);
  // The coiled body: thick rings with a dark edge, a light back and the scales across.
  const anel = (cx, cy, rx, ry, a0, a1, larg, cor, luz, escamas) => {
    const p = (t, k = 1) => [cx + Math.cos(rad(t)) * (rx + (k - 1) * larg), cy - Math.sin(rad(t)) * (ry + (k - 1) * larg)];
    const passos = Array.from({ length: 25 }, (_, i) => a0 + ((a1 - a0) * i) / 24);
    const traco = (k, w, c) => `<polyline points="${passos.map((t) => p(t, k).map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return traco(1, larg + 6, P) + traco(1, larg, cor) + traco(1.25, larg * 0.28, luz)
      + Array.from({ length: escamas }, (_, i) => a0 + ((a1 - a0) * (i + 0.5)) / escamas).map((t) => `<path d="M${p(t, 0.58).map((v) => v.toFixed(1)).join(' ')}L${p(t + 5, 1.46).map((v) => v.toFixed(1)).join(' ')}" stroke="${bronze}" stroke-width="3.4"/>`).join('');
  };
  const corpo = f('M-112 -60C-104 -96 -70 -112 -30 -108L-6 -84L-60 -44L-92 14Z', bronze, 2.5) + l('M-100 -62C-84 -86 -62 -94 -38 -94M-94 -34C-80 -58 -64 -68 -44 -72', ouro, 9)
    + anel(24, -8, 76, 62, 150, -70, 34, ouro, claro, 11)
    + anel(8, 4, 58, 56, 262, 118, 24, pele, '#c9d6c8', 7)
    + anel(34, 34, 40, 27, 200, -20, 22, ouro, claro, 6)
    + f('M-34 44C-14 18 38 18 64 40C40 70 -10 74 -34 44Z', ouro) + ['M-12 30L-8 60', 'M10 24L12 64', 'M32 26L30 62'].map((d) => l(d, bronze, 3.4)).join('')
    + f('M-22 -46L4 -60L2 -36L28 -44L10 -20L-14 -18Z', '#dfe6dd', 2);
  const cabeca = f('M82 -84C116 -84 122 -40 108 6C104 -20 96 -44 82 -84Z', lilas) + f('M52 -30C58 -44 66 -44 74 -30L70 6L60 18Z', malva, 2) + f('M60 -2C74 -24 94 -18 102 8L90 42L70 66L54 60L64 38L50 24Z', pele) + f('M68 -22L88 -52L86 -14Z', claro, 2) + l('M80 14L86 40', '#d23a26', 8) + l('M12 86L30 76', '#d23a26', 9) + f('M70 40L96 34L78 62Z', branco, 2);
  const garraD = f('M138 -62L150 -76L160 -62L176 -72L172 -52L184 -44L166 -36L170 -20L154 -26L142 -40Z', pele, 2.5);
  const cauda = f('M-124 -62C-146 0 -142 62 -98 98C-34 152 90 160 134 106C164 74 184 48 198 20C150 62 92 94 32 88C-38 78 -94 26 -124 -62Z', ouro) + l('M-126 -10C-112 60 -40 118 52 122', claro, 9) + l('M-60 120C10 150 90 142 128 104', bronze, 5);
  const asaE = f('M-94 -186C-150 -150 -190 -80 -198 -20C-206 24 -210 54 -178 88C-164 116 -168 164 -132 194C-90 214 -8 188 68 154C-8 158 -68 122 -98 82C-124 42 -134 0 -128 -50C-118 -100 -108 -142 -94 -186Z', lilas) + f('M-94 -186C-126 -140 -156 -76 -152 -14C-150 40 -120 108 -56 152C-28 164 20 164 68 154C-8 158 -68 122 -98 82C-124 42 -134 0 -128 -50C-118 -100 -108 -142 -94 -186Z', malva, 2) + l('M-184 -24C-194 30 -176 60 -160 90C-146 130 -140 160 -112 178', branco, 7);
  const pe = f('M-10 184L50 166L78 184L62 200L76 218L44 234L30 214L-8 208Z', pele) + l('M46 178L62 190M40 194L52 210', sombra, 4) + f('M-26 208L4 212L14 236L-6 228Z', '#35597a', 2);
  const mao = f('M-124 -76L-98 -170C-60 -206 40 -208 78 -170L98 -146C60 -150 44 -124 22 -106L-84 -66Z', '#35597a')
    + f('M-104 -140C-116 -184 -62 -216 -8 -224C54 -220 110 -188 114 -140C104 -112 86 -96 62 -96C40 -84 6 -84 -18 -94C-60 -84 -98 -104 -104 -140Z', pele)
    + f('M-30 -156C-8 -170 34 -168 52 -146C40 -122 -6 -118 -30 -132Z', '#b9cbbd', 2)
    + l('M-62 -170C-50 -142 -44 -130 -30 -120M4 -200C2 -174 6 -160 14 -150M62 -190C54 -164 56 -148 64 -134M-64 -108C-24 -122 36 -120 84 -106', sombra, 6) + f('M-30 -96C-14 -106 8 -104 18 -90C6 -82 -20 -82 -30 -96Z', bronze, 2)
    + ['M-72 -214C-92 -182 -74 -146 -34 -130C-40 -160 -42 -192 -46 -214C-54 -222 -64 -222 -72 -214Z', 'M-8 -232C-16 -196 -4 -158 24 -138C34 -170 36 -204 26 -230C16 -242 0 -242 -8 -232Z', 'M54 -206C80 -196 88 -166 92 -132C116 -152 120 -186 106 -208C92 -220 68 -220 54 -206Z', 'M-104 -156C-112 -126 -92 -94 -54 -84C-62 -112 -70 -136 -80 -154C-88 -162 -98 -162 -104 -156Z', 'M108 -140C96 -128 82 -116 64 -108C82 -88 102 -92 112 -108C118 -122 116 -134 108 -140Z'].map((d) => f(d, branco, 3)).join('')
    + l('M-66 -204C-72 -182 -64 -164 -52 -152M0 -224C-4 -196 4 -174 16 -160M98 -204C108 -188 106 -170 100 -156', '#b9bcc0', 5);
  return anelD + asaD + corpo + cabeca + garraD + cauda + asaE + pe + mao;
}

function adesivoChip() {
  const passos = (r, a0, a1) => Array.from({ length: 13 }, (_, i) => rad(a0 + ((a1 - a0) * i) / 12)).map((g) => [Math.cos(g) * r, -Math.sin(g) * r]);
  const contorno = [[84.5, 55, 122], [78, 122, 146], [82.5, 146, 212], [78, 212, 236], [84.5, 236, 303], [78, 303, 327], [82.5, 327, 392], [78, 392, 415]].flatMap(([r, a0, a1]) => passos(r * 1.24, a0, a1));
  const kana = [GA, II, AA, DO, RA, GU, TRACO, NN].map((g, i) => {
    const t = (i - 3.5) * 6.4;
    return `<g transform="rotate(${-t})"><g transform="translate(-5 107.5)">${g.map((q) => `<polyline points="${q.map(([x, y]) => `${(x * 10).toFixed(1)},${(y * 10.5).toFixed(1)}`).join(' ')}" fill="none" stroke="#fff" stroke-width="2"/>`).join('')}</g></g>`;
  }).join('');
  return svg([0, 0], 128, 1024, '#2873b3', `<circle r="130" fill="#2873b3"/>${poli(contorno, '#ecd816', 'stroke="#12151a" stroke-width="3.6"')}<g transform="scale(0.432 0.41)">${dragao()}</g>`
    + arco([...'8232002'].map((d) => DIGITOS[d]), { centro: [0, 0], raio: 113.5, angulo: 90, abertura: 36, altura: 8.6, traco: 2.1, cor: '#fff', italico: 0, folga: 0.42 }) + kana);
}

export default {
  fera: 'gaia-dragoon', // the generator always reads a sheet; this chip has its own drawing
  ajuste: (texto) => texto,
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), anel2: adesivoLaminas(ficha), nucleo: adesivoNucleo(), chip: adesivoChip() }),
};
