// Stickers of the 3D Wolborg 2, after the photos, with our own lettering and wolf (D-088).
import { folha, forma, giros, letreiro, linear, palavra } from './adesivos-mm.js';
import { chipArte, rotuloSG } from './adesivos-sg.js';

const DEGRADE = [[0, '#33156e'], [0.45, '#3b2a92'], [0.72, '#3f86cf'], [1, '#6fd0ee']];

function anel({ anel: a }) {
  const { em, giro } = a.wolf_letras;
  const terco = forma(a.azul, 'url(#a)', 0.05) + letreiro('WOLBORG', { ...a.letreiro, traco: 0.2, cor: '#cfe6f7', folga: 0.35 })
    + forma(a.vermelho, '#d8261d', 0.05) + forma(a.preto, '#17151a', 0.05) + forma(a.amarelo, '#efe653', 0.05)
    + forma(a.wolf, '#15131a', 0.05) + palavra('WOLF', { em, giro, largura: 3.6, altura: 0.95, traco: 0.2, cor: '#e8e6ea', folga: 0.3 });
  return folha(23, '#bfc1c5', linear('a', a.azul[0], a.azul[10], DEGRADE) + giros(terco, [0, 120, 240]));
}

export default {
  fera: 'wolborg',
  ajuste: (s) => s,
  adesivos: (ficha, arte) => ({
    anel: anel(ficha), nucleo: rotuloSG(arte),
    base: folha(18, '#4a9ad8', giros(linear('b', [10, 11], [-10, 13], DEGRADE) + forma([[18, 0], [18, 18], [-18, 18], [-18, 0]], 'url(#b)', 0), [0, 180])),
    chip: chipArte(arte, { nome: 'WOLBORG 2', aro: '#33186f', selo: '#ece23a', letra: '#e6dff2', em: [-7.4, -7.4, 14.8] }),
  }),
};
