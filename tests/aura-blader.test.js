import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forcaDaAura } from '../src/render/aura-blader.js';

// D-220: no anime, quem solta o golpe queima no elemento da fera.
test('the blader burns with the main attack, in the last chance and when the match is won, and nobody else does', () => {
  const s = { phase: 'battle', ambiente: null, beys: [{ virada: 0 }, { virada: 0 }] };
  assert.equal(forcaDaAura(s, 0), 0);
  s.ambiente = { slot: 1, t: 8.5, total: 9 };
  assert.equal(forcaDaAura(s, 1), 1);
  assert.equal(forcaDaAura(s, 0), 0);
  s.ambiente.t = 3;
  assert.ok(forcaDaAura(s, 1) > 0 && forcaDaAura(s, 1) < 0.5, 'baixa enquanto a arena é dela');
  s.beys[0].virada = 5;
  assert.ok(forcaDaAura(s, 0) > 0.5);
  assert.equal(forcaDaAura({ ...s, phase: 'roundOver' }, 0), 0);
  assert.deepEqual([0, 1].map((i) => forcaDaAura({ ...s, phase: 'roundOver' }, i, { slot: 1, estourou: true })), [0, 1]);
});
