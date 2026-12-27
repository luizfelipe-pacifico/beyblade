import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { Arsenal3D } from '../src/render/arsenal-3d.js';

const bey = (extra) => ({ x: 0, y: 0, turbo: 0, effects: [], poder: null, ...extra });
const ESTADO = () => ({ phase: 'battle', pecas: [], elo: null, beys: [bey({ poder: { elemento: 'raio', t: 2 } }), bey({ poder: { elemento: 'trevas', t: 2 } })] });
const PES = [new Vector3(), new Vector3(0.2, 0, 0)];

// Regressão: a rodada acabava com a fera em campo, o clima lia uma bey nula e a tela travava.
test('the weather of the beasts fades after the round without breaking the picture', () => {
  const a = new Arsenal3D(new Scene(), () => 0, 0.85, () => 700);
  a.elementos = ['raio', 'raio-gigante'];
  const s = ESTADO();
  const camera = new PerspectiveCamera();
  for (let i = 0; i < 60; i++) a.mover(s, PES, [0, 0], camera, 1 / 60);
  assert.ok(a.clima[0].pontos.visible);
  s.phase = 'roundOver';
  for (let i = 0; i < 240; i++) a.mover(s, PES, [0, 0], camera, 1 / 60);
  assert.ok(!a.clima[0].pontos.visible && !a.clima[1].borda.visible);
});
