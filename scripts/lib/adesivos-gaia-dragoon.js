// Stickers of the 3D Gaia Dragoon, after the photos, with our own lettering and dragon (D-088).
import { folha, forma, giros, letreiro, linear } from './adesivos-mm.js';
import { chipArte, rotuloSG } from './adesivos-sg.js';

function anel({ anel: a }) {
  const defs = linear('a', [-10.5, 13], [6, 21], [[0, '#dfe9e4'], [0.25, '#9fd0dc'], [0.55, '#3fb0dd'], [1, '#1787cc']]);
  const meia = forma(a.azul, 'url(#a)', 0.05) + forma(a.moldura, '#1c1440', 0.1) + forma(a.amarelo, '#eade1f', 0.05) + forma(a.verde, '#5cb02a', 0.25)
    + forma(a.etiqueta.branco, '#eef0e2', 0.1) + forma(a.etiqueta.risco, '#15151c', 0)
    + letreiro('G-DRAGOON', { ...a.letreiro, traco: 0.24, cor: '#15151c', folga: 0.3 })
    + a.saia_amarela.map((l) => forma(l, '#eade1f', 0.1)).join('');
  return folha(27, '#381c82', defs + giros(meia, [0, 180]));
}

export default {
  fera: 'gaia-dragoon',
  ajuste: (s) => s,
  adesivos: (ficha, arte) => ({
    anel: anel(ficha), nucleo: rotuloSG(arte),
    chip: chipArte(arte, { nome: 'GAIA DRAGOON', aro: '#22308f', selo: '#e8dc22', letra: '#f2f2f2', em: [-7.6, -7.4, 15] }),
  }),
};
