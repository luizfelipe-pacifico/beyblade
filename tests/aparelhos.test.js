import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distribuirControles, gravarAparelhos, lerAparelhos, proximoAparelho, usaTeclado } from '../src/input/devices.js';

test('automatic keeps port 1 for player 1 and port 2 for player 2', () => {
  assert.deepEqual(distribuirControles(['auto', 'auto'], [true, true]), [0, 1]);
  assert.deepEqual(distribuirControles(['auto', 'auto'], [true, false]), [0, null]);
  assert.deepEqual(distribuirControles(['auto', 'auto'], []), [null, null]);
});

test('with one player on the keyboard, the only pad goes to the other one, in any port (D-135)', () => {
  assert.deepEqual(distribuirControles(['teclado', 'auto'], [true]), [null, 0]);
  assert.deepEqual(distribuirControles(['controle', 'teclado'], [false, false, true]), [2, null]);
  // Quem ficou no controle continua com o seu: antes o P2 trocava de controle quando o P1 ia para o teclado.
  assert.deepEqual(distribuirControles(['teclado', 'auto'], [true, true]), [null, 1]);
  assert.deepEqual(distribuirControles(['auto', 'teclado'], [true, true]), [0, null]);
  assert.deepEqual(distribuirControles(['teclado', 'teclado'], [true, true]), [null, null]);
});

test('who picked the pad and has none connected is never stuck', () => {
  assert.equal(usaTeclado('controle', null), true);
  assert.equal(usaTeclado('controle', 0), false);
  assert.equal(usaTeclado('auto', 0), true);
});

test('the choice is saved, and a broken value becomes automatic', () => {
  const m = new Map();
  const guarda = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.deepEqual(lerAparelhos(guarda), ['auto', 'auto']);
  gravarAparelhos(['teclado', 'controle'], guarda);
  assert.deepEqual(lerAparelhos(guarda), ['teclado', 'controle']);
  m.set([...m.keys()][0], '["constructor"');
  assert.deepEqual(lerAparelhos(guarda), ['auto', 'auto']);
  assert.deepEqual(['auto', 'teclado', 'controle'].map(proximoAparelho), ['teclado', 'controle', 'auto']);
});
