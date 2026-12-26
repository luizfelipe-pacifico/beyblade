// Stickers of the 3D Falborg, after the official art, with our own falcon (D-088).
import { folha, forma, giros, radial } from './adesivos-mm.js';
import { chipArte, rotuloSG } from './adesivos-sg.js';

function anel({ anel: a }) {
  const [r0, r1, r2, r3] = a.faixas;
  const defs = radial('p', r3, [[r0, '#b5281f'], [r1 - 0.05, '#c8321f'], [r1, '#d23a24'], [r2 - 0.05, '#dd4a2f'], [r2, '#df4f35'], [r3, '#ea6f58']]);
  return folha(26, '#9a86c0', defs + giros(forma(a.feixe, 'url(#p)', 0.6) + forma(a.vermelho, '#cf3a24', 0.05) + forma(a.verde, '#5cc02c', 0.05), [0, 180]));
}

export default {
  fera: 'falborg',
  ajuste: (s) => s,
  adesivos: (ficha, arte) => ({
    anel: anel(ficha), nucleo: rotuloSG(arte),
    chip: chipArte(arte, { nome: 'FALBORG', aro: '#e9b02a', selo: '#df5b9f', em: [-7.4, -7.4, 14.8], dentes: 6 }),
  }),
};
