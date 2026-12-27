import test from 'node:test';
import assert from 'node:assert/strict';
import { alturaDaRocha, alturaDoPiso, FORMA_ARENA } from '../src/content/arenas-3d.js';
import { cenario } from '../src/content/cenarios.js';
import { alturaQueVe } from '../src/render/por-cima-da-rocha.js';

const { rocha } = cenario('estadio-ayers-rock').regras;
const raio = rocha.r * FORMA_ARENA.raio;
const piso = (r) => alturaDoPiso(r) + alturaDaRocha(r, rocha);

test('the lens rises until the rock no longer hides the bey behind it (D-263)', () => {
  const bey = { x: 0, y: piso(raio * 1.1), z: -raio * 1.1 };
  const lente = { x: 0, y: 0.2, z: raio * 1.8 };
  const y = alturaQueVe(lente, [bey], piso, { raio });
  assert.ok(y > lente.y + 0.1, `${y}`);
  for (let i = 0; i <= 100; i++) {
    const k = i / 100;
    const r = Math.hypot(0, lente.z + (bey.z - lente.z) * k);
    if (r < raio) assert.ok(y + (bey.y + 0.03 - y) * k >= piso(r), `tapada em ${k}`);
  }
});

test('with the bey in sight the lens stays where it is, and it never climbs without limit', () => {
  const lente = { x: 0, y: 0.2, z: raio * 1.8 };
  assert.equal(alturaQueVe(lente, [{ x: 0, y: piso(raio * 1.3), z: raio * 1.3 }], piso, { raio }), 0.2);
  assert.equal(alturaQueVe({ ...lente, y: 0.01, z: raio * 1.02 }, [{ x: 0, y: 0, z: -raio * 1.02 }], piso, { raio, teto: 0.5 }) <= 0.51, true);
});
