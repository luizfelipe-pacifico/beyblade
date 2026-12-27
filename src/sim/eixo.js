// O eixo da bey: quanto ela está fora do prumo (D-053), usado pelo choque, pela postura e pelos poderes.
import { TILT } from './constants.js';

// Inclina o eixo na direção do empurrão (limitado ao máximo de inclinação).
export function inclinar(b, nx, ny, quanto) {
  b.tx += nx * quanto;
  b.ty += ny * quanto;
  const m = Math.hypot(b.tx, b.ty);
  if (m > TILT.max) {
    b.tx *= TILT.max / m;
    b.ty *= TILT.max / m;
  }
}
export const noChao = (b) => b.state === 'active' && b.air <= 0 && b.alto <= 0;
