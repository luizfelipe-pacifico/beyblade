import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarOcioso, PARADA } from '../src/game/ociosidade.js';

const andar = (o, s, mexeu = false) => { const fez = []; for (let i = 0; i < s * 10; i++) { const f = o.passar(0.1, mexeu); if (f) fez.push(f); } return fez; };

// D-247: um minuto parado abre o vídeo; ele passa inteiro, e a tela ganha mais um minuto.
test('one idle minute opens the video, and when it ends another minute starts', () => {
  assert.equal(PARADA, 60);
  const o = criarOcioso();
  assert.deepEqual(andar(o, 59), []);
  assert.deepEqual(andar(o, 2), ['abre']);
  assert.deepEqual(andar(o, 300), [], 'o vídeo não reabre nem fecha sozinho');
  o.acabou();
  assert.deepEqual(andar(o, 59), []);
  assert.deepEqual(andar(o, 2), ['abre']);
});

test('anything pressed closes the video, and anything pressed before it starts the minute again', () => {
  const o = criarOcioso();
  andar(o, 50);
  assert.equal(o.passar(0.1, true), null);
  assert.deepEqual(andar(o, 50), []);
  andar(o, 11);
  assert.ok(o.video);
  assert.equal(o.passar(0.1, true), 'fecha');
  assert.equal(o.video, false);
  assert.deepEqual(andar(o, 59), []);
});
