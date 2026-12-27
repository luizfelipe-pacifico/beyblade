import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DT, PHYSICS } from '../src/sim/constants.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { MISTURAS, misturaDe, RESIDUO, passoDosResiduos, sujar } from '../src/sim/residuo.js';
import { ESTOURO, SOLTA } from '../src/render/residuos-3d.js';

const attrs = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (id) => ({ slug: 't', id, nome: 'T', tipo: 'balance', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ponta: 'semi-flat' });
function luta() {
  const s = createMatch({ beys: [bey('dranzer-g'), bey('draciel-g')], seed: 7 });
  while (s.phase === 'launch') stepMatch(s);
  s.beys.forEach((b, i) => Object.assign(b, { x: i ? 300 : -300, y: 0, vx: 0, vy: 0, spin: 0.9, folego: 1 }));
  s.events = [];
  return s;
}
// Quanto tempo o resíduo fica, só com ele andando.
function dura(el, spin, mais = {}) {
  const s = luta();
  const b = s.beys[1];
  Object.assign(b, { spin, ...mais });
  sujar(s, b, el, 1);
  let t = 0;
  while (b.residuo && t < 20) { passoDosResiduos(s); t += DT; }
  return t;
}

test('the bey is metal, not alcohol: a fast one puts the fire out in under a second, a tired one burns for longer (D-256)', () => {
  assert.ok(dura('fogo', 0.95) < 0.9, String(dura('fogo', 0.95)));
  assert.ok(dura('fogo', 0.25) > 2);
  assert.ok(dura('fogo', 0.5, { turbo: 1 }) < 0.8 * dura('fogo', 0.5), 'correr ajuda a apagar');
  assert.ok(dura('gelo', 0.9) > 1.5 * dura('agua', 0.9), 'a água voa antes do gelo');
});

test('the metal stays hot after the fire, and water on it is steam', () => {
  const s = luta();
  const b = s.beys[1];
  Object.assign(b, { spin: 0.3 });
  sujar(s, b, 'fogo', 1);
  while (b.residuo) passoDosResiduos(s);
  assert.ok(b.quente > RESIDUO.quente);
  assert.ok(b.folego < 1 && b.folego > 0.9, 'arder custa pouco');
  sujar(s, b, 'agua', 1);
  assert.equal(s.events.at(-1).nome, 'vapor');
  assert.equal(b.quente, 0);
});

test('every pair of residues becomes something of its own, with a picture', () => {
  const tipos = ['fogo', 'agua', 'gelo', 'raio', 'po', 'vento'];
  for (const a of tipos) for (const b of tipos) if (a !== b) { const m = misturaDe(a, b); assert.ok(m, `${a}+${b}`); assert.ok(ESTOURO[m.nome], m.nome); assert.equal(m, misturaDe(b, a)); }
  assert.equal(Object.keys(MISTURAS).length, 15);
  for (const t of tipos.slice(0, 5)) assert.ok(SOLTA[t] && RESIDUO.sai[t], t);
});

test('ice after fire cracks: it shakes the bey; two mixtures do not come glued', () => {
  const s = luta();
  const b = s.beys[1];
  sujar(s, b, 'fogo', 1);
  sujar(s, b, 'gelo', 1);
  assert.equal(s.events.find((e) => e.type === 'residuoMistura').nome, 'racha');
  assert.ok(b.bambo > 0);
  assert.equal(b.residuo, null);
  sujar(s, b, 'agua', 1);
  sujar(s, b, 'raio', 1);
  assert.equal(s.events.filter((e) => e.type === 'residuoMistura').length, 1);
});

test('only a real hit dirties the bey, the guard halves it, and who is held by a punishment pays only that', () => {
  const bate = (impact, mais = {}) => { const s = luta(); s.beys[0].poder = { elemento: 'fogo' }; Object.assign(s.beys[1], mais); s.events = [{ type: 'hit', impact }]; passoDosResiduos(s); return s.beys[1].residuo?.q ?? 0; };
  const forte = bate(1.6 * PHYSICS.strongImpact);
  assert.ok(forte > 0.9);
  assert.equal(bate(0.2 * PHYSICS.strongImpact), 0);
  assert.ok(bate(1.6 * PHYSICS.strongImpact, { guard: true }) < 0.55 * forte + 0.02);
  assert.equal(bate(1.6 * PHYSICS.strongImpact, { castigo: { tipo: 'cristal' } }), 0);
});
