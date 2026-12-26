// What the last Spin Gear beys share: chip seal with the drawing of our spirit and the Right SG label (D-088).
import irma from './adesivos-driger-f.js';
import { folha, letreiro } from './adesivos-mm.js';

// Seal of radius 10: rim with the name, notched disc and the drawing over it. `arte` is the PNG of the spirit;
// [x, y, side] places it (y down).
export function chipArte(arte, { nome, aro, selo, letra = '#141414', traco = '#141414', em: [x, y, lado], dentes = 8 }) {
  const roda = Array.from({ length: 360 }, (_, i) => {
    const r = 7.9 - (((i % (360 / dentes)) < 9) ? 0.45 : 0), a = (i * Math.PI) / 180;
    return `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`;
  });
  return folha(10, aro, `<path d="M${roda.join('L')}Z" fill="${selo}" stroke="${traco}" stroke-width="0.35"/><image x="${x}" y="${y}" width="${lado}" height="${lado}" href="data:image/png;base64,${arte.toString('base64')}"/>`
    + letreiro(nome, { raio: 8.85, angulo: 90, abertura: Math.min(150, nome.length * 6.5), altura: 0.8, traco: 0.2, cor: letra, folga: 0.35 }));
}
// Right SG label, the same of the Driger F.
export const rotuloSG = (arte) => irma.adesivos({ anel: { folha: [0, 0, 1], vermelho: [[0, 0]], branco: [[0, 0]], amarelo: [[0, 0]], letreiro: {} }, base: { adesivo: [0, 1] } }, arte).nucleo;
