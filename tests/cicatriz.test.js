import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calorDa } from '../src/render/cicatriz-3d.js';
import { createMatch } from '../src/sim/match.js';
import { fechaAPartida } from '../src/sim/virada.js';

const attrs = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = { slug: 't', id: 't', nome: 'T', tipo: 'balance', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ponta: 'semi-flat' };

// D-219: a luta não deixava marca, e a rodada que decide a partida acabava igual às outras.
test('a scar burns, cools and glows again in the last phase', () => {
  assert.ok(calorDa(0, 0) > 0.95 && calorDa(8, 0) < 0.1);
  assert.ok(calorDa(30, 2) > 0.1 && calorDa(30, 2) < 0.3 && calorDa(30, 1) < 0.05);
});

test('only the hit that closes the match is the last one', () => {
  const s = createMatch({ beys: [bey, bey], seed: 1 });
  const { alvo } = s.partida;
  s.pending = { winner: 1, finish: 'spin' };
  s.wins = [alvo - 1, 0];
  assert.equal(fechaAPartida(s), true);
  s.wins = [0, alvo - 1];
  assert.equal(fechaAPartida(s), alvo === 1);
  s.pending = { winner: 0, finish: 'draw' };
  assert.equal(fechaAPartida(s), false, 'empate não fecha');
  assert.equal(fechaAPartida({ ...s, wins: [alvo - 1, 0], pending: { winner: 1, finish: 'spin' }, treino: true }), false);
});
