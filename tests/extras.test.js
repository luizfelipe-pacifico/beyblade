import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenario, CENARIOS, regrasDe } from '../src/content/cenarios.js';
import { ARENA_RADIUS as R, PHYSICS as P } from '../src/sim/constants.js';
import { CICLONE, noArco, TRILHO } from '../src/sim/extras.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';

const attrs = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (id) => ({ slug: 't', id, nome: 'T', tipo: 'balance', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ponta: 'semi-flat' });
const move = (x, y, mais = {}) => ({ ...NEUTRAL_INPUT, move: { x, y }, ...mais });
function luta(arena) {
  const s = createMatch({ beys: [bey('dranzer-g'), bey('draciel-g')], seed: 7, regras: regrasDe(cenario(arena)) });
  while (s.phase === 'launch') stepMatch(s);
  s.beys.forEach((b, i) => Object.assign(b, { x: i ? -0.1 * R : 0, y: 0, vx: 0, vy: 0, spin: 0.9, folego: 1 }));
  return s;
}
// Na beirada do arco da direita, correndo no sentido dele.
function noTrilho(v = 0.5) {
  const s = luta('estadio-bega');
  const a = -0.7;
  Object.assign(s.beys[0], { x: Math.cos(a) * 0.74 * R, y: Math.sin(a) * 0.74 * R, vx: -Math.sin(a) * v * P.maxSpeed, vy: Math.cos(a) * v * P.maxSpeed });
  return s;
}
const anda = (s, m, n) => { const ev = []; for (let i = 0; i < n; i++) { stepMatch(s, [m, NEUTRAL_INPUT]); ev.push(...s.events); } return ev; };

test('the rail takes who comes running along it, speeds it up and throws it to the middle at the end (D-259)', () => {
  const s = noTrilho();
  const b = s.beys[0];
  anda(s, move(0, 0), 8);
  assert.ok(b.trilho, 'engatou');
  assert.ok(Math.abs(Math.hypot(b.x, b.y) / R - 0.74) < 0.03, 'segue a linha');
  const ev = anda(s, move(0, 0), 90);
  assert.ok(ev.some((e) => e.type === 'trilhoSai'));
  const devagar = noTrilho(0.2);
  anda(devagar, move(0, 0), 3);
  assert.equal(devagar.beys[0].trilho ?? null, null, 'devagar não engata');
});

test('pointing to the middle leaves the rail before its end, and the guard lets go without the throw', () => {
  const s = noTrilho();
  anda(s, move(0, 0), 3);
  const ev = anda(s, move(-1, 0), 20);
  assert.ok(ev.some((e) => e.type === 'trilhoSai'));
  const b = s.beys[0];
  assert.ok(b.vx * b.x + b.vy * b.y < 0 && b.trilhoEspera > 2, 'vai para dentro e espera para engatar de novo');
  const g = noTrilho();
  anda(g, move(0, 0), 3);
  assert.ok(g.beys[0].trilho);
  g.beys[0].guard = true;
  const solta = anda(g, move(0, 0, { held: { guard: true } }), 2);
  assert.ok(!solta.some((e) => e.type === 'trilhoSai'));
});

test('the whirlwind throws the bey where the stick points, then rests for both', () => {
  const s = luta('torres-da-china');
  const [a, b] = s.beys;
  const c = s.extras.ciclones[0];
  Object.assign(a, { x: c.x * R, y: c.y * R });
  const ev = anda(s, move(-1, 0), 1);
  assert.ok(ev.some((e) => e.type === 'ciclone' && e.slot === 0));
  assert.ok(a.vx < -0.8 * CICLONE.joga * P.maxSpeed);
  Object.assign(b, { x: c.x * R, y: c.y * R, vx: 0, vy: 0, vz: 0, alto: 0, air: 0 });
  assert.ok(!anda(s, move(0, 0), 5).some((e) => e.type === 'ciclone'), 'descansando');
  assert.ok(c.falta > 6);
});

test('the parts of a stadium are fair: the same on both sides, inside the dish; the others have none', () => {
  for (const { slug, regras } of CENARIOS) {
    for (const t of regras.trilhos ?? []) assert.ok(t.r + TRILHO.larga < 0.95 && regras.trilhos.some((o) => noArco(o, (t.de + t.ate) / 2 + Math.PI)), slug);
    for (const c of regras.ciclones ?? []) assert.ok(Math.hypot(c.x, c.y) + c.r < 0.9 && regras.ciclones.some((o) => o.x === -c.x && o.y === -c.y), slug);
  }
  assert.deepEqual(luta('arena-champions').extras, { ciclones: [], trilhos: [] });
});
