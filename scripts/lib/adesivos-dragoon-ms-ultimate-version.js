// Stickers of the 3D Dragoon MS Ultimate Version: the sheet of the Dragoon MS in red and black (D-088).
import padrao from './adesivos-bey.js';
import { anelDragoon, DRAGAO } from './adesivos-dragoon-ms.js';
import { chipMarca, nucleo } from './adesivos-hms.js';
import { forma, giros } from './adesivos-mm.js';

export default {
  fera: 'dragoon',
  ajuste: padrao.ajuste,
  adesivos: (ficha) => ({
    anel: anelDragoon(ficha, { lamina: ['#4a1613', '#a92a20', '#dd5a2e'], arco: '#2563a8', vento: '#f3b81f', fundo: '#8b8d92' })
      .replace('</svg>', `${giros(forma(ficha.anel.amarelo, '#d9d416', 0.3), [0, 90, 180, 270])}</svg>`),
    chip: chipMarca(DRAGAO, 'DRAGOON', '#c3202a'),
    nucleo: nucleo('#c8202b', 'GRIP FLAT'),
  }),
};
