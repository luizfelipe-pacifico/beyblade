// Stickers of the 3D Draciel Metal Ball Defenser, after the photos, with our own lettering and turtle (D-088).
import { folha, forma, giros, linear, palavra } from './adesivos-mm.js';
import { chipArte } from './adesivos-sg.js';

function anel({ anel: a }) {
  const [u0, u1, v] = a.amarelo;
  const defs = linear('m', [14.5, 0], [19.9, 0], [[0, '#e9eef6'], [0.16, '#c5d6ea'], [0.24, '#2f7fc4'], [0.5, '#2a5fb2'], [0.62, '#3b2f8f'], [1, '#3a2478']]) + linear('y', [0, -v], [0, v], [[0, '#c79a1c'], [0.5, '#f1e05a'], [1, '#d8b32a']]);
  const letras = (cor, s) => palavra('M^X', { em: [17.1 + s, s], giro: 90, largura: 4.9, altura: 1.7, traco: 0.5, cor, folga: 0.25, italico: 0.2 });
  const aba = forma(a.max, 'url(#m)', 0.05) + letras('#1d2350', 0.14) + letras('#f6f6f8', 0) + forma([[17.5, -0.25], [17.95, 0], [17.5, 0.25]], '#e0641f', 0.1);
  const janela = forma([[u0, -v], [u1, -v], [u1, v], [u0, v]], '#15130f', 0.4) + forma([[u0 + 0.35, -v + 0.6], [u1 - 0.1, -v + 0.6], [u1 - 0.1, v - 0.6], [u0 + 0.35, v - 0.6]], 'url(#y)', 0);
  return folha(22.5, '#1c8f45', defs + giros(aba, [0, 90, 180, 270]) + giros(janela, [45, 135, 225, 315]));
}

export default {
  fera: 'draciel',
  ajuste: (s) => s,
  adesivos: (ficha, arte) => ({ anel: anel(ficha), chip: chipArte(arte, { nome: 'DRACIEL', aro: '#ece81f', selo: '#ee9a1c', em: [-7.4, -7.4, 14.8] }) }),
};
