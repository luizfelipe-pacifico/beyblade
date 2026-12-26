// Stickers of the 3D Galeon, after the photos, with our own lettering and lion (D-088).
import { folha, forma, giros, letreiro } from './adesivos-mm.js';
import { chipArte, rotuloSG } from './adesivos-sg.js';

function anel({ anel: a }) {
  const meia = forma(a.rosa_fora, '#e0418f', 0.1) + forma(a.rosa_dentro, '#e0418f', 0.1) + forma(a.amarelo, '#ecdc1e', 0.1)
    + letreiro('GALEON', { ...a.letreiro, traco: 0.3, cor: '#f4f2f4', folga: 0.35 });
  return folha(22.5, '#1a1a1d', giros(meia, [0, 180]));
}

export default {
  fera: 'galeon',
  ajuste: (s) => s,
  adesivos: (ficha, arte) => ({
    anel: anel(ficha), subanel: folha(22.5, '#1a1a1d', giros(forma(ficha.subanel.amarelo, '#e9e01c', 0.1), [0, 180])), nucleo: rotuloSG(arte),
    chip: chipArte(arte, { nome: 'GALEON', aro: '#1795e0', selo: '#efe11f', em: [-7.4, -7.4, 14.8], dentes: 6 }),
  }),
};
