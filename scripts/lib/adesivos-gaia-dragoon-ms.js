// Stickers of the 3D Gaia Dragoon MS, after the photos, with our own lettering and marks (D-088).
import { chipMarca, mover, nucleo } from './adesivos-hms.js';
import { folha, forma, giros, letreiro, palavra } from './adesivos-mm.js';

// Dragon head to the left under a mane of seven spikes.
const GAIA = [[[-3.4, -1.1], [-2.9, 0.1], [-2.6, 1.5], [-1.9, 0.9], [-1.5, 2.5], [-0.8, 1.5], [0.4, 3.6], [0.5, 2.0], [2.2, 3.2], [1.5, 1.6], [3.4, 1.9], [2.0, 0.7], [3.6, 0.2], [2.0, -0.1], [3.0, -1.2], [1.4, -0.7], [1.6, -2.1], [0.4, -1.0], [0.2, -2.3], [-0.6, -0.9], [-0.9, -0.1], [-1.7, -0.5], [-2.2, -1.4], [-2.5, -0.9], [-3.0, -1.6]]];
const OLHO = [[[-2.2, 0.35], [-1.55, 0.6], [-1.75, 0.2]], [[-1.5, -0.1], [-0.2, 0.9], [0.5, 2.2], [0.1, 0.8], [-0.9, -0.3]]];

function anel({ anel: a }) {
  const B = '#f0eee9', V = '#d42a34', Y = '#e9cf1d', AZ = '#33308c';
  const um = a.vermelhos.map((q) => forma(q, V, 0.25)).join('')
    + letreiro('METAL SYSTEM', { raio: 20.6, angulo: 48, abertura: 25, altura: 0.8, traco: 0.2, cor: B, folga: 0.3 })
    + letreiro('METAL SYSTEM', { raio: 20.85, angulo: 130, abertura: 24, altura: 0.8, traco: 0.2, cor: B, folga: 0.3 })
    + letreiro('METAL SAUCER RING', { raio: 15.95, angulo: 97, abertura: 44, altura: 1.05, traco: 0.27, cor: B, folga: 0.3 })
    + letreiro('BEYBLADE METAL SYSTEM METAL SAUCER RING', { raio: 17.45, angulo: 93, abertura: 48, altura: 0.5, traco: 0.12, cor: B, folga: 0.25 })
    + palavra('GA', { em: [8.9, 14.2], giro: -32, largura: 5.4, altura: 2.4, traco: 0.55, cor: Y, italico: 0.4, folga: 0.2 })
    + palavra('BEYBLADE MS', { em: [7.9, 12.2], giro: -31, largura: 5.6, altura: 0.6, traco: 0.16, cor: B, folga: 0.25 })
    + GAIA.map((l) => forma(mover(l, [-9.4, 13.2], 0.42, 40), B, 0)).join('') + OLHO.map((l) => forma(mover(l, [-9.4, 13.2], 0.42, 40), AZ, 0)).join('');
  return folha(23, AZ, giros(um, [a.gira, a.gira + 180]));
}

export default {
  fera: 'gaia-dragoon',
  ajuste: (s) => s,
  adesivos: (ficha) => ({ anel: anel(ficha), chip: chipMarca(GAIA, 'GAIA DRAGOON', '#d42a34', '#ecc91c', OLHO), nucleo: nucleo('#d42a34', 'FLAT') }),
};
