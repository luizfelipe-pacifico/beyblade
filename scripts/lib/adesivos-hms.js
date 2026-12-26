// What the stickers of the Heavy Metal System beys share: chip mark, "RC" of the core and the yellow bird (D-088).

import { folha, forma, palavra } from './adesivos-mm.js';

// Mark of the chip in a circle of radius 5 (mm, y up), one colour over another, with the name below.
export function chipMarca(partes, nome, fundo, cor = '#eceaf2', vazado = []) {
  const corpo = partes.map((l) => forma(l, cor, 0.05)).join('') + vazado.map((l) => forma(l, fundo, 0)).join('')
    + palavra(nome, { em: [0, -3.0], largura: nome.length * 0.6, altura: 0.62, traco: 0.16, cor })
    + palavra('METAL SYSTEM', { em: [0, -3.95], largura: 3, altura: 0.32, traco: 0.07, cor });
  return folha(5, fundo, corpo);
}
export const nucleo = (fundo, nome) => folha(5, fundo, palavra('RC', { em: [0, 1.4], largura: 4, altura: 2, traco: 0.6, cor: '#f2f0ea' })
  + palavra('RUNNING', { em: [0, -0.4], largura: 4, altura: 0.6, traco: 0.16, cor: '#f1c81c' }) + palavra('CORE', { em: [0, -1.3], largura: 2.4, altura: 0.6, traco: 0.16, cor: '#f1c81c' })
  + palavra(nome, { em: [0, -2.6], largura: Math.min(6.5, nome.length * 0.75), altura: 0.7, traco: 0.16, cor: '#f2f0ea' }));
export const mover = (l, [x, y], k, giro) => {
  const c = Math.cos((giro * Math.PI) / 180), s = Math.sin((giro * Math.PI) / 180);
  return l.map(([a, b]) => [x + (a * c - b * s) * k, y + (a * s + b * c) * k]);
};
// Yellow creature in the wind, 1 unit long, head to the right.
export const VENTO = [
  [[-1.35, -0.3], [-0.7, 0.12], [-0.15, 0.2], [0.1, 0.12], [0.3, 0.42], [0.34, 0.14], [0.7, 0.18], [0.5, 0], [0.95, -0.14], [1.3, -0.5], [0.72, -0.26], [0.3, -0.2], [0.05, -0.44], [0.02, -0.14], [-0.35, -0.02], [-0.75, -0.04]],
  [[-0.75, -0.42], [-0.3, -0.16], [0, -0.24], [-0.1, -0.42], [-0.35, -0.34]],
];
