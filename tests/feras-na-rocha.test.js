import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { alturaDaRocha, alturaDoPiso } from '../src/content/arenas-3d.js';
import { cenario } from '../src/content/cenarios.js';
import { FerasSolidas } from '../src/render/feras-solidas.js';

test('the solid beasts step on the rock, not inside it (D-263)', () => {
  const { rocha } = cenario('estadio-ayers-rock').regras;
  const f = new FerasSolidas(new Scene(), 1, false, (r) => alturaDoPiso(r) + alturaDaRocha(r, rocha));
  f.meio = { x: 0, z: 0 };
  assert.ok(Math.abs(f.noMundo([0, 0, 0], 'arena').y - 1 - alturaDaRocha(0, rocha)) < 1e-9);
  assert.equal(new FerasSolidas(new Scene(), 1, false).piso(0, 0), 0);
});
