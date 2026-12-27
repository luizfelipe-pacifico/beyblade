import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMA_ARENA } from '../src/content/arenas-3d.js';
import { DO_ELEMENTO } from '../src/render/arsenal-3d.js';
import { COM_FORMA, crista, engolida, pecasDa } from '../src/render/assinatura-3d.js';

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

// Regressão (O-86, O-87): o grifo era o funil da Dragoon em lilás, o vulcão mal passava dos bladers e a água parecia um aquário.
test('the griffin whirls feathers, the volcano towers and the wave has a low and a high side', () => {
  assert.ok(pecasDa('pena', 2, 1).filter((p) => p.forma === 'pena').length >= 30);
  assert.ok(pecasDa('terra', 2, 1).find((p) => p.forma === 'monte').tam[1] > 3);
  const alturas = Array.from({ length: 21 }, (_, i) => crista(i / 20));
  assert.ok(alturas.every((y) => y > 0) && Math.min(...alturas) < 0.3 * Math.max(...alturas));
});

// As fitas da Black Dranzer tinham uma cor só de ponta a ponta e pareciam confete (D-216).
test('the stolen beasts start in their own colour and are swallowed by the black fire', () => {
  assert.equal(engolida('#7cff4a', 0), '#7cff4a');
  const topo = parseInt(engolida('#7cff4a', 1).slice(1), 16);
  assert.ok((topo >> 16) < 60 && ((topo >> 8) & 255) < 40, engolida('#7cff4a', 1));
});
