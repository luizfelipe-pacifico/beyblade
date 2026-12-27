// How high the lens has to be to see the beys over the relief of the floor (D-263). Pure: it only knows points and heights.
// `piso(r)`: height of the floor at `r` from the middle, in the same space as the points.
export function alturaQueVe(lente, alvos, piso, { raio, folga = 0.03, teto = 0.9 }) {
  let y = lente.y;
  for (const a of alvos) {
    for (let i = 1; i < 24; i++) {
      const k = i / 24; // from the lens to the bey
      const [x, z] = [lente.x + (a.x - lente.x) * k, lente.z + (a.z - lente.z) * k];
      const r = Math.hypot(x, z);
      if (r < raio) y = Math.max(y, (piso(r) + folga - (a.y + folga) * k) / (1 - k));
    }
  }
  return Math.min(y, lente.y + teto);
}
