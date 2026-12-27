import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comoSoltar, TECNICA_DA_FERA } from '../src/content/poderes.js';
import { TECNICAS } from '../src/sim/tecnicas-fera.js';

// Regressão (O-23): a técnica do acelerador é o golpe mais forte e a luta não contava que ela existe.
test('every beast with a technique tells how to do it, with the key of who plays', () => {
  for (const fera of Object.keys(TECNICAS)) {
    assert.match(comoSoltar(fera).como, /R2/, fera);
    assert.match(comoSoltar(fera, 'V').como, /\bV\b/, fera);
    assert.ok(!comoSoltar(fera, 'V').como.includes('R2') && comoSoltar(fera).nome === TECNICA_DA_FERA[fera].nome);
  }
  assert.equal(comoSoltar('nenhuma'), null);
});
