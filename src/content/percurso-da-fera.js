// Por onde cada fera passa no vídeo do especial (D-243), do primeiro quadro ao rugido. Pura: a cena e os testes leem daqui.
// Os dragões e as aves vêm voando, as de quatro patas correm e saltam numa pedra, a Draciel sai do mar.
import { ROTEIRO } from './especiais.js';

export const JEITO = {
  dragoon: 'voa', 'gaia-dragoon': 'voa', dranzer: 'voa', 'black-dranzer': 'voa', falborg: 'voa', griffolyon: 'voa',
  driger: 'salta', galeon: 'salta', wolborg: 'salta', zeus: 'galopa', draciel: 'mar',
};
export const PEDRA = { alto: 1.15, raio: 1.25 }; // m: a pedra em que as de quatro patas pousam
const SALTO = { sai: 3.02, chega: 3.62, de: -4.4 }; // s, s e onde começa o salto (m)
const DRAGOES = new Set(['dragoon', 'gaia-dragoon']);

const rampa = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const suave = (x) => x * x * (3 - 2 * x);

function lugar(jeito, t, fera) {
  const { para } = ROTEIRO;
  if (jeito === 'voa') {
    const u = rampa(t, 0, para);
    const k = 1 - (1 - u) ** 1.7; // chega depressa e freia no ar
    const resta = 1 - k;
    const baixo = DRAGOES.has(fera) ? 0.55 : 0.35;
    return { x: 3.4 * Math.sin(u * Math.PI * 2.4) * resta ** 0.8, y: baixo + 3.6 * resta ** 1.3 + 0.5 * Math.sin(u * Math.PI * 3) * resta, z: -25 * resta };
  }
  if (jeito === 'salta') {
    if (t < SALTO.sai) return { x: 0.9 * Math.sin(t * 1.3) * (1 - rampa(t, 1.6, SALTO.sai)), y: 0, z: SALTO.de - (SALTO.sai - t) * 5.6 };
    const u = rampa(t, SALTO.sai, SALTO.chega);
    return { x: 0, y: PEDRA.alto * u + 1.25 * 4 * u * (1 - u) * 0.62, z: SALTO.de * (1 - u) };
  }
  if (jeito === 'galopa') {
    const freia = 3.1;
    const u = Math.min(t, freia) + (t > freia ? (() => { const v = Math.min(t - freia, para - freia); return v - (v * v) / (2 * (para - freia)); })() : 0);
    return { x: 0, y: 0, z: -(freia + (para - freia) / 2 - u) * 4.6 };
  }
  const k = suave(rampa(t, 0.2, para)); // sai do mar devagar, com o peso que tem
  return { x: 0, y: -1.75 * (1 - k) ** 1.4, z: -4.6 * (1 - k) };
}

/** x, y (sobre o chão) e z em metros; giro e rolo em radianos; passo, corre e voa de 0 a 1; andou em metros; salto: { k } durante o pulo na pedra. */
export function percurso(fera, t) {
  const jeito = JEITO[fera] ?? 'galopa';
  const p = lugar(jeito, t, fera);
  const [a, b] = [lugar(jeito, Math.max(0, t - 0.06), fera), lugar(jeito, t + 0.06, fera)];
  const rapidez = Math.hypot(b.x - a.x, b.z - a.z) / (t < 0.06 ? 0.06 + t : 0.12);
  const giro = rapidez > 0.05 ? Math.atan2(b.x - a.x, b.z - a.z) * Math.min(1, rapidez / 1.5) : 0;
  const curva = (b.x - 2 * p.x + a.x) / 0.0036; // m/s²: inclina para dentro da curva, como quem voa
  const r = { ...p, jeito, giro, rolo: jeito === 'voa' ? Math.max(-0.6, Math.min(0.6, -curva * 0.045)) : 0, rapidez, inclina: 0, passo: 0, corre: 0, voa: 0, andou: 0, salto: null };
  if (jeito === 'voa') {
    r.voa = 0.35 + 0.65 * Math.min(1, rapidez / 6);
    if (!DRAGOES.has(fera)) r.inclina = 0.95 * Math.min(1, rapidez / 5); // a ave deita no ar; o dragão já se deita sozinho (voo-do-dragao.js)
  }
  else if (jeito === 'mar') { r.passo = Math.min(1, rapidez / 0.8); r.andou = p.z; }
  else {
    r.corre = Math.min(1, rapidez / 3.2);
    r.passo = Math.min(1, rapidez / 1.2);
    r.andou = p.z;
    if (jeito === 'salta' && t >= SALTO.sai - 0.12) {
      const k = rampa(t, SALTO.sai - 0.12, SALTO.chega + 0.5);
      r.passo *= 1 - rampa(t, SALTO.sai - 0.12, SALTO.sai);
      r.corre = r.passo;
      if (k > 0 && k < 1) r.salto = { k };
    }
  }
  return r;
}
