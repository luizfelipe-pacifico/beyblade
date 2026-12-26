import test from 'node:test';
import assert from 'node:assert/strict';
import { andarAte, chegadaDe, ENTRADA, medirPassada, percursoDe, planoDaEntrada, pontoNoCaminho } from '../src/game/entrada-3d.js';
import { cenario3d } from '../src/content/arenas-3d.js';
import { CENARIOS } from '../src/content/cenarios.js';
import { CLIPES } from '../src/content/personagens-3d.js';

const CAMINHO = [[-10.4, 0, 0], [-4, 0, 0], [-3.5, 0.5, 0], [-1.6, 0.5, 0]];

test('the blader walks along the path, goes up the step and ends on the mark (D-134)', () => {
  assert.deepEqual(pontoNoCaminho(CAMINHO, 0), CAMINHO.at(-1));
  assert.deepEqual(pontoNoCaminho(CAMINHO, 99), CAMINHO[0]);
  const meio = pontoNoCaminho(CAMINHO, 1.9 + Math.hypot(0.5, 0.5) / 2);
  assert.ok(Math.abs(meio[1] - 0.25) < 1e-9 && Math.abs(meio[0] + 3.75) < 1e-9);
  assert.equal(percursoDe(CAMINHO), ENTRADA.percurso);
  assert.equal(percursoDe([[-3, 0, 0], [-1.6, 0, 0]]), 1.4);
});

test('the walk never goes back, never jumps, and slows down to a stop on the mark', () => {
  for (const percurso of [0.5, 1.4, ENTRADA.percurso]) for (const i of [0, 1]) {
    const fim = chegadaDe(percurso, i);
    let antes = 0;
    for (let t = 0; t <= fim + 0.5; t += 1 / 60) {
      const { andou } = andarAte(t, percurso, i);
      assert.ok(andou >= antes - 1e-9 && andou - antes <= ENTRADA.velocidade / 60 + 1e-9, `${percurso} m at ${t.toFixed(2)} s`);
      antes = andou;
    }
    assert.ok(Math.abs(antes - percurso) < 1e-9);
    assert.ok(percurso - andarAte(fim - 1 / 60, percurso, i).andou < 0.001);
    assert.equal(andarAte(fim + 1, percurso, i).andando, false);
  }
});

test('the camera shows each blader and then the place, before anyone stops', () => {
  const p = ENTRADA.percurso;
  assert.deepEqual([0, 2, chegadaDe(p)].map((t) => planoDaEntrada(t, p)), ['blader1', 'blader2', 'lugar']);
  assert.ok(ENTRADA.fim > ENTRADA.preparo + ENTRADA.atraso, 'the bey is on the launcher before the battle');
  assert.equal(CLIPES.preparo.depois, 'pronto');
});

// Two legs that swing like the clip `andando`.
const perna = 0.7;
const amostras = Array.from({ length: 60 }, (_, i) => {
  const s = 0.49 * Math.sin((i / 60) * 2 * Math.PI);
  const sobe = (v) => 0.12 * Math.max(0, v);
  const c = Math.cos((i / 60) * 2 * Math.PI);
  return [[perna * Math.sin(s), perna * (1 - Math.cos(s)) + sobe(c)], [-perna * Math.sin(s), perna * (1 - Math.cos(s)) + sobe(-c)]];
});

test('the foot on the ground does not slide while the body goes forward', () => {
  const passada = medirPassada(amostras);
  assert.ok(passada.ciclo > 1.1 && passada.ciclo < 1.7, `${passada.ciclo} m`);
  let escorregou = 0;
  let total = 0;
  for (let d = 0; d < passada.ciclo; d += 0.01) {
    const [a, b] = [d, d + 0.01].map((x) => amostras[Math.floor(passada.fase(x) * 60 + 1e-6) % 60]);
    const pe = a[0][1] <= a[1][1] ? 0 : 1;
    escorregou += b[pe][0] - a[pe][0] + 0.01;
    total += 0.01;
  }
  assert.ok(Math.abs(escorregou) / total < 0.12, `${((escorregou / total) * 100).toFixed(1)}% of the way`);
});

test('the phase follows the distance and starts over at each cycle', () => {
  const p = medirPassada(amostras);
  let antes = -1;
  for (let d = 0; d < p.ciclo - 1e-6; d += 0.02) { const f = p.fase(d); assert.ok(f > antes && f < 1); antes = f; }
  assert.ok(Math.abs(p.fase(p.ciclo * 3 + 0.2) - p.fase(0.2)) < 1e-9);
  for (const f of [0, 0.3, 0.7]) assert.ok(Math.min(...amostras[Math.round(f * 60)].map((x) => x[1])) + p.altura(f) < 1e-9);
});

// The selection sends the slug of the place, not the whole scenario.
test('the match knows by the slug which places have a 3D entrance', () => {
  for (const c of CENARIOS) assert.equal(cenario3d(c.slug), true, c.slug);
  for (const s of ['rom-0', 'aleatoria', 'prototipo', 'toString', null, undefined]) assert.equal(cenario3d(s), false, String(s));
});
