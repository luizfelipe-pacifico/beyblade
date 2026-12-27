import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aoMudarAjustes, efeitos, limpar, mudarAjustes, PADRAO } from '../src/game/ajustes.js';

test('broken or unknown settings fall back to the default, field by field', () => {
  assert.deepEqual(limpar(null), PADRAO);
  assert.deepEqual(limpar({ musica: 99, efeitos: 3, tremor: 'sim', lixo: 1 }), { ...PADRAO, efeitos: 3 });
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

test('the pace of the fight is one of three, and the default is slower than before (D-265)', async () => {
  const { RITMOS } = await import('../src/game/ajustes.js');
  assert.equal(limpar({ ritmo: 'voando' }).ritmo, 'normal');
  assert.equal(limpar({ ritmo: 'calmo' }).ritmo, 'calmo');
  assert.ok(RITMOS.calmo < RITMOS.normal && RITMOS.normal < 1 && RITMOS.rapido === 1);
});
