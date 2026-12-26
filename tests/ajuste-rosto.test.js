import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ajustar, escrever, ler, resolver } from '../scripts/lib/ajuste-rosto.js';

const ficha = { cranio: { boca_sobe: 0, nariz_sobe: 0, rosto: 0.88, gonio: 0.74, queixo: 0.2 }, rosto: { olho_x: 0.52 } };
// A made up face where one knob moves several measures, as in the real one, and not in a straight line.
const medir = async (lista) => lista.map((f) => {
  const r = ler(f, 'cranio.rosto');
  const b = ler(f, 'cranio.boca_sobe');
  return { altura: 0.7 * r + 0.05 * b, boca: 0.8 - 0.7 * b - 0.2 * b * b + 0.1 * (r - 0.88), nariz: 0.5 - 0.6 * ler(f, 'cranio.nariz_sobe') - 0.1 * b, maxilar: ler(f, 'cranio.gonio') * (1 - 0.3 * b), queixo: 0.3 + ler(f, 'cranio.queixo') };
});

test('the sheet is turned until the face has the measures of the anime', async () => {
  const alvo = { altura: 0.55, boca: 0.62, nariz: 0.45, maxilar: 0.7 };
  const { valores, depois } = await ajustar({ ficha, alvo, medir });
  for (const [k, v] of Object.entries(alvo)) assert.ok(Math.abs(depois[k] - v) < 0.01, `${k}: ${depois[k]} is not ${v}`);
  assert.deepEqual(Object.keys(valores).sort(), ['cranio.boca_sobe', 'cranio.gonio', 'cranio.nariz_sobe', 'cranio.rosto']);
  assert.equal(ficha.cranio.boca_sobe, 0, 'the sheet given is not touched');
});

test('a measure out of reach stops at the end of the knob and never gives a worse face', async () => {
  const { valores, antes, depois } = await ajustar({ ficha, alvo: { altura: 0.1 }, medir });
  assert.equal(valores['cranio.rosto'], 0.5);
  assert.ok(depois.altura < antes.altura);
});

test('with the drawn V the jaw is sharpened by `triangulo`, the only number that acts there', async () => {
  // Regression: `gonio` and `queixo` do nothing with `triangulo`, and turning them was a wasted round.
  const v = { cranio: { triangulo: true } };
  const { valores } = await ajustar({ ficha: v, alvo: { maxilar: 0.7, queixo: 0.4 }, medir: async (l) => l.map((f) => ({ maxilar: 0.77 * Number(f.cranio.triangulo), queixo: 0.5 })) });
  assert.deepEqual(Object.keys(valores), ['cranio.triangulo']);
  assert.ok(Math.abs(valores['cranio.triangulo'] - 0.7 / 0.77) < 0.02);
});

test('writes only the asked fields and solves a system with a dead knob', () => {
  assert.deepEqual(escrever({ a: 1 }, { 'rosto.boca': 2 }), { a: 1, rosto: { boca: 2 } });
  assert.deepEqual(resolver([[2, 0], [0, 0]], [4, 3]), [2, 0]);
});
