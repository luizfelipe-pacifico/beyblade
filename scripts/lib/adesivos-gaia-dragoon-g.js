// Dragon Saucer, with our lightning and dragon on the swept-back wings.
import { arco, duas, KANA, LETRAS, poli, rad, radial, sangria, svg } from './adesivos-bey.js';

const GLIFOS = { ...LETRAS, I: [[[0.5, 0], [0.5, 1]]], ' ': [] };
// Red band: tall narrow letters, with the G closed like a 6 and a rounded N.
const ALTAS = {
  ...GLIFOS,
  G: [[[1, 0.02], [0.1, 0.02], [0.1, 1], [0.95, 1], [0.95, 0.5], [0.1, 0.5]]],
  A: [[[0.08, 1], [0.08, 0], [0.92, 0], [0.92, 1]], [[0.08, 0.6], [0.92, 0.6]]],
  R: [[[0.08, 1], [0.08, 0], [0.92, 0], [0.92, 0.5], [0.08, 0.5]], [[0.5, 0.5], [0.95, 1]]],
  N: [[[0.08, 1], [0.08, 0], [0.92, 0], [0.92, 1]]],
  O: [[[0.08, 0], [0.92, 0], [0.92, 1], [0.08, 1], [0.08, 0]]],
};
const LARGURA = { I: 0.3, ' ': 0.45, '-': 0.6 };
const ROXO = '#36145e';
const PRETO = '#1d1420';
const OURO = ['#e6da1e', '#dfa916'];

// Text over an arc with each letter in its own width, read clockwise.
function texto(frase, alfabeto, { centro: [cx, cy], raio, angulo, altura, abertura, traco, italico = 0, folga = 0.3, cor }) {
  const larguras = [...frase].map((c) => LARGURA[c] ?? 1);
  const passo = abertura / (larguras.reduce((a, b) => a + b) + folga * (frase.length - 1));
  let x = 0;
  return [...frase].map((c, i) => {
    const linhas = alfabeto[c].map((l) => {
      const fino = l.slice(1).reduce((s, q, j) => [...s, ...[0.25, 0.5, 0.75, 1].map((t) => [0, 1].map((e) => l[j][e] + (q[e] - l[j][e]) * t))], [l[0]]);
      const pts = fino.map(([u, v]) => {
        const a = rad(angulo + abertura / 2 - (x + (c === 'I' ? 0.5 : u) * larguras[i] + italico * (0.5 - v)) * passo);
        const r = raio + altura * (0.5 - v);
        return `${(cx + Math.cos(a) * r).toFixed(3)},${(cy - Math.sin(a) * r).toFixed(3)}`;
      });
      return `<polyline points="${pts.join(' ')}" fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linejoin="miter"/>`;
    });
    x += larguras[i] + folga;
    return linhas.join('');
  }).join('');
}

function adesivoAnel({ anel: { centro, adesivos, letreiros } }) {
  const defs = `<defs>${radial('r', centro, 147, 254, ['#e8260f', '#d71c0c'])}${radial('o', centro, 176, 212, OURO)}</defs>`;
  const cores = { verde: '#7fba1e', amarelo: 'url(#o)', vermelho: 'url(#r)' };
  // Yellow and green have a dark line at the cut; the red runs to the edge.
  const borda = (cor) => (cor === 'vermelho' ? sangria(cores[cor]) : `stroke="${PRETO}" stroke-width="2.4"`);
  const fundo = Object.entries(adesivos).map(([cor, ls]) => ls.map((q) => poli(q, cores[cor], borda(cor))).join('')).join('');
  const branco = '#efeee0';
  const relampago = `<path transform="translate(80 170) scale(${1 / 7})" fill="${branco}" d="M240 590Q400 380 535 260L850 205Q910 185 945 158Q850 330 815 528L760 375L520 360Q400 420 240 590Z"/>`;
  const dragao = `<g transform="translate(250 15) scale(${1 / 9})" fill="${branco}">
    <path d="M125 210Q300 185 480 190Q640 205 782 245L722 290L858 442L815 432L900 525L1022 608L1012 640L965 622L945 650L928 618L885 628L845 608L905 645L872 675Q825 660 828 695Q845 720 880 700L905 745L915 775L935 770L1022 893L908 895Q800 730 690 640L722 625L690 565L742 590Q730 540 625 465L745 525L762 503Q700 440 565 390L655 395Q600 300 550 290Q350 225 125 210Z"/>
    <path d="M530 937Q650 860 750 790L680 665Q800 760 885 888Q700 890 530 937Z"/>
    <path fill="none" stroke="#c0301c" stroke-width="11" d="M600 412Q735 455 795 502L840 512L872 552"/><path fill="#c0301c" d="M842 528L898 556L868 562Z"/></g>`;
  const nomes = texto('GAIA DRAGOON-G', ALTAS, { centro, ...letreiros[0] }) + texto('GAIA DRAGOON-G', GLIFOS, { centro, ...letreiros[1] });
  return svg(centro, 264, 2048, ROXO, defs + duas(fundo + relampago + dragao + nomes, centro));
}

