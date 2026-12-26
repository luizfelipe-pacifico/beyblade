// Stickers of the 3D Driger V2, with our own lettering and tiger mark, drawn from the traced sheet (D-088).
import { duas, KANA, LETRAS, poli, rad, sangria, svg } from './adesivos-bey.js';

const L = {
  ...LETRAS,
  D: [[[0, 0], [0.8, 0], [1, 0.22], [1, 0.75], [0.8, 1], [0, 1], [0, 0]]],
  R: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0.1, 0.55]], [[0.55, 0.55], [0.95, 1]]],
  G: [[[1, 0], [0, 0], [0, 1], [1, 1], [1, 0.5], [0.45, 0.5]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.9, 0.5]]],
  I: [[[0.5, 0], [0.5, 1]]],
};
const BRANCO = '#f3f1ea';
const paradas = (l) => l.map(([p, c]) => `<stop offset="${p}" stop-color="${c}"/>`).join('');
const linear = (id, [x1, y1], [x2, y2], l) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${paradas(l)}</linearGradient>`;

// DRIGER from the middle of its left edge to the middle of its right edge, bowed towards the top of the letters.
function driger([x0, y0], [x1, y1], { altura, arco = 0, cor = BRANCO, traco, italico = 0.3 }) {
  const larguras = [1, 1, 0.18, 1, 1, 1], folga = 0.3;
  const total = larguras.reduce((a, b) => a + b, 0) + folga * 5;
  const c = Math.hypot(x1 - x0, y1 - y0), d = [(x1 - x0) / c, (y1 - y0) / c], cima = [d[1], -d[0]];
  let x = 0;
  return [...'DRIGER'].map((letra, i) => {
    const linhas = L[letra].map((t) => {
      const fino = t.slice(1).reduce((a, q, j) => [...a, ...[0.25, 0.5, 0.75, 1].map((u) => [t[j][0] + (q[0] - t[j][0]) * u, t[j][1] + (q[1] - t[j][1]) * u])], [t[0]]);
      const pontos = fino.map(([u, v]) => {
        const s = (x + u * larguras[i]) / total, h = altura * (0.5 - v) + arco * 4 * s * (1 - s);
        const ao = s * c + italico * altura * (0.5 - v);
        return `${(x0 + d[0] * ao + cima[0] * h).toFixed(2)},${(y0 + d[1] * ao + cima[1] * h).toFixed(2)}`;
      });
      return `<polyline points="${pontos.join(' ')}" fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linejoin="miter" stroke-linecap="butt"/>`;
    });
    x += larguras[i] + folga;
    return linhas.join('');
  }).join('');
}
const tigre = (formas, extra = '') => `<path ${extra} d="${formas.map((l) => `M${l.map((q) => q.join(',')).join('L')}Z`).join('')}" fill="${BRANCO}" fill-rule="evenodd"/>`;

const NOITE = [[0, '#0a0b12'], [0.3, '#0c1224'], [0.55, '#11275c'], [0.8, '#13489a'], [1, '#145cb4']];
const BRASA = [[0, '#0b0606'], [0.3, '#1d0808'], [0.55, '#6d0f10'], [0.8, '#c4170f'], [1, '#d41a10']];

function anel({ anel: { centro, uv_meio: meio, adesivos: s, listras, tigre: t } }) {
  const defs = linear('n', [745, 275], [850, 500], NOITE) + linear('b', [600, 236], [676, 198], [[0, '#120808'], [0.35, '#4a0c0c'], [0.7, '#cf1a10'], [1, '#e02412']])
    + linear('l', [540, 150], [660, 150], [[0, '#1c0f0c'], [0.35, '#5c1613'], [0.8, '#b8231a'], [1, '#d6321f']]);
  const corpo = poli(s.azul, 'url(#n)', sangria('url(#n)')) + poli(s.vermelho, 'url(#b)', sangria('url(#b)')) + poli(s.amarelo, '#e6d700', sangria('#e6d700'))
    + poli(s.cinza, '#c3c2ba', sangria('#c3c2ba')) + listras.map((l) => poli(l, 'url(#l)')).join('')
    + driger([610, 161.5], [743, 163], { altura: 14.5, arco: 8, cor: '#0c8a44', traco: 4.6 })
    + driger([694, 250], [754, 346], { altura: 13, arco: 1.5, traco: 3.4 }) + tigre(t);
  return svg(centro, meio, 2048, '#a09f94', `<defs>${defs}</defs>${duas(corpo, centro)}`);
}

const suporte = ({ suporte: s }) => svg(s.centro, s.uv_meio, 2048, '#a09f94', `<defs>${linear('b', [320, 600], [270, 300], BRASA)}</defs>`
  + duas(poli(s.adesivo, 'url(#b)', sangria('url(#b)')) + driger([343, 628], [277, 507], { altura: 18, arco: 5, traco: 4.2 }), s.centro));
// As seen from below.
const suporteFundo = ({ suporte: s }) => svg(s.centro_fundo, s.uv_meio, 2048, '#a09f94', `<defs>${linear('n', [335, 250], [270, 560], NOITE)}</defs>`
  + duas(poli(s.adesivo_fundo, 'url(#n)', sangria('url(#n)')) + driger([286, 347], [345, 234], { altura: 18, arco: 5, traco: 4.2 }), s.centro_fundo));

function base({ base: { adesivo, marca: { em, escala, giro } }, anel: { tigre: t } }) {
  const dez = (l) => l.map((q) => q.map((v) => v * 10));
  const corpo = poli(dez(adesivo), 'url(#n)', 'stroke="url(#n)" stroke-width="2"')
    + tigre(t, `transform="translate(${em[0] * 10} ${em[1] * 10}) rotate(${giro}) scale(${escala * 50}) translate(-812 -352)"`);
  return svg([0, 0], 160, 2048, '#a09f94', `<defs>${linear('n', [30, -60], [-80, -110], NOITE)}</defs>${duas(corpo, [0, 0])}`);
}

// メタルウェイト, in strokes.
const METARU = [
  [[[0.85, 0], [0.6, 0.55], [0.1, 1]], [[0.25, 0.3], [0.85, 0.8]]], [[[0.4, 0], [0.05, 0.5]], [[0.35, 0.18], [0.9, 0.18], [0.7, 0.65], [0.2, 1]], [[0.3, 0.45], [0.72, 0.65]]],
  [[[0.3, 0.1], [0.28, 0.65], [0.05, 1]], [[0.6, 0], [0.6, 0.95], [1, 0.6]]], [[[0.5, 0], [0.5, 0.22]], [[0.12, 0.5], [0.12, 0.22], [0.9, 0.22], [0.75, 0.7], [0.4, 1]]],
  [[[0.2, 0.45], [0.8, 0.45]], [[0.5, 0.45], [0.5, 1]], [[0.1, 1], [0.9, 1]]], [[[0.85, 0], [0.5, 0.35], [0.05, 0.6]], [[0.52, 0.35], [0.52, 1]]], [[[0.35, 0], [0.35, 1]], [[0.35, 0.38], [0.85, 0.65]]],
];
function nucleo() {
  const M = 'M0 60V0H20L28 34L36 0H56V60H43V18L33 60H23L13 18V60Z';
  const miudo = [...'METAL WEIGHT'].map((c, i) => ({ M: 'M0 9V0L4 5L8 0V9', E: 'M7 0H0V9H7M0 4.5H6', T: 'M0 0H8M4 0V9', A: 'M0 9L4 0L8 9M2 6H6', L: 'M0 0V9H7', W: 'M0 0L2 9L4 3L6 9L8 0', I: 'M4 0V9', G: 'M8 1H0V9H8V5H4', H: 'M0 0V9M8 0V9M0 4.5H8', ' ': '' })[c] ?? '').map((d, i) => `<path transform="translate(${-62 + i * 10.4} 34)" d="${d}" fill="none" stroke="#3a2a86" stroke-width="2.6"/>`).join('');
  return svg([0, 0], 128, 512, '#1a5cc4', `<circle r="103" fill="#f6f4f4"/><g fill="#e6332c"><path transform="translate(-74 -46) scale(1.3 0.95)" d="${M}"/><path transform="translate(74 11) scale(-1.3 -0.95)" d="${M}"/></g>${miudo}${METARU.map((l, i) => l.map((t) => `<polyline points="${t.map(([x, y]) => `${-60 + i * 17.5 + x * 13},${17 + y * 11}`).join(' ')}" fill="none" stroke="#3a2a86" stroke-width="2.8"/>`).join('')).join('')}`);
}

// ドライガー
const I = [[[0.85, 0], [0.5, 0.35], [0.05, 0.6]], [[0.52, 0.35], [0.52, 1]]];
const GA = [[[0.05, 0.3], [0.78, 0.3], [0.7, 0.95], [0.52, 0.9]], [[0.4, 0], [0.36, 0.5], [0.05, 1]], [[0.84, 0], [0.9, 0.14]], [[0.97, -0.04], [1.03, 0.1]]];
const [DO, RA, , TRACO] = KANA;
const DIGITOS = {
  7: [[[0, 0], [1, 0], [0.35, 1]]], 3: [[[0, 0], [1, 0], [1, 1], [0, 1]], [[0.2, 0.5], [1, 0.5]]], 4: [[[0.75, 1], [0.75, 0], [0, 0.7], [1, 0.7]]],
  1: [[[0.25, 0.1], [0.6, 0], [0.6, 1]]], 0: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]],
};
// Glyphs on a circle; `baixo` reads them from below the chip.
function emArco(glifos, raio, passo, [w, h], baixo) {
  return glifos.map((g, i) => {
    const a = (i - (glifos.length - 1) / 2) * passo;
    return `<g transform="rotate(${baixo ? -a : a}) translate(0 ${baixo ? raio : -raio})">${g.map((t) => `<polyline points="${t.map(([x, y]) => `${((x - 0.5) * w).toFixed(2)},${((y - 0.5) * h).toFixed(2)}`).join(' ')}" fill="none" stroke="#f1f0f4" stroke-width="2.5"/>`).join('')}</g>`;
  }).join('');
}
function chip(arte) {
  // Yellow disc with a saw-cut edge, open in three places, over the navy sticker.
  const corte = Array.from({ length: 180 }, (_, i) => { const g = i * 2, t = [[28, 62], [118, 140], [205, 232]].some(([a, b]) => g > a && g < b); const r = t ? 88 + 4 * ((i % 5) / 4) : 97; return [Math.cos(rad(g)) * r, Math.sin(rad(g)) * r]; });
  return svg([0, 0], 128, 1024, '#1d1a52', `${poli(corte, '#eedd08', 'stroke="#14120c" stroke-width="4"')}<image href="data:image/png;base64,${arte.toString('base64')}" x="-94" y="-96" width="188" height="188"/>`
    + emArco([...'7334140'].map((c) => DIGITOS[c]), 111, 7.4, [9.5, 11]) + emArco([DO, RA, I, GA, TRACO], 111, 8, [11, 12], true));
}

export default {
  fera: 'driger',
  // The glow and the sparks stay out: on the sticker the tiger sits on flat yellow.
  ajuste: (texto) => ['aura', 'particles'].reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto).replaceAll('url(#dr-halo)', 'none'),
  adesivos: (ficha, arte) => ({ anel: anel(ficha), base: base(ficha), suporte: suporte(ficha), suporte_fundo: suporteFundo(ficha), nucleo: nucleo(), chip: chip(arte) }),
};
