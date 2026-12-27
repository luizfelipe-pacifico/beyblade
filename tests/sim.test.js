import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aimAt, createMatch, stepMatch, NEUTRAL_INPUT } from '../src/sim/match.js';
import { ARENA_RADIUS, DT, PHYSICS } from '../src/sim/constants.js';

const bey = (over = {}) => ({
  slug: 'teste',
  nome: 'Teste',
  tipo: 'balance',
  rotacao: 'direita',
  especial: 'Golpe',
  atributos: { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 },
  medidas: { diametro_mm: 46, peso_g: 38 },
  ...over,
});

const input = (over = {}) => ({ move: { x: 0, y: 0 }, held: {}, pressed: {}, ...over });
const ticks = (s) => Math.round(s / DT);

function toBattle(state, inputs = [NEUTRAL_INPUT, NEUTRAL_INPUT]) {
  while (state.phase === 'launch') stepMatch(state, inputs);
  return state;
}

// Roteiro de input que muda com o tick: o mesmo roteiro tem que dar o mesmo jogo.
function scripted(tick) {
  const ang = tick * 0.07;
  return [
    input({ move: { x: Math.cos(ang), y: Math.sin(ang) }, held: { attack: tick % 50 < 20 }, pressed: { attack: tick === 40 } }),
    input({ move: { x: -Math.sin(ang), y: Math.cos(ang) }, held: { defend: tick % 90 < 20, jump: tick % 70 < 4, dodge: tick % 140 < 30 } }),
  ];
}

test('same seed and same inputs produce the same match', () => {
  const run = () => {
    const s = createMatch({ beys: [bey({ tipo: 'attack' }), bey({ rotacao: 'esquerda', tipo: 'stamina' })], seed: 42 });
    for (let t = 0; t < ticks(40); t++) stepMatch(s, scripted(s.tick));
    return JSON.stringify({ beys: s.beys, wins: s.wins, rounds: s.rounds, phase: s.phase, rng: s.rng });
  };
  assert.equal(run(), run());
});

test('countdown announces 3, 2, 1 and then go', () => {
  const s = createMatch({ beys: [bey(), bey()] });
  const seen = [];
  while (s.phase === 'launch') {
    stepMatch(s);
    for (const e of s.events) if (e.type === 'countdown' || e.type === 'go') seen.push(e.n ?? 'go');
  }
  assert.deepEqual(seen, [3, 2, 1, 'go']);
  assert.equal(s.phase, 'battle');
});

test('colliding beys separate and both lose spin', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey()] }));
  const [a, b] = s.beys;
  Object.assign(a, { x: -20, y: 0, vx: 300, vy: 0 });
  Object.assign(b, { x: 20, y: 0, vx: -300, vy: 0 });
  const before = [a.spin, b.spin];
  stepMatch(s);
  assert.ok(Math.hypot(b.x - a.x, b.y - a.y) >= a.r + b.r - 1e-6, 'não ficam sobrepostas');
  assert.ok(a.vx < 300 && b.vx > -300, 'o choque inverte ou freia as duas');
  assert.ok(a.spin < before[0] && b.spin < before[1]);
});

test('a bey that runs out of spin loses by spin finish', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey()] }));
  s.beys[0].spin = 0.0001;
  let finish = null;
  for (let t = 0; t < 40 && !finish; t++) {
    stepMatch(s);
    finish = s.events.find((e) => e.type === 'finish') ?? null;
  }
  assert.deepEqual(finish && { winner: finish.winner, finish: finish.finish }, { winner: 2, finish: 'spin' });
});

test('a fast bey leaving through a pocket loses by ring out', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey()] }));
  const p = s.beys[1];
  // Bolso em 90° (para baixo na tela), saindo acima do limiar de saída.
  Object.assign(p, { x: 0, y: ARENA_RADIUS - p.r - 1, vx: 0, vy: PHYSICS.pocketOutSpeed * 1.2, spin: 0.5 });
  stepMatch(s);
  assert.equal(p.state, 'out');
  assert.deepEqual(s.pending, { winner: 1, finish: 'ringout' });
});

