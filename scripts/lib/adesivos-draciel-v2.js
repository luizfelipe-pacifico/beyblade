// Stickers of the 3D Draciel V2, with our own lettering, turtle mark and drawing (D-088).
import { duas, KANA, LETRAS, poli, rad, sangria, svg } from './adesivos-bey.js';

const L = {
  ...LETRAS,
  D: [[[0, 0], [0.8, 0], [1, 0.25], [1, 0.75], [0.8, 1], [0, 1], [0, 0]]], R: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]], [[0.55, 0.55], [1, 1]]],
  C: [[[1, 0], [0, 0], [0, 1], [1, 1]]], I: [[[0.5, 0], [0.5, 1]]], L: [[[0, 0], [0, 1], [1, 1]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.85, 0.5]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
  B: [[[0, 0], [0.85, 0], [1, 0.15], [1, 0.35], [0.85, 0.5], [0, 0.5]], [[0.85, 0.5], [1, 0.65], [1, 0.85], [0.85, 1], [0, 1], [0, 0]]],
  P: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]]], V: [[[0, 0], [0.5, 1], [1, 0]]], Y: [[[0, 0], [0.5, 0.5], [1, 0]], [[0.5, 0.5], [0.5, 1]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]], M: [[[0, 1], [0, 0], [0.5, 0.6], [1, 0], [1, 1]]], ' ': [],
  0: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]], 1: [[[0.5, 0], [0.5, 1]]], 2: [[[0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1, 1]]],
  7: [[[0, 0], [1, 0], [0.4, 1]]], 9: [[[1, 0.5], [0, 0.5], [0, 0], [1, 0], [1, 1], [0, 1]]],
};
// Text bent over an arc, top outward and read clockwise, with narrow I, 1 and space.
const LARGURA = { I: 0.2, 1: 0.35, ' ': 0.45 };
function arco(texto, { centro: [cx, cy], raio, angulo, abertura, altura, traco, cor, italico = 0.15, folga = 0.34 }) {
  const larguras = [...texto].map((c) => LARGURA[c] ?? 1);
  const passo = abertura / (larguras.reduce((a, b) => a + b, 0) + folga * (texto.length - 1));
  let x = 0;
  return [...texto].map((c, i) => {
    const linhas = L[c].map((t) => {
      const fino = t.slice(1).reduce((a, q, j) => [...a, ...[0.25, 0.5, 0.75, 1].map((u) => [t[j][0] + (q[0] - t[j][0]) * u, t[j][1] + (q[1] - t[j][1]) * u])], [t[0]]);
      const pontos = fino.map(([u, v]) => {
        const a = rad(angulo + abertura / 2 - (x + u * larguras[i] + italico * (0.5 - v)) * passo), r = raio + altura * (0.5 - v);
        return `${(cx + Math.cos(a) * r).toFixed(3)},${(cy - Math.sin(a) * r).toFixed(3)}`;
      });
      return `<polyline points="${pontos.join(' ')}" fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linecap="square"/>`;
    });
    x += larguras[i] + folga;
    return linhas.join('');
  }).join('');
}
const linear = (id, [x1, y1], [x2, y2], cores) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${cores.map(([p, c]) => `<stop offset="${p}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const AMARELO = '#f3e613', VERDE = '#58b32b';
const SOL = [[0.1, AMARELO], [0.42, '#cfdc1c'], [0.95, VERDE]];
const grupo = (x, y, giro, k, corpo) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${k})">${corpo}</g>`;

// Our turtle mark: a round shell broken by wind-like plates, with head and claws, in a unit circle.
const TARTARUGA = `<g fill="#f6f6f2"><path d="M-0.15 -0.95C0.45 -1.05 0.95 -0.6 0.98 0C0.7 -0.4 0.35 -0.55 -0.02 -0.5L0.2 -0.68Z"/><path d="M0.95 0.18C0.85 0.7 0.4 1 -0.1 0.97L0.12 0.78L-0.3 0.8C0.3 0.6 0.6 0.4 0.62 0.02L0.76 0.3Z"/><path d="M-0.35 0.92C-0.8 0.7 -1.02 0.2 -0.92 -0.28L-0.72 -0.05L-0.7 -0.4C-0.6 0.1 -0.45 0.4 -0.05 0.55L-0.4 0.55Z"/><path d="M-0.86 -0.45C-0.7 -0.75 -0.5 -0.88 -0.28 -0.93L-0.36 -0.66L-0.05 -0.4C-0.4 -0.42 -0.55 -0.3 -0.62 -0.1Z"/><path d="M-0.38 -0.12L0.05 -0.3L0.42 -0.12L0.45 0.2L0.18 0.02L0.2 0.35L-0.08 0.1L-0.22 0.32Z"/></g>`;
const ESTRELA = Array.from({ length: 10 }, (_, i) => [Math.cos(rad(i * 36 - 90)) * (i % 2 ? 0.42 : 1), Math.sin(rad(i * 36 - 90)) * (i % 2 ? 0.42 : 1)].map((v) => v.toFixed(3)).join(',')).join(' ');
const V2 = '<path d="M-41 -20L-22 -25L-12 0L4 -36L10 -25L32 -20L36 -8L27 2L40 4L36 22L-24 24Z" fill="#3f86c4" stroke="#3f86c4" stroke-width="5" stroke-linejoin="round"/>'
  + '<path d="M-37 -17L-24 -19L-13 6L0 -19L2 -30L9 -22L-9 20L-21 20Z" fill="#fbfbf8"/><path d="M7 -14L28 -14L31 -8L22 4L15 9L33 9L31 19L-3 19L0 9L17 -3L17 -6L4 -5Z" fill="#fbfbf8"/>';

function anel({ anel: a }) {
  const d = a.adesivos;
  const defs = linear('e', [225, 410], [330, 455], SOL) + linear('v', [480, 170], [528, 286], SOL) + linear('g', [905, 160], [862, 262], SOL)
    + linear('c', [360, 570], [830, 330], [[0, '#5a1c86'], [0.22, '#4f3a9f'], [0.55, '#3f62bb'], [0.85, '#2391d0'], [1, '#1f9bd8']])
    + linear('r', [1265, 460], [1255, 730], [[0, '#7a2380'], [1, '#8d5aa0']]);
  const pintar = (q, fill) => poli(q, fill, sangria(fill));
  const corpo = pintar(d.estrelas, 'url(#e)') + pintar(d.v2, 'url(#v)') + pintar(d.verde, 'url(#g)') + pintar(d.azul, 'url(#c)')
    + pintar(d.aba, '#f4f2ee') + poli(d.aba_roxo, 'url(#r)') + poli(d.aba_ouro, '#e9b32a')
    + arco('DRACIEL', { centro: a.centro, ...a.letreiro, traco: 4, cor: '#f4f3f7' })
    + grupo(a.logo[0], a.logo[1], 0, a.logo[2], TARTARUGA) + grupo(a.tag[0], a.tag[1], a.tag[2], 1.08, V2)
    + a.estrelas.map(([x, y]) => grupo(x, y, -62, 19, `<polygon points="${ESTRELA}" fill="#fbfbf8" stroke="#3f86c4" stroke-width="0.22"/>`)).join('');
  return svg(a.centro, a.uv_meio, 2048, '#f4f2ee', `<defs>${defs}</defs>${duas(corpo, a.centro)}`);
}

// In millimeters around the axis. The lower side is drawn as seen from below, so the outline is mirrored.
function suporte({ suporte: s }, baixo) {
  const e = baixo ? 1 : -1; // y of the drawing grows downward
  const q = s.die.map(([x, y]) => [x, y * e]);
  const pontos = q.map((v) => v.map((n) => n.toFixed(2)).join(',')).join(' ');
  const fill = 'url(#s)';
  const grad = baixo
    ? linear('s', [2, -20], [12, 19], [[0, '#54207f'], [0.3, '#4a37a0'], [0.55, '#3d66bd'], [0.78, '#2090cf'], [1, '#1d9ad6']])
    : `<radialGradient id="s" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="22"><stop offset="0.74" stop-color="${VERDE}"/><stop offset="0.84" stop-color="#b4d322"/><stop offset="0.93" stop-color="${AMARELO}"/></radialGradient>`;
  const cor = baixo ? '#f2f0f6' : '#15180f', sentido = baixo ? -1 : 1;
  const [[r1, a1, h1], [r2, a2, h2]] = s.miudos;
  const base = { centro: [0, 0], cor };
  const { raio, angulo, abertura, altura } = s.letreiro;
  const texto = arco('FIN TECTOR', { ...base, raio, altura, abertura: abertura + 2, angulo: angulo * sentido, traco: 0.22 })
    + arco('DEBELOPED', { ...base, raio: r1, altura: h1, abertura: a1, angulo: (angulo - 5) * sentido, traco: 0.09 })
    + arco('BY PPB', { ...base, raio: r2, altura: h2, abertura: a2, angulo: (angulo - 5) * sentido, traco: 0.09 });
  return svg([0, 0], s.uv_meio, 2048, baixo ? '#3d66bd' : AMARELO, `<defs>${grad}</defs><polygon points="${pontos}" fill="${fill}" stroke="${fill}" stroke-width="0.4"/>${texto}`);
}

const SHI = [[[0.1, 0.1], [0.35, 0.22]], [[0.05, 0.4], [0.3, 0.52]], [[0.15, 1], [0.65, 0.82], [0.95, 0.25]]];
const E = [[[0.05, 0.15], [0.95, 0.15]], [[0.5, 0.15], [0.5, 0.9]], [[0, 0.9], [1, 0.9]]];
const RU = [[[0.3, 0.05], [0.3, 0.7], [0.05, 1]], [[0.55, 0], [0.55, 0.95], [0.95, 0.6]]];

function chip(arte) {
  const branco = Array.from({ length: 180 }, (_, i) => i * 2).map((g) => [g, Math.abs((g % 90) - 45) < 9 ? 88 : 98]).map(([g, r]) => [Math.cos(rad(g)) * r, Math.sin(rad(g)) * r]);
  const kana = [KANA[0], KANA[1], SHI, E, RU].map((g, i) => `<g transform="rotate(${(2 - i) * 7.6}) translate(-6.2 105)">${g.map((t) => `<polyline points="${t.map(([x, y]) => `${x * 12.4},${y * 13}`).join(' ')}" fill="none" stroke="#f3eef4" stroke-width="2.5"/>`).join('')}</g>`).join('');
  return svg([0, 0], 128, 1024, '#7a1c74', `${poli(branco, '#f3f2ed', 'stroke="#170c16" stroke-width="4"')}<clipPath id="b"><circle r="95"/></clipPath>`
    + `<image href="data:image/png;base64,${arte.toString('base64')}" x="-111" y="-114" width="222" height="222" clip-path="url(#b)"/>${kana}`
    + arco('9701029', { centro: [0, 0], raio: 112, angulo: 90, abertura: 46, altura: 11, traco: 2.6, cor: '#f3eef4', italico: 0 }));
}

// Magnecore: purple lightning around a black middle, with block letters.
function nucleo() {
  const raios = [12, 58, 97, 141, 188, 222, 265, 311, 340].map((g) => `<polyline transform="rotate(${g})" points="126,0 108,7 102,-5 88,4 82,-8 70,-4" fill="none" stroke="#e8d8f4" stroke-width="2.4"/>`).join('');
  const texto = [...'SG MAGNECORE'].map((c, i) => L[c].map((t) => `<polyline points="${t.map(([x, y]) => `${-74 + i * 12.6 + x * 7.6},${46 + y * 14}`).join(' ')}" fill="none" stroke="#f4f1ea" stroke-width="2.9" stroke-linejoin="round"/>`).join('')).join('');
  return svg([0, 0], 128, 1024, '#6a37a6', `<defs><radialGradient id="n"><stop offset="0.66" stop-color="#100b16"/><stop offset="1" stop-color="#100b16" stop-opacity="0"/></radialGradient></defs>${raios}<circle r="104" fill="url(#n)"/>`
    + '<g fill="#f0c414"><path d="M-104 36V-52H-66L-51 -10L-36 -52H2V36H-24V-16L-42 36H-60L-78 -16V36Z"/><path d="M104 -20H72C71 -32 40 -34 40 -20V8C40 22 71 21 72 10H58V-9H105V36H86L82 28C60 45 10 40 10 6V-20C10 -66 104 -64 104 -20Z"/></g>' + texto);
}

// On the toy the beast is almost black, with purple only on the shell; the glow stays out.
const TROCA = { '#6f6b94': '#453c42', '#5a567c': '#2c262b', '#1a1446': '#3f1c50', '#9a80d8': '#7a4590', '#3b2d66': '#2f173c', '#dcd2a8': '#6b6063', '#8f8460': '#3b3337', '#0d1226': '#120d12' };
const escurecer = (texto) => ['aura', 'glow', 'particles', 'ground', 'shield-back', 'shield-front']
  .reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto)
  .replaceAll('filter="url(#dc-halo)"', '').replaceAll(/#[0-9a-f]{6}/g, (c) => TROCA[c] ?? c);

export default {
  fera: 'draciel',
  ajuste: escurecer,
  adesivos: (ficha, arte) => ({ anel: anel(ficha), suporte_topo: suporte(ficha, false), suporte_fundo: suporte(ficha, true), nucleo: nucleo(), chip: chip(arte) }),
};
