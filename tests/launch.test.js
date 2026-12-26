import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAUNCH, cpuLaunchTilt, createLaunch, stepChoice } from '../src/sim/launch.js';
import { createMatch, launchView, stepMatch, NEUTRAL_INPUT } from '../src/sim/match.js';

const bey = (over = {}) => ({ slug: 't', nome: 'T', tipo: 'balance', rotacao: 'direita', atributos: {}, medidas: { diametro_mm: 46, peso_g: 38 }, ...over });
const input = (over = {}) => ({ move: { x: 0, y: 0 }, held: {}, pressed: {}, ...over });
const CONFIRMA = input({ pressed: { attack: true } });

// Lançamento automático (D-135).
test('the only choice is level or tilted; confirm locks it and circle reopens it', () => {
  const l = createLaunch();
  assert.equal(l.tilt, 0);
  stepChoice(l, input({ move: { x: 1, y: 0 } }));
  assert.equal(l.tilt, 1);
  stepChoice(l, input({ move: { x: -0.3, y: 0 } }));
  assert.equal(l.tilt, 1, 'toque leve não troca');
  stepChoice(l, input({ move: { x: 0, y: -1 } }));
  assert.equal(l.tilt, 0, 'para cima também endireita');
  stepChoice(l, CONFIRMA);
  stepChoice(l, input({ move: { x: 1, y: 0 } }));
  assert.deepEqual([l.pronto, l.tilt], [true, 0], 'confirmado, não troca mais');
  stepChoice(l, input({ pressed: { defend: true } }));
  assert.equal(l.pronto, false);
  assert.ok(LAUNCH.tiltDegrees >= 15 && LAUNCH.tiltDegrees <= 20);
});

test('the 3, 2, 1 only starts when both are ready, runs alone and both leave with the maximum spin', () => {
  const s = createMatch({ beys: [bey(), bey({ tipo: 'attack' })] });
  for (let t = 0; t < 30; t++) stepMatch(s, [t === 0 ? CONFIRMA : NEUTRAL_INPUT, NEUTRAL_INPUT]);
  assert.equal(launchView(s).etapa, 'escolha', 'começou sem o P2');
  const vistos = [];
  // Apertar tudo durante a contagem não muda nada: o jogador só controla a bey na batalha.
  const martela = input({ move: { x: 1, y: 1 }, held: { attack: true }, pressed: { attack: true, defend: true } });
  stepMatch(s, [NEUTRAL_INPUT, CONFIRMA]);
  while (s.phase === 'launch') {
    stepMatch(s, [martela, NEUTRAL_INPUT]);
    for (const e of s.events) vistos.push(e.n ?? e.type);
  }
  assert.deepEqual(vistos, [3, 2, 1, 'go']);
  assert.deepEqual(s.beys.map((b) => b.spin), [LAUNCH.spin, LAUNCH.spin]);
  assert.equal(LAUNCH.spin, 1);
  assert.equal(launchView(s), null);
});

test('nobody confirms: the launch leaves alone after the time limit', () => {
  const s = createMatch({ beys: [bey(), bey()] });
  let t = 0;
  while (s.phase === 'launch' && t < 5000) { stepMatch(s); t++; }
  assert.ok(Math.abs(t - LAUNCH.chooseTicks - LAUNCH.countTicks) <= 2, `${t} ticks`);
});

test('in training the dummy never holds the launch', () => {
  const s = createMatch({ beys: [bey(), bey()], treino: true });
  stepMatch(s, [CONFIRMA, NEUTRAL_INPUT]);
  assert.equal(launchView(s).etapa, 'contagem');
});

test('the cpu launches attack level and tilts the ones that live in the centre (D-080)', () => {
  assert.deepEqual(['attack', 'balance', 'defense', 'stamina'].map(cpuLaunchTilt), [0, 0, 1, 1]);
});
