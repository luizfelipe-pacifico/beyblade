// Stickers of the 3D beys, drawn from the traced sheet (scripts/blender/beys/<slug>.json) with our own
// lettering and dragon: no third-party image becomes a texture (D-088).
const VERDE = ['#5cb531', '#127a34'];
const VERMELHO = ['#e8231f', '#b3131b'];
const AMARELO = '#f6e21a';
export const rad = (g) => (g * Math.PI) / 180;
const pts = (l) => l.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
export const poli = (l, fill, extra = '') => `<polygon points="${pts(l)}" fill="${fill}" ${extra}/>`;

// Wide technical letters as strokes in a 1 × 1 box, y down.
export const LETRAS = {
  D: [[[0, 0], [0.8, 0], [1, 0.25], [1, 0.75], [0.8, 1], [0, 1], [0, 0.3]]],
  R: [[[0, 1], [0, 0.32]], [[0, 0], [1, 0], [1, 0.55], [0.25, 0.55]], [[0.55, 0.55], [1, 1]]],
  A: [[[0, 1], [0.55, 0], [1, 0], [1, 1]], [[0.35, 0.66], [1, 0.66]]],
  G: [[[1, 0], [0.15, 0], [0, 0.2], [0, 1], [1, 1], [1, 0.5], [0.5, 0.5]]],
  O: [[[0.1, 0], [1, 0], [1, 0.9], [0.9, 1], [0, 1], [0, 0.1], [0.1, 0]]],
  N: [[[0, 1], [0, 0], [1, 1], [1, 0]]],
  Z: [[[0, 0], [1, 0], [0, 1], [1, 1]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.85, 0.5]]],
  '-': [[[0.1, 0.5], [0.9, 0.5]]],
};
// ドラグーン, katakana in strokes.
export const KANA = [
  [[[0.3, 0], [0.3, 1]], [[0.3, 0.35], [0.8, 0.6]], [[0.65, 0.05], [0.72, 0.22]], [[0.85, 0], [0.92, 0.17]]],
  [[[0.15, 0.08], [0.85, 0.08]], [[0.05, 0.38], [0.95, 0.38], [0.8, 0.75], [0.35, 1]]],
  [[[0.35, 0], [0.05, 0.45]], [[0.3, 0.2], [0.8, 0.2], [0.65, 0.7], [0.2, 1]], [[0.8, 0], [0.86, 0.12]], [[0.95, 0], [1, 0.1]]],
  [[[0.05, 0.5], [0.95, 0.5]]],
  [[[0.08, 0.1], [0.35, 0.28]], [[0.05, 0.98], [0.55, 0.85], [0.95, 0.3]]],
];

// Text bent over an arc, top outward and read clockwise. The last letter may be larger.
export function arco(glifos, { centro: [cx, cy], raio, angulo, abertura, altura, traco, ultima = 1, cor = '#fff', italico = 0.22, folga = 0.32 }) {
  const larguras = glifos.map((_, i) => (i === glifos.length - 1 ? ultima : 1));
  const total = larguras.reduce((a, b) => a + b, 0) + folga * (glifos.length - 1);
  const passo = abertura / total;
  let x = 0;
  const saida = [];
  glifos.forEach((tracos, i) => {
    const k = larguras[i];
    for (const t of tracos) {
      const fino = t.slice(1).reduce((a, q, j) => [...a, ...[0.25, 0.5, 0.75, 1].map((u) => [t[j][0] + (q[0] - t[j][0]) * u, t[j][1] + (q[1] - t[j][1]) * u])], [t[0]]);
      const l = fino.map(([u, v]) => {
        const a = rad(angulo + abertura / 2 - (x + u * k + italico * (0.5 - v)) * passo);
        const r = raio - altura / 2 + altura * (1 - v) * k;
        return [cx + Math.cos(a) * r, cy - Math.sin(a) * r];
      });
      saida.push(`<polyline points="${pts(l)}" fill="none" stroke="${cor}" stroke-width="${(traco * (k > 1 ? 1.2 : 1)).toFixed(2)}" stroke-linejoin="miter"/>`);
    }
    x += k + folga;
  });
  return saida.join('');
}
const DRAGOON = [...'DRAGOONG'].map((c) => LETRAS[c]);

