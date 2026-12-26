// Stickers of the 3D Dragoon Grip Attacker, after the photos, with our own lettering and dragon (D-088).
import { folha, forma, giros, linear } from './adesivos-mm.js';
import { chipArte } from './adesivos-sg.js';

const setor = ([r0, r1, a0, a1]) => {
  const p = (r, a) => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r];
  const volta = Array.from({ length: 21 }, (_, i) => a0 + ((a1 - a0) * i) / 20);
  return [...volta.map((a) => p(r1, a)), ...volta.reverse().map((a) => p(r0, a))];
};
function anel({ anel: a }) {
  const defs = linear('a', [-2.3, 15], [7.3, 14], [[0, '#1060b4'], [0.45, '#1597dc'], [0.62, '#7fb98a'], [0.75, '#f2e21c'], [1, '#f2e21c']]);
  return folha(22.5, '#e9e6e2', defs + giros(forma(setor(a.adesivo), 'url(#a)', 0.4) + forma(a.olho, '#1f9a48', 0.4), [0, 90, 180, 270].map((g) => g - a.eixo)));
}
// One wedge, in mm from r 14: blue inside, yellow over the edge, black frame.
function base({ base: { adesivo: [x0, x1, w0, w1] } }) {
  const f = 0.38, [a, b] = [x0 - 14, x1 - 14];
  return folha(6, '#111214', linear('b', [a, 0], [b + 1, 0], [[0, '#1c5fae'], [0.45, '#3d9fdc'], [0.75, '#9ccf9a'], [0.92, '#eedd22'], [1, '#eedd22']])
    + forma([[a + f, -w0 + f], [b, -w1 + f], [b + 2.9, -w1 + f], [b + 2.9, w1 - f], [b, w1 - f], [a + f, w0 - f]], 'url(#b)', 0));
}

export default {
  fera: 'dragoon',
  ajuste: (s) => s,
  adesivos: (ficha, arte) => ({ anel: anel(ficha), base: base(ficha), chip: chipArte(arte, { nome: 'DRAGOON', aro: '#e0201f', selo: '#f8e90f', em: [-7.6, -7.2, 14.8] }) }),
};
