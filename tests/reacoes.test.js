import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PODERES } from '../src/content/poderes.js';
import { REACOES, reacaoDe } from '../src/content/reacoes.js';
import { girar, bamboleio } from '../src/render/giro-visual.js';
import { VISUAL } from '../src/render/reacoes-3d.js';
import { DT, GIRO_MAXIMO } from '../src/sim/constants.js';
import { ENORME, FORMA, fundir, fusaoAVista, fusoesQueCabem, passoDasReacoes } from '../src/sim/reacoes.js';
import { NEUTRAL_INPUT, createMatch, stepMatch } from '../src/sim/match.js';

const ticksOf = (s) => Math.round(s / DT);
const beys = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url)));
function luta(a, b, regras = {}) {
  const s = createMatch({ beys: [beys[a], beys[b]], seed: 5, regras });
  while (s.phase !== 'battle') stepMatch(s, []);
  for (const x of s.beys) Object.assign(x, { invuln: 0, vx: 0, vy: 0, x: x.slot ? 300 : -300, y: 0 });
  return s;
}
const soltar = (s, e0, e1) => s.beys.forEach((b, i) => { b.effects.push({ fx: 'fera', t: 0, duration: 20 }); b.poder = { elemento: [e0, e1][i], t: 2, coisas: [] }; });

test('every pair of elements has a reaction, with a rule and a drawing', () => {
  const els = [...new Set(Object.values(PODERES).map((p) => p.elemento))];
  assert.equal(els.length, 11);
  for (const a of els) for (const b of els) {
    const r = reacaoDe(a, b);
    assert.ok(r, `${a} + ${b}`);
    assert.deepEqual(r, reacaoDe(b, a));
    assert.ok(FORMA[r.forma] && VISUAL[r.forma], r.forma);
  }
  assert.equal(Object.keys(REACOES).length, 55);
});

test('a bey crossing the fire trail opens a hole of its size, and that stretch is smoke for one second', () => {
  const s = luta('dranzer-g', 'dragoon-g');
  soltar(s, 'fogo', 'vento');
  s.beys[0].poder.coisas = Array.from({ length: 20 }, (_, i) => ({ x: i * 30, y: 0, t: 4, s: i * 30 }));
  Object.assign(s.beys[1], { x: 300, y: 0 });
  passoDasReacoes(s);
  const c = s.beys[0].poder.coisas;
  assert.ok(c.every((p) => Math.abs(p.x - 300) >= s.beys[1].r * 1.6));
  assert.ok(c.length > 12 && c.some((p) => p.corta), 'só um buraco, e a cortina não emenda');
  assert.ok(s.nevoa.length > 0);
  s.beys[1].x = -400;
  for (let i = 0; i < ticksOf(1.05); i++) passoDasReacoes(s);
  assert.equal(s.nevoa.length, 0);
});

test('fire meeting ice explodes and fills the arena with a glacial fog that changes how the beys run', () => {
  const s = luta('dranzer-g', 'wolborg-4');
  s.beys.forEach((b) => { b.x *= 0.4; });
  s.events = [];
  fundir(s, reacaoDe('fogo', 'gelo'), ['fogo', 'gelo'], 0, 0);
  assert.equal(s.events[0].forma, 'nevoa-glacial');
  assert.ok(s.beys.every((b) => Math.hypot(b.vx, b.vy) > 100), 'o estouro empurra as duas');
  s.beys.forEach((b) => { b.sofre = null; });
  passoDasReacoes(s);
  assert.ok(s.beys[0].sofre.speed > 1 && s.beys[0].sofre.mu < 1);
});

test('the fusion happens by itself when the hurricane crosses the water, ends, and does not repeat at once', () => {
  const s = luta('dragoon-g', 'draciel-g');
  soltar(s, 'vento', 'agua');
  s.beys[0].poder.coisas = [{ x: 0, y: 100 }];
  let nasceu = 0;
  let ativa = 0;
  for (let i = 0; i < ticksOf(10.5); i++) { s.events = []; passoDasReacoes(s); nasceu += s.events.filter((e) => e.type === 'reacao').length; ativa += s.fusao ? DT : 0; }
  assert.equal(nasceu, 1);
  assert.ok(Math.abs(ativa - FORMA.tromba.dura) < 0.2);
});

test('ice makes the beys run faster and sand slower', () => {
  const topo = (regras) => {
    const s = luta('dragoon-g', 'draciel-g', regras);
    s.beys[1].state = 'out';
    let max = 0;
    for (let i = 0; i < ticksOf(6); i++) { const a = s.beys[0]; const r = Math.hypot(a.x, a.y) || 1; stepMatch(s, [{ ...NEUTRAL_INPUT, move: { x: (-a.y / r) * a.dir, y: (a.x / r) * a.dir } }, NEUTRAL_INPUT]); if (s.phase === 'battle') max = Math.max(max, Math.hypot(a.vx, a.vy)); }
    return max;
  };
  const [normal, gelo, areia] = [topo({}), topo({ atrito: 0.4, corre: 1.25 }), topo({ atrito: 1.8, corre: 0.88 })];
  assert.ok(gelo > normal * 1.05, `${gelo | 0} no gelo, ${normal | 0} no piso`);
  assert.ok(areia < normal, `${areia | 0} na areia, ${normal | 0} no piso`);
});

test('the bey still spins fast on screen at 2000 and is only slow at 100', () => {
  const antes2000 = 30 * 0.2 ** 0.6;
  assert.ok(girar(2000 / GIRO_MAXIMO) > 3 * antes2000);
  assert.ok(Math.abs(girar(100 / GIRO_MAXIMO) - antes2000) < 1.5);
  assert.equal(bamboleio(2000 / GIRO_MAXIMO), 0);
});

// Regressão (O-119): a câmera saía da tomada aberta e voltava por causa da fusão, quatro saltos em 5,5 s.
test('the first enormous fusion of the round is known in advance, and the others are not', () => {
  const s = { partida: { alvo: 2, feras: true }, wins: [0, 0], round: 1, ambiente: { t: 8, total: 9 }, calma: 0, enormes: 0, beys: ['vento', 'fogo'].map((elemento) => ({ poder: { elemento } })) };
  assert.ok(fusaoAVista(s));
  assert.ok(!fusaoAVista({ ...s, enormes: 1 }) && !fusaoAVista({ ...s, calma: 1 }) && !fusaoAVista({ ...s, ambiente: null }));
  assert.ok(!fusaoAVista({ ...s, ambiente: { ...s.ambiente, t: 9 - ENORME.quando - 0.2 } }), 'passou da hora: não segura a câmera para sempre');
  assert.ok(!fusaoAVista({ ...s, beys: [s.beys[0], { poder: null }] }));
});

// Regressão (O-124): a mesma fusão enorme saía até 7 vezes na partida, e a decisiva gastava tudo no começo.
test('an enormous fusion once a round and once more in the last phase; the deciding round keeps it for the last phase', () => {
  const s = (round, wins, fase) => fusoesQueCabem({ partida: { alvo: 2, feras: true }, wins, round, fase });
  assert.deepEqual([s(1, [0, 0], 0), s(2, [1, 0], 1), s(2, [1, 0], 2)], [1, 1, 2]);
  assert.deepEqual([s(3, [1, 1], 0), s(3, [1, 1], 1), s(3, [1, 1], 2)], [0, 0, 1]);
});
