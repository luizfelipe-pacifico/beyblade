// Own vector lettering and symbols, placed on the measured Shield Hammer panels (D-088).
import { adesivoChip, arco, duas, KANA, LETRAS, poli, svg } from './adesivos-bey.js';

const EXTRA = {
  C: [[[1, 0], [0, 0], [0, 1], [1, 1]]], I: [[[0.5, 0], [0.5, 1]]],
  L: [[[0, 0], [0, 1], [1, 1]]], F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.8, 0.5]]],
  M: [[[0, 1], [0, 0], [0.5, 0.6], [1, 0], [1, 1]]],
  T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
  B: [[[0, 1], [0, 0], [0.8, 0], [1, 0.2], [0.8, 0.5], [0, 0.5]], [[0.8, 0.5], [1, 0.7], [0.8, 1], [0, 1]]],
  V: [[[0, 0], [0.5, 1], [1, 0]]], ' ': [], '.': [[[0.4, 1], [0.6, 1]]],
};
const letras = (s) => [...s].map((c) => LETRAS[c] ?? EXTRA[c]);

const meio = (q) => [0, 1].map((e) => q.reduce((t, v) => t + v[e], 0) / q.length);
// Dark on the side of the axis, light at the outer end, as printed.
function degrade(id, q, [cx, cy], [dentro, fora]) {
  const [x, y] = meio(q);
  const n = Math.hypot(x - cx, y - cy);
  const u = [(x - cx) / n, (y - cy) / n];
  const d = q.map((v) => (v[0] - x) * u[0] + (v[1] - y) * u[1]);
  const em = (t) => [x + u[0] * t, y + u[1] * t].map((v) => v.toFixed(1));
  const [[x1, y1], [x2, y2]] = [em(Math.min(...d)), em(Math.max(...d))];
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0.3" stop-color="${dentro}"/><stop offset="0.85" stop-color="${fora}"/></linearGradient>`;
}
// Straight lettering from the middle of the first letter's side to the end of the last, top to the left.
function linha(texto, [a, b], altura, cor) {
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [dx, dy] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
  const larguras = [...texto].map((l) => (l === 'I' ? 0.3 : 1));
  const passo = n / (larguras.reduce((s, l) => s + l, 0) + 0.32 * (texto.length - 1));
  let x = 0;
  return [...texto].map((l, i) => {
    const s = letras(l)[0].map((t) => `<polyline points="${t.map(([u, v]) => {
      const p = (x + u * larguras[i]) * passo, h = (0.5 - v) * altura;
      return `${(a[0] + dx * p + dy * h).toFixed(2)},${(a[1] + dy * p - dx * h).toFixed(2)}`;
    }).join(' ')}" fill="none" stroke="${cor}" stroke-width="1.3"/>`).join('');
    x += larguras[i] + 0.32;
    return s;
  }).join('');
}

function anel({ anel: a }) {
  const d = a.adesivos;
  const AZUL = ['#23218c', '#0a78c6'], RUBRO = ['#96222f', '#dc3426'], SOL = ['#f0913c', '#f2d51c'];
  const defs = d.azul.map((q, i) => degrade(`a${i}`, q, a.centro, AZUL)).join('') + degrade('r', d.vermelho[0], a.centro, RUBRO)
    + d.amarelo.map((q, i) => degrade(`s${i}`, q, a.centro, SOL)).join('');
  const pintar = (q, id) => poli(q, `url(#${id})`, `stroke="url(#${id})" stroke-width="5" stroke-linejoin="round"`);
  const corpo = d.azul.map((q, i) => pintar(q, `a${i}`) + poli(d.marca_azul[i], '#f3f0e4') + linha('DRACIEL', d.letreiro_azul[i], 5.6, '#eeeadd')).join('')
    + pintar(d.vermelho[0], 'r') + poli(d.marca_vermelha[0], '#f3f0e4')
    + d.preto.map((q) => poli(q, '#1f1c18', 'stroke="#1f1c18" stroke-width="5"')).join('') + d.amarelo.map((q, i) => poli(q, `url(#s${i})`)).join('');
  return svg(a.centro, a.uv_meio, 2048, '#26883b', `<defs>${defs}</defs>${duas(corpo, a.centro)}`);
}

// Square letters of the base sticker, with the small "er".
const QUADRADAS = {
  M: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0.5, 0], [0.5, 1]]], A: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, 0.6], [1, 0.6]]],
  e: [[[0, 0.68], [0.9, 0.68], [0.9, 0.36], [0, 0.36], [0, 1], [0.9, 1]]], r: [[[0, 1], [0, 0.36], [0.8, 0.36]]],
};

function base({ base: b }) {
  const [r0, r1] = b.adesivo_anel;
  const pontos = (r, a0, a1) => Array.from({ length: 45 }, (_, i) => {
    const a = (a0 + (a1-a0)*i/44)*Math.PI/180;
    return [r*Math.cos(a),-r*Math.sin(a)];
  });
  const corpo = b.arcos.map(([a0,a1]) => poli([...pontos(r1,a0,a1),...pontos(r0,a1,a0)],'#171b1b')
    + arco([...'FC METAL BALL Ver.'].map((c) => QUADRADAS[c] ?? letras(c)[0]),{ centro:[0,0], raio:9.3, angulo:(a0+a1)/2, abertura:101, altura:0.95, traco:0.16, cor:'#eeeedd', italico:0 })).join('');
  return svg([0,0],13,1024,'#26883b',corpo);
}

const SHI = [[[0.1,0.1],[0.35,0.22]],[[0.05,0.4],[0.3,0.52]],[[0.15,1],[0.65,0.82],[0.95,0.25]]];
const E = [[[0.05,0.15],[0.95,0.15]],[[0.5,0.15],[0.5,0.9]],[[0,0.9],[1,0.9]]];
const RU = [[[0.3,0.05],[0.3,0.7],[0.05,1]],[[0.55,0],[0.55,0.95],[0.95,0.6]]];

export default {
  fera: 'draciel',
  ajuste: (texto) => ['aura','glow','particles','ground','shield-back','shield-front'].reduce((s,id) => s.replace(`<g id="${id}"`,`<g id="${id}" display="none"`),texto),
  adesivos: (ficha, arte) => ({
    anel: anel(ficha), base: base(ficha),
    faixa: svg([0,0],100,512,'#1b201c','<path d="M-48 -88H100V88H-48Z" fill="#f0dc1e"/>'),
    chip: adesivoChip(arte,{ aro:'#2d2992', kana:[KANA[0],KANA[1],SHI,E,RU] }),
  }),
};
