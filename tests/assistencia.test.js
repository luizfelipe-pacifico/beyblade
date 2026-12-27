import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA_RADIUS, DT } from '../src/sim/constants.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';

const attrs = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (tipo) => ({ slug: 't', id: 'x', nome: 'T', tipo, rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ponta: 'semi-flat' });
const comando = (move, held = {}, assistido = true) => ({ ...NEUTRAL_INPUT, move, held, assistido });
const PARADO = { x: 0, y: 0 };

function luta(tipo = 'attack') {
  const s = createMatch({ beys: [bey(tipo), bey('defense')], seed: 3 });
  while (s.phase === 'launch') stepMatch(s);
  s.beys.forEach((b, i) => Object.assign(b, { x: i ? 0.45 * ARENA_RADIUS : -0.45 * ARENA_RADIUS, y: 0, vx: 0, vy: 0, spin: 0.9, folego: 1 }));
  return s;
}
function segurar(s, segundos, held, assistido = true) {
  const eventos = [];
  for (let t = 0; t < segundos; t += DT) { stepMatch(s, [comando(PARADO, held, assistido), NEUTRAL_INPUT]); eventos.push(...s.events); }
  return eventos.filter((e) => e.type === 'attack' && e.slot === 0);
}

test('holding attack makes the bey attack, and keep attacking, without letting go (D-265)', () => {
  const golpes = segurar(luta(), 8, { attack: true });
  assert.ok(golpes.length >= 2, `atacou ${golpes.length} vez(es) em 8 s`);
  assert.ok(golpes.every((g) => g.charge === 1 && !g.perfeita), 'sai cheia, e o golpe perfeito continua de quem solta na hora');
  assert.equal(segurar(luta(), 8, { attack: true }, false).length, 0, 'sem a ajuda (e na CPU) segurar só carrega');
});

test('holding attack goes after the other bey with the stick released', () => {
  const distancia = (assistido) => {
    const s = luta('defense');
    let menor = Infinity;
    for (let t = 0; t < 0.9; t += DT) { stepMatch(s, [comando(PARADO, { attack: true }, assistido), NEUTRAL_INPUT]); menor = Math.min(menor, Math.hypot(s.beys[1].x - s.beys[0].x, s.beys[1].y - s.beys[0].y)); }
    return menor;
  };
  assert.ok(distancia(true) < distancia(false) - 40, `${distancia(true)} com, ${distancia(false)} sem`);
});

test('a tap is still the quick attack', () => {
  const s = luta();
  segurar(s, 0.1, { attack: true });
  const [g] = segurar(s, 0.1, {});
  assert.ok(g && g.charge < 0.2);
});

test('the bey obeys when the stick turns the other way, whatever its type (it took up to 1.5 s)', () => {
  for (const tipo of ['attack', 'balance', 'defense', 'stamina']) {
    const s = luta(tipo);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 0]]) {
      let obedeceu = null;
      for (let t = 0; t < 1.6; t += DT) {
        Object.assign(s.beys[1], { x: 0, y: 0, vx: 0, vy: 0, invuln: 1, air: 1 });
        Object.assign(s.beys[0], { invuln: 1, spin: 0.9 });
        stepMatch(s, [comando({ x, y }), NEUTRAL_INPUT]);
        const b = s.beys[0];
        const v = Math.hypot(b.vx, b.vy);
        if (obedeceu === null && v > 100 && b.vx * x + b.vy * y > 0.8 * v) obedeceu = t;
      }
      assert.ok(obedeceu !== null && obedeceu <= 0.45, `${tipo} levou ${obedeceu} s para ir a ${x},${y}`);
    }
  }
});

test('a bey thrown to the edge does not attack by itself with an empty charge', () => {
  const s = luta();
  segurar(s, 0.5, { attack: true }, false);
  s.beys[0].volta = { falta: 2, t: 0, sentido: 1, ang: 0 };
  s.beys[0].attackCharge = 0;
  const folego = s.beys[0].folego;
  assert.equal(segurar(s, 0.1, { attack: true }, false).length, 0);
  assert.ok(s.beys[0].folego >= folego, 'não gastou fôlego');
});
