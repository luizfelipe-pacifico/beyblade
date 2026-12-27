// O que as aulas da Escola de Bladers ensinam e o jogo segue (D-145, docs/jogo/ESCOLA_DE_BLADERS.md).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ARENA_RADIUS, DT } from '../src/sim/constants.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';

const beys = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url), 'utf8'));
const bey = (o = {}) => ({ slug: 'x', nome: 'X', tipo: 'balance', rotacao: 'direita', ponta: 'semi-flat', atributos: { attack: 0.5, defense: 0.5, stamina: 0.5, balance: 0.5 }, stats: { attack: 50, defense: 50, stamina: 50, balance: 50 }, ...o });

function luta(a, b, tilt = 0) {
  const s = createMatch({ beys: [a, b], seed: 5 });
  s.launch.forEach((l) => Object.assign(l, { tilt, pronto: true }));
  while (s.phase === 'launch') stepMatch(s);
  return s;
}
// Encostadas no fundo da tigela, como no fim de uma batalha de resistência.
function encostadas(rotB, segundos = 4) {
  const s = luta(beys['draciel-g'], { ...beys['draciel-g'], rotacao: rotB });
  const [a, b] = s.beys;
  Object.assign(a, { x: -a.r, y: 0, vx: 0, vy: 0, spin: 0.9 });
  Object.assign(b, { x: b.r, y: 0, vx: 0, vy: 0, spin: 0.3 });
  let menor = Infinity;
  let longe = 0;
  for (let t = 0; t < segundos / DT; t++) {
    stepMatch(s, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
    menor = Math.min(menor, a.spin - b.spin);
    longe += Math.hypot(a.x - b.x, a.y - b.y) * DT / segundos;
  }
  return { diferenca: a.spin - b.spin, menor, longe };
}

// Regressão: 0,9 × 0,3 encostadas seguiam com 0,60 de diferença depois de 20 s.
test('beys of opposite spin leaning on each other even out their spin, and never swap who is ahead', () => {
  const oposto = encostadas('esquerda');
  assert.ok(oposto.diferenca < 0.52, `diferença ${oposto.diferenca.toFixed(2)}`);
  assert.ok(oposto.menor > 0);
  assert.ok(Math.abs(encostadas('direita').diferenca - 0.6) < 0.05, 'no mesmo giro não há troca');
});

test('opposite spins stay together, equal spins push each other away', () => {
  const [oposto, igual] = [encostadas('esquerda').longe, encostadas('direita').longe];
  assert.ok(oposto < igual, `${oposto.toFixed(0)} × ${igual.toFixed(0)} mm`);
});

// Regressão: a ficha delas traz uma observação junto de "esquerda" e elas giravam para a direita.
test('every Dragoon of left spin turns left, even with a note in its sheet', () => {
  for (const id of ['dragoon-ms', 'dragoon-v2-high-power-custom', 'dragoon-g']) assert.equal(luta(beys[id], bey()).beys[0].dir, -1, id);
  for (const id of ['dranzer-g', 'driger-ms']) assert.equal(luta(beys[id], bey()).beys[0].dir, 1, id);
});

const raioMedio = (def, tilt, segundos = 12, arruma = () => {}) => {
  const s = luta(def, bey(), tilt);
  const a = s.beys[0];
  let soma = 0;
  for (let t = 0; t < segundos / DT; t++) {
    Object.assign(s.beys[1], { x: 0, y: ARENA_RADIUS * 3, vx: 0, vy: 0, spin: 1, air: 1 });
    arruma(a);
    stepMatch(s, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
    soma += Math.hypot(a.x, a.y) / ARENA_RADIUS;
  }
  return soma / (segundos / DT);
};

// Segundos até a bey passar pelo meio da arena.
const chegaAoMeio = (def, tilt) => {
  const s = luta(def, bey(), tilt);
  const a = s.beys[0];
  for (let t = 0; t < 20 / DT; t++) {
    Object.assign(s.beys[1], { x: 0, y: ARENA_RADIUS * 3, vx: 0, vy: 0, spin: 1, air: 1 });
    stepMatch(s, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
    if (Math.hypot(a.x, a.y) < 0.2 * ARENA_RADIUS) return t * DT;
  }
  return 20;
};

test('tilted launch: defense and stamina bank to the center sooner and stay low, attack opens its petals', () => {
  for (const id of ['draciel-g', 'wolborg-4', 'zeus']) {
    const [reto, inclinado] = [chegaAoMeio(beys[id], 0), chegaAoMeio(beys[id], 1)];
    assert.ok(inclinado < 2.5 && inclinado < reto, `${id}: inclinado ${inclinado.toFixed(1)} s × reto ${reto.toFixed(1)} s`);
    assert.ok(raioMedio(beys[id], 1) < 0.4, id);
  }
  assert.ok(raioMedio(beys['dragoon-g'], 1) > 0.4);
});

test('a tired attacker closes its circle and falls to the middle', () => {
  const cansar = (b) => Object.assign(b, { cansada: true, folego: 0 });
  const [normal, cansada] = [raioMedio(beys['dragoon-g'], 0, 14), raioMedio(beys['dragoon-g'], 0, 14, cansar)];
  assert.ok(cansada < normal - 0.1, `${cansada.toFixed(2)} × ${normal.toFixed(2)}`);
});