// Dragon head torn by the wind (attack ring) and the flying mark (base), in a unit circle.
const CABECA = [
  [[-1, 0.42], [-0.55, 0.02], [-0.1, -0.12], [-0.5, -0.18], [-0.95, 0.02], [-0.45, -0.42], [0.05, -0.42], [-0.3, -0.58], [-0.6, -0.55], [-0.1, -0.85], [0.35, -0.68], [0.15, -0.95], [0.7, -0.55], [0.72, -0.25], [1, 0.05], [0.78, 0.08], [0.6, -0.02], [0.68, 0.2], [0.5, 0.14], [0.56, 0.42], [0.36, 0.3], [0.38, 0.7], [0.14, 0.95], [-0.1, 0.5], [-0.4, 0.42], [-0.12, 0.3], [-0.3, 0.16], [-0.6, 0.25]],
  [[0.0, -0.05], [0.18, -0.2], [0.42, -0.16], [0.36, 0.04], [0.12, 0.1]],
];
const VOO = [[[-1, 0.42], [-0.62, 0.02], [-0.22, -0.16], [-0.3, -0.36], [-0.12, -0.26], [-0.02, -0.5], [0.08, -0.24], [0.26, -0.34], [0.2, -0.12], [0.6, 0], [1, 0.42], [0.5, 0.16], [0.16, 0.1], [0.24, 0.24], [0.62, 0.6], [0.1, 0.32], [-0.02, 0.18], [-0.14, 0.3], [-0.14, 0.06], [-0.5, 0.14]]];
export function marca(forma, [cx, cy], raio, giro) {
  const c = Math.cos(rad(giro)), s = Math.sin(rad(giro));
  const d = forma.map((l) => `M${pts(l.map(([x, y]) => [cx + (x * c + y * s) * raio, cy + (-x * s + y * c) * raio])).replaceAll(' ', 'L')}Z`).join('');
  return `<path d="${d}" fill="#fff" fill-rule="evenodd"/>`;
}

export const radial = (id, [cx, cy], r0, r1, [fora, dentro]) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r1}"><stop offset="${r0 / r1}" stop-color="${dentro}"/><stop offset="1" stop-color="${fora}"/></radialGradient>`;
// Everything appears twice, half a turn apart.
export const duas = (corpo, [cx, cy]) => `${corpo}<g transform="rotate(180 ${cx} ${cy})">${corpo}</g>`;
export const svg = ([cx, cy], meio, lado, fundo, corpo) => `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="${cx - meio} ${cy - meio} ${2 * meio} ${2 * meio}"><rect x="${cx - meio}" y="${cy - meio}" width="${2 * meio}" height="${2 * meio}" fill="${fundo}"/>${corpo}</svg>`;
// A wider stroke of the same colour: the die cut never shows a gap at the edge.
export const sangria = (fill) => `stroke="${fill}" stroke-width="5" stroke-linejoin="round"`;

export function adesivoAnel({ anel: { centro, adesivos, letreiros, dragoes } }) {
  const defs = `<defs>${radial('v', centro, 200, 350, VERDE)}${radial('r', centro, 200, 330, VERMELHO)}</defs>`;
  const cores = { verde: 'url(#v)', vermelho: 'url(#r)', amarelo: AMARELO };
  const corpo = Object.entries(adesivos).map(([cor, l]) => l.map((p) => poli(p, cores[cor], sangria(cores[cor]))).join('')).join('')
    + letreiros.map((l) => arco(DRAGOON, { centro, ...l, traco: 2.7, ultima: 1.4 })).join('')
    + dragoes.map((d) => marca(CABECA, d.em, d.raio, d.giro)).join('');
  return svg(centro, 370, 2048, '#f4f2ec', defs + duas(corpo, centro));
}

export function adesivoBase({ base: b }) {
  const c = [0, 0];
  const [r0, r1, r2] = b.adesivo_anel;
  const arcoDe = (r, a0, a1) => Array.from({ length: 25 }, (_, i) => rad(a0 + ((a1 - a0) * i) / 24)).map((a) => [Math.cos(a) * r, -Math.sin(a) * r]);
  const quarto = [...arcoDe(r1, 168, 103), [-26, -r2], [-24, -r0 + 2], ...arcoDe(r0, 100, 174), [-r2, -10]];
  const um = poli(quarto, 'url(#v)', sangria('url(#v)')) + arco(DRAGOON, { centro: c, ...b.letreiro, traco: 3.2, ultima: 1.4 })
    + poli(b.adesivo_lamina, 'url(#w)', sangria('url(#w)')) + marca(VOO, [-207, -200], 42, 62);
  const defs = `<defs>${radial('v', c, r0, r2, VERDE)}${radial('w', c, 215, 310, VERDE)}</defs>`;
  return svg(c, 350, 2048, '#f4f2ec', defs + [0, 90, 180, 270].map((g) => `<g transform="rotate(${g})">${um}</g>`).join(''));
}

