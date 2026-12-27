// How each bit beast strikes with its body when the beys touch (D-153, D-171). Pure: gives the pose at each instant.
// The sculptures have no bones: `punho`, `perna` and `patas` go to the shader (fera-viva.js), the rest moves the whole beast.
export const GOLPES_DA_FERA = {
  dragoon: ['rasante', 'cauda', 'soco'], 'gaia-dragoon': ['soco', 'cauda', 'chute'], draciel: ['soco', 'chute', 'bote'],
  dranzer: ['rasante', 'chute'], 'black-dranzer': ['rasante', 'chute'], falborg: ['rasante', 'chute'], griffolyon: ['rasante', 'patada'],
  driger: ['patada', 'bote'], galeon: ['bote', 'patada'], wolborg: ['patada', 'bote'], zeus: ['bote', 'patada'],
};
export const DURA = { soco: 0.55, chute: 0.6, patada: 0.55, bote: 0.7, cauda: 0.75, rasante: 0.95 };
const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
// Pulls back, hits at `quando` and returns.
const pancada = (k, quando, recua = 0.25) => (k < quando * 0.4 ? -recua * suave(k / (quando * 0.4)) : k < quando ? -recua + (1 + recua) * suave((k - quando * 0.4) / (quando * 0.6)) : 1 - suave((k - quando) / (1 - quando)));

const PARADA = { avanca: 0, sobe: 0, gira: 0, inclina: 0, punho: 0, perna: 0, patas: 0, abre: 0 };
export function poseDoGolpe(tipo, k) {
  if (k <= 0 || k >= 1) return { ...PARADA };
  const p = pancada(k, 0.34);
  const dentro = Math.sin(Math.PI * k);
  return { ...PARADA, ...{
    soco: { avanca: 0.6 * p, inclina: 0.16 * p, punho: p },
    chute: { avanca: 0.55 * p, inclina: -0.28 * p, sobe: 0.04 * dentro, perna: p },
    patada: { avanca: 0.7 * p, inclina: 0.34 * p, patas: p },
    bote: { avanca: 1.15 * p, inclina: -0.45 * suave(k / 0.2) * (1 - suave((k - 0.2) / 0.2)) + 0.4 * Math.max(0, p), sobe: 0.14 * Math.sin(Math.PI * Math.min(1, k / 0.6)) * Number(k < 0.6), patas: 0.7 * Math.max(0, p) },
    cauda: { avanca: 0.5 * dentro, gira: Math.PI * 2 * suave(k), sobe: 0.03 * dentro },
    // Flies: climbs, dives over the other one and comes back in an arc.
    rasante: { avanca: 1.5 * p, sobe: 0.22 * Math.sin(Math.PI * Math.min(1, k / 0.3)) * Number(k < 0.3) - 0.05 * Math.max(0, p) + 0.12 * Math.sin(Math.PI * suave((k - 0.4) / 0.6)), inclina: 0.75 * Math.max(0, p) - 0.3 * Math.sin(Math.PI * suave((k - 0.45) / 0.55)), abre: dentro },
  }[tipo] };
}
