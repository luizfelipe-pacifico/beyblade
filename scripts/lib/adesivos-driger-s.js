// Stickers of the 3D Driger S, after the printed sheet, with our own lettering and tiger (D-088).
import { folha, forma, giros, letreiro, linear, radial, trocar } from './adesivos-mm.js';
import irma from './adesivos-driger-f.js';

const PRETO = '#15110f', BRANCO = '#f4f1ea', PRATA = '#c9c7c0', AMARELO = '#f0dc12';

function anel({ anel: { adesivos: a } }) {
  const um = forma(a.fogo, 'url(#f)') + forma(a.marca, PRATA) + a.risco.map((l) => forma(l, PRETO, 0.02)).join('') + forma(a.amarelo, AMARELO)
    + letreiro('DRIGER', { ...a.letreiro, traco: 0.2, cor: BRANCO });
  // Black on the claw, red on the blade, orange at its end.
  const defs = linear('f', [8.5, 16.5], [17.4, -10.5], [[0, PRETO], [0.2, PRETO], [0.33, '#8e1512'], [0.44, '#cf1a17'], [0.66, '#dc2a1a'], [0.82, '#e4621f'], [1, '#f0a01e']]);
  return folha(23.5, PRATA, defs + giros(um, [0, 180]));
}

function base({ base: { adesivos: a } }) {
  const um = forma(a.fogo, 'url(#b)', 0.1) + forma(a.ponta, 'url(#b)', 0.1) + letreiro('DRIGER', { ...a.letreiro, traco: 0.2, cor: BRANCO });
  return folha(15.5, PRETO, radial('b', 15, [[0, PRETO], [12.6, PRETO], [13.2, '#7d1410'], [13.6, '#c8231a'], [15, '#d2281c']]) + giros(um, [0, 180]));
}

export default {
  fera: 'driger',
  ajuste: (texto) => texto,
  // Same Right SG label as the Driger F; on the chip the seal is yellow over blue.
  adesivos: (ficha, arte) => {
    const { nucleo, chip } = irma.adesivos({ anel: { folha: [0, 0, 1], vermelho: [[0, 0]], branco: [[0, 0]], amarelo: [[0, 0]], letreiro: {} }, base: { adesivo: [0, 1] } }, arte);
    return { anel: anel(ficha), base: base(ficha), nucleo, chip: trocar(chip, { '#1f9fdc': '#f7df1c', '#f3efe6': '#1f86cf' }) };
  },
};
