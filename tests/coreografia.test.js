import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLOQUEIO, ESCOLHAS, DUELO, quandoPega, semPancada } from '../src/sim/duelo.js';
import { encenar, golpeNoTempo, lugarNaCena } from '../src/render/coreografia.js';

// D-215: no duelo, cada fera tocava o seu golpe sozinha e a outra recuava. Cada par de escolhas é uma cena.
const CORPO = [0.6, 0.6];
const pares = ESCOLHAS.flatMap((a) => ESCOLHAS.flatMap((b) => [0, 1, null].map((p) => [[a, b], p])));
const cenaEm = (fez, ponto, q) => { const c = encenar(fez, ponto, q); return { c, l: [0, 1].map((j) => lugarNaCena(c, j, CORPO, 0.4)) }; };
const vao = ({ l }) => Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]);

test('every pair of choices starts and ends at rest, moves without a jerk and the bodies never cross', () => {
  for (const [fez, ponto] of pares) {
    const nome = `${fez} → ${ponto}`;
    for (const q of [0, 1]) for (const x of encenar(fez, ponto, q)) for (const k of ['perto', 'arco', 'guarda', 'cai', 'treme']) assert.ok(Math.abs(x[k]) < 0.03, `${nome}: ${k} = ${x[k]} em ${q}`);
    let antes = null;
    for (let q = 0; q <= 1; q += 1 / (60 * DUELO.mostra)) {
      const agora = cenaEm(fez, ponto, q);
      assert.ok(vao(agora) > 0.72, `${nome}: ${vao(agora).toFixed(2)} m em ${q.toFixed(2)}`); // the muzzles are 0.32 m apart at 1.2 m
      for (const j of [0, 1]) assert.ok(Math.hypot(...agora.l[j]) < 1.1, `${nome}: fora do prato, ${Math.hypot(...agora.l[j]).toFixed(2)} m`);
      if (antes) for (const j of [0, 1]) assert.ok(Math.hypot(agora.l[j][0] - antes.l[j][0], agora.l[j][1] - antes.l[j][1]) < 0.2, `${nome}: salto em ${q.toFixed(2)}`);
      antes = agora;
    }
  }
});

test('who loses the exchange is hit when the sound says, by a blow of the other at its moment of contact', () => {
  for (const [fez, ponto] of pares) {
    if (ponto === null || (fez[0] === 'defesa' && fez[1] === 'defesa')) continue;
    const em = quandoPega(fez, ponto);
    const c = encenar(fez, ponto, em + 0.005);
    assert.ok(c[ponto].golpe >= 0.33 && c[ponto].golpe < 0.4, `${fez}: ${c[ponto].golpe}`);
    const pico = Math.max(...[0, 0.05, 0.1, 0.2, 0.3].map((d) => encenar(fez, ponto, Math.min(1, em + d))[1 - ponto].cai));
    assert.ok(pico > 0.12, `${fez}: ${pico}`);
  }
});

test('attack on attack locks, the shield holds before answering, and the dodge goes around', () => {
  const trava = encenar(['ataque', 'ataque'], 0, 0.5);
  assert.ok(trava.every((x) => x.treme > 0.8 && x.golpe < 0.4), 'as duas presas, empurrando');
  const segura = encenar(['ataque', 'defesa'], 1, 0.36);
  assert.ok(segura[1].guarda > 0.9 && segura[1].golpe < 0.05 && segura[0].cai === 0);
  assert.ok(encenar(['esquiva', 'defesa'], 0, 0.5)[0].arco > 1.2);
  assert.ok(encenar(['ataque', 'esquiva'], 1, 0.34)[0].segue < 0.2, 'o ataque passa reto');
});

test('the blow threatens slowly, hits fast and stops on the contact', () => {
  const v = (a, b) => (golpeNoTempo(b, 0.4) - golpeNoTempo(a, 0.4)) / (b - a);
  assert.ok(v(0.3, 0.4) > 2.5 * v(0.06, 0.3));
  assert.ok(v(0.4, 0.53) < 0.25 * v(0.3, 0.4));
});

// O-109 e O-110: a esquiva caía sem ser tocada (22 a 27 cm), e o ataque parava longe do escudo (16 a 49 cm).
test('the attack that reads the dodge and the one that dies on the shield arrive as close as one that lands', () => {
  const parado = 1.2;
  for (const [fez, ponto, q] of [[['ataque', 'esquiva'], 0, quandoPega(['ataque', 'esquiva'], 0)], [['ataque', 'defesa'], 1, BLOQUEIO], [['ataque', 'defesa'], 0, quandoPega(['ataque', 'defesa'], 0)]]) {
    const v = vao(cenaEm(fez, ponto, q));
    assert.ok(v < parado - 0.3, `${fez} → ${ponto}: ${v.toFixed(2)} m`);
  }
  assert.ok(semPancada(['esquiva', 'esquiva'], null) && !semPancada(['esquiva', 'esquiva'], 0));
});
