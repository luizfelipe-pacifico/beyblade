// Stickers of the 3D Dranzer V2, with our own lettering, phoenix mark and drawing (D-088).
import { LETRAS, poli, rad, radial, sangria, svg } from './adesivos-bey.js';

const L = {
  ...LETRAS,
  D: [[[0, 0], [0.8, 0], [1, 0.22], [1, 0.78], [0.8, 1], [0, 1], [0, 0]]], R: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0.1, 0.55]], [[0.6, 0.55], [1, 1]]],
  A: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, 0.6], [1, 0.6]]], N: [[[0, 1], [0, 0], [1, 0], [1, 1]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.9, 0.5]]], V: [[[0, 0], [0.12, 1], [0.35, 1], [1, 0]]], 2: [[[0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1, 1]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]], U: [[[0, 0], [0, 1], [1, 1], [1, 0]]], P: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0.1, 0.55]]],
  O: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], C: [[[1, 0], [0, 0], [0, 1], [1, 1]]], I: [[[0.5, 0], [0.5, 1]]], ' ': [],
};
// Text bent over an arc, top outward and read clockwise, with narrow I and space; `maior` enlarges the V2.
const LARGURA = { I: 0.15, ' ': 0.5 };
function arco(texto, { centro: [cx, cy], raio, angulo, abertura, altura, traco, cor, italico = 0.25, folga = 0.48, maior = 1 }) {
  const escala = (i) => (i >= texto.length - 2 && texto.endsWith('V2') ? maior : 1);
  const larguras = [...texto].map((c, i) => (LARGURA[c] ?? 1) * escala(i));
  const passo = abertura / (larguras.reduce((a, b) => a + b, 0) + folga * (texto.length - 1));
  let x = 0;
  return [...texto].map((c, i) => {
    const k = escala(i);
    const linhas = L[c].map((t) => {
      const fino = t.slice(1).reduce((a, q, j) => [...a, ...[0.25, 0.5, 0.75, 1].map((u) => [t[j][0] + (q[0] - t[j][0]) * u, t[j][1] + (q[1] - t[j][1]) * u])], [t[0]]);
      const pontos = fino.map(([u, v]) => {
        const a = rad(angulo + abertura / 2 - (x + (c === 'I' ? 0.07 : u * larguras[i]) + italico * (0.5 - v)) * passo), r = raio + altura * ((1 - v) * k - 0.5);
        return `${(cx + Math.cos(a) * r).toFixed(3)},${(cy - Math.sin(a) * r).toFixed(3)}`;
      });
      return `<polyline points="${pontos.join(' ')}" fill="none" stroke="${cor}" stroke-width="${traco * k}" stroke-linejoin="round" stroke-linecap="square"/>`;
    });
    x += larguras[i] + folga;
    return linhas.join('');
  }).join('');
}
const AZUL = '#1a45ab';
const FOGO = [[0, '#dd2a1b'], [0.4, '#e2341c'], [0.7, '#e4591d'], [0.9, '#e5781f'], [1, '#e6821f']];
const paradas = (l) => l.map(([p, c]) => `<stop offset="${p}" stop-color="${c}"/>`).join('');
// The sheet holds the upper left quarter; the drawing is mirrored, the lettering always reads clockwise.
function anel({ anel: a }) {
  const [cx, cy] = a.centro;
  const quarto = poli(a.sticker, 'url(#f)', sangria('url(#f)').replace('5', '14')) + poli(a.fenix, '#f4efe2') + poli(a.letra_v, '#f4efe2');
  const v = poli(a.vs, 'url(#v)', sangria('url(#v)').replace('5', '14'));
  const espelhos = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => `<g transform="translate(${cx} ${cy}) scale(${x} ${y}) translate(${-cx} ${-cy})">${quarto}${v}</g>`).join('');
  const { angulo, ...l } = a.letreiro;
  const nomes = [angulo, 180 - angulo, 180 + angulo, -angulo].map((g) => arco('DRANZER V2', { ...l, centro: a.centro, angulo: g, traco: 4.8, cor: '#f6f1e6', maior: 1.25 })).join('');
  const defs = `<radialGradient id="f" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="1150"><stop offset="0.6" stop-color="#dd2a1b"/><stop offset="0.71" stop-color="#e3401c"/><stop offset="0.81" stop-color="#df701c"/><stop offset="0.93" stop-color="#e0901f"/></radialGradient>`
    + radial('v', a.centro, 740, 1010, ['#84b612', '#0a8f30']);
  return svg(a.centro, a.uv_meio, 2048, AZUL, `<defs>${defs}</defs>${espelhos}${nomes}`);
}

