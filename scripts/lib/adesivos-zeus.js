// Stickers of the 3D Zeus, with our own lettering, lion mark and winged bull (D-088).
import { LETRAS as BASE, poli, rad, sangria, svg, duas } from './adesivos-bey.js';

const AZUL = '#1a4ba8';
const VERDE = '#12874a';
const PRETO = '#1b1a20';
const BRANCO = '#f4f1e8';
const n1 = (v) => v.toFixed(2);
const linha = (l) => l.map((p) => p.map(n1).join(',')).join(' ');

// Wide technical letters, strokes in a 1 × 1 box, y down.
const LETRAS = {
  Z: [[[0.05, 0], [1, 0], [0, 1], [0.95, 1]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.95, 0.5]]],
  U: [[[0, 0], [0, 1], [1, 1], [1, 0]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]],
  B: [[[0, 0], [0.9, 0], [0.9, 0.5], [0, 0.5]], [[0.9, 0.5], [1, 0.5], [1, 1], [0, 1], [0, 0]]],
  Y: [[[0, 0], [0.5, 0.5], [1, 0]], [[0.5, 0.45], [0.5, 1]]],
  L: [[[0, 0], [0, 1], [0.82, 1]]],
  A: [[[-0.25, 1], [0.3, 0], [1, 0], [1, 1]], [[0.1, 0.68], [1, 0.68]]],
  D: [[[0, 0], [0.85, 0], [1, 0.2], [1, 1], [0, 1], [0, 0]]],
  C: [[[1, 0], [0, 0], [0, 1], [1, 1]]], T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
  O: BASE.O, G: BASE.G, R: BASE.R,
  M: [[[0, 1], [0, 0], [0.5, 0.6], [1, 0], [1, 1]]], I: [[[0.5, 0], [0.5, 1]]],
};
const fino = (t) => t.slice(1).reduce((a, q, j) => [...a, ...[0.25, 0.5, 0.75, 1].map((u) => [t[j][0] + (q[0] - t[j][0]) * u, t[j][1] + (q[1] - t[j][1]) * u])], [t[0]]);
const tracos = (letra, ponto, traco, cor) => (LETRAS[letra] ?? []).map((t) => `<polyline points="${linha(fino(t).map(ponto))}" fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linejoin="miter" stroke-linecap="butt"/>`).join('');

// Text over an arc from the angle `inicio` to `fim`, tops outward, read clockwise.
function curvo(texto, { centro: [cx, cy], raio, inicio, fim, altura, traco, italico = 0.35, cor = BRANCO, folga = 0.22 }) {
  const passo = (inicio - fim) / (texto.length - folga);
  return [...texto].map((l, i) => tracos(l, ([u, v]) => {
    const r = raio + altura * (0.5 - v);
    const a = rad(inicio - (i + (u + italico * (0.5 - v)) * (1 - folga)) * passo);
    return [cx + Math.cos(a) * r, cy - Math.sin(a) * r];
  }, traco, cor)).join('');
}

// Lion head in profile, looking left, in a unit circle: mane of flames and a long pointed beard.
const LEAO = [
  [[-0.88, -0.2], [-0.72, -0.44], [-0.44, -0.56], [-0.5, -0.8], [-0.2, -0.7], [0.02, -0.98], [0.08, -0.74], [0.42, -0.94], [0.38, -0.7], [0.74, -0.7], [0.58, -0.48], [0.86, -0.32], [0.62, -0.22], [0.8, 0.04], [0.54, 0.0], [0.6, 0.3], [0.36, 0.22], [0.3, 0.5], [0.12, 0.98], [-0.02, 0.56], [-0.2, 0.36], [-0.44, 0.3], [-0.36, 0.14], [-0.68, 0.1], [-0.54, -0.04]],
  [[-0.52, -0.3], [-0.14, -0.42], [-0.26, -0.2]], [[-0.36, 0.04], [0.02, -0.04], [-0.06, 0.18]], [[0.2, -0.34], [0.56, -0.38], [0.24, -0.16]],
];
function leao([cx, cy], raio, giro = 0, espelho = 1) {
  const c = Math.cos(rad(giro)), s = Math.sin(rad(giro));
  const d = LEAO.map((l) => `M${linha(l.map(([x, y]) => [cx + (x * espelho * c + y * s) * raio, cy + (-x * espelho * s + y * c) * raio])).replaceAll(' ', 'L')}Z`).join('');
  return `<path d="${d}" fill="${BRANCO}" fill-rule="evenodd"/>`;
}

