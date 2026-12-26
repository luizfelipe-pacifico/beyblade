import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA_RADIUS, DT, EMBALO, ENGINE_GEAR, ESPECIAL, FERA } from '../src/sim/constants.js';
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

// Regressão (D-140): o Impetuoso saía com energia de sobra e batia na parede a cada pétala.
test('the petals of the tilted launch go to the limit without touching the wall', () => {
  for (const [tipo, ponta] of [['attack', 'flat'], ['attack', 'rubber-flat'], ['balance', 'semi-flat'], ['defense', 'metal-ball'], ['stamina', 'sharp']]) {
    for (let seed = 1; seed <= 6; seed++) {
      const s = createMatch({ beys: [bey({ tipo, ponta }), bey()], seed });
      s.launch.forEach((l) => Object.assign(l, { tilt: 1, pronto: true }));
      while (s.phase === 'launch') stepMatch(s);
      s.beys[1].state = 'out';
      let longe = 0;
      for (let t = 0; t < ticks(6); t++) { stepMatch(s); longe = Math.max(longe, Math.hypot(s.beys[0].x, s.beys[0].y) / ARENA_RADIUS); }
      assert.ok(longe < 0.93, `${ponta} seed ${seed}: chegou a ${longe.toFixed(2)}`);
      if (tipo === 'attack') assert.ok(longe > 0.7, `${ponta} seed ${seed}: só ${longe.toFixed(2)}`);
    }
  }
});

test('staying at the bottom saves spin compared to running around', () => {
  const gasto = (lugar) => {
    const s = sozinha(bey({ tipo: 'balance', ponta: 'semi-flat' }));
    const b = s.beys[0];
    const antes = b.spin;
    for (let t = 0; t < ticks(5); t++) { Object.assign(b, lugar, { tx: 0, ty: 0, bank: 0 }); stepMatch(s); }
    return antes - b.spin;
  };
  const [meio, correndo] = [gasto({ x: 0, y: 0, vx: 0, vy: 0 }), gasto({ x: 500, y: 0, vx: 0, vy: 1500 })];
  assert.ok(correndo > 1.8 * meio, `${meio.toFixed(4)} × ${correndo.toFixed(4)}`);
});

test('with the bit beast out the bey gains a little spin back instead of losing it', () => {
  const s = sozinha(bey({ tipo: 'defense', ponta: 'metal-ball' }));
  const b = s.beys[0];
  Object.assign(b, { spin: 0.6, special: 1 });
  const os2 = { jump: true, dodge: true };
  stepMatch(s, [{ ...NEUTRAL_INPUT, held: os2, pressed: os2 }, NEUTRAL_INPUT]);
  for (let t = 0; t < ticks(FERA.seconds - 0.5); t++) stepMatch(s);
  assert.ok(b.spin > 0.62 && b.spin < 0.75, `giro ${b.spin.toFixed(2)}`);
});

// Como nas beys de plástico: anel com pontas salientes empurra bem mais que anel redondo (D-140).
test('a ring with sharp points knocks the other bey much farther than a round one, and not on every contact', () => {
  const batida = (ataque, angle) => {
    const s = batalha(bey({ atributos: { ...at, ataque } }));
    const [a, b] = s.beys;
    Object.assign(a, { x: -60, y: 0, vx: 900, vy: 0, spin: 1, angle });
    Object.assign(b, { x: 0, y: 0, vx: 0, vy: 0, spin: 1, atk: 0 });
    let hit;
    for (let t = 0; t < 8 && !hit; t++) { stepMatch(s); hit = s.events.find((e) => e.type === 'hit'); }
    return hit.empurrao[1];
  };
  const giros = Array.from({ length: 24 }, (_, i) => (i / 24) * ((2 * Math.PI) / 3));
  const pontuda = giros.map((g) => batida(10, g));
  const redonda = giros.map((g) => batida(1, g));
  assert.ok(Math.max(...pontuda) > 1.4 * Math.max(...redonda), `${Math.max(...pontuda).toFixed(0)} × ${Math.max(...redonda).toFixed(0)}`);
  assert.ok(Math.max(...pontuda) > 1.4 * Math.min(...pontuda), 'todo contato empurra igual');
});

// D-141: a rampa do anel (Driger) joga a outra para trás e para cima; a ponta reta, para trás e contra o piso.
function golpear(anel, angle = 0) {
  const s = batalha(bey({ atributos: { ...at, ataque: 10 }, anel }));
  const [a, b] = s.beys;
  Object.assign(a, { x: -60, y: 0, vx: 1300, vy: 0, spin: 1, angle });
  Object.assign(b, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, spin: 1, atk: 0 });
  const r = { alto: 0, vx: 0, tx: 0, tipos: new Set() };
  for (let t = 0; t < 30; t++) {
    stepMatch(s);
    r.alto = Math.max(r.alto, b.alto);
    r.vx = Math.max(r.vx, b.vx);
    if (Math.abs(b.tx) > Math.abs(r.tx)) r.tx = b.tx;
    s.events.forEach((e) => r.tipos.add(e.type));
  }
  return { ...r, spin: b.spin };
}
test('an upper attack throws the other bey back and up, a smash attack throws it back and against the floor', () => {
  // A fase do anel no choque varia: vale a batida mais cheia de uma volta, e toda batida forte levanta um pouco.
  const fases = Array.from({ length: 12 }, (_, i) => (i / 12) * ((2 * Math.PI) / 3));
  const todas = fases.map((g) => golpear({ pontas: 3, recuo: 0.3, vertical: 1 }, g));
  const melhor = todas.reduce((m, r, i) => (r.alto > todas[m].alto ? i : m), 0);
  const upper = todas[melhor];
  const smash = golpear({ pontas: 3, recuo: 0.3, vertical: -1 }, fases[melhor]);
  const redondo = golpear({ pontas: 3, recuo: 0.3, vertical: 0 }, fases[melhor]);
  assert.ok(todas.every((r) => r.alto > 8), `alguma batida não levantou: ${todas.map((r) => r.alto.toFixed(0))}`);
  assert.ok(upper.tipos.has('upper') && upper.alto > 25, `subiu ${upper.alto.toFixed(0)} mm`);
  assert.ok(smash.tipos.has('smash') && smash.alto === 0);
  assert.ok(upper.vx > 400 && smash.vx > 400, `${upper.vx} ${smash.vx}`);
  assert.ok(upper.tx > 0 && smash.tx < 0, 'o upper levanta o lado atingido; o smash abaixa');
  assert.ok(smash.spin < redondo.spin && smash.spin < upper.spin, 'o smash tira mais giro');
  assert.ok(!redondo.tipos.has('upper') && !redondo.tipos.has('smash'));
});
