import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DT, EMBALO, ENGINE_GEAR, ESPECIAL } from '../src/sim/constants.js';
import { embaloNovo } from '../src/sim/embalo.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';

const at = { ataque: 7, defesa: 5, stamina: 5, peso: 5, velocidade: 6, equilibrio: 5, resistencia_knockout: 5 };
const bey = (o = {}) => ({ tipo: 'attack', ponta: 'flat', rotacao: 'direita', atributos: at, ...o });
const ticks = (s) => Math.round(s / DT);
function batalha(def = bey(), seed = 3) {
  const s = createMatch({ beys: [def, bey()], seed });
  s.launch.forEach((l) => { l.pronto = true; });
  while (s.phase === 'launch') stepMatch(s);
  return s;
}
const sozinha = (def) => { const s = batalha(def); s.beys[1].state = 'out'; return s; };
const comando = (x, y) => [{ ...NEUTRAL_INPUT, move: { x, y } }, NEUTRAL_INPUT];
const adiante = (b) => { const v = Math.hypot(b.vx, b.vy) || 1; return comando(b.vx / v, b.vy / v); };

test('repeating the circle speeds the bey up and opens the circle', () => {
  const s = sozinha(bey({ tipo: 'defense', ponta: 'metal-ball' }));
  const b = s.beys[0];
  const mede = (seg) => { let v = 0; let r = 0; for (let t = 0; t < ticks(seg); t++) { stepMatch(s, adiante(b)); v += Math.hypot(b.vx, b.vy); r += Math.hypot(b.x, b.y); } return { v, r }; };
  const antes = mede(3);
  mede(9);
  const depois = mede(3);
  assert.ok(depois.v > antes.v * 1.2, `${antes.v} → ${depois.v}`);
  assert.ok(depois.r > antes.r * 1.1, `${antes.r} → ${depois.r}`);
});

test('too many circles throw the bey out of the arena', () => {
  const s = sozinha();
  for (let t = 0; t < ticks(25) && s.beys[0].state === 'active'; t++) stepMatch(s, adiante(s.beys[0]));
  assert.equal(s.beys[0].state, 'out');
});

test('at full speed the stick can still take the bey out of the circle and into the middle', () => {
  const s = sozinha();
  const b = s.beys[0];
  while (b.embalo.valor < 1.3) stepMatch(s, adiante(b));
  let menor = 9;
  for (let t = 0; t < ticks(1.5); t++) { const r = Math.hypot(b.x, b.y); stepMatch(s, comando(-b.x / r, -b.y / r)); menor = Math.min(menor, Math.hypot(b.x, b.y)); }
  assert.equal(b.state, 'active');
  assert.ok(menor < 0.3 * 850, `o mais perto do meio foi ${menor.toFixed(0)} mm`);
});

test('petals through the middle also build speed, without the excess', () => {
  const s = createMatch({ beys: [bey(), bey()], seed: 2 });
  s.launch.forEach((l) => Object.assign(l, { tilt: 1, pronto: true }));
  while (s.phase === 'launch') stepMatch(s);
  s.beys[1].state = 'out';
  const feitos = [];
  for (let t = 0; t < ticks(6); t++) { stepMatch(s, adiante(s.beys[0])); feitos.push(...s.events.filter((e) => e.type === 'embalo').map((e) => e.traco)); }
  assert.ok(feitos.includes('petala'), feitos.join());
});

function pancada(valor) {
  const s = batalha();
  const [a, b] = s.beys;
  Object.assign(a, { x: -60, y: 0, vx: 1200, vy: 0, spin: 1, embalo: { ...embaloNovo(), valor } });
  Object.assign(b, { x: 0, y: 0, vx: 0, vy: 0, spin: 1 });
  let hit;
  for (let t = 0; t < 8; t++) { stepMatch(s); hit ??= s.events.find((e) => e.type === 'hit'); }
  return { dano: 1 - b.spin, sobrou: a.embalo.valor, hit };
}

test('the hit after gaining speed takes more spin from the other bey and spends the gain', () => {
  const [fria, cheia, demais] = [pancada(0), pancada(1), pancada(EMBALO.maximo)];
  assert.ok(cheia.dano > fria.dano * 1.4, `${fria.dano} → ${cheia.dano}`);
  assert.ok(Math.abs(demais.dano - cheia.dano) < 0.1 * cheia.dano, 'o excesso não bate mais forte');
  assert.equal(cheia.sobrou, 0);
  assert.equal(cheia.hit.embalo[0], 1);
});

test('the Engine Gear spring makes the bey shoot forward at once', () => {
  const s = sozinha(bey({ engineGear: true }));
  const b = s.beys[0];
  for (let t = 0; t < 30; t++) stepMatch(s);
  const antes = Math.hypot(b.vx, b.vy);
  const held = { attack: true, defend: true };
  for (let t = 0; t < ticks(0.6) && !b.egUsed; t++) stepMatch(s, [{ ...NEUTRAL_INPUT, held, pressed: t ? {} : held }, NEUTRAL_INPUT]);
  assert.ok(b.egUsed, 'não ativou');
  assert.ok(b.effects.some((e) => e.fx === 'engine' && e.t > ENGINE_GEAR.seconds - 0.1));
  assert.ok(Math.hypot(b.vx, b.vy) > antes + 300, `${antes} → ${Math.hypot(b.vx, b.vy)}`);
});

test('the special attack leaves the bey faster and stronger while the aura lasts', () => {
  const s = sozinha(bey({ tipo: 'defense', ponta: 'metal-ball' }));
  const b = s.beys[0];
  b.special = 1;
  const os2 = { jump: true, dodge: true };
  for (let i = 0; i < 2; i++) { stepMatch(s, [{ ...NEUTRAL_INPUT, held: os2, pressed: os2 }, NEUTRAL_INPUT]); for (let t = 0; t < 20; t++) stepMatch(s); }
  const furia = b.effects.find((e) => e.fx === 'furia');
  assert.ok(furia, 'sem aura');
  assert.equal(furia.speed, ESPECIAL.speed);
  assert.equal(furia.dmgOut, ESPECIAL.damage);
});
