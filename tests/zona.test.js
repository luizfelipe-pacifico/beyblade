import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA_RADIUS, DT, PHYSICS } from '../src/sim/constants.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { naZona, passoDaZona, ZONA } from '../src/sim/zona.js';

const attrs = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = () => ({ slug: 't', nome: 'T', tipo: 'balance', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ponta: 'semi-flat' });
function luta() {
  const s = createMatch({ beys: [bey(), bey()], seed: 5 });
  while (s.phase === 'launch') stepMatch(s);
  s.beys.forEach((b, i) => Object.assign(b, { x: i ? 400 : -400, y: 0, vx: 0, vy: 0 }));
  return s;
}
const passa = (s, eventos = []) => { s.events = eventos; passoDaZona(s); return s.events; };
const ate = (s, quer, max = 30) => { for (let t = 0; t < max; t += DT) if (quer(passa(s))) return t; return null; };
function acesa() { const s = luta(); ate(s, () => s.zona?.acesa); return s; }

// Regressão (O-82): os primeiros 80 s eram só correr e bater, sem nada mudar na arena.
test('before the beasts a zone warns, lights up, and goes out by itself', () => {
  const s = luta();
  assert.ok(ate(s, (e) => e.some((x) => x.type === 'zonaAvisa')) <= ZONA.primeira + 0.1);
  assert.ok(Math.hypot(s.zona.x, s.zona.y) > ZONA.raio * ARENA_RADIUS, 'não cobre o centro');
  assert.ok(Math.hypot(s.zona.x, s.zona.y) + s.zona.r < ARENA_RADIUS, 'cabe na arena');
  assert.ok(Math.abs(ate(s, (e) => e.some((x) => x.type === 'zonaAcende')) - ZONA.avisa) < 0.1);
  assert.ok(Math.abs(ate(s, (e) => e.some((x) => x.type === 'zonaApaga')) - ZONA.dura) < 0.1);
  const antes = s.zona;
  ate(s, () => s.zona);
  assert.notDeepEqual([s.zona.x, s.zona.y], [antes?.x, antes?.y]);
});

test('being there pays nothing: only a good play inside takes it, and a parry beats the attacker', () => {
  const s = acesa();
  const { x, y } = s.zona;
  Object.assign(s.beys[0], { x, y, special: 0.1 });
  ate(s, () => true);
  assert.equal(s.beys[0].special, 0.1);
  const forte = { type: 'hit', impact: PHYSICS.strongImpact * 2, empurrao: [10, 90], x, y };
  assert.ok(!passa(s, [{ ...forte, x: -x, y: -y }]).some((e) => e.type === 'zonaTomada'), 'fora do círculo não vale');
  Object.assign(s.beys[0], { vx: 900 });
  passa(s);
  assert.equal(passa(structuredClone(s), [forte]).find((e) => e.type === 'zonaTomada')?.slot, 0, 'é de quem chegou batendo, e não da mais pesada');
  const giro = s.beys[0].spin;
  const ev = passa(s, [forte, { type: 'leitura', tipo: 'aparo', slot: 1, x, y }]);
  assert.equal(ev.find((e) => e.type === 'zonaTomada')?.slot, 1);
  assert.ok(s.beys[0].spin < giro && s.beys[1].special >= ZONA.barra * ZONA.leitura - 1e-9 && s.zona === null);
});

test('with a beast out the floor belongs to it', () => {
  const s = acesa();
  s.beys[1].effects.push({ t: 40, fx: 'fera' });
  assert.ok(passa(s).some((e) => e.type === 'zonaApaga'));
  assert.equal(ate(s, () => s.zona, 20), null);
});

test('the distance to the zone counts the border', () => {
  assert.ok(naZona({ x: 0, y: 0, r: 10 }, 6, 8) && !naZona({ x: 0, y: 0, r: 10 }, 7, 8) && naZona({ x: 0, y: 0, r: 10 }, 7, 8, 1));
});

// Regressão (O-88, O-91): só 2% do tempo as duas estavam juntas no círculo, e a zona perdida sumia sem consequência.
test('with both inside a ring closes, nobody leaves it, and the play there is worth more', () => {
  const s = acesa();
  const { x, y, r } = s.zona;
  Object.assign(s.beys[0], { x: x - 60, y, special: 0 });
  Object.assign(s.beys[1], { x: x + 60, y, vx: 1500 });
  assert.ok(passa(s).some((e) => e.type === 'ringue'));
  for (let i = 0; i < 60; i++) { s.beys[1].x += s.beys[1].vx * DT; passa(s); }
  assert.ok(Math.hypot(s.beys[1].x - x, s.beys[1].y - y) < r * ZONA.muro + 40, 'o muro segura');
  s.zona.antes = [900, 0];
  passa(s, [{ type: 'hit', impact: PHYSICS.strongImpact, empurrao: [10, 90], x, y }]);
  assert.ok(s.beys[0].special > ZONA.barra * 1.3);
});

test('the ring opens by itself, and a zone nobody takes comes back bigger', () => {
  const s = acesa();
  const r = s.zona.r;
  s.beys.forEach((b, i) => Object.assign(b, { x: s.zona.x + (i ? 60 : -60), y: s.zona.y, vx: 0, vy: 0 }));
  assert.ok(Math.abs(ate(s, (e) => e.some((x) => x.type === 'ringueAbre')) - ZONA.ringue) < 0.1);
  ate(s, (e) => e.some((x) => x.type === 'zonaApaga'));
  ate(s, () => s.zona);
  assert.ok(s.zona.r > r * 1.1 && s.zona.vale > 1);
});

// Regressão: repetir a mesma investida na zona vencia 100% das rodadas, e o empurrão passava do teto de velocidade.
test('a stale attack does not take the zone, and the push respects the speed cap', () => {
  const s = acesa();
  const { x, y } = s.zona;
  const forte = { type: 'hit', impact: PHYSICS.strongImpact * 2, empurrao: [10, 90], x, y };
  s.zona.antes = [900, 0];
  s.beys[0].acoes = Array.from({ length: 3 }, () => ({ tipo: 'cheia', t: 9 }));
  assert.ok(!passa(s, [forte]).some((e) => e.type === 'zonaTomada'));
  s.beys[0].acoes = [{ tipo: 'cheia', t: 9 }];
  s.zona.antes = [900, 0];
  s.beys[1].vx = PHYSICS.maxSpeed * 2.4;
  assert.ok(passa(s, [forte]).some((e) => e.type === 'zonaTomada'));
  assert.ok(Math.hypot(s.beys[1].vx, s.beys[1].vy) <= PHYSICS.maxSpeed * 2.4 + 1);
});