test('a slow bey bounces off the rim outside a pocket', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey()] }));
  const p = s.beys[1];
  Object.assign(p, { x: ARENA_RADIUS - p.r - 1, y: 0, vx: PHYSICS.pocketOutSpeed * 0.5, vy: 0 });
  stepMatch(s);
  assert.equal(p.state, 'active');
  assert.ok(p.vx < 0, 'volta para dentro');
  assert.ok(Math.hypot(p.x, p.y) + p.r <= ARENA_RADIUS + 1e-6);
});

test('a whole match ends with a winner after two round wins', () => {
  const s = createMatch({ beys: [bey({ tipo: 'attack' }), bey({ tipo: 'defense' })], seed: 7 });
  let guard = 0;
  while (s.phase !== 'matchOver' && guard++ < ticks(60 * 28)) stepMatch(s, scripted(s.tick));
  assert.equal(s.phase, 'matchOver');
  assert.ok(s.winner === 1 || s.winner === 2);
  assert.equal(s.wins[s.winner - 1], 2);
  for (const r of s.rounds) assert.ok(['spin', 'ringout', 'decision', 'draw'].includes(r.finish), r.finish);
});

const hold = (held) => input({ held });

test('L1 + R1 held together fire the bit-beast only with a full meter', () => {
  const s = toBattle(createMatch({ beys: [bey({ tipo: 'stamina' }), bey()] }));
  const a = s.beys[0];
  a.special = 0.5;
  stepMatch(s, [hold({ jump: true, dodge: true }), NEUTRAL_INPUT]);
  stepMatch(s, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
  assert.ok(!s.events.some((e) => e.type === 'fera'), 'sem barra cheia não sai');
  assert.equal(a.air, 0, 'soltar a combinação não vira pulo');
  a.special = 1;
  a.spin = 0.4;
  stepMatch(s, [hold({ jump: true, dodge: true }), NEUTRAL_INPUT]);
  assert.ok(s.events.some((e) => e.type === 'fera' && e.slot === 0));
  assert.ok(a.special < 0.1, 'gasta a barra');
  // De novo, com a fera fora: o ataque especial do tipo (o de resistência recupera giro).
  s.faseEspera = 0; // o giro baixo virou a fase, e o golpe principal espera o aviso (D-209)
  stepMatch(s, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
  stepMatch(s, [hold({ jump: true, dodge: true }), NEUTRAL_INPUT]);
  assert.ok(s.events.some((e) => e.type === 'special' && e.slot === 0));
  assert.ok(a.spin > 0.47, 'recupera giro (pouco: com muita cura a resistência vencia toda rodada longa)');
});

test('tapping L1 jumps and an airborne bey passes over the other', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey()] }));
  const [a, b] = s.beys;
  stepMatch(s, [hold({ jump: true }), NEUTRAL_INPUT]);
  stepMatch(s, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
  assert.ok(a.air > 0, 'está no ar');
  Object.assign(a, { x: -10, y: 0, vx: 300, vy: 0 });
  Object.assign(b, { x: 10, y: 0, vx: -300, vy: 0 });
  const spins = [a.spin, b.spin];
  stepMatch(s);
  assert.ok(!s.events.some((e) => e.type === 'hit'), 'não houve choque');
  assert.ok(Math.abs(a.spin - spins[0]) < 0.01 && Math.abs(b.spin - spins[1]) < 0.01);
});

