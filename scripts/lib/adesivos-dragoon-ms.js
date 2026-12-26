// Stickers of the 3D Dragoon MS, after the photos, with our own lettering and marks (D-088).
import padrao from './adesivos-bey.js';
import { chipMarca, mover, nucleo, VENTO } from './adesivos-hms.js';
import { folha, forma, giros, letreiro, linear, palavra } from './adesivos-mm.js';

export const DRAGAO = [
  [[-3.8, -1.5], [-3.9, 0.2], [-3.1, 0.9], [-2.2, 2.5], [-0.6, 3.0], [1.2, 4.1], [0.1, 2.4], [-0.9, 1.7], [0.1, 1.9], [2.2, 3.5], [0.9, 1.5], [1.7, 1.9], [3.5, 0.4], [0.5, -2.1], [2.0, 0.2], [1.0, 0.7], [0.3, 0.0], [1.1, -0.1], [-2.3, -2.4], [-0.9, -0.3], [-1.4, 0.2], [-1.9, -0.9], [-2.6, -0.7], [-3.2, -0.5]],
];

// `cores`: outer, middle and inner tone of the blade, arc between the blades and the flying creature.
export function anelDragoon({ anel: a }, { lamina: [c0, c1, c2], arco, vento, fundo, letra = '#f1eff5' }) {
  const G = -67;
  const lamina = forma(a.azul, 'url(#l)', 0.4), ave = (em, k, g) => VENTO.map((q) => forma(mover(q, em, k, g), vento, 0)).join('');
  const texto = (em, w, h) => palavra('BEYBLADE METAL SYSTEM', { em, giro: G, largura: w, altura: h, traco: h * 0.2, cor: letra, folga: 0.3 });
  const grande = lamina + texto([4.35, 15.0], 10.6, 0.62) + palavra('DG', { em: [6.2, 17.0], giro: G, largura: 5.0, altura: 2.35, traco: 0.62, cor: letra, folga: 0.22 })
    + palavra('DDV', { em: [6.15, 13.4], giro: G, largura: 1.9, altura: 1.05, traco: 0.2, cor: letra }) + ave([8.9, 11.6], 2.2, G + 6);
  const simples = lamina + texto([8.85, 14.0], 10.4, 0.62) + ave([7.6, 11.9], 3.0, G + 4);
  const faixa = (q) => forma(q, arco, 0.3) + letreiro('METAL SYSTEM', { raio: 11.95, angulo: 2, abertura: 31, altura: 0.68, traco: 0.14, cor: letra });
  return folha(22, fundo, linear('l', [4.5, 20.5], [9.6, 7.4], [[0, c0], [0.35, c0], [0.62, c1], [1, c2]])
    + giros(grande, [0, 180]) + giros(simples, [90, 270]) + giros(faixa(a.vermelho), [0, 180]) + giros(faixa(a.vermelho_braco), [90, 270]));
}

export default {
  fera: 'dragoon',
  ajuste: padrao.ajuste,
  adesivos: (ficha) => ({
    anel: anelDragoon(ficha, { lamina: ['#2a2191', '#2559b4', '#4f8bd0'], arco: '#d01f24', vento: '#f0d21c', fundo: '#e9e7e4' }),
    chip: chipMarca(DRAGAO, 'DRAGOON', '#2b2596'),
    nucleo: nucleo('#2f2a8c', 'GRIP FLAT'),
  }),
};