function adesivoAnel({ anel: { centro, adesivo_azul: [r0, r1], azul: [a0, a1], verde, marca: m } }) {
  const r = (r0 + r1) / 2;
  const p = (a) => [centro[0] + Math.cos(rad(a)) * r, centro[1] - Math.sin(rad(a)) * r].map(n1).join(' ');
  const t = { centro, raio: 250, cor: '#fff' };
  const corpo = `<path d="M${p(a1)}A${r} ${r} 0 0 1 ${p(a0)}" fill="none" stroke="${AZUL}" stroke-width="${r1 - r0 + 6}" stroke-linecap="round"/>`
    + curvo('BEYBLADE', { ...t, inicio: 126, fim: 85, altura: 11, traco: 3.1 }) + curvo('ZEUS', { ...t, inicio: 81, fim: 58, altura: 14.5, traco: 4 })
    + poli(verde, VERDE, sangria(VERDE)) + leao([m[0], m[1]], m[2], -90, -1);
  return svg(centro, 340, 2048, PRETO, duas(corpo, centro));
}

// Straight text between two points of the baseline middle, used by the name on the blade.
function reto(texto, { de, ate, altura, traco, cor = BRANCO }) {
  const [dx, dy] = [ate[0] - de[0], ate[1] - de[1]];
  const n = Math.hypot(dx, dy), u = [dx / n, dy / n], v = [-u[1], u[0]], passo = n / texto.length;
  return [...texto].map((l, i) => tracos(l, ([x, y]) => {
    const [a, b] = [(i + 0.14 + x * 0.66) * passo, (y - 0.5) * altura];
    return [de[0] + u[0] * a + v[0] * b, de[1] + u[1] * a + v[1] * b];
  }, traco, cor)).join('');
}

function adesivoSubanel({ subanel: { centro, adesivos: a, letreiro, marca: m, nome_lamina: nome } }) {
  // Red that burns into orange toward the claw, with the yellow embers of the print.
  const defs = `<defs><linearGradient id="v" gradientUnits="userSpaceOnUse" x1="430" y1="105" x2="622" y2="190"><stop offset="0" stop-color="#d8261f"/><stop offset="0.35" stop-color="#e34a1f"/><stop offset="1" stop-color="#f08a1c"/></linearGradient>`
    + `<linearGradient id="f" gradientUnits="userSpaceOnUse" x1="590" y1="240" x2="650" y2="372"><stop offset="0" stop-color="#ee8220"/><stop offset="0.6" stop-color="#e0431f"/><stop offset="1" stop-color="#d8261f"/></linearGradient>`
    + `<radialGradient id="b"><stop offset="0" stop-color="#ffd23c" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient></defs>`;
  const brasas = [[606, 172, 26, 20], [628, 190, 18, 9], [548, 192, 22, 9], [520, 104, 16, 10], [484, 160, 14, 12], [508, 124, 16, 10], [570, 140, 22, 12], [482, 143, 12, 8], [462, 132, 10, 6], [585, 185, 20, 9], [598, 262, 7, 16], [676, 340, 14, 5], [634, 330, 9, 7]]
    .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx * 1.5}" ry="${ry * 1.35}" fill="url(#b)" transform="rotate(35 ${x} ${y})"/>`).join('');
  const corpo = poli(a.vermelho, 'url(#v)', sangria('url(#v)')) + poli(a.faixa, 'url(#f)', sangria('url(#f)')) + poli(a.ponta, '#d8261f', sangria('#d8261f'))
    + brasas + poli(a.amarelo, '#e9e21c', sangria('#e9e21c'))
    + curvo('ZEUS', { centro, ...letreiro }) + leao([m[0], m[1]], m[2])
    + reto('BEYBLADE', { ...nome, traco: 3 });
  return svg(centro, 440, 2048, PRETO, defs + duas(corpo, centro));
}

