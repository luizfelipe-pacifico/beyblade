// Poluição sonora (D-241): na luta só soam a contagem, a batida das beys e a vida baixa, além da música e do toque de entrada da fera.
// A batida leve tocava até 16 vezes por segundo com as duas correndo lado a lado. Puro: quem toca é a tela da batalha.
import { PHYSICS as P } from '../sim/constants.js';

export const BATIDA = { minimo: 0.3, intervalo: 220, forte: 110 }; // fração da pancada forte que já se ouve; ms entre duas; ms quando a nova é forte

export function somDaBatida(impacto, desde) {
  const forte = impacto > P.strongImpact;
  if (impacto < P.strongImpact * BATIDA.minimo || desde < (forte ? BATIDA.forte : BATIDA.intervalo)) return null;
  return { id: forte ? 'choqueForte' : 'choqueLeve', volume: 0.3 + 0.6 * Math.min(1, impacto / P.maxImpact) };
}
