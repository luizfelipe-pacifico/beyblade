import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cobras } from '../src/render/mistura-3d.js';

// D-225: a hélice dupla sobe depois que as duas metades se chocam e sai antes de a câmera voltar para as beys.
test('the double helix climbs after the crash, is whole for a moment and leaves the fight clear', () => {
  assert.equal(cobras(0.8).forca, 0, 'espera o choque das metades');
  for (let t = 0.9; t < 1.9; t += 0.1) assert.ok(cobras(t + 0.1).sobe >= cobras(t).sobe, 'a cabeça nunca desce');
  assert.ok(cobras(2).sobe > 0.99 && cobras(2.3).forca > 0.99, 'inteira na tela');
  assert.equal(cobras(3).forca, 0);
});