test('a charged attack hits harder than a quick tap', () => {
  const dashSpeed = (frames) => {
    const s = toBattle(createMatch({ beys: [bey(), bey()] }));
    const a = s.beys[0];
    Object.assign(a, { x: 0, y: 0, vx: 0, vy: 0 });
    // Adversário fora do palco: sem choque no meio da carga, só a investida conta.
    Object.assign(s.beys[1], { x: 150, y: 0, state: 'out' });
    for (let t = 0; t < frames; t++) stepMatch(s, [hold({ attack: true }), NEUTRAL_INPUT]);
    Object.assign(a, { vx: 0, vy: 0 });
    stepMatch(s, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
    return Math.hypot(a.vx, a.vy);
  };
  assert.ok(dashSpeed(ticks(1)) > dashSpeed(1) * 1.4);
});

test('holding attack announces a full charge exactly once', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey()] }));
  Object.assign(s.beys[1], { x: 300, y: 0 });
  let cheias = 0;
  for (let t = 0; t < ticks(2); t++) {
    stepMatch(s, [hold({ attack: true }), NEUTRAL_INPUT]);
    cheias += s.events.filter((e) => e.type === 'chargeFull').length;
  }
  assert.equal(cheias, 1);
  assert.equal(s.beys[0].attackCharge, 1);
});

test('✕ + ○ fires the Engine Gear once per round and only on Engine Gear beys', () => {
  const s = toBattle(createMatch({ beys: [bey({ engineGear: true }), bey({ engineGear: false })] }));
  const both = hold({ attack: true, defend: true });
  const fired = [];
  // Aperta a combinação duas vezes, soltando no meio: só a primeira conta.
  for (const inputs of [[both, both], [NEUTRAL_INPUT, NEUTRAL_INPUT], [both, both], [both, both]]) {
    stepMatch(s, inputs);
    for (const e of s.events) if (e.type === 'engineGear') fired.push(e.slot);
  }
  assert.deepEqual(fired, [0]);
  assert.ok(s.beys[0].effects.length > 0, 'o reforço está ativo');
});

// Regressão: com giros opostos a equalização deixava as duas com o mesmo giro, elas paravam
// no mesmo subpasso e toda rodada sem input virava empate, então a partida nunca acabava.
test('two beys stopping in the same substep are split by who stopped first', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey({ rotacao: 'esquerda' })] }));
  s.beys[0].spin = 0.000001;
  s.beys[1].spin = 0.000002;
  // Paradas: o gasto depende da velocidade (D-140) e aqui só importa quem tinha menos giro.
  for (const b of s.beys) Object.assign(b, { vx: 0, vy: 0, x: b.slot ? 20 : -20, y: b.slot ? 60 : -60 });
  let finish = null;
  for (let t = 0; t < 5 && !finish; t++) {
    stepMatch(s);
    finish = s.events.find((e) => e.type === 'finish') ?? null;
  }
  assert.deepEqual(finish && { winner: finish.winner, finish: finish.finish }, { winner: 2, finish: 'spin' });
});

// Com atributos diferentes (como todas as beys do elenco), a que gasta mais giro para antes.
test('an idle match between different beys still finishes', () => {
  const forte = { ataque: 9, defesa: 4.4, stamina: 6.8, velocidade: 5.5, peso: 7.9, equilibrio: 6.5, resistencia_knockout: 6.7 };
  const defensiva = { ataque: 4.3, defesa: 9.3, stamina: 9, velocidade: 3.7, peso: 8.4, equilibrio: 6.4, resistencia_knockout: 6.7 };
  const s = createMatch({ beys: [bey({ tipo: 'attack', rotacao: 'esquerda', atributos: forte }), bey({ tipo: 'defense', atributos: defensiva })], seed: 3 });
  while (s.phase !== 'matchOver' && s.tick < ticks(60 * 20)) stepMatch(s);
  assert.equal(s.phase, 'matchOver');
});

