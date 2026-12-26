// Stickers of the 3D Dranzer GT, after the photos, with our own lettering and phoenix (D-088).
import { marca } from './adesivos-bey.js';
import { folha, forma, giros, letreiro, linear, risco, trocar } from './adesivos-mm.js';
import irma from './adesivos-dranzer-g.js';

const BRANCO = '#f3ead8', VERMELHO = '#d8331f', VERDE = '#1b9a48';
// Little phoenix head of the green windows, in a unit circle (y down).
const FENIX = [[[-0.95, 0.35], [-0.75, -0.45], [-0.1, -0.95], [0.6, -0.8], [0.95, -0.2], [0.8, 0.5], [0.35, 0.35], [0.5, 0.95], [0, 0.6], [-0.35, 0.95], [-0.45, 0.4]], [[-0.55, 0.05], [-0.2, -0.4], [-0.05, -0.05]], [[0.2, -0.45], [0.65, -0.35], [0.4, 0]]];

function anel({ anel: { adesivos: a, escala: k } }) {
  const mm = (l) => l.map(([x, y]) => [x * k, y * k]);
  const [mx, my] = a.marca.em;
  const um = forma(mm(a.chama), 'url(#c)', 0.5) + a.riscos.map((l) => risco(mm(l), '#f0b9a4', 0.16)).join('') + forma(mm(a.g), BRANCO, 0) + forma(mm(a.g_oco), '#c22a18', 0)
    + forma(mm(a.verde), VERDE, 0.5) + forma(mm(a.farol), BRANCO, 0) + marca(FENIX, [mx * k, -my * k], a.marca.raio, 0);
  return folha(24.5, VERMELHO, linear('c', [10, 16], [18.5, 4], [[0, '#e0452c'], [0.5, '#c22a18'], [1, '#e0452c']]) + giros(um, [0, 120, 240]));
}

// Seen from below, with the latches lying on x.
const base = ({ base: { letreiro: l } }) => folha(13, VERMELHO, [330, 90, 210].map((g) => letreiro('DRANZER-GT', { ...l, angulo: g, traco: 0.2, cor: BRANCO, folga: 0.3 })).join(''));

export default {
  fera: 'dranzer',
  ajuste: irma.ajuste,
  // Yellow-green rim and a pale seal, as in the photos.
  adesivos: (ficha, arte) => {
    const { chip } = irma.adesivos({ anel: { centro: [0, 0], adesivos: {}, letra_g: [], letreiro: {}, marca: { em: [0, 0], raio: 1, giro: 0 } }, base: { adesivo_anel: [1, 2], arcos: [] } }, arte);
    return { anel: anel(ficha), base: base(ficha), chip: trocar(chip, { '#1fa257': '#9dbb16', '#f7d90f': '#d4d5ea' }) };
  },
};
