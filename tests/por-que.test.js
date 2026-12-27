import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarMemoria, lembrar, porQue } from '../src/game/por-que.js';

const beys = (a, b) => [{ slot: 0, spin: a }, { slot: 1, spin: b }];

// Regressão (O-11): os dois marcavam 0 no painel e a tela não dizia por que um venceu.
test('the end of the round says why: what threw the bey out, or how much spin was left', () => {
  const m = criarMemoria();
  lembrar(m, { type: 'golpe', slot: 0, nome: 'Gatling Claw' }, 100);
  lembrar(m, { type: 'golpeAcerta', slot: 0, alvo: 1 }, 110);
  assert.equal(porQue({ winner: 1, finish: 'ringout' }, beys(0.5, 0.6), m, 150, ['Ray', 'Kai']), 'Kai foi para fora com Gatling Claw');
  assert.equal(porQue({ winner: 1, finish: 'ringout' }, beys(0.5, 0.5), m, 900, ['Ray', 'Kai']), 'Kai saiu da arena com 8000 de giro', 'pancada velha não conta');
  assert.match(porQue({ winner: 2, finish: 'spin' }, beys(0, 0.01), m, 900, ['Ray', 'Kai']), /^Ray parou primeiro, por um fio: sobravam 160 /);
  assert.match(porQue({ winner: 2, finish: 'spin' }, beys(0, 0.2), m, 900, ['Ray', 'Kai']), /^Ray parou primeiro: sobravam 3200 /);
  assert.match(porQue({ winner: 1, finish: 'decision' }, beys(0.2, 0.1), m, 900, ['Ray', 'Kai']), /3200 contra 1600/);
  assert.equal(porQue({ winner: 0, finish: 'draw' }, beys(0, 0), m, 900, ['Ray', 'Kai']), 'As duas ao mesmo tempo');
});

test('a hit of the last round is not remembered, and a miss of the supreme beast is not a cause', () => {
  const m = criarMemoria();
  lembrar(m, { type: 'supremaBate', slot: 0, pegou: false }, 10);
  assert.equal(m.levou[1], null);
  lembrar(m, { type: 'critical', slot: 1 }, 20);
  assert.equal(m.levou[0].causa, 'um choque crítico');
  lembrar(m, { type: 'roundStart' }, 30);
  assert.deepEqual(m.levou, [null, null]);
});
