import { test } from 'node:test';
import assert from 'node:assert/strict';
import { InputManager } from '../src/input/manager.js';

function navegador() {
  const ouvintes = {};
  globalThis.HTMLElement ??= class {};
  globalThis.window = { addEventListener: (t, f) => { ouvintes[t] = f; }, removeEventListener: () => {} };
  const pads = [];
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => pads } });
  const tecla = (tipo, code) => ouvintes[tipo]({ code, target: null, preventDefault() {}, repeat: false });
  return { tecla, pads, ouvintes };
}

// Regressão: com a máquina lenta, apertar e soltar entre dois quadros não fazia nada.
test('a key tap shorter than a frame still counts, and only once', () => {
  const { tecla } = navegador();
  const m = new InputManager();
  m.poll();
  tecla('keydown', 'KeyR');
  tecla('keyup', 'KeyR');
  const [p1] = m.poll();
  assert.equal(p1.held.jump, true);
  assert.equal(p1.pressed.jump, true);
  assert.equal(m.poll()[0].held.jump, false);
});

test('against the cpu player 1 also plays with the arrows; with two players the arrows belong to player 2', () => {
  const { tecla } = navegador();
  for (const sozinho of [true, false]) {
    const m = new InputManager({ sozinho });
    tecla('keydown', 'ArrowUp');
    const [p1, p2] = m.poll();
    assert.equal(p1.move.y, sozinho ? -1 : 0);
    assert.equal(p2.move.y, -1);
    tecla('keyup', 'ArrowUp');
  }
});

test('losing the focus releases every key', () => {
  const { tecla, ouvintes } = navegador();
  const m = new InputManager();
  tecla('keydown', 'KeyF');
  ouvintes.blur();
  assert.equal(m.poll()[0].held.attack, false);
});
