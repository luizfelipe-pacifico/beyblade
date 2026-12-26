// Stickers of the 3D Draciel MS, after the photos, with our own lettering and marks (D-088).
import { chipMarca, nucleo } from './adesivos-hms.js';
import { folha, forma, giros, palavra } from './adesivos-mm.js';

const TARTARUGA = [[[-3.4, 0.2], [-2.9, 1.8], [-1.0, 3.2], [1.2, 3.8], [0.2, 2.9], [2.4, 2.5], [0.9, 1.9], [0.6, 0.2], [-0.4, -1.4], [-1.8, -1.9], [-3.0, -1.2]], [[1.4, 1.5], [3.0, 1.9], [3.6, 0.4], [2.2, 0.5]], [[0.9, -0.2], [1.6, 0.0], [1.4, -1.9]]];
const VAZADO = [[[-2.5, 0.9], [-1.0, 1.6], [-1.6, 0.6]], [[-3.0, -0.2], [-1.7, -0.3], [-0.9, -1.0], [-2.2, -0.7]], [[-0.2, 2.4], [0.3, 1.0], [-0.6, 1.5]]];

function anel({ anel: a }) {
  const C = '#b7bab8', P = '#24262b', B = '#f2efe9';
  const asa = forma(a.etiqueta, C, 0.6) + palavra('DC', { em: [0.45, 17.0], giro: 180, largura: 2.4, altura: 1.0, traco: 0.3, cor: P, folga: 0.25 }) + palavra('IEL', { em: [-1.6, 17.1], giro: 180, largura: 1.0, altura: 0.5, traco: 0.1, cor: P })
    + palavra('METAL SYSTEM', { em: [0, 18.0], giro: 180, largura: 2.6, altura: 0.32, traco: 0.08, cor: '#50545c' }) + forma([[-0.65, 18.5], [0.65, 18.5], [0, 19.8]], '#2467b5', 0);
  const braco = forma(a.vermelho, '#cf2420', 0.4) + forma([[15.6, -0.42], [19.3, 0], [15.6, 0.42]], B, 0)
    + forma([[14.0, -1.0], [14.6, -0.5], [14.9, -1.1], [15.3, -0.4], [15.4, 0.5], [14.9, 1.1], [14.6, 0.5], [14.0, 1.1], [14.2, 0.2], [13.7, 0]], B, 0) + palavra('DRACIEL', { em: [13.2, 0], giro: 90, largura: 2.6, altura: 0.4, traco: 0.09, cor: B });
  return folha(22, '#0f7a33', giros(asa, [0, 90, 180, 270]) + giros(braco, [45, 135, 225, 315]));
}

export default {
  fera: 'draciel',
  ajuste: (s) => s,
  adesivos: (ficha) => ({ anel: anel(ficha), chip: chipMarca(TARTARUGA, 'DRACIEL', '#2f3aa3', '#eef0f4', VAZADO), nucleo: nucleo('#17181c', 'METAL SHARP') }),
};