// In millimeters, seen from below.
function adesivoBase({ base: b }) {
  const c = [0, 0];
  const [r0, r1] = b.adesivo_anel, r = (r0 + r1) / 2;
  const t = { centro: c, raio: r, cor: BRANCO };
  const um = (g) => curvo('BEYBLADE', { ...t, inicio: g + 48, fim: g, altura: 0.68, traco: 0.17 }) + curvo('ZEUS', { ...t, inicio: g - 6, fim: g - 40, altura: 0.9, traco: 0.23 });
  const corpo = `<circle r="${r}" fill="none" stroke="${AZUL}" stroke-width="${r1 - r0 + 0.4}"/>` + b.arcos.map(([a0, a1]) => um((a0 + a1) / 2)).join('')
    + b.nomes.map((g) => curvo('ZEUS', { centro: c, raio: 15.75, inicio: g + 10.8, fim: g - 10.8, altura: 0.95, traco: 0.3 })).join('');
  return svg(c, 17.5, 2048, PRETO, corpo);
}

// ゼウス, katakana in strokes.
const KANA = [
  [[[0.05, 0.42], [0.95, 0.28], [0.78, 0.58]], [[0.32, 0.05], [0.32, 0.85], [0.42, 0.95], [0.9, 0.95]], [[0.84, -0.06], [0.9, 0.08]], [[1, -0.1], [1.06, 0.04]]],
  [[[0.5, 0], [0.5, 0.22]], [[0.1, 0.55], [0.1, 0.24], [0.9, 0.24], [0.8, 0.65], [0.38, 1]]],
  [[[0.1, 0.08], [0.82, 0.08], [0.6, 0.5], [0.05, 1]], [[0.58, 0.55], [0.98, 1]]],
];
// Winged bull with a lion's mane and long blue horns, front view; units of the 256 box of the chip.
function fera() {
  const pena = (s) => {
    const m = (l) => l.map(([x, y]) => [x * s, y]);
    return poli(m([[14, -28], [30, -62], [44, -84], [60, -72], [74, -56], [88, -34], [92, -8], [95, 14], [90, 12], [92, 34], [85, 28], [86, 50], [78, 42], [77, 64], [69, 54], [64, 74], [58, 56], [52, 66], [48, 44], [40, 30], [34, 4], [20, -6]]), '#17121c')
      + [[[34, -52], [60, 40]], [[44, -62], [74, 34]], [[54, -62], [84, 14]]].map((l) => `<polyline points="${linha(m(l))}" fill="none" stroke="#3a3145" stroke-width="1.6"/>`).join('');
  };
  const perna = (l, casco) => poli(l, '#5b1a30', 'stroke="#1a0c14" stroke-width="1.6"') + poli(casco, '#17121c');
  const joia = (l) => poli(l, '#d9421f', 'stroke="#f2b32c" stroke-width="1.4"');
  return pena(-1) + pena(1)
    + poli([[-44, -4], [-22, -14], [8, -10], [30, 6], [34, 22], [12, 34], [-24, 30], [-44, 20]], '#5b1a30', 'stroke="#1a0c14" stroke-width="2"')
    + perna([[-44, 12], [-28, 20], [-34, 40], [-38, 60], [-48, 60], [-46, 36]], [[-50, 60], [-36, 60], [-35, 71], [-52, 71]])
    + perna([[-24, 24], [-12, 26], [-20, 42], [-24, 54], [-32, 52], [-28, 38]], [[-33, 53], [-22, 55], [-23, 63], [-35, 61]])
    + perna([[-4, 22], [16, 24], [10, 44], [9, 58], [-3, 58], [-4, 40]], [[-5, 58], [11, 58], [13, 68], [-7, 68]])
    + perna([[22, 14], [44, 24], [54, 30], [44, 46], [34, 56], [28, 50], [38, 36], [20, 30]], [[26, 50], [37, 57], [30, 65], [19, 60]])
    + joia([[-50, 50], [-36, 50], [-37, 57], [-49, 57]]) + joia([[-5, 46], [11, 46], [10, 53], [-4, 53]]) + joia([[33, 41], [45, 47], [38, 53], [30, 47]]) + joia([[-46, -2], [-32, -6], [-36, 16], [-44, 12]])
    + poli([[-30, -20], [-12, -40], [22, -40], [36, -18], [26, 12], [10, 28], [-8, 8], [-20, 0]], '#c9341f', 'stroke="#1a0c14" stroke-width="2"')
    + [[[-10, -14], [8, 0], [24, -14]], [[-6, -4], [9, 10], [22, -4]], [[2, 10], [10, 20], [18, 8]]].map((l) => `<polyline points="${linha(l)}" fill="none" stroke="#f2b32c" stroke-width="3"/>`).join('')
    // Arms, open claws and the two horns that hang from the shoulders.
    + '<path d="M-24 -24L-44 -26L-62 -40M32 -20L58 -16L76 -28" fill="none" stroke="#2b2436" stroke-width="8" stroke-linejoin="round"/>'
    + '<path d="M-62 -40l-6 -8M-62 -40l-10 -2M-62 -40l-7 5M76 -28l2 -10M76 -28l9 -6M76 -28l9 3" stroke="#8f88a6" stroke-width="3.4"/>'
    + '<path d="M-14 -16C-34 -12 -34 18 -18 20C-6 20 -4 4 -12 -4" fill="#3c4596" stroke="#141838" stroke-width="2"/><path d="M32 -14C54 -18 62 -2 56 16C66 18 72 14 74 10C72 24 54 30 46 22C50 6 44 -2 32 0Z" fill="#3c4596" stroke="#141838" stroke-width="2"/>'
    // White mane behind the gold mask.
    + poli([[-8, -40], [-20, -58], [-4, -54], [-2, -74], [10, -62], [22, -76], [26, -58], [42, -64], [36, -46], [44, -36], [28, -28], [2, -28]], '#f3efe6', 'stroke="#1a0c14" stroke-width="1.6"')
    + poli([[4, -54], [18, -48], [32, -54], [30, -34], [18, -24], [7, -34]], '#c9341f', 'stroke="#1a0c14" stroke-width="1.6"')
    + poli([[-4, -68], [8, -56], [18, -50], [28, -56], [40, -68], [32, -48], [18, -42], [5, -48]], '#f2c22e', 'stroke="#1a0c14" stroke-width="1.4"')
    + poli([[9, -42], [16, -39], [10, -38]], '#fff') + poli([[27, -42], [20, -39], [26, -38]], '#fff');
}
function chip() {
  // Yellow disc with four notches cut in steps.
  const volta = [];
  for (let i = 0; i < 180; i++) {
    const g = i * 2, q = ((g % 90) + 90) % 90;
    volta.push([(q > 38 && q < 58) ? 89 : 101, g]);
  }
  const zigue = volta.map(([r, g]) => [Math.cos(rad(g)) * r, Math.sin(rad(g)) * r]);
  const corpo = '<defs><linearGradient id="c" x1="0.1" y1="0.05" x2="0.6" y2="0.5"><stop offset="0" stop-color="#4fb4ea"/><stop offset="0.45" stop-color="#2e78cf"/><stop offset="1" stop-color="#1f54b8"/></linearGradient>'
    + '<radialGradient id="y" cx="0.52" cy="0.28" r="0.8"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.28" stop-color="#eee23a"/><stop offset="1" stop-color="#e8d81c"/></radialGradient></defs>'
    + `<circle r="130" fill="url(#c)"/>${poli(zigue, 'url(#y)', 'stroke="#0d1420" stroke-width="4"')}<g transform="translate(-3 2) scale(1.02)">${fera()}</g>`
    + `<g>${KANA.map((g, i) => g.map((t) => `<polyline points="${linha(t.map(([x, y]) => [(i - 1.5) * 17 + 1.5 + x * 14, 105 + y * 12]))}" fill="none" stroke="#fff" stroke-width="3"/>`).join('')).join('')}</g>`;
  return svg([0, 0], 128, 1024, AZUL, corpo);
}

// The lid of the gear shows two white arcs with the name between them; small, because
// the windows of the ring show only black plastic on the toy.
function adesivoMotor() {
  const arcos = [0, 180].map((g) => `<g transform="rotate(${g})"><path d="M-98 -34A104 104 0 0 1 86 -58" fill="none" stroke="${BRANCO}" stroke-width="11"/><path d="M70 -84L106 -44L66 -44Z" fill="${BRANCO}"/></g>`).join('');
  return svg([0, 0], 128, 512, PRETO, `<g transform="scale(0.62)">${arcos}${reto('CUSTOMIZE', { de: [-70, -18], ate: [74, -18], altura: 22, traco: 5 })}${reto('GEAR', { de: [-34, 18], ate: [36, 18], altura: 22, traco: 5 })}</g>`);
}

export default {
  fera: 'zeus',
  ajuste: (texto) => texto,
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), subanel: adesivoSubanel(ficha), base: adesivoBase(ficha), motor: adesivoMotor(), chip: chip() }),
};
