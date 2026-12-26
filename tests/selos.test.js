import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pronto, travadas } from '../scripts/lib/selos.js';

const ficha = { altura: 1.6, corpo: { muscle: 0.1 }, porte: {}, estilo: {}, rosto: { queixo: 1 }, traje: { manga: 0.2 } };

test('a sealed body cannot be remodelled, and the face and the clothes still can (D-124)', () => {
  const selada = { ...ficha, selos: { corpo: '2026-12-26' } };
  assert.deepEqual(travadas(selada, { ...selada, corpo: { muscle: 0.2 }, altura: 1.7 }), ['altura', 'corpo']);
  assert.deepEqual(travadas(selada, { ...selada, rosto: { queixo: 2 }, traje: { manga: 0 } }), []);
  assert.deepEqual(travadas(ficha, { ...ficha, altura: 1.7 }), [], 'without a seal everything is free');
});

test('a character with the three seals is ready and nothing in it changes', () => {
  const selada = { ...ficha, selos: { corpo: 'x', rosto: 'x', roupa: 'x' } };
  assert.equal(pronto(selada), true);
  assert.equal(pronto({ ...ficha, selos: { corpo: 'x' } }), false);
  assert.deepEqual(travadas(selada, { ...selada, visual: 'outro' }), ['visual']);
});