// Four yellow bands, orange towards the hub, with a dark line all round.
function adesivoSubanel({ subanel: { faixa: [r0, r1], raio, inicio } }) {
  const setor = (a0, a1) => {
    const p = (r, a) => `${(Math.cos(rad(a)) * r).toFixed(2)} ${(-Math.sin(rad(a)) * r).toFixed(2)}`;
    return `<path fill="url(#o)" d="M${p(r1 - 0.9, a0)}A${r1 - 0.9} ${r1 - 0.9} 0 0 0 ${p(r1 - 0.9, a1)}L${p(r0 + 0.8, a1)}A${r0 + 0.8} ${r0 + 0.8} 0 0 1 ${p(r0 + 0.8, a0)}Z"/>`;
  };
  return svg([0, 0], raio, 1024, PRETO, `<defs>${radial('o', [0, 0], r0, r1 - 3, OURO)}</defs>` + [0, 1, 2, 3].map((i) => setor(inicio + i * 90 + 2.3, inicio + i * 90 + 87.7)).join(''));
}

// Two curved labels under the hub. The four release tabs use the middle of the same texture.
function adesivoBase({ base: b }) {
  const letras = {
    ...GLIFOS,
    F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.8, 0.5]]],
    C: [[[1, 0], [0, 0], [0, 1], [1, 1]]],
    B: [[[0, 0], [0.94, 0], [0.94, 0.5], [1, 0.5], [1, 1], [0, 1], [0, 0]], [[0, 0.5], [1, 0.5]]],
    S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]],
  };
  const nome = [98, 278].map((angulo) => texto('GAIA DRAGOON', { ...letras, D: [[[0, 0], [0.8, 0], [1, 0.25], [1, 0.75], [0.8, 1], [0, 1], [0, 0]]], A: [[[0, 1], [0.45, 0], [0.7, 0], [1, 1]], [[0.2, 0.68], [0.9, 0.68]]] }, {
    centro: [0, 0], ...b.letreiro, angulo, traco: 0.22, italico: 0.1, cor: '#fff9e7',
  })).join('');
  const marca = [...'FC BASE'].map((c) => letras[c]).map((letra, i) => letra.map((l) => {
    const pts = l.map(([x, y]) => [(i - 3.43) * 0.694 + x * 0.49, 0.7 + y * 0.52].join(',')).join(' ');
    return `<polyline points="${pts}" stroke-width="0.17" stroke="#fff9e7" fill="none"/>`;
  }).join('')).join('');
  return svg([0, 0], 12, 1024, '#e4210c', nome + `<g transform="rotate(90)"><path fill="#fff9e7" d="M-1.55 0.29L0 -1.23L1.55 0.29Z"/>${marca}</g>`);
}

// ガイアドラグーン
const GA = [[[0.08, 0.3], [0.83, 0.3], [0.78, 0.95], [0.6, 0.92]], [[0.45, 0], [0.39, 0.65], [0.1, 1]], [[0.75, 0], [0.82, 0.16]], [[0.95, 0], [1, 0.16]]];
const I = [[[0.9, 0], [0.45, 0.48], [0.04, 0.68]], [[0.56, 0.4], [0.56, 1]]];
const A = [[[0, 0.1], [0.92, 0.1], [0.72, 0.48]], [[0.48, 0.3], [0.42, 0.76], [0.13, 1]]];
function chip(arte) {
  const nome = arco([GA, I, A, ...KANA], { centro: [0, 0], raio: 114, angulo: 270, abertura: -58, altura: -11.5, traco: 2.5, cor: '#1c1b12', italico: 0 });
  // Yellow field: four pairs of notches on the diagonals.
  const campo = Array.from({ length: 180 }, (_, i) => i * 2).map((g) => {
    const longe = Math.min(...[44, 137, 217, 316].map((d) => Math.abs(g - d)));
    const r = longe < 7 ? 88 : longe < 16 ? 94 : 100;
    return [Math.cos(rad(g)) * r, -Math.sin(rad(g)) * r];
  });
  return svg([0, 0], 128, 1024, '#7dba22', `${poli(campo, '#ead61a', 'stroke="#12170f" stroke-width="4"')}<image href="data:image/png;base64,${arte.toString('base64')}" x="-100" y="-106" width="200" height="200"/>${nome}`);
}

// The toy's dragon is pale, between cream and grey green, with lilac wings.
const TROCA = {
  '#d99a1e': '#d3d3ae', '#ffd23f': '#ece9cb', '#ffd24a': '#ece9cb', '#a8700e': '#8fa99b', '#24479c': '#5b8f98', '#3d74e0': '#93c0c1',
  '#8c3f9c': '#9c84ae', '#c46fd0': '#b9a5c6', '#6a2a78': '#75618a', '#ff8fc0': '#c9b8d2', '#d45a93': '#9c84ae', '#183070': '#40666f',
};
export default {
  fera: 'gaia-dragoon',
  ajuste: (texto) => ['aura', 'halo', 'dust', 'rocks'].reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto.replaceAll(/#[0-9a-f]{6}/g, (c) => TROCA[c] ?? c)),
  adesivos: (ficha, arte) => ({
    anel: adesivoAnel(ficha), subanel: adesivoSubanel(ficha),
    chip: chip(arte), base: adesivoBase(ficha),
  }),
};
