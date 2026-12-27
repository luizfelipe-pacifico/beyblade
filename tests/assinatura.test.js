import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMA_ARENA } from '../src/content/arenas-3d.js';
import { DO_ELEMENTO } from '../src/render/arsenal-3d.js';
import { COM_FORMA, pecasDa } from '../src/render/assinatura-3d.js';

// Regressão (D-207): os onze golpes principais eram o mesmo funil com outra cor.
test('every main attack but the hurricane has a shape of its own', () => {
  const desenhos = Object.values(DO_ELEMENTO);
  assert.equal(new Set(desenhos).size, 11);
  assert.deepEqual(desenhos.filter((d) => !COM_FORMA.includes(d)), ['vento']);
  const retrato = (d) => { const p = pecasDa(d, 1.5, 1); const n = {}; for (const x of p) n[x.forma] = (n[x.forma] ?? 0) + 1; return JSON.stringify(n); };
  assert.equal(new Set(COM_FORMA.map(retrato)).size, COM_FORMA.length);
});

test('the shapes are finite, grow from nothing and leave the middle of the arena in sight', () => {
  for (const d of COM_FORMA) for (const t of [0, 0.4, 1.5, 6]) {
    for (const p of pecasDa(d, t, 1, 0.7)) {
      assert.ok([p.x, p.y, p.z, p.a, p.inclina, ...p.tam].every(Number.isFinite), `${d} ${p.forma}`);
      if (p.rente) assert.ok(Math.hypot(p.x, p.z) > FORMA_ARENA.raio * 0.7, `${d} ${p.forma} em cima das beys`);
    }
    assert.ok(pecasDa(d, t, 0).every((p) => Math.min(...p.tam) < 0.001 || p.forma === 'monte' || Math.abs(p.tam[1]) < 0.001), `${d} some por inteiro`);
  }
});
