import { test } from 'node:test';
import assert from 'node:assert/strict';
import { automaticas, completa, criarTrio, desfazer, escolhaDaCpu, escolher, fecharRodada, livres, sortearFaltantes } from '../src/game/trio.js';

const rodada = (t, a, b) => fecharRodada(escolher(escolher(t, 0, a), 1, b));

test('a bey that already fought is out until the three have fought (D-163)', () => {
  let t = rodada(criarTrio(), 0, 2);
  assert.deepEqual([livres(t, 0), livres(t, 1)], [[1, 2], [0, 1]]);
  assert.equal(escolher(t, 0, 0), t, 'usada não entra');
  t = rodada(t, 1, 0);
  assert.deepEqual(automaticas(t).escolha, [2, 1], 'com uma só, ninguém precisa apertar');
  t = fecharRodada(automaticas(t));
  assert.deepEqual(livres(t, 0), [0, 1, 2]);
  t = rodada(t, 1, 1);
  assert.deepEqual(livres(t, 0), [0, 2], 'a volta nova recomeça a conta');
});

test('a choice is final once the other player has chosen', () => {
  let t = escolher(criarTrio(), 0, 1);
  assert.equal(escolher(t, 0, 2), t, 'trocar pede desfazer antes');
  assert.equal(desfazer(t, 0).escolha[0], null);
  t = escolher(t, 1, 0);
  assert.equal(desfazer(t, 0), t);
  assert.ok(completa(t));
});

test('when the time is up, a draw fills only who did not choose', () => {
  const t = sortearFaltantes(escolher(rodada(criarTrio(), 0, 0), 0, 2), () => 0.99);
  assert.deepEqual(t.escolha, [2, 2]);
});

test('a strong CPU picks against what is left and a weak one mostly draws', () => {
  const tipos = [['stamina', 'stamina', 'stamina'], ['defense', 'balance', 'attack']];
  let n = 0;
  const seq = (i) => ((i * 7919) % 1000) / 1000;
  const acertos = (nivel) => { let ok = 0; for (let i = 0; i < 400; i++) if (escolhaDaCpu(criarTrio(), 1, { nivel, tipos, random: () => seq(n++) }) === 2) ok++; return ok / 400; };
  const [facil, mestre] = [acertos(1), acertos(5)];
  assert.ok(mestre > 0.85 && facil < 0.6, `${facil} ${mestre}`);
});