// `dragao`: the project's own drawing (pesquisa-bakuten/feras-bit/dragoon/idle.svg), in the toy's colours.
export function adesivoChip(dragao, { aro = '#17883a', kana = KANA, meio = 2.5 } = {}) {
  const zigue = Array.from({ length: 96 }, (_, i) => [i, i % 24 < 3 || (i % 24 > 11 && i % 24 < 14) ? 86 : 97]).map(([i, r]) => [Math.cos((i * Math.PI) / 48) * r, Math.sin((i * Math.PI) / 48) * r]);
  const corpo = `<circle r="130" fill="${aro}"/>${poli(zigue, '#f7d90f', 'stroke="#12170f" stroke-width="5"')}`
    + `<image href="data:image/png;base64,${dragao.toString('base64')}" x="-98" y="-106" width="196" height="196"/>`
    // Read from below the chip, so the arc runs the other way: the letters are turned half a turn.
    + `<g transform="translate(0 111)">${kana.map((g, i) => g.map((t) => `<polyline points="${pts(t.map(([x, y]) => [(i - meio) * 15 + x * 12, (y - 0.5) * 13 - Math.abs(i - meio + 0.5) ** 2 * 1.6]))}" fill="none" stroke="#fff" stroke-width="2.6"/>`).join('')).join('')}</g>`;
  return svg([0, 0], 128, 1024, aro, corpo);
}

export function adesivoMotor() {
  const seta = (g) => `<g transform="rotate(${g})"><path d="M-88 -30A93 93 0 0 0 -55 75" fill="none" stroke="#f3efe6" stroke-width="12"/><path d="M-62 60L-35 88L-72 90Z" fill="#f3efe6"/></g>`;
  const bloco = (x, d) => `<path transform="translate(${x} -78) skewX(-8)" d="${d}" fill="#f3efe6" stroke="#5a0a0d" stroke-width="3"/>`;
  const texto = (s, y, k) => `<g transform="translate(${(-s.length * k * 1.25) / 2} ${y})">${[...s].map((l, i) => (LETRAS[l] ?? EXTRA[l] ?? []).map((t) => `<polyline points="${pts(t.map(([a, b]) => [i * k * 1.25 + a * k, b * k * 1.15]))}" fill="none" stroke="#f3efe6" stroke-width="${k * 0.24}"/>`).join('')).join('')}</g>`;
  return svg([0, 0], 128, 512, '#d3191f', seta(0) + seta(180)
    + bloco(-62, 'M0 0H58V14H20V22H50V36H20V46H58V62H0Z') + bloco(4, 'M0 0H58V16H20V46H40V38H30V25H58V62H0Z')
    + texto('ENGINE GEAR', 2, 10.5) + texto('LEFT SPIN', 58, 10));
}
const EXTRA = {
  I: [[[0.5, 0], [0.5, 1]]], L: [[[0, 0], [0, 1], [1, 1]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.8, 0.5]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]], P: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]]],
};

// Purple dragon with a teal belly, as on the toy; the wind and the glow stay out.
const TROCA = { '#2a6fd1': '#4b3192', '#1a449a': '#33206b', '#12306e': '#221548', '#a8c4e8': '#8d7cc0', '#43d3c8': '#5fbfae', '#2a98a0': '#3b8f86' };
export function dragaoDoChip(svgTexto) {
  let s = svgTexto.replaceAll(/#[0-9a-f]{6}/g, (c) => TROCA[c] ?? c);
  for (const id of ['aura', 'wind-back', 'wind-front', 'particles']) s = s.replace(`<g id="${id}"`, `<g id="${id}" display="none"`);
  return s;
}

// Each bey: { fera: sheet of the project's own drawing, ajuste: its colours on the toy, adesivos(ficha, art) }.
export default {
  fera: 'dragoon',
  ajuste: dragaoDoChip,
  adesivos: (ficha, arte) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), chip: adesivoChip(arte), motor: adesivoMotor() }),
};
