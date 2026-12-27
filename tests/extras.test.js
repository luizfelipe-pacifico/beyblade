import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenario, CENARIOS, regrasDe } from '../src/content/cenarios.js';
import { ARENA_RADIUS as R, PHYSICS as P } from '../src/sim/constants.js';
import { CICLONE, noArco, PAREDAO, TRILHO } from '../src/sim/extras.js';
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
  assert.deepEqual(luta('arena-champions').extras, { ciclones: [], trilhos: [], paredao: false, rocha: null });
});

// D-262: the tall wall of the Colosseum gives the speed back to who hits it hard and points inwards.
const naParede = (arena, v, mais = {}) => {
  const s = luta(arena);
  Object.assign(s.beys[0], { x: 0.9 * R, y: 0, vx: v * P.maxSpeed, vy: 0, ...mais });
  Object.assign(s.beys[1], { x: -0.6 * R, y: 0 });
  return s;
};
const maiorVolta = (s, m) => {
  let v = 0;
  const ev = [];
  for (let i = 0; i < 20; i++) { stepMatch(s, [m, NEUTRAL_INPUT]); ev.push(...s.events); v = Math.max(v, -s.beys[0].vx); }
  return { v: v / P.maxSpeed, n: ev.filter((e) => e.type === 'ricochete').length };
};

test('the wall throws back who hits it hard pointing inwards, only in the Colosseum and only once in a while (D-262)', () => {
  const lugar = 'coliseu-de-enrique';
  const forte = maiorVolta(naParede(lugar, 0.8), move(-1, 0));
  assert.equal(forte.n, 1);
  const comum = maiorVolta(naParede('arena-champions', 0.8), move(-1, 0));
  assert.equal(comum.n, 0);
  assert.ok(forte.v > 1.25 * comum.v, `${forte.v} x ${comum.v}`);
  assert.equal(maiorVolta(naParede(lugar, 0.8), move(0, 0)).n, 0, 'sem apontar');
  assert.equal(maiorVolta(naParede(lugar, 0.8), move(1, 0)).n, 0, 'apontando para a parede');
  assert.equal(maiorVolta(naParede(lugar, 0.2), move(-1, 0)).n, 0, 'devagar');
  assert.equal(maiorVolta(naParede(lugar, 0.8, { paredaoEspera: 2 }), move(-1, 0)).n, 0, 'descansando');
});

test('the stick chooses where the wall throws, within a limit', () => {
  for (const lado of [-1, 1]) {
    const s = naParede('coliseu-de-enrique', 0.8);
    let e = null;
    for (let i = 0; i < 20 && !e; i++) { stepMatch(s, [move(-0.7, 0.7 * lado), NEUTRAL_INPUT]); e = s.events.find((x) => x.type === 'ricochete'); }
    assert.ok(e, 'ricocheteou');
    assert.equal(Math.sign(Math.sin(e.a)), lado);
    assert.ok(Math.cos(e.a) <= -Math.cos(PAREDAO.abre) + 1e-9, 'nunca rente à parede');
    assert.ok(s.beys[0].effects.some((x) => x.fx === 'ricochete' && x.dmgOut > 1));
  }
});

// Do lado de fora da rocha, indo para o meio a `v` da velocidade máxima.
function naBeirada(v, mais = {}) {
  const s = luta('estadio-ayers-rock');
  const raio = s.extras.rocha.r * R;
  Object.assign(s.beys[0], { x: raio + 5, y: 0, vx: -v * P.maxSpeed, vy: 0, rocha: false, rochaEspera: 0, ...mais });
  Object.assign(s.beys[1], { x: 0, y: -0.8 * R, rocha: false });
  return s;
}

test('only who comes running and pointing to it climbs the rock; slowly, its foot is a wall (D-263)', () => {
  const sobe = (s, m) => anda(s, m, 12).some((e) => e.type === 'rochaSobe' && e.slot === 0);
  assert.ok(sobe(naBeirada(0.8), move(-1, 0)));
  assert.ok(!sobe(naBeirada(0.8), move(1, 0)), 'sem apontar para ela');
  assert.ok(!sobe(naBeirada(0.8, { rochaEspera: 2 }), move(-1, 0)), 'acabou de descer');
  const s = naBeirada(0.25);
  assert.ok(!sobe(s, move(-1, 0)), 'devagar');
  assert.ok(Math.hypot(s.beys[0].x, s.beys[0].y) >= s.extras.rocha.r * R - 1, 'fica do lado de fora');
});

test('the rock sheds who does not steer, without a prize, and pays who comes down on purpose', () => {
  const topo = () => { const s = naBeirada(0, { x: 20, y: 0, vx: 0, rocha: true, folego: 0.5 }); return s; };
  const parada = topo();
  const ev = anda(parada, move(0, 0), 240);
  assert.ok(!parada.beys[0].rocha || Math.hypot(parada.beys[0].vx, parada.beys[0].vy) > 0, 'não vira um posto para ficar');
  assert.ok(!ev.some((e) => e.type === 'rochaDesce'));
  const s = topo();
  const desce = anda(s, move(1, 0), 90);
  assert.ok(desce.some((e) => e.type === 'rochaDesce'));
  assert.ok(s.beys[0].rochaEspera > 0);
  const g = topo();
  g.beys[0].guard = true;
  assert.ok(!anda(g, move(1, 0, { held: { defend: true } }), 90).some((e) => e.type === 'rochaDesce'), 'de guarda, só desce');
});

test('no zone of shock lights over the rock', () => {
  const s = luta('estadio-ayers-rock');
  for (let i = 0; i < 60 * 40; i++) {
    stepMatch(s);
    if (s.zona) assert.ok(Math.hypot(s.zona.x, s.zona.y) > (s.extras.rocha.r + 0.2) * R);
  }
});
