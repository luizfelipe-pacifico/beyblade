// Stickers of the 3D Dranzer MS, after the photos, with our own lettering and marks (D-088).
import { chipMarca, mover, nucleo, VENTO } from './adesivos-hms.js';
import { folha, forma, giros, letreiro, linear, palavra } from './adesivos-mm.js';

const FENIX = [
  [[-3.9, 0.4], [-2.7, 1.2], [-1.6, 1.3], [-0.6, 0.6], [0.3, -0.4], [-0.4, -0.2], [-1.2, 0.2], [-2.0, 0], [-2.3, -0.5], [-2.5, 0.2], [-3.2, 0.2]],
  [[-1.4, 1.7], [0.3, 4], [0.2, 2.6], [2.2, 3.6], [1.5, 2.3], [3.5, 2.4], [2, 1.2], [3.4, 0.6], [1.6, 0.3], [0.4, 0.2], [-0.6, 1.1]],
  [[0.7, -0.1], [2.2, 0], [3.5, -0.9], [2.3, -0.7], [2.7, -2], [1.4, -0.9], [0.9, -2.3], [0.3, -0.8], [-0.7, -1.9], [-0.3, -0.6]],
];

function anel({ anel: a }) {
  const mm = (l) => l.map(([x, y]) => [x - a.centro[0], y - a.centro[1]]);
  const G = -99, B = '#eef0f6';
  const um = forma(mm(a.vermelho), '#d3281c', 0.4) + letreiro('BEYBLADE DRANZER MS', { raio: 14.35, angulo: 80, abertura: 57, altura: 0.72, traco: 0.15, cor: B })
    + forma(mm(a.azul), 'url(#z)', 0.4) + palavra('DZ', { em: mm([[15.1, 9.3]])[0], giro: G, largura: 6.4, altura: 2.5, traco: 0.62, cor: B, folga: 0.25 })
    + palavra('ER', { em: mm([[13.35, 6.5]])[0], giro: G, largura: 1.7, altura: 0.9, traco: 0.2, cor: B }) + palavra('BEYBLADE DRANZER MS', { em: mm([[12.2, 8.0]])[0], giro: G, largura: 9.4, altura: 0.5, traco: 0.1, cor: B })
    + VENTO.map((q) => forma(mover(q, mm([[13.7, 2.9]])[0], 1.9, 60), '#e9c51c', 0)).join('') + forma(mm(a.amarelo), '#eed51c', 0.3);
  return folha(23, '#2622a0', linear('z', [13, 16], [14, -1], [[0, '#8fa6dc'], [0.35, '#5f86d2'], [0.62, '#1f62bd'], [0.85, '#2a4cb0'], [1, '#343fa8']]) + giros(um, [0, 180]));
}

export default {
  fera: 'dranzer',
  ajuste: (s) => s,
  adesivos: (ficha) => ({ anel: anel(ficha), chip: chipMarca(FENIX, 'DRANZER', '#16823c'), nucleo: nucleo('#17181c', 'METAL CHANGE') }),
};
