// The marks on the floor are laid by the shader, point by point. Before D-263 each file guessed the dish from the height of the middle,
// and a rock there threw every mark into the air or under the floor. This is the one place that knows the shape.
import { Vector3 } from 'three';
import { FORMA_ARENA } from '../content/arenas-3d.js';

/** Height of the floor under `w`. Needs `uniform float piso; uniform vec3 curva;`. */
export const SOBE = 'piso+curva.x*dot(w.xz,w.xz)+curva.z*smoothstep(0.,1.,(1.-length(w.xz)/curva.y)/.26)';

/** Reads the floor from chao(x, z). piso: the dish at the middle, without the rock; curva: bend, radius and height of the rock (m). */
export function medirPiso(chao) {
  const [a, b] = [0.8 * FORMA_ARENA.raio, 0.95 * FORMA_ARENA.raio]; // out here there is only the dish
  const dobra = (chao(b, 0) - chao(a, 0)) / (b * b - a * a);
  const piso = chao(a, 0) - dobra * a * a;
  const alto = chao(0, 0) - piso;
  if (Math.abs(alto) < 1e-4) return { piso, curva: new Vector3(dobra, 1, 0) };
  // Half of the slope is at 0.87 of the radius: look for it.
  let [dentro, fora] = [0, a];
  for (let i = 0; i < 30; i++) {
    const r = (dentro + fora) / 2;
    if (chao(r, 0) - piso - dobra * r * r > alto / 2) dentro = r; else fora = r;
  }
  return { piso, curva: new Vector3(dobra, fora / 0.87, alto) };
}