test('training mode has no clock, no score and the dummy keeps its spin', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey()], seed: 3, treino: true }));
  for (let t = 0; t < ticks(70) && s.phase === 'battle'; t++) {
    s.beys[0].spin = 1;
    stepMatch(s);
  }
  // O relógio de 60 s não decide a rodada e o boneco não perde giro.
  assert.equal(s.phase, 'battle');
  assert.ok(s.beys[1].spin >= 1);
  // Uma rodada que termina (aqui forçada pelo P1 parar) não entra no placar.
  s.beys[0].spin = 0;
  for (let t = 0; t < ticks(10) && s.phase !== 'launch'; t++) stepMatch(s);
  assert.deepEqual(s.wins, [0, 0]);
  assert.equal(s.winner, 0);
});

test('a released charged attack heads at the other bey even with the stick pointing away', () => {
  const s = toBattle(createMatch({ beys: [bey(), bey()], seed: 4 }));
  const [a, b] = s.beys;
  Object.assign(a, { x: -150, y: 0, vx: 0, vy: 300 });
  Object.assign(b, { x: 150, y: 0, vx: 0, vy: 0 });
  const angulo = (d) => {
    const alvo = Math.atan2(b.y - a.y, b.x - a.x);
    const x = Math.atan2(d.y, d.x) - alvo;
    return Math.abs(Math.atan2(Math.sin(x), Math.cos(x))) * (180 / Math.PI);
  };
  // A mira com o direcional para trás (para longe do oponente) corrige no máximo 25°.
  assert.ok(angulo(aimAt(s, a, { x: -1, y: 0 }, PHYSICS.dashSpeed)) <= 25.01);
  // Sem direcional, a investida de verdade sai na direção do oponente.
  for (let t = 0; t < ticks(0.8); t++) stepMatch(s, [input({ held: { attack: true } }), NEUTRAL_INPUT]);
  stepMatch(s, [input(), NEUTRAL_INPUT]);
  const ang = angulo({ x: a.vx, y: a.vy });
  assert.ok(ang < 15, `investida saiu a ${ang.toFixed(0)}° do oponente`);
});

test('beys bounce apart farther after a harder hit', () => {
  const gap = (v) => {
    const s = toBattle(createMatch({ beys: [bey(), bey({ rotacao: 'esquerda' })], seed: 2 }));
    const [a, b] = s.beys;
    Object.assign(a, { x: -60, y: 0, vx: v / 2, vy: 0 });
    Object.assign(b, { x: 60, y: 0, vx: -v / 2, vy: 0 });
    let hit = -1;
    for (let t = 0; t < 60; t++) {
      stepMatch(s);
      if (hit < 0 && s.events.some((e) => e.type === 'hit')) hit = t;
      if (hit >= 0 && t === hit + 20) return Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
    }
    return 0;
  };
  // Em fração do limiar da pancada forte: as velocidades crescem com a arena.
  const leve = gap(0.15 * PHYSICS.strongImpact);
  const forte = gap(1.8 * PHYSICS.strongImpact);
  assert.ok(forte > 2.5 * leve, `leve ${leve.toFixed(0)} mm, forte ${forte.toFixed(0)} mm`);
});