// In millimeters, as seen from below.
function base({ base: b }) {
  const [r0, r1] = b.adesivo;
  const nomes = [45, 135, 225, 315].map((g) => arco('DRANZER V2', { ...b.letreiro, centro: [0, 0], angulo: g, traco: 0.17, cor: '#f6f1e6', maior: 1.25 })).join('');
  return svg([0, 0], 16, 2048, '#e0861f', `<defs><radialGradient id="f" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r1}">${paradas(FOGO.map(([p, c]) => [(r0 + (r1 - r0) * p) / r1, c]))}</radialGradient></defs><circle r="15.5" fill="url(#f)"/>${nomes}`);
}

function suporte({ anel: a, suporte: s }) {
  const nomes = [0, 90, 180, 270].map((g) => arco('SUPPORT PARTS CROSS SURVIVER', { ...s.letreiro, centro: [0, 0], angulo: g, traco: 0.12, cor: '#eef1f6' })).join('');
  // Same phoenix as on the ring, its tail running along the pad.
  const fenix = [0, 90, 180, 270].map((g) => `<g transform="rotate(${g}) translate(-14.2 -14.2) rotate(14) scale(0.0098) translate(-500 -655)">${poli(a.fenix, '#eef1f6')}</g>`).join('');
  return svg([0, 0], 23, 2048, '#1b69cc', nomes + fenix);
}

function nucleo() {
  const M = 'M0 60V0H20L28 34L36 0H56V60H43V18L33 60H23L13 18V60Z';
  const miudo = [...'METAL WEIGHT'].map((c, i) => ({ M: 'M0 9V0L4 5L8 0V9', E: 'M7 0H0V9H7M0 4.5H6', T: 'M0 0H8M4 0V9', A: 'M0 9L4 0L8 9M2 6H6', L: 'M0 0V9H7', W: 'M0 0L2 9L4 3L6 9L8 0', I: 'M4 0V9', G: 'M8 1H0V9H8V5H4', H: 'M0 0V9M8 0V9M0 4.5H8', ' ': '' })[c] ?? '').map((d, i) => `<path transform="translate(${-62 + i * 10.4} 34)" d="${d}" fill="none" stroke="#3a2a86" stroke-width="2.6"/>`).join('');
  return svg([0, 0], 128, 512, '#1a5cc4', `<circle r="103" fill="#f6f4f4"/><g fill="#e6332c"><path transform="translate(-74 -34) scale(1.3 1)" d="${M}"/><path transform="translate(74 26) scale(-1.3 -1)" d="${M}"/></g>${miudo}`);
}

// Lime rim, black saw-cut line and flat yellow behind the bird, as on the toy.
function chip(arte) {
  const corte = Array.from({ length: 144 }, (_, i) => { const g = i * 2.5, t = (g + 20) % 90; return [Math.cos(rad(g)) * (t < 38 ? 101 : 108), Math.sin(rad(g)) * (t < 38 ? 101 : 108)]; });
  return svg([0, 0], 128, 1024, '#86b021', `${poli(corte, '#f1d40c', 'stroke="#14180f" stroke-width="4.5"')}<image href="data:image/png;base64,${arte.toString('base64')}" x="-101" y="-101" width="202" height="202"/>`);
}

export default {
  fera: 'dranzer',
  // The fire around it stays out: on the sticker the bird sits on flat yellow.
  ajuste: (texto) => ['aura', 'fire-back', 'particles', 'glow'].reduce((s, id) => s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`), texto),
  adesivos: (ficha, arte) => ({ anel: anel(ficha), base: base(ficha), suporte: suporte(ficha), nucleo: nucleo(), chip: chip(arte) }),
};
