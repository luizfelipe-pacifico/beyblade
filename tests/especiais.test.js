import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atuacao, CENAS_DAS_FERAS, feraDaBey, nomeDoGolpe, planoDoVideo, ROTEIRO } from '../src/content/especiais.js';
import { FERAS_3D } from '../src/content/feras-3d.js';

test('there are 11 videos, one scene per bit beast and not per bey (D-136)', () => {
  assert.equal(Object.keys(CENAS_DAS_FERAS).length, 11);
  assert.deepEqual(Object.keys(CENAS_DAS_FERAS).sort(), Object.keys(FERAS_3D).sort());
});

test('each bey knows its beast, even with a longer or a shared name', () => {
  const casos = { 'dragoon-ms-ultimate-version': 'dragoon', 'gaia-dragoon-g': 'gaia-dragoon', 'master-dragoon': 'dragoon', 'black-dranzer': 'black-dranzer', 'dranzer-f@kai-hiwatari': 'dranzer', 'galeon-2-eg': 'galeon', zeus: 'zeus', 'wolborg-4': 'wolborg' };
  for (const [bey, fera] of Object.entries(casos)) assert.equal(feraDaBey(bey), fera, bey);
  assert.equal(feraDaBey('dragoonx'), null);
  assert.equal(feraDaBey(undefined), null);
});

test('the name on the screen is the one of the anime, without the notes of the catalog', () => {
  assert.equal(nomeDoGolpe('Great Cutter (Gōten Hadan)'), 'Great Cutter');
  assert.equal(nomeDoGolpe('Galaxy Storm'), 'Galaxy Storm');
  assert.equal(nomeDoGolpe(null), 'Ataque especial');
});

test('in the video the beast walks in, stops and only then roars', () => {
  assert.ok(atuacao(0).falta > 3 && atuacao(0).passo === 1 && atuacao(0).rugido === 0);
  let antes = Infinity;
  for (let t = 0; t <= ROTEIRO.fim; t += 0.05) {
    const a = atuacao(t);
    assert.ok(a.falta <= antes + 1e-9 && a.falta > -1e-6, `andou para trás em ${t}`);
    antes = a.falta;
    if (a.rugido > 0) assert.ok(a.passo === 0 && a.falta < 1e-6, `rugiu andando em ${t}`);
  }
  assert.ok(atuacao(ROTEIRO.ruge + 0.3).rugido > 0.9);
  assert.deepEqual([0, 2, 3, 5].map(planoDoVideo), ['lugar', 'passos', 'chega', 'rosto']);
});
