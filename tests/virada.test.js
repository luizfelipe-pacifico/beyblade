import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DT } from '../src/sim/constants.js';
import { golpesDe, usarGolpe } from '../src/sim/golpes.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';
import { AVISO_DA_FASE, CALMARIA, danoDaFase, decisiva, DESPERTA, historiaDa, FASES, passarVirada, VIRADA } from '../src/sim/virada.js';

const attrs = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (over = {}) => ({ slug: 't', nome: 'T', tipo: 'balance', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ponta: 'semi-flat', ...over });
function luta(a = 1, b = 1) {
  const s = createMatch({ beys: [bey(), bey()], seed: 5 });
  while (s.phase === 'launch') stepMatch(s);
  s.beys.forEach((x, i) => Object.assign(x, { x: i ? 400 : -400, y: 0, vx: 0, vy: 0, spin: i ? b : a }));
  return s;
}
const passo = (s, eventos = []) => { s.events = eventos; passarVirada(s, false); return s.events; };

// Regressão: a reta final era só pelo relógio, aos 7 min, e a rodada acaba perto dos 4: o clímax quase nunca vinha.
test('the fight heats up by the spin, step by step, and never cools down (D-206)', () => {
  const s = luta();
  passo(s);
  assert.equal(s.fase, 0);
  s.beys[0].spin = 0.6;
  assert.ok(passo(s).some((e) => e.type === 'esquentou'));
  s.beys[1].spin = 0.3;
  assert.ok(passo(s).some((e) => e.type === 'retaFinal'));
  s.beys.forEach((b) => { b.spin = 0.9; });
  assert.deepEqual(passo(s), []);
  assert.equal(danoDaFase(s), FASES.dano[2]);
});

test('who is about to lose gets one chance a round, and one good read turns the fight', () => {
  const s = luta(0.25, 0.6);
  assert.ok(passo(s).some((e) => e.type === 'viradaAbre' && e.slot === 0));
  const fim = passo(s, [{ type: 'leitura', tipo: 'aparo', slot: 0 }]);
  assert.ok(fim.some((e) => e.type === 'virada'));
  assert.ok(Math.abs(s.beys[0].spin - 0.25 - VIRADA.devolve) < 1e-9 && s.beys[0].folego === 1);
  s.beys[0].spin = 0.2;
  assert.ok(!passo(s).some((e) => e.type === 'viradaAbre'), 'uma vez só');
});

test('the chance runs out, and it is not given to who is level with the other', () => {
  const s = luta(0.25, 0.6);
  passo(s);
  let fechou = false;
  for (let t = 0; t < VIRADA.dura + 1; t += DT) fechou ||= passo(s).some((e) => e.type === 'viradaFecha');
  assert.ok(fechou && s.beys[0].spin <= 0.25);
  assert.ok(!passo(luta(0.25, 0.28)).some((e) => e.type === 'viradaAbre'));
});

test('each round starts cold again', () => {
  const s = luta(0.2, 0.9);
  for (let i = 0; i < 60 * 400 && s.phase !== 'roundOver'; i++) { s.beys[0].spin -= 0.002; stepMatch(s); }
  while (s.round === 1) stepMatch(s);
  assert.equal(s.round, 2);
  assert.equal(s.fase, 0);
  assert.ok(!s.beys[0].virou);
});

// Regressão (O-83): a fase virava 0,05 s antes do vídeo do golpe principal, e ninguém via.
test('the phase waits for a clear screen, and no main attack covers its notice', () => {
  const s = luta(0.5, 0.9);
  s.beys[1].effects.push({ t: 5, fx: 'furia' });
  assert.ok(!passo(s).some((e) => e.type === 'esquentou'), 'espera o golpe principal');
  s.beys[1].effects.length = 0;
  assert.ok(passo(s).some((e) => e.type === 'esquentou'));
  assert.equal(s.faseEspera, AVISO_DA_FASE);
  const [b, o] = s.beys;
  b.special = 1;
  b.effects.push({ t: 40, fx: 'fera' });
  const principal = golpesDe(s, b).findIndex((g) => g.papel === 'principal');
  assert.equal(usarGolpe(s, b, o, principal), false);
  for (let t = 0; t < AVISO_DA_FASE + 0.1; t += DT) passo(s);
  assert.equal(s.faseEspera, 0);
});

test('the deciding round is the one either player can close', () => {
  const s = createMatch({ beys: [bey(), bey()], partida: { alvo: 2 } });
  assert.ok(!decisiva(s));
  s.wins = [1, 0];
  assert.ok(!decisiva(s));
  s.wins = [1, 1];
  assert.ok(decisiva(s));
});

