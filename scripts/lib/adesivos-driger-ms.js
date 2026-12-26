// Stickers of the 3D Driger MS, after the photos, with our own lettering and marks (D-088).
import { chipMarca, nucleo } from './adesivos-hms.js';
import { folha, forma, giros, letreiro, palavra, risco } from './adesivos-mm.js';

const TIGRE = [[[-3.0, 0.7], [-2.6, 2.0], [-1.2, 2.5], [-0.6, 3.7], [0.4, 3.0], [2.0, 3.6], [3.5, 2.2], [3.6, 0.6], [2.7, 1.6], [1.9, 0.6], [2.4, -0.9], [1.3, -0.5], [1.0, -1.9], [-0.7, -1.4], [-1.4, -2.2], [-2.9, -1.3]]];
const VAZADO = [[[-2.0, 1.0], [-0.4, 1.7], [-1.0, 0.7]], [[0.2, 2.6], [0.5, 0.9], [1.1, 2.6]], [[1.6, 2.9], [1.6, 1.5], [2.5, 2.4]], [[-2.4, -0.3], [-0.9, 0.0], [-0.5, -1.0], [-1.4, -0.7], [-1.9, -1.2]], [[0.2, 0.3], [1.3, 0.3], [0.5, -0.5]]];

function anel({ anel: a }) {
  const k = a.escala, mm = (l) => l.map(([x, y]) => [(x - a.centro[0]) * k, (y - a.centro[1]) * k]);
  const B = '#efede8', ponto = (x, y) => mm([[x, y]])[0];
  const um = letreiro('METAL SYSTEM', { raio: 16.75, angulo: 18.5, abertura: 50, altura: 1.05, traco: 0.24, cor: B, folga: 0.36 })
    + risco(mm([...a.moldura, a.moldura[0]]), '#8d8c8a', 0.16) + a.vermelho.map((q) => forma(mm(q), '#d0252c', 0.05)).join('')
    + palavra('DG', { em: ponto(3.6, 18.4), giro: -7, largura: 5.0, altura: 2.3, traco: 0.42, cor: B, italico: 0.8, folga: 0.2 })
    + palavra('BEYBLADE', { em: ponto(4.7, 20.55), giro: -10, largura: 4.6, altura: 0.6, traco: 0.13, cor: B }) + forma(mm(a.amarelo), '#eac31c', 0.3);
  return folha(23.5, '#1b1b1f', giros(um, [0, 180]));
}

export default {
  fera: 'driger',
  ajuste: (s) => s,
  adesivos: (ficha) => ({ anel: anel(ficha), chip: chipMarca(TIGRE, 'DRIGER', '#d3222a', '#f1efec', VAZADO), nucleo: nucleo('#c8202b', 'SEMI FLAT') }),
};
