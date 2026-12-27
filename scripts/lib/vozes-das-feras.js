// A voz das feras na luta corpo a corpo (D-255): o esforço de quem bate, a dor de quem apanha, o soco, o mergulho e a queda.
// Tudo sintetizado aqui, curto e seco, para soar como corpo e não como apito.
// nota: Hz da garganta; boca: Hz das ressonâncias; rouco: quanto a garganta raspa; fino: grita em vez de rosnar.
export const GARGANTAS = {
  dragoon: { nota: 88, boca: [420, 1050], rouco: 0.8 }, 'gaia-dragoon': { nota: 64, boca: [330, 860], rouco: 0.9 },
  draciel: { nota: 72, boca: [300, 700], rouco: 0.7 }, driger: { nota: 128, boca: [620, 1500], rouco: 0.85 },
  galeon: { nota: 104, boca: [540, 1250], rouco: 0.9 }, wolborg: { nota: 190, boca: [700, 1700], rouco: 0.7 },
  zeus: { nota: 235, boca: [820, 2100], rouco: 0.55 }, griffolyon: { nota: 330, boca: [1100, 2400], rouco: 0.6, fino: true },
  dranzer: { nota: 610, boca: [1500, 2900], rouco: 0.4, fino: true }, 'black-dranzer': { nota: 430, boca: [1250, 2500], rouco: 0.75, fino: true },
  falborg: { nota: 680, boca: [1700, 3200], rouco: 0.45, fino: true },
};

const voz = (g, dura, curva, ganho, semente) => ({
  duration: dura + 0.12, gain: 0.85, seed: semente, sampleRate: 22050, reverb: { mix: 0.16, decay: 0.5, size: 0.7 },
  layers: [
    { wave: 'saw', unison: 3, detune: 34, length: dura, freq: curva.map(([t, k]) => [t * dura, g.nota * k]), gain: ganho.map(([t, v]) => [t * dura, v]), growl: { rate: g.fino ? 95 : 42, depth: g.rouco }, drive: 2.6,
      formants: g.boca.map((f, i) => ({ freq: curva.map(([t, k]) => [t * dura, f * (0.75 + 0.25 * k)]), q: g.fino ? 3 : 2.2, gain: i ? 0.6 : 1 })) },
    { wave: 'saw', length: dura, freq: curva.map(([t, k]) => [t * dura, g.nota * (g.fino ? 0.5 : 0.5) * k]), gain: ganho.map(([t, v]) => [t * dura, 0.45 * v]), growl: { rate: 30, depth: 0.7 }, filter: { type: 'lowpass', freq: g.boca[0] * 1.2 } },
    { wave: 'noise', length: dura, gain: ganho.map(([t, v]) => [t * dura, 0.32 * v]), growl: { rate: 60, depth: 0.6 }, filter: { type: 'bandpass', freq: g.boca[1], q: 0.9 } }, // o ar que sai junto
  ],
});
export const esforco = (g, n) => voz(g, 0.3 + 0.05 * n, [[0, 0.8], [0.22, 1.32 + 0.1 * n], [1, 0.9]], [[0, 0], [0.1, 1], [0.45, 0.65], [1, 0]], 11 + n);
export const dor = (g, n) => voz(g, 0.52 + 0.1 * n, [[0, 1.75 + 0.15 * n], [0.12, 1.95], [0.4, 1.25], [0.55, 1.4], [1, 0.62]], [[0, 0], [0.04, 1], [0.35, 0.6], [0.55, 0.75], [1, 0]], 31 + n);

export const soco = (n) => ({ // carne e osso: o estalo, o corpo e o peso
  duration: 0.42, gain: 0.95, seed: 50 + n, sampleRate: 22050, reverb: { mix: 0.12, decay: 0.4, size: 0.5 },
  layers: [
    { wave: 'noise', length: 0.05, gain: [[0, 1], [0.012, 0.7], [0.05, 0]], filter: { type: 'bandpass', freq: 1500 + 260 * n, q: 0.6 } },
    { wave: 'pink', length: 0.18, gain: [[0, 1], [0.05, 0.6], [0.18, 0]], filter: { type: 'lowpass', freq: [[0, 900], [0.18, 180]] }, drive: 2.4 },
    { wave: 'sine', length: 0.4, freq: [[0, 175 - 14 * n], [0.05, 82], [0.4, 44]], gain: [[0, 1], [0.09, 0.9], [0.4, 0]], drive: 1.8 },
  ],
});
export const queda = { // dois corpos no piso, e a arena que responde
  duration: 2.1, gain: 0.97, seed: 71, sampleRate: 22050, reverb: { mix: 0.3, decay: 0.76, size: 1.3 },
  layers: [
    { wave: 'noise', length: 0.09, gain: [[0, 1], [0.09, 0]], filter: { type: 'bandpass', freq: 1100, q: 0.5 } },
    { wave: 'sine', length: 1.6, freq: [[0, 120], [0.12, 52], [1.6, 30]], gain: [[0, 1], [0.25, 0.85], [1.6, 0]], drive: 2.2 },
    { wave: 'pink', length: 1.7, gain: [[0, 0.9], [0.2, 0.55], [1.7, 0]], filter: { type: 'lowpass', freq: [[0, 1400], [0.5, 320], [1.7, 120]] }, growl: { rate: 24, depth: 0.6 }, drive: 1.6 },
  ],
};
export const mergulho = { // o ar rasgado: sobe de tom até a pancada
  duration: 0.75, gain: 0.7, seed: 83, sampleRate: 22050,
  layers: [
    { wave: 'pink', length: 0.74, gain: [[0, 0], [0.62, 1], [0.74, 0]], filter: { type: 'bandpass', freq: [[0, 260], [0.74, 1700]], q: 1.1 } },
    { wave: 'noise', length: 0.74, gain: [[0, 0], [0.62, 0.35], [0.74, 0]], filter: { type: 'highpass', freq: [[0, 1200], [0.74, 3600]] } },
  ],
};

/** Tudo o que a luta corpo a corpo toca: nome do arquivo → receita. */
export function sonsDasFeras() {
  const s = { 'fera-queda': queda, 'fera-mergulho': mergulho };
  for (let n = 1; n <= 3; n++) s[`fera-soco-${n}`] = soco(n);
  for (const [f, g] of Object.entries(GARGANTAS)) for (let n = 1; n <= 2; n++) { s[`${f}-esforco-${n}`] = esforco(g, n); s[`${f}-dor-${n}`] = dor(g, n); }
  return s;
}
