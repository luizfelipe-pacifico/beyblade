import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OLHOS } from '../src/content/olhos.js';
import { roster } from '../src/content/roster.js';
import { pontosDoTriangulo } from '../src/game/triangulo.js';

test('every blader has the eye position for the countdown cut-in (D-146)', () => {
  assert.deepEqual(Object.keys(OLHOS).sort(), roster.map((c) => c.slug).sort());
  for (const [slug, [x, y]] of Object.entries(OLHOS)) assert.ok(x > 25 && x < 75 && y > 20 && y < 50, slug);
});

test('the type triangle leans to the strongest attribute and never leaves its frame (D-146)', () => {
  const [a, s, d] = pontosDoTriangulo({ ataque: 10, stamina: 2, defesa: 2 });
  assert.deepEqual(a, [60, 14]);
  assert.ok(s[0] < 75 && d[0] > 45);
  for (const [x, y] of pontosDoTriangulo({ ataque: 40, stamina: -3 })) assert.ok(x >= 14 && x <= 106 && y >= 14 && y <= 94);
});

// Um commit parcial jogou esta linha para fora do laço: o aperto se perdia em todo quadro sem tick da simulação.
test('stored taps are cleared only inside the simulation loop, after a tick', () => {
  const tela = readFileSync(new URL('../src/components/game/battle-screen.jsx', import.meta.url), 'utf8');
  const laco = tela.slice(tela.indexOf('while (acc >= DT'), tela.indexOf('const parado = parar();'));
  assert.match(laco, /stepMatch\([\s\S]*tocados: \{\}[\s\S]*acc -= DT/);
  assert.equal(tela.split('tocados: {}').length, 2);
});
