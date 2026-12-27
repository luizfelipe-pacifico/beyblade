import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PerspectiveCamera, Vector3 } from 'three';
import { GARGANTAS, sonsDasFeras } from '../scripts/lib/vozes-das-feras.js';
import { validateRecipe } from '../scripts/lib/synth.js';
import { GOLPES_DA_FERA } from '../src/render/golpe-da-fera.js';
import { MARCAS, roteiroDoCeu } from '../src/render/roteiro-do-ceu.js';
import { CEU } from '../src/sim/duelo.js';

const FERAS = Object.keys(GOLPES_DA_FERA);

test('every beast has the whole script, from both sides, without a jump inside a shot (D-255)', () => {
  for (const f of FERAS) for (const vence of [0, 1]) {
    let antes = null;
    for (let t = 0; t <= CEU.dura; t += 1 / 60) {
      const r = roteiroDoCeu(t, { vence, feras: [f, f] });
      const n = [...r.feras.flatMap((x) => [...x.p, x.olha, x.inclina, x.rola, x.voa, x.k]), ...r.lente.de, ...r.lente.para, r.lente.fov];
      assert.ok(n.every(Number.isFinite), `${f} ${t}`);
      if (antes?.lugar === r.lugar) r.feras.forEach((x, i) => assert.ok(Math.hypot(...x.p.map((v, k) => v - antes.feras[i].p[k])) < 1.1, `${f} pulou em ${t.toFixed(2)}`));
      antes = r;
    }
  }
});

test('the one who falls is in the picture when it has to guard, and the winner stays on its side', () => {
  for (const vence of [0, 1]) for (let t = 1.45; t < CEU.dura; t += 0.05) {
    const { feras, lente, lugar } = roteiroDoCeu(t, { vence, feras: ['dragoon', 'dranzer'] });
    const c = new PerspectiveCamera(lente.fov, 16 / 9, 0.03, 160);
    c.position.set(...lente.de);
    c.lookAt(...lente.para);
    c.updateMatrixWorld();
    const v = new Vector3(...feras[1 - vence].p);
    if (lugar === 'arena') v.y += 0.4;
    v.project(c);
    assert.ok(Math.abs(v.x) < 1 && Math.abs(v.y) < 1.05 && v.z < 1, `${vence} em ${t.toFixed(2)}: ${v.x.toFixed(2)}, ${v.y.toFixed(2)}`);
    if (t > MARCAS.bate + 0.5) assert.ok(feras[0].p[0] < feras[1].p[0], 'o jogador 1 à esquerda');
  }
});

test('the fall of the picture is the fall of the rules', () => {
  assert.equal(MARCAS.bate, CEU.bate);
  assert.equal(MARCAS.cerca, CEU.cerca);
  const y = (t) => roteiroDoCeu(t, { vence: 0, feras: ['driger', 'zeus'] }).feras[1].p[1];
  assert.ok(y(CEU.bate - 0.1) > 0.3 && y(CEU.bate) < 0.02);
});

test('every beast has a voice of its own, short, and the files are in the project', () => {
  assert.deepEqual(Object.keys(GARGANTAS).sort(), [...FERAS].sort());
  assert.equal(new Set(Object.values(GARGANTAS).map((g) => g.nota)).size, FERAS.length);
  for (const [nome, r] of Object.entries(sonsDasFeras())) {
    assert.deepEqual(validateRecipe(r), [], nome);
    assert.ok(r.duration <= 2.1, nome);
    const arquivo = path.join(import.meta.dirname, '..', 'pesquisa-bakuten', 'sons-batalha', 'sons', `${nome}.wav`);
    assert.ok(existsSync(arquivo) && readFileSync(arquivo).length > 4000, nome);
  }
});