test('the bit-beast boosts the bey for a limited time and cannot stack', async () => {
  const { FERA } = await import('../src/sim/constants.js');
  const s = toBattle(createMatch({ beys: [bey(), bey()], seed: 6 }));
  const a = s.beys[0];
  a.special = 1;
  const lr = input({ held: { jump: true, dodge: true } });
  stepMatch(s, [lr, NEUTRAL_INPUT]);
  assert.ok(s.events.some((e) => e.type === 'fera'), 'a fera não saiu');
  assert.ok(!s.events.some((e) => e.type === 'special'), 'o ataque especial saiu junto com a fera');
  assert.ok(a.effects.some((e) => e.fx === 'fera'));
  // De novo com a fera fora: o ataque especial, uma vez só, e nunca outra fera por cima (D-136).
  const usos = [];
  for (let i = 0; i < 3; i++) {
    stepMatch(s, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
    a.special = 1;
    stepMatch(s, [lr, NEUTRAL_INPUT]);
    usos.push(...s.events.filter((e) => e.type === 'special' || e.type === 'fera').map((e) => e.type));
    assert.ok(a.special > 0.4 && a.special < FERA.barra + 0.01, 'invocou por cima da fera ativa');
  }
  assert.deepEqual(usos, ['special']);
  // Depois do tempo, os atributos voltam e o fim é avisado.
  let fim = false;
  for (let t = 0; t < ticks(FERA.seconds + 0.5) && !fim; t++) {
    a.spin = 1;
    s.beys[1].spin = 1;
    stepMatch(s);
    fim = s.events.some((e) => e.type === 'feraEnd' && e.slot === 0);
  }
  assert.ok(fim, 'a fera não voltou');
  assert.ok(!a.effects.some((e) => e.fx === 'fera'));
});

test('launched level the bey circles outside (Flash); tilted it dives through the centre in petals (Rush) (D-138)', () => {
  for (const [tipo, ponta] of [['attack', 'flat'], ['balance', 'semi-flat'], ['defense', 'metal-ball'], ['stamina', 'sharp']]) {
    for (let seed = 1; seed <= 6; seed++) {
      const medir = (tilt) => {
        const s = createMatch({ beys: [bey({ tipo, ponta }), bey({ tipo, ponta })], seed });
        s.launch[0].tilt = tilt;
        toBattle(s);
        const b = s.beys[0];
        Object.assign(s.beys[1], { state: 'out', x: 9999 });
        let passadas = 0;
        let fora = false;
        let menor = 9;
        for (let t = 0; t < ticks(5); t++) {
          stepMatch(s);
          const r = Math.hypot(b.x, b.y) / ARENA_RADIUS;
          if (t < ticks(1.5)) menor = Math.min(menor, r);
          if (r > 0.35) fora = true;
          if (r < 0.2 && fora) { passadas++; fora = false; }
        }
        return { passadas, menor };
      };
      const [reto, inclinado] = [medir(0), medir(1)];
      // A ponta fina quase não anda: mesmo reta, a de resistência desce logo.
      if (tipo !== 'stamina') assert.ok(reto.menor > 0.3, `${tipo}: level launch cut through the middle (${reto.menor.toFixed(2)})`);
      // Pétalas são da ponta larga; fina e bola fazem banking e ficam no meio (D-145).
      if (tipo === 'attack' || tipo === 'balance') assert.ok(inclinado.passadas >= 3, `${tipo} seed ${seed}: only ${inclinado.passadas} petals`);
      else assert.ok(inclinado.menor < 0.25, `${tipo} seed ${seed}: tilted stayed at ${inclinado.menor.toFixed(2)}`);
    }
  }
});

// D-147: a fera dura 5x mais e a bey corre como um supersônico, sem se jogar para fora por causa disso.
test('with the bit beast out for 30 s the bey runs much faster and does not throw itself out', async () => {
  const { FERA } = await import('../src/sim/constants.js');
  assert.equal(FERA.seconds, 90);
  const correr = (fera, tipo, ponta) => {
    const s = toBattle(createMatch({ beys: [bey({ tipo, ponta }), bey()], seed: 3 }));
    const a = s.beys[0];
    if (fera) {
      a.special = 1;
      stepMatch(s, [{ move: { x: 0, y: 0 }, held: { jump: true, dodge: true }, pressed: {} }, NEUTRAL_INPUT]);
      assert.ok(a.effects.some((e) => e.fx === 'fera'));
    }
    let v = 0;
    const n = ticks(12);
    for (let t = 0; t < n; t++) {
      Object.assign(s.beys[1], { x: 0, y: ARENA_RADIUS * 3, vx: 0, vy: 0, spin: 1, air: 1 });
      const k = 1 / Math.hypot(a.x, a.y, 1); // guiada em círculos
      stepMatch(s, [{ move: { x: a.y * k, y: -a.x * k }, held: {}, pressed: {} }, NEUTRAL_INPUT]);
      v += Math.hypot(a.vx, a.vy) / n;
    }
    assert.equal(a.state, 'active', `${tipo}: saiu da arena sozinha`);
    return v;
  };
  for (const [tipo, ponta] of [['attack', 'flat'], ['balance', 'semi-flat'], ['defense', 'metal-ball'], ['stamina', 'sharp']]) {
    const [normal, solta] = [correr(false, tipo, ponta), correr(true, tipo, ponta)];
    assert.ok(solta > normal * 1.3, `${tipo}: ${normal.toFixed(0)} → ${solta.toFixed(0)} mm/s`);
  }
});

// D-149: acelerar passa, em pouco tempo, quem juntou o embalo todo girando por fora, e cobra de 2 a 3 vezes o giro.
test('holding accelerate soon beats the speed of a bey with a full lap build-up, hits harder and burns 2 to 3 times the spin', () => {
  const correr = (acelera, embalo, segundos) => {
    const s = toBattle(createMatch({ beys: [bey({ tipo: 'attack', ponta: 'flat' }), bey()], seed: 3 }));
    const a = s.beys[0];
    Object.assign(a, { x: 0.6 * ARENA_RADIUS, y: 0, vx: 0, vy: 700, spin: 0.9 });
    const antes = a.spin;
    let v = 0;
    for (let t = 0; t < ticks(segundos); t++) {
      Object.assign(s.beys[1], { x: 0, y: ARENA_RADIUS * 3, vx: 0, vy: 0, spin: 1, air: 1 });
      if (embalo) a.embalo.valor = 1;
      const r = Math.hypot(a.x, a.y) || 1;
      const lado = Math.sign(a.x * a.vy - a.y * a.vx) || 1;
      const fora = r > 0.65 * ARENA_RADIUS ? -0.8 : 0.1;
      stepMatch(s, [{ move: { x: (-a.y / r) * lado * 0.7 + (a.x / r) * fora, y: (a.x / r) * lado * 0.7 + (a.y / r) * fora }, held: { acelera }, pressed: {} }, NEUTRAL_INPUT]);
      v = Math.max(v, Math.hypot(a.vx, a.vy));
    }
    assert.equal(a.state, 'active');
    return { v, gasto: antes - a.spin, turbo: a.turbo };
  };
  const [embalada, turbo, normal] = [correr(false, true, 2.5), correr(true, false, 2.5), correr(false, false, 2.5)];
  assert.ok(turbo.v > embalada.v * 1.05, `turbo ${turbo.v.toFixed(0)} × embalo ${embalada.v.toFixed(0)} mm/s`);
  assert.equal(turbo.turbo, 1);
  const vezes = turbo.gasto / normal.gasto;
  assert.ok(vezes > 1.9 && vezes < 4.6, `${vezes.toFixed(1)}x o giro`);
});

// Regressão (D-212): a investida mirava em linha reta e toda bey corre em curva: três de cada quatro passavam ao lado, mesmo de perto.
test('the dash leads a target that orbits the dish, not one that goes straight', () => {
  const s = createMatch({ beys: [bey(), bey()], seed: 3 });
  const [a, b] = s.beys;
  Object.assign(a, { x: 0, y: -330, vx: 0, vy: 0 });
  const [r, v] = [500, 1300];
  Object.assign(b, { x: 0, y: -r, vx: v, vy: 0, state: 'active' });
  a.state = 'active';
  const rapidez = 1500;
  const d = aimAt(s, a, { x: 0, y: 0 }, rapidez);
  let perto = Infinity;
  for (let t = 0; t < 0.5; t += 1 / 240) { // o alvo dá a volta de verdade
    const ang = -Math.PI / 2 + (v / r) * t;
    const anda = rapidez * 0.85 * t;
    perto = Math.min(perto, Math.hypot(Math.cos(ang) * r - (a.x + d.x * anda), Math.sin(ang) * r - (a.y + d.y * anda)));
  }
  assert.ok(perto < a.r + b.r, `passou a ${perto.toFixed(0)} mm`);
});
