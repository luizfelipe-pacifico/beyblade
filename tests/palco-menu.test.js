import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { cameraDoFim, FIM, PALCO, planoDoFim, PLANOS_DO_FIM, rugidoEm, RUGIDO, telaDoPalco, TELAS_PALCO } from '../src/content/palco-menu.js';
import { ARENAS_3D } from '../src/content/arenas-3d.js';
import { FERAS_3D } from '../src/content/feras-3d.js';
import { roster } from '../src/content/roster.js';

test('the stage of the menu only uses what goes with the game', () => {
  assert.ok(Object.hasOwn(ARENAS_3D, PALCO.arena));
  assert.ok(Object.hasOwn(FERAS_3D, PALCO.fera.slug));
  assert.ok(roster.some((c) => c.slug === PALCO.blader.slug));
  assert.ok(existsSync(`public/3d/arenas/${PALCO.arena}.glb`));
  assert.ok(existsSync(`public/3d/feras/${PALCO.fera.slug}.glb`), 'the beast of the menu has to be in git');
});

test('every screen of the stage leaves the left side to the panel', () => {
  for (const t of Object.values(TELAS_PALCO)) assert.ok(t.desvio >= 0.15 && t.desvio <= 0.3);
  assert.equal(telaDoPalco('nada'), TELAS_PALCO.menu);
});

test('the roar takes a breath, roars and comes back to rest', () => {
  assert.deepEqual(rugidoEm(Infinity), { folego: 0, rugido: 0 });
  assert.deepEqual(rugidoEm(-1), { folego: 0, rugido: 0 });
  assert.ok(rugidoEm(RUGIDO.folego).folego > 0.9 && rugidoEm(RUGIDO.folego).rugido === 0);
  assert.ok(rugidoEm(1).rugido > 0.9 && rugidoEm(1).folego < 0.01);
  assert.ok(rugidoEm(RUGIDO.fim - 0.01).rugido < 0.01);
});

test('the end of the match shows who lost, then who won, and only then the panel', () => {
  assert.equal(planoDoFim(0), 'perdedor');
  assert.equal(planoDoFim(FIM.perdedor), 'vencedor');
  assert.equal(planoDoFim(0, true), 'vencedor', 'reduced motion goes straight to the winner');
  assert.ok(FIM.painel - FIM.perdedor >= 2, 'time to see the celebration before the panel');
});

test('the camera of the end sees the blader from the dish, on both sides', () => {
  for (const x of [-1.9, 1.9]) for (const plano of Object.keys(PLANOS_DO_FIM)) {
    const { de, para } = cameraDoFim({ x, y: 0.5, z: 0 }, 1.6, plano);
    assert.equal(Math.sign(de[0] - x), -Math.sign(x), 'in front of the blader, not behind');
    if (plano === 'perdedor') assert.ok(Math.hypot(de[0], de[2]) > 1.2, 'outside the dish, or its rim hides who is on one knee');
    assert.ok(para[1] > 0.5 && para[1] < 0.5 + 1.6);
    const cabe = 2 * Math.hypot(de[0] - x, de[2]) * Math.tan((FIM.fov * Math.PI) / 360);
    if (plano === 'vencedor') assert.ok(cabe > 1.6 * 1.3, 'the arms up fit in the picture');
  }
});

// The flat drawing of the beast was left as the background of the menu long after the game became 3D (D-165).
test('regression: no screen of the game has the flat beast as its background', () => {
  const pasta = 'src/components/game';
  const livres = ['palco-menu.jsx', 'battle-hud.jsx', 'versus-select.jsx']; // only as a reserve, or only in the design system
  for (const f of readdirSync(pasta).filter((n) => n.endsWith('.jsx') && !livres.includes(n))) assert.doesNotMatch(readFileSync(`${pasta}/${f}`, 'utf8'), /feraArte\(/, f);
  const palco = readFileSync(`${pasta}/palco-menu.jsx`, 'utf8');
  assert.match(palco, /estado === 'desenho'\s*\?\s*<img src=\{feraArte/);
});

test('regression: the stage opens on the screen of now, not on the one of when it began to load', () => {
  assert.match(readFileSync('src/components/game/palco-menu.jsx', 'utf8'), /tela: agora\.current/);
});
