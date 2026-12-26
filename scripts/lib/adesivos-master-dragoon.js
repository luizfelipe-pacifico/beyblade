// Stickers of the 3D Master Dragoon, after the photos, with our own lettering and dragon (D-088).
import { folha, forma, giros, letreiro, linear } from './adesivos-mm.js';
import { chipArte, rotuloSG } from './adesivos-sg.js';

function anel({ anel: a }) {
  const placa = forma(a.vermelho, '#cf2622', 0.1) + a.faixas.map((l) => forma(l, '#f2efec', 0)).join('') + letreiro('M-DRAGOON', { ...a.letreiro, traco: 0.2, cor: '#f2efec', folga: 0.3 });
  const defs = linear('a', [0, 11.5], [0, 17.6], [[0, '#20267f'], [0.4, '#2747a8'], [1, '#2f9fe0']]);
  return folha(21, '#b9b7b4', defs + giros(placa, a.asas.map((g) => g - 90)) + giros(forma(a.azul, 'url(#a)', 0.05), a.cabecas.map((g) => g - 90)));
}

export default {
  fera: 'dragoon',
  ajuste: (s) => s,
  adesivos: (ficha, arte) => ({
    anel: anel(ficha), nucleo: rotuloSG(arte),
    chip: chipArte(arte, { nome: 'MASTER DRAGOON', aro: '#d4362b', selo: '#ecd51c', em: [-7.6, -7.2, 14.8] }),
  }),
};