// Regressão (O-101): a última chance abria no meio de um golpe principal e gastava os 8 s dela ali, sem ninguém ver.
test('the last chance waits for a clear screen and its clock stops during a main attack', () => {
  const s = luta(0.25, 0.6);
  s.beys[1].effects = [{ t: 5, fx: 'furia' }];
  assert.ok(!passo(s).some((e) => e.type === 'viradaAbre'));
  s.beys[0].spin = VIRADA.jaera - 0.01;
  assert.ok(passo(s).some((e) => e.type === 'viradaAbre'), 'no fim do giro abre de qualquer jeito');
  const antes = s.beys[0].virada;
  passo(s);
  assert.equal(s.beys[0].virada, antes);
  s.beys[1].effects = [];
  passo(s);
  assert.ok(s.beys[0].virada < antes);
});

// Regressão (O-104): golpe principal atrás de golpe principal parava o relógio, e a chance de 8 s ficou aberta por 52 s.
test('the last chance closes after a while even when the screen never clears', () => {
  const s = luta(0.25, 0.6);
  passo(s);
  assert.ok(s.beys[0].virada > 0);
  s.beys[1].effects.push({ t: 99, fx: 'furia' });
  let t = 0;
  while (s.beys[0].virada > 0 && t < 60) { passo(s); t += DT; }
  assert.ok(Math.abs(t - VIRADA.teto) < 0.1, `${t.toFixed(1)} s`);
});

// Regressão (O-105): em 12% das rodadas alguém ficava sem a fera, quase sempre quem estava perdendo.
test('who is behind and late to call the beast fills it faster, and only until the first one', () => {
  const s = luta(0.4, 0.8);
  const enche = () => {
    s.beys.forEach((b, k) => Object.assign(b, { special: 0, spin: k ? 0.8 : 0.4 }));
    for (let i = 0; i < 120; i++) { stepMatch(s); s.beys.forEach((b, k) => Object.assign(b, { x: k ? 400 : -400, y: 0, vx: 0, vy: 0 })); }
    return s.beys[0].special / s.beys[1].special;
  };
  assert.ok(enche() < 1.2, 'no começo da rodada, não: desequilibrava as beys lentas');
  s.phaseTicks = 91 / DT;
  assert.ok(enche() > 1.8);
  s.beys[0].chamouFera = true;
  assert.ok(enche() < 1.2, 'só até a primeira');
});

// D-227: toda rodada seguia a mesma ordem, e na terceira cansava.
test('each round starts from another point, the same for both, and practice keeps its own', () => {
  const s = luta();
  assert.equal(historiaDa(s), 0);
  const rodada = (wins) => { s.wins = wins; s.pending = { winner: 0, finish: 'draw' }; s.phase = 'finishing'; while (s.phase !== 'launch') stepMatch(s); return s.beys.map((b) => b.special); };
  assert.deepEqual(rodada([1, 0]), [DESPERTA.barra[1], DESPERTA.barra[1]]);
  assert.deepEqual(rodada([1, 1]), [DESPERTA.barra[2], DESPERTA.barra[2]]);
  let avisos = 0;
  while (s.phase === 'launch' || s.phaseTicks * DT < 3) { stepMatch(s); avisos += s.events.filter((e) => e.type === 'despertar' && e.nivel === 2).length; }
  assert.equal(avisos, 1, 'avisa uma vez');
  assert.equal(historiaDa({ ...s, treino: true }), 0);
  assert.equal(historiaDa({ ...s, partida: { ...s.partida, feras: false } }), 0);
});

// Regressão (O-124): a decisiva ficava até 60 s sem cena grande, com tudo gasto no começo.
test('the last phase of the deciding round gives the beast and the main attack back to both, and only there', () => {
  for (const [wins, round, volta] of [[[1, 1], 3, true], [[1, 0], 2, false]]) {
    const s = luta();
    Object.assign(s, { wins, round, fase: 1, faseEspera: 0 });
    s.beys.forEach((b, i) => Object.assign(b, { special: 0.1, superUsed: true, superVolta: i ? 40 : 0, spin: FASES.de[2] - 0.02, effects: [] }));
    passarVirada(s, false);
    assert.equal(s.fase, 2);
    assert.deepEqual(s.beys.map((b) => b.special === 1 && b.superVolta === DESPERTA.volta), [volta, volta]);
  }
});

