import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cabeNaLente } from '../src/render/monstro-3d.js';

// D-214: uma pedra do tornado passava colada na lente e cobria a bey e o painel.
test('rubble beside the lens shrinks until it no longer covers the fight, and far away it keeps its size', () => {
  for (const tamanho of [0.03, 0.1, 0.22]) {
    assert.equal(cabeNaLente(tamanho, 6), 1);
    for (const longe of [0.05, 0.3, 0.8, 1.5]) assert.ok((tamanho * cabeNaLente(tamanho, longe)) / longe <= 0.0751, `${tamanho} a ${longe} m`);
  }
});
