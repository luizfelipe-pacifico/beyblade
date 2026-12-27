import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';
import { createCpu } from '../src/sim/ai.js';
import { ARENA_RADIUS as R, DT, ENGINE_GEAR, PADRAO, PHYSICS } from '../src/sim/constants.js';

const beys = JSON.parse(fs.readFileSync(new URL('../src/content/beys.generated.json', import.meta.url)));
const luta = (a, b, seed = 5) => {
  const s = createMatch({ beys: [beys[a], beys[b]], seed });
  s.launch.forEach((l) => { l.pronto = true; });
  while (s.phase === 'launch') stepMatch(s);
  return s;
};
const parar = (b, x, y) => Object.assign(b, { x, y, vx: 0, vy: 0, bank: 0, air: 0, assenta: false });
const passar = (s, seg, comando = () => [NEUTRAL_INPUT, NEUTRAL_INPUT]) => {
  const ev = [];
  for (let t = 0; t < seg / DT && s.phase === 'battle'; t++) { stepMatch(s, comando(s)); ev.push(...s.events); }
  return ev;
};

// D-189: a bey corre em volta para o lado em que gira.
test('a bey circles to the side it spins, and circling against its own spin is worth less', () => {
  for (const [id, dir] of [['driger-g', 1], ['dragoon-g', -1]]) {
    const s = luta(id, 'draciel-g');
    const [a, b] = s.beys;
    assert.equal(a.dir, dir);
    b.state = 'out';
    parar(a, 0.6 * R, 0);
    a.vx = -400;
    passar(s, 4);
    assert.equal(Math.sign(a.x * a.vy - a.y * a.vx), dir, id);
  }
  assert.ok(PADRAO.contra < 0.6 && PADRAO.volta.contra < PADRAO.volta.favor);
});

// D-190: manter o padrão do tipo é o que constrói a vitória.
test('the pattern of each type fills the bar of the beast: laps for attack, the center for defense', () => {
  const s = luta('driger-g', 'draciel-g');
  const [a, d] = s.beys;
  parar(a, 0.6 * R, 0);
  a.vy = 900;
  parar(d, 0, 0);
  const barra = d.special;
  const ev = passar(s, 12, () => {
    const r = Math.hypot(a.x, a.y) || 1;
    const k = r > 0.62 * R ? -0.5 : r < 0.5 * R ? 0.4 : 0;
    return [{ ...NEUTRAL_INPUT, move: { x: -a.y / r + k * a.x / r, y: a.x / r + k * a.y / r } }, NEUTRAL_INPUT];
  });
  assert.ok(ev.some((e) => e.type === 'padrao' && e.slot === 0 && e.feito === 'volta' && e.favor));
  assert.ok(ev.filter((e) => e.type === 'padrao' && e.slot === 1 && e.feito === 'posse').length >= 3);
  assert.ok(d.special > barra + 0.1);
  assert.ok(d.padrao.nivel > 0.6);
});

test('the CPU fights in the style of the type: defense near the center, attack running wide', () => {
  const soma = [0, 0];
  let n = 0;
  let parada = 0;
  for (const seed of [3, 8, 12]) {
    const s = luta('driger-g', 'draciel-g', seed);
    const cpu = [0, 1].map((slot) => createCpu({ slot, nivel: 4, seed: seed + slot }));
    passar(s, 60, (st) => {
      st.beys.forEach((b, i) => { soma[i] += Math.hypot(b.x, b.y); });
      parada += Number(Math.hypot(st.beys[0].vx, st.beys[0].vy) < 0.12 * PHYSICS.maxSpeed);
      n++;
      return cpu.map((c) => c.pensar(st));
    });
  }
  assert.ok(soma[1] / n < 0.42 * R, `defesa a ${(soma[1] / n / R).toFixed(2)} R`);
  assert.ok(soma[0] > soma[1] * 1.4, `ataque a ${(soma[0] / n / R).toFixed(2)} R`);
  assert.ok(parada / n < 0.12, `ataque parada ${(100 * parada / n).toFixed(0)}% do tempo`);
});

