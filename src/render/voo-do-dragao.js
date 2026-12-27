// The two dragons fly lying in the air (D-243): the sculpture stands with the tail coiled behind it, and in the fight it looked like it
// walked. The trunk leans ahead, the neck comes up, the legs trail and the tail uncoils. One single wave runs from the head to the tip.
// Pure: changes the pose that the gesture gave (Euler Ry·Rx·Rz per bone, as in `matrizes`).
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';

export const VOO = {
  periodo: 2.8, // s for a whole wave
  atraso: 0.62, // rad from one bone to the next: the tip repeats what the head did 1.2 s before
  deita: 1.24, // rad the trunk leans ahead
  tronco: 0.1, cauda: 0.62, // rad of the wave, in the trunk and at the tip of the tail
  golpe: 0.5, ruge: 0.28, // how much it rises to strike and to roar
  sobe: 0.34, volta: 0.42, // m, in the sculpture: up, and back, so it stays over its bey
};
export const DEITADAS = new Set(['dragoon', 'gaia-dragoon']);
const TRONCO = ['raiz', 'ventre', 'peito', 'pescoco', 'nuca', 'cabeca'];

/** How much it lies: whole when it flies, half way up in the middle of a blow, chest up in the roar. */
export const quantoDeita = (fera, { golpe = null, k = 0, rugido = 0, guarda = 0, deita = 1 } = {}) => {
  if (!DEITADAS.has(fera)) return 0;
  const bate = golpe && k > 0 && k < 1 ? Math.sin(Math.PI * Math.min(1, k * 1.25)) : 0;
  return deita * (1 - VOO.golpe * Math.max(0, bate)) * (1 - VOO.ruge * rugido) * (1 - 0.15 * guarda);
};

const base = (d, n) => { // the frame of a bone: along it, and the side the coil shows
  const x = d.clone().normalize();
  const y = n.clone().addScaledVector(x, -n.dot(x));
  if (y.lengthSq() < 1e-4) y.set(0, 1, 0).addScaledVector(x, -x.y);
  y.normalize();
  return new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y));
};

export function deitarNoAr(ossos, pose, k, { t = 0, mexe = 1, curva = 0 } = {}) {
  if (k <= 0) return pose;
  const soma = (n, x = 0, y = 0, z = 0, ty = 0, tz = 0) => { const p = (pose[n] ??= [0, 0, 0, 0, 0, 0]); p[0] += x; p[1] += y; p[2] += z; p[4] += ty; p[5] += tz; };
  const w = (Math.PI * 2) / VOO.periodo;
  const onda = (i, f = 1) => Math.sin(w * f * t - i * VOO.atraso) * mexe;
  soma('raiz', VOO.deita * k, 0, 0, (VOO.sobe + 0.03 * onda(0, 0.5)) * k, -VOO.volta * k);
  // The wave of the trunk goes from the head to the hips; the head turns less, it is looking at the other one.
  TRONCO.forEach((n, i) => { const j = TRONCO.length - 1 - i; soma(n, 0.45 * VOO.tronco * k * onda(j, 0.5), 0, VOO.tronco * (n === 'cabeca' ? 0.5 : 1) * k * onda(j) - 0.1 * curva * k); });
  soma('ventre', -0.1 * k); soma('peito', -0.2 * k); soma('pescoco', -0.42 * k); soma('nuca', -0.32 * k); soma('cabeca', -0.02 * k);
  for (const [x, l] of [['E', -1], ['D', 1]]) { // arms open and a little back, legs trailing: nothing holds the weight
    soma(`braco${x}`, 0.3 * k + 0.1 * k * onda(1 + l * 0.8), -0.2 * l * k, 0.05 * l * k);
    soma(`antebraco${x}`, 0.16 * k * onda(2 + l * 0.8));
    soma(`coxa${x}`, 0.62 * k + 0.1 * k * onda(4 + l), 0, 0.12 * l * k);
    soma(`canela${x}`, 0.5 * k + 0.14 * k * onda(5 + l));
    soma(`pe${x}`, 0.6 * k);
  }
  // Tail: each bone goes to where the wave says it points, whatever the coil was.
  const cauda = ossos.filter((o) => /^cauda\d/.test(o.n));
  if (cauda.length < 2) return pose;
  const dir = (o) => new Vector3(o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]).normalize();
  const enrola = new Vector3(); // the axis of the coil
  for (let i = 1; i < cauda.length; i++) enrola.add(new Vector3().crossVectors(dir(cauda[i - 1]), dir(cauda[i])));
  enrola.normalize();
  const raiz = pose.raiz;
  const e = new Euler(0, 0, 0, 'YXZ');
  let pai = new Quaternion().setFromEuler(e.set(raiz[0], raiz[1], raiz[2]));
  const lado = enrola.clone().applyQuaternion(pai);
  cauda.forEach((o, i) => {
    const f = (i + 1) / cauda.length;
    const a = VOO.cauda * (0.35 + 0.65 * f);
    const gira = a * onda(i + 3) + 0.35 * f * curva;
    const sobe = 0.12 + 0.3 * f + 0.4 * a * onda(i + 4, 0.5); // the tip a little higher than the hips
    const alvo = new Vector3(Math.sin(gira) * Math.cos(sobe), Math.sin(sobe), -Math.cos(gira) * Math.cos(sobe));
    const q = new Quaternion().setFromRotationMatrix(base(alvo, lado).multiply(base(dir(o), enrola).transpose()));
    const local = new Quaternion().slerp(pai.clone().invert().multiply(q), k);
    e.setFromQuaternion(local, 'YXZ');
    const antes = pose[o.n] ?? [0, 0, 0, 0, 0, 0];
    pose[o.n] = [e.x + antes[0] * (1 - k), e.y + antes[1] * (1 - k), e.z + antes[2] * (1 - k), 0, 0, 0];
    pai = pai.multiply(local);
  });
  return pose;
}
