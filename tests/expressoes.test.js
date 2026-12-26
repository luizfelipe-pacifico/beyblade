import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXPRESSOES, piscada, rostoEm, silabas } from '../src/content/expressoes.js';
import { CLIPES } from '../src/content/personagens-3d.js';

const dezSegundos = Array.from({ length: 1001 }, (_, i) => i / 100);

test('every clip has a facial expression that exists', () => {
  for (const [nome, clipe] of Object.entries(CLIPES)) {
    assert.ok(Object.hasOwn(EXPRESSOES, clipe.expressao ?? ''), `${nome}: ${clipe.expressao}`);
  }
});

test('syllables and blinks stay between 0 and 1', () => {
  for (const f of [silabas, piscada]) {
    const v = dezSegundos.map(f);
    assert.ok(Math.min(...v) >= 0 && Math.max(...v) <= 1, f.name);
  }
  assert.ok(Math.max(...dezSegundos.map(piscada)) > 0.9, 'the eyes close when blinking');
});

test('the talking mouth opens and closes several times in 10 s', () => {
  const abre = dezSegundos.map((t) => rostoEm('fala', t)[0]);
  const [min, max] = [Math.min(...abre), Math.max(...abre)];
  assert.ok(max > 2.5 * min && max > 5, `${min} a ${max} graus`);
  const meio = (min + max) / 2;
  const viradas = abre.filter((a, i) => i && (a > meio) !== (abre[i - 1] > meio)).length;
  assert.ok(viradas >= 10, `${viradas} viradas`);
});

test('a still face does not depend on the time (photos and reduced motion)', () => {
  for (const nome of Object.keys(EXPRESSOES)) {
    for (const t of [0.05, 1.3, 7.7]) assert.deepEqual(rostoEm(nome, t, true), rostoEm(nome, 0, true), nome);
  }
});

test('an unknown expression falls back to neutral', () => {
  for (const nome of ['nenhuma', undefined, null]) assert.deepEqual(rostoEm(nome, 1), rostoEm('neutro', 1));
});

test('the mouth never opens too wide, not even in a shout (D-113)', () => {
  // Regression: the shout opened the jaw 15 degrees, the laugh 11 and the talk up to 12, and the mouth took half the face.
  for (const nome of Object.keys(EXPRESSOES)) {
    const abre = [0, ...dezSegundos].map((t, i) => rostoEm(nome, t, i === 0)[0]);
    assert.ok(Math.max(...abre) <= 9, `${nome}: ${Math.max(...abre).toFixed(1)} graus`);
  }
  assert.ok(EXPRESSOES.grito.abre > EXPRESSOES.alegria.abre && EXPRESSOES.alegria.abre > EXPRESSOES.sorriso.abre, 'a shout still opens more than a laugh, and a laugh more than a smile');
});

test('an angry brow comes down close to the eye, not over the iris', () => {
  // Regression: in the shout the inner end of the brow went down 0.13 of half a face and crossed the iris.
  for (const [nome, { sobrancelha: [sobe, graus] }] of Object.entries(EXPRESSOES)) {
    const desce = -sobe + 0.24 * Math.sin((Math.max(0, graus) * Math.PI) / 180); // the brow turns around its middle
    assert.ok(desce <= 0.09, `${nome}: ${desce.toFixed(2)}`);
  }
});
