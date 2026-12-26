// Stickers of the 3D Griffolyon, after the printed sheet, with our own lettering and griffin (D-088).
import { adesivoChip } from './adesivos-bey.js';
import { folha, forma, giros, linear, palavra, risco } from './adesivos-mm.js';

const PRETO = '#120d0e', BRANCO = '#f1ece6', AMARELO = '#f2e40f', AZUL = '#1b3c96';
// グリフォリオン in strokes.
const RI = [[[0.2, 0.05], [0.2, 0.6]], [[0.8, 0], [0.8, 0.6], [0.4, 1]]];
const KANA = [
  [[[0.35, 0], [0.05, 0.45]], [[0.3, 0.2], [0.8, 0.2], [0.65, 0.7], [0.2, 1]], [[0.8, 0], [0.86, 0.12]], [[0.95, 0], [1, 0.1]]], RI,
  [[[0.1, 0.1], [0.9, 0.1], [0.75, 0.65], [0.3, 1]]], [[[0.2, 0.5], [0.85, 0.5]], [[0.62, 0.3], [0.62, 1]], [[0.6, 0.55], [0.25, 0.9]]], RI,
  [[[0.05, 0.3], [0.95, 0.3]], [[0.65, 0], [0.65, 1]], [[0.62, 0.35], [0.1, 0.9]]], [[[0.08, 0.1], [0.35, 0.28]], [[0.05, 0.98], [0.55, 0.85], [0.95, 0.3]]],
];

function anel({ anel: { adesivos: a } }) {
  const um = forma(a.vermelho, 'url(#v)') + risco(a.risco, BRANCO, 0.32) + palavra('GRIFFON', { ...a.letreiro, traco: 0.2, cor: BRANCO, folga: 0.3 })
    + forma(a.amarelo, AMARELO) + forma(a.preto, PRETO, 0);
  return folha(24.5, '#c4141a', linear('v', [0.5, 17.5], [11.2, 16], [[0, '#d81a1c'], [0.45, '#b3151a'], [0.75, '#4a0f13'], [1, PRETO]]) + giros(um, [0, 90, 180, 270]));
}

export default {
  fera: 'griffolyon',
  ajuste: (texto) => texto,
  adesivos: (ficha, arte) => ({ anel: anel(ficha), chip: adesivoChip(arte, { aro: AZUL, kana: KANA, meio: 3.5 }) }),
};
