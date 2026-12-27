import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FERAS_3D } from '../src/content/feras-3d.js';
import { CORPO, gesto } from '../src/render/gesto-da-fera.js';
import { DURA, GOLPES_DA_FERA } from '../src/render/golpe-da-fera.js';
import { ESQUELETOS, MAX_OSSOS, matrizes, ossosDa, pesos } from '../src/render/ossos-da-fera.js';

// The bit beasts were stiff: they breathed, but no leg, neck or wing moved (D-203).
const FERAS = Object.keys(FERAS_3D);
// Where the tip of a bone goes in a pose.
function ponta(ossos, m, nome) {
  const i = ossos.findIndex((o) => o.n === nome);
  const [x, y, z] = ossos[i].b;
  return [0, 1, 2].map((k) => m[i * 16 + k] * x + m[i * 16 + 4 + k] * y + m[i * 16 + 8 + k] * z + m[i * 16 + 12 + k]);
}
const lugar = (fera, estado, nome) => { const o = ossosDa(fera); return ponta(o, matrizes(o, gesto(fera, estado)), nome); };
const longe = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('every beast has a skeleton with parents before their children, and it fits in the shader', () => {
  assert.deepEqual(Object.keys(CORPO).sort(), FERAS.slice().sort());
  for (const f of [...FERAS, 'dragoon-projeto']) {
    const ossos = ossosDa(f);
    assert.ok(ossos.length <= MAX_OSSOS, `${f}: ${ossos.length} ossos`);
    ossos.forEach((o, i) => assert.ok(o.pai < i && (o.pai >= 0 || o.p === null), `${f}: ${o.n} sem pai antes dele`));
    assert.equal(new Set(ossos.map((o) => o.n)).size, ossos.length, `${f}: osso repetido`);
    for (const n of ['raiz', 'peito', 'pescoco', 'cabeca', 'mandibula']) assert.ok(ossos.some((o) => o.n === n), `${f} sem ${n}`);
  }
});

test('the skeleton follows the model when the exporter moves it to the centre', () => {
  const rosto = [0.1, 0.78, 0.89];
  const [a, b] = [ossosDa('driger')[0], ossosDa('driger', rosto)[0]];
  const [x, y, z] = ESQUELETOS.driger.rosto;
  assert.ok(longe(b.a.map((v, i) => v - a.a[i]), [rosto[0] - x, rosto[1] - z, rosto[2] + y]) < 1e-9);
});

test('without a pose nothing leaves its place', () => {
  const o = ossosDa('zeus');
  const m = matrizes(o, {});
  for (const x of o) assert.ok(longe(ponta(o, m, x.n), x.b) < 1e-6, x.n);
});

test('the weights of every vertex add up to one, and a claw moves as one piece', () => {
  const o = ossosDa('driger');
  const pata = o.find((x) => x.n === 'maoE').b;
  const x = Float32Array.from([...pata, pata[0], pata[1], pata[2] + 0.05, pata[0], pata[1] - 0.02, pata[2] + 0.09, 0, 0.9, 0]);
  for (const material of ['pele', 'garras']) {
    const { w } = pesos(o, { x, indice: [0, 1, 2], material });
    for (let v = 0; v < 4; v++) assert.ok(Math.abs(w[v * 4] + w[v * 4 + 1] + w[v * 4 + 2] + w[v * 4 + 3] - 1) < 1e-5);
  }
  const { i, w } = pesos(o, { x, indice: [0, 1, 2], material: 'garras' });
  assert.equal(o[i[0]].n, 'maoE');
  assert.deepEqual([...i.slice(0, 4), ...w.slice(0, 4)], [...i.slice(8, 12), ...w.slice(8, 12)]);
});

test('running moves the paws, and the tiger leaps: front paws ahead, back paws behind, body up', () => {
  for (const f of FERAS.filter((x) => CORPO[x] === 'quatro')) {
    const [a, b] = [0, Math.PI].map((fase) => lugar(f, { passo: 1, corre: 1, fase: fase + Math.PI / 2 }, 'maoE'));
    assert.ok(longe(a, b) > 0.4, `${f}: a pata anda só ${longe(a, b).toFixed(2)} m`);
    const [solo, voo] = [0, 0.37].map((k) => ['maoD', 'peE', 'raiz'].map((n) => lugar(f, k ? { golpe: 'bote', k } : {}, n)));
    assert.ok(voo[0][2] > solo[0][2] + 0.05 && voo[1][2] < solo[1][2] - 0.2, `${f}: salta esticado`);
    assert.ok(voo[2][1] > solo[2][1], `${f}: sai do chão`);
  }
});

test('who has wings beats them, harder when flying', () => {
  for (const f of ['dranzer', 'black-dranzer', 'falborg', 'griffolyon', 'gaia-dragoon', 'zeus']) {
    const curso = (voa) => { const y = Array.from({ length: 80 }, (_, i) => lugar(f, { t: i * 0.03, voa }, 'asa3D')[1]); return Math.max(...y) - Math.min(...y); };
    assert.ok(curso(0) > 0.2, `${f}: a asa sobe e desce só ${curso(0).toFixed(2)} m`);
    assert.ok(curso(1) > curso(0) * 1.5, f);
  }
});

test('the roar opens the mouth and lifts the head', () => {
  for (const f of FERAS) {
    const [q, r] = [{ mexe: 0 }, { mexe: 0, rugido: 1 }].map((e) => gesto(f, e));
    assert.ok(r.mandibula[0] - q.mandibula[0] > 0.5, f);
    assert.ok(r.pescoco[0] + r.cabeca[0] < -0.3, f);
  }
});

test('every blow of every beast moves its own bones and ends where it began', () => {
  for (const f of FERAS) {
    const nomes = new Set(ossosDa(f).map((o) => o.n));
    for (const golpe of GOLPES_DA_FERA[f]) {
      assert.ok(DURA[golpe]);
      const meio = gesto(f, { golpe, k: 0.36, mexe: 0 });
      const parada = gesto(f, { mexe: 0 });
      const mexeu = [...nomes].filter((n) => Math.hypot(...(meio[n] ?? [0]).slice(0, 3).map((v, i) => v - (parada[n]?.[i] ?? 0))) > 0.15);
      assert.ok(mexeu.length >= 4, `${f} ${golpe}: só ${mexeu}`);
      for (const n of nomes) assert.ok(Math.hypot(...(gesto(f, { golpe, k: 0.999, mexe: 0 })[n] ?? [0]).slice(0, 3).map((v, i) => v - (parada[n]?.[i] ?? 0))) < 0.05, `${f} ${golpe}: ${n} não volta`);
    }
  }
});
