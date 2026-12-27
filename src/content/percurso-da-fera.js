// Por onde cada fera passa no vídeo do especial (D-243), do primeiro quadro ao rugido. Pura: a cena e os testes leem daqui.
// As aves vêm voando, os dragões caem do céu em pé, as de quatro patas correm e saltam numa pedra, a Draciel sai do mar.
import { ROTEIRO } from './especiais.js';

export const JEITO = {
  dragoon: 'pousa', 'gaia-dragoon': 'pousa', dranzer: 'voa', 'black-dranzer': 'voa', falborg: 'voa', griffolyon: 'voa',
  driger: 'salta', galeon: 'salta', wolborg: 'salta', zeus: 'galopa', draciel: 'mar',
};
export const PEDRA = { alto: 1.15, raio: 1.25 }; // m: a pedra em que as de quatro patas pousam
const SALTO = { sai: 3.02, chega: 3.62, de: -4.4 }; // s, s e onde começa o salto (m)
// O dragão chega voando, para no alto e cai em pé, com o peso todo (D-258).
export const POUSO = { para: 2.5, cai: 2.98, bate: 3.36, alto: 3.9 };

const rampa = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const suave = (x) => x * x * (3 - 2 * x);

function lugar(jeito, t) {
  const { para } = ROTEIRO;
  if (jeito === 'voa') {
    const u = rampa(t, 0, para);
    const k = 1 - (1 - u) ** 1.7; // chega depressa e freia no ar
    const resta = 1 - k;
    return { x: 3.4 * Math.sin(u * Math.PI * 2.4) * resta ** 0.8, y: 0.35 + 3.6 * resta ** 1.3 + 0.5 * Math.sin(u * Math.PI * 3) * resta, z: -25 * resta };
  }
  if (jeito === 'pousa') {
    const u = rampa(t, 0, POUSO.para);
    const resta = (1 - u) ** 1.5;
    const cai = rampa(t, POUSO.cai, POUSO.bate);
    const alto = POUSO.alto * suave(rampa(t, 1.2, POUSO.para)) + (0.9 + 1.8 * resta) * (1 - rampa(t, 1.5, POUSO.para)) + 0.12 * Math.sin(Math.min(1, rampa(t, POUSO.para, POUSO.cai)) * Math.PI);
    return { x: 3.2 * Math.sin(u * Math.PI * 2.2) * resta ** 0.7, y: alto * (1 - cai * cai), z: -24 * resta - 0.9 * (1 - cai) };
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
  const p = lugar(jeito, t);
  const [a, b] = [lugar(jeito, Math.max(0, t - 0.06)), lugar(jeito, t + 0.06)];
  const rapidez = Math.hypot(b.x - a.x, b.z - a.z) / (t < 0.06 ? 0.06 + t : 0.12);
  const giro = rapidez > 0.05 ? Math.atan2(b.x - a.x, b.z - a.z) * Math.min(1, rapidez / 1.5) : 0;
  const curva = (b.x - 2 * p.x + a.x) / 0.0036; // m/s²: inclina para dentro da curva, como quem voa
  const r = { ...p, jeito, giro, rolo: jeito === 'voa' || (jeito === 'pousa' && t < POUSO.para) ? Math.max(-0.6, Math.min(0.6, -curva * 0.045)) : 0, rapidez, inclina: 0, passo: 0, corre: 0, voa: 0, andou: 0, salto: null, deita: 1, agacha: 0 };
  if (jeito === 'voa') {
    r.voa = 0.35 + 0.65 * Math.min(1, rapidez / 6);
    r.inclina = 0.95 * Math.min(1, rapidez / 5); // a ave deita no ar
  }
  else if (jeito === 'pousa') { // o dragão se deita sozinho no voo (voo-do-dragao.js), põe as pernas embaixo e absorve a queda
    r.voa = 1 - rampa(t, POUSO.bate, POUSO.bate + 0.4);
    r.deita = 1 - suave(rampa(t, POUSO.para - 0.25, POUSO.cai + 0.12));
    r.giro *= 1 - rampa(t, POUSO.para - 0.3, POUSO.para);
    r.agacha = suave(rampa(t, POUSO.bate - 0.05, POUSO.bate + 0.07)) * (1 - suave(rampa(t, POUSO.bate + 0.28, POUSO.bate + 0.85)));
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
