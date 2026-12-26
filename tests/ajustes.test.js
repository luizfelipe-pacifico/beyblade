import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aoMudarAjustes, efeitos, limpar, mudarAjustes, PADRAO } from '../src/game/ajustes.js';

test('broken or unknown settings fall back to the default, field by field', () => {
  assert.deepEqual(limpar(null), PADRAO);
  assert.deepEqual(limpar({ musica: 99, efeitos: 3, tremor: 'sim', video: 'x', lixo: 1 }), { ...PADRAO, efeitos: 3 });
});

test('changing a setting takes effect at once and tells who is listening', () => {
  let visto;
  const parar = aoMudarAjustes((a) => { visto = a; });
  mudarAjustes({ efeitos: 5 });
  assert.equal(efeitos(), 0.5);
  assert.equal(visto.efeitos, 5);
  parar();
  mudarAjustes({ efeitos: 10 });
  assert.equal(visto.efeitos, 5);
});
