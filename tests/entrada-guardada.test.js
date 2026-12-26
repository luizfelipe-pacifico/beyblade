import assert from 'node:assert/strict';
import { test } from 'node:test';
import { entregar, guardar } from '../src/input/frame.js';

const f = (held = {}, pressed = {}, move = { x: 0, y: 0 }) => ({ held, pressed, move, gesto: { x: 0, y: 0 } });

// Regressão: num quadro sem tick da simulação (monitor de 144 Hz, câmera lenta, congelamento da pancada) o aperto sumia.
test('a button tapped in a frame without a simulation tick still reaches the next tick, once', () => {
  let g = guardar(null, f({ attack: true }, { attack: true }));
  g = guardar(g, f({ attack: false }, {}, { x: 1, y: 0 })); // já soltou, e a simulação ainda não andou
  const [primeiro, depois] = [entregar(g, true), entregar(g, false)];
  assert.equal(primeiro.pressed.attack, true);
  assert.equal(primeiro.held.attack, true, 'segurar e soltar é o que faz a investida sair');
  assert.deepEqual(primeiro.move, { x: 1, y: 0 }, 'a direção é a de agora');
  assert.ok(!depois.pressed.attack && !depois.held.attack);
});