// D-192: "está descendo muito rápido para o centro".
test('a strong hit takes a defense bey off the center and it circles the arena before coming back', () => {
  const s = luta('draciel-g', 'driger-g');
  const [d, a] = s.beys;
  parar(d, 60, 0);
  parar(a, -300, 0);
  a.vx = 3500;
  let fora = 0;
  let giro = 0;
  let ang = null;
  passar(s, 6, () => {
    const r = Math.hypot(d.x, d.y);
    const g = Math.atan2(d.y, d.x);
    if (r > PADRAO.centro * R) { fora += DT; if (ang !== null) giro += Math.atan2(Math.sin(g - ang), Math.cos(g - ang)) * d.dir; }
    ang = g;
    return [{ ...NEUTRAL_INPUT, move: r > 0.14 * R ? { x: -d.x / r, y: -d.y / r } : { x: 0, y: 0 } }, NEUTRAL_INPUT];
  });
  assert.ok(fora > 0.8, `ficou fora do centro ${fora.toFixed(2)} s`);
  assert.ok(giro > 0.8, `rodou ${giro.toFixed(2)} rad`);
});

// D-191: o Engine Gear é golpe, não só giro.
test('the Engine Gear turns the bey around on who chases it and then the spin goes back to its side', () => {
  const rodar = (guarda) => {
    const s = luta('dragoon-g', 'driger-g');
    const [a, b] = s.beys;
    parar(a, 0, 0);
    a.vx = 900;
    parar(b, -260, 0);
    b.vx = 1100;
    const { dir } = a;
    const antes = b.spin;
    const os2 = { attack: true, defend: true };
    const ev = [];
    let inverteu = false;
    for (let t = 0; t < 3 / DT; t++) {
      stepMatch(s, [{ ...NEUTRAL_INPUT, held: t < 2 ? { ...NEUTRAL_INPUT.held, ...os2 } : NEUTRAL_INPUT.held, pressed: t ? {} : os2 }, guarda ? { ...NEUTRAL_INPUT, held: { ...NEUTRAL_INPUT.held, defend: true } } : NEUTRAL_INPUT]);
      ev.push(...s.events);
      if (a.dir === -dir) inverteu = true;
    }
    return { ev, inverteu, voltou: a.dir === dir, perdeu: antes - b.spin };
  };
  const r = rodar(false);
  assert.ok(r.inverteu && r.voltou);
  assert.ok(r.ev.some((e) => e.type === 'reversao' && e.perseguida));
  assert.ok(r.perdeu > ENGINE_GEAR.reverte.giro, `perdeu ${r.perdeu.toFixed(3)}`);
  assert.ok(!rodar(true).ev.some((e) => e.type === 'reversao'), 'a guarda segura');
});

// D-195: "se a draciel faz aquele moinho de água com ela no centro, devia ficar mais firme e difícil de desestabilizar".
test('Draciel in the middle of its own whirlpool is much harder to push, tilt and lift; weight and spin count for everyone', async () => {
  const { erguer, firmeza, seguraNoChao } = await import('../src/sim/firmeza.js');
  const s = luta('draciel-g', 'driger-g');
  const [d, a] = s.beys;
  d.effects.push({ t: 40, fx: 'fera' });
  parar(a, -700, 0);
  parar(d, 0, 0);
  const antes = firmeza(d);
  assert.ok(!seguraNoChao(d));
  passar(s, 4, () => { parar(d, 0, 0); parar(a, -700, 0); return [NEUTRAL_INPUT, NEUTRAL_INPUT]; });
  assert.ok(d.ancora > 0.9, `âncora ${d.ancora.toFixed(2)}`);
  assert.ok(firmeza(d) > antes * 1.8 && seguraNoChao(d));
  const sobe = (b) => { const x = { ...b, vz: 0 }; erguer(x, 1000); return x.vz; };
  assert.ok(sobe(d) < 0.55 * sobe(a), `${sobe(d).toFixed(0)} × ${sobe(a).toFixed(0)}`);
  assert.ok(firmeza({ ...a, spin: 1 }) > firmeza({ ...a, spin: 0.2 }));
  assert.ok(firmeza({ ...a, mass: 50 }) > firmeza({ ...a, mass: 28 }));
  // Fora do redemoinho, a vantagem vai embora.
  parar(d, 600, 0);
  passar(s, 1.5, () => { parar(d, 600, 0); return [NEUTRAL_INPUT, NEUTRAL_INPUT]; });
  assert.ok(d.ancora < 0.1);
});