test('the last breath: once, in the deciding round, with both almost stopped, and the next clash ends it', () => {
  const s = luta();
  const passo = (n, chocou = false) => { const v = []; for (let i = 0; i < n; i++) { s.events = []; s.chocou = chocou; passarVirada(s, false); v.push(...s.events.map((e) => e.type)); } return v; };
  Object.assign(s, { wins: [1, 0], round: 2, fase: 2 });
  for (const b of s.beys) Object.assign(b, { spin: 0.1, virada: 0, effects: [] });
  assert.ok(!passo(5).includes('suspiro'), 'só na decisiva');
  Object.assign(s, { wins: [1, 1], round: 3 });
  s.beys[0].spin = 0.4;
  assert.ok(!passo(5).includes('suspiro'), 'as duas');
  s.beys[0].spin = 0.1;
  assert.ok(!passo(5).includes('suspiro'), 'a última chance fala sozinha');
  for (const b of s.beys) b.virada = 0;
  s.faseEspera = 1;
  assert.ok(!passo(5).includes('suspiro'), 'espera o aviso da reta final');
  s.faseEspera = 0;
  assert.ok(passo(5).includes('suspiro'));
  assert.ok(!passo(5, true).includes('suspiroFim'), 'uma batida no mesmo instante não apaga e acende');
  passo(60);
  assert.ok(passo(1, true).includes('suspiroFim'));
  assert.ok(!passo(600).includes('suspiro'), 'uma vez');
});

// Regressão (O-136): a decisiva acabou com 1% contra 17%, e o último suspiro não veio, porque pedia as duas abaixo de 15%.
test('the last breath also comes when one is by a thread and the other close', () => {
  const vem = (a, b) => { const s = luta(a, b); Object.assign(s, { wins: [1, 1], round: 3, fase: 2, events: [] }); s.beys.forEach((x) => Object.assign(x, { virada: 0, virou: true, effects: [] })); passarVirada(s, false); return s.events.some((e) => e.type === 'suspiro'); };
  assert.ok(vem(0.02, 0.17) && vem(0.17, 0.02));
  assert.ok(!vem(0.1, 0.17) && !vem(0.02, 0.4));
});

// Regressão (O-135): até 65 s sem nada grande no meio da rodada, com as barras enchendo devagar.
test('a long silence fills the beast of both faster, the same for each, and a big scene ends it', () => {
  const s = luta(0.8, 0.8);
  const passa = (seg) => { s.beys.forEach((b) => Object.assign(b, { special: 0, superVolta: 60, effects: [] })); for (let t = 0; t < seg; t += DT) passarVirada(s, false); return s.beys.map((b) => b.special); };
  assert.deepEqual(passa(CALMARIA.de - 1), [0, 0]);
  const [a, b] = passa(15);
  assert.ok(a > 0.5 && a === b, String(a));
  assert.ok(s.beys[0].superVolta < 60, 'o golpe principal também volta antes');
  s.ambiente = { slot: 0 };
  passa(1);
  s.ambiente = null;
  assert.deepEqual(passa(5), [0, 0], 'recomeça a contar');
});

// Regressão (O-128): 74 s sem nada grande, com uma das beys morrendo aos poucos.
test('a round already decided ends sooner, but never before the last chance is spent', () => {
  const gastou = (x) => { const s = luta(); Object.assign(s, { fase: 2 }); s.beys.forEach((b) => { b.effects = []; }); Object.assign(s.beys[0], { spin: 0.1, virou: true, virada: 0, ...x }); s.beys[1].spin = 0.6; const a = s.beys[0].spin; for (let i = 0; i < 60; i++) { s.events = []; passarVirada(s, false); } return a - s.beys[0].spin; };
  assert.ok(gastou({}) > 0.004);
  assert.equal(gastou({ spin: 0.00001 }), 0.00001, 'o giro para em zero: passava para baixo por um tick');
  assert.ok(gastou({ virada: 8 }) < 1e-6 && gastou({ spin: 0.3 }) < 1e-6);
});

// Regressão (O-130): o golpe principal saía no mesmo segundo do fim do duelo.
test('after a duel the winner breathes two seconds before the next big scene, and a held command comes out then', () => {
  const s = luta();
  s.beys[0].special = 1;
  s.calma = 3;
  let em = null;
  for (let i = 0; i < 3 / DT && em === null; i++) { stepMatch(s, [{ ...NEUTRAL_INPUT, held: { jump: true, dodge: true } }]); if (s.events.some((e) => e.type === 'fera' && e.slot === 0)) em = i * DT; }
  assert.ok(em > 1.8 && em < 2.3, `saiu em ${em}`);
});
