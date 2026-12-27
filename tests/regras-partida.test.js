import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { girarRegra, limparRegras, OPCOES, opcoesDe, PADRAO, partidaDe, regrasNaQuery } from '../src/game/regras.js';
import { createMatch, NEUTRAL_INPUT, proximaRodada, recomecarRodada, stepMatch } from '../src/sim/match.js';
import { createCpu } from '../src/sim/ai.js';
import { BONECO, criarBoneco } from '../src/sim/boneco.js';
import { DT, ESTRATEGIA } from '../src/sim/constants.js';
import { naReta } from '../src/sim/estrategia.js';

const beys = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url)));
const DUPLA = [beys['dragoon-g'], beys['dranzer-g']];
const partida = (r, extra = {}) => createMatch({ beys: DUPLA, seed: 7, partida: partidaDe(r), ...extra });
const ate = (state, fase, comandos = () => undefined, max = 60 * 400) => { for (let i = 0; i < max && state.phase !== fase; i++) stepMatch(state, comandos(state)); return state; };
// Encerra a rodada pelo final pedido, sem depender da física.
const acabar = (state, perde, como) => {
  ate(state, 'battle');
  if (como === 'ringout') { state.beys[perde].state = 'out'; state.pending = { winner: 2 - perde, finish: 'ringout' }; state.phase = 'finishing'; state.phaseTicks = 0; } else state.beys[perde].spin = 0.00001;
  while (state.phase === 'battle' || state.phase === 'finishing') stepMatch(state);
};

test('only existing rules get in and three beys never come with a single round (D-162)', () => {
  assert.deepEqual(limparRegras({ tempo: '7', ajuda: '<b>', nivel: 3 }), PADRAO);
  assert.equal(limparRegras({ beys: '3', vence: 'm1' }).vence, 'm3');
  assert.ok(!opcoesDe('vence', { beys: '3' }).some(([v]) => v === 'm1'));
  for (const campo of Object.keys(OPCOES)) {
    let r = { ...PADRAO };
    for (const _ of OPCOES[campo]) r = girarRegra(r, campo, 1);
    assert.equal(r[campo], PADRAO[campo], `${campo} não deu a volta`);
  }
});

test('the default match is the same game as before and stays out of the link', () => {
  assert.deepEqual(partidaDe(PADRAO), { alvo: 2, pontos: null, segundos: 480, feras: true, ajuda: [0, 0], troca: false });
  assert.deepEqual(regrasNaQuery(PADRAO, 'cpu'), {});
  assert.deepEqual(regrasNaQuery({ nivel: '5', tempo: '60' }, 'cpu'), { cpuNivel: '5', tempo: '60' });
  assert.deepEqual(regrasNaQuery({ nivel: '5' }, 'versus'), {}, 'entre duas pessoas não há CPU');
});

test('a ring out is worth two points and the first to four wins', () => {
  const s = partida({ vence: 'p4' });
  acabar(s, 1, 'ringout');
  assert.deepEqual(s.wins, [2, 0]);
  acabar(s, 0, 'spin');
  assert.deepEqual(s.wins, [2, 1]);
  acabar(s, 1, 'ringout');
  assert.deepEqual([s.wins, s.winner], [[4, 1], 1]);
  assert.deepEqual(s.rounds.map((r) => r.pontos), [2, 1, 2]);
});

test('best of one, three and five need one, two and three rounds', () => {
  for (const [vence, n] of [['m1', 1], ['m3', 2], ['m5', 3]]) {
    const s = partida({ vence });
    for (let i = 0; i < n; i++) { assert.equal(s.winner, 0); acabar(s, 1, 'spin'); }
    assert.equal(s.winner, 1, vence);
  }
});

test('the clock of the rules ends the round and the final stretch shrinks with it', () => {
  const s = partida({ tempo: '60' });
  ate(s, 'battle');
  const parado = () => { s.beys.forEach((b, i) => Object.assign(b, { x: i ? 200 : -200, y: 0, vx: 0, vy: 0, spin: i ? 0.5 : 0.9 })); };
  for (let i = 0; i < 44 / DT; i++) { parado(); stepMatch(s); }
  assert.equal(naReta(s), false);
  for (let i = 0; i < 2 / DT; i++) { parado(); stepMatch(s); }
  assert.equal(naReta(s), true);
  while (s.phase === 'battle') { parado(); stepMatch(s); }
  assert.deepEqual(s.pending, { winner: 1, finish: 'decision' });
});

test('without beasts the bar never fills, so nobody can call one', () => {
  const s = partida({ feras: 'nao' });
  ate(s, 'battle');
  s.beys[0].special = 1;
  let saiu = false;
  for (let i = 0; i < 120; i++) { stepMatch(s, [{ ...NEUTRAL_INPUT, held: { jump: true, dodge: true } }, NEUTRAL_INPUT]); saiu ||= s.events.some((e) => e.type === 'fera'); }
  assert.equal(saiu, false);
  assert.ok(s.beys[0].special >= ESTRATEGIA.premioFera && s.beys[0].special < 1, 'a barra ainda serve às técnicas');
});

test('the advantage makes the spin last longer, in proportion', () => {
  const perde = (ajuda) => { const s = partida({ ajuda }); ate(s, 'battle'); for (let i = 0; i < 300; i++) { s.beys.forEach((b, k) => Object.assign(b, { x: k ? 300 : -300, y: 0, vx: 0, vy: 0 })); stepMatch(s); } return 1 - s.beys[0].spin; };
  const [sem, leve, grande] = ['nenhuma', 'p1-leve', 'p1-grande'].map(perde);
  assert.ok(Math.abs(leve / sem - 0.85) < 0.02, String(leve / sem));
  assert.ok(Math.abs(grande / sem - 0.7) < 0.02, String(grande / sem));
});

test('a match of three beys waits between rounds and goes on with the new ones (D-163)', () => {
  const s = partida({ beys: '3' });
  acabar(s, 1, 'spin');
  ate(s, 'troca');
  for (let i = 0; i < 600; i++) stepMatch(s);
  assert.equal(s.phase, 'troca');
  proximaRodada(s, [beys['gaia-dragoon-g'], beys['draciel-g']]);
  assert.deepEqual([s.phase, s.round, s.wins, s.defs[1].id], ['launch', 2, [1, 0], 'draciel-g']);
  assert.equal(s.beys[1].tipo, beys['draciel-g'].tipo);
});

// Treino (D-164)
const treino = (modo, extra) => { const s = createMatch({ beys: DUPLA, seed: 3, treino: true }); return { s, boneco: criarBoneco({ modo, ...extra }) }; };
function rodar({ s, boneco }, segundos, meu = () => NEUTRAL_INPUT) {
  const vistos = {};
  ate(s, 'battle');
  for (let i = 0; i < segundos / DT; i++) { stepMatch(s, [meu(s, i), boneco.pensar(s)]); for (const e of s.events) if (e.slot === 1) vistos[e.type] = (vistos[e.type] ?? 0) + 1; }
  return vistos;
}

test('each dummy does what its name says', () => {
  assert.ok(rodar(treino('rapida'), 12).attack >= 3);
  assert.ok(rodar(treino('cheia'), 15).attack >= 3);
  assert.ok(rodar(treino('pisao'), 30).jump >= 3);
  assert.ok(rodar(treino('pula'), 10).jump >= 5);
  assert.equal(rodar(treino('parado'), 6).attack, undefined);
  const d = treino('defende');
  rodar(d, 1);
  assert.equal(d.s.beys[1].guard, true);
  for (const m of Object.values(BONECO)) assert.ok(m.nome && m.dica);
});

test('the full charge dummy releases a full charge and the quick one a quick one', () => {
  const tipos = (modo) => { const t = treino(modo); const out = new Set(); ate(t.s, 'battle'); for (let i = 0; i < 14 / DT; i++) { stepMatch(t.s, [NEUTRAL_INPUT, t.boneco.pensar(t.s)]); for (const e of t.s.events) if (e.type === 'attack' && e.slot === 1) out.add(e.charge >= ESTRATEGIA.cargaCheia); } return [...out]; };
  assert.deepEqual(tipos('cheia'), [true]);
  assert.deepEqual(tipos('rapida'), [false]);
});

test('the parry and dodge dummies answer the attacks of the player', () => {
  const ataca = () => { const cpu = createCpu({ slot: 0, nivel: 3, seed: 5 }); return (s) => cpu.pensar(s); };
  assert.ok(rodar(treino('esquiva'), 40, ((cpu) => (s) => { s.beys[0].special = 0; return cpu(s); })(ataca())).dodge >= 3);
  // Das investidas que chegaram ao boneco, quantas ele aparou.
  const medir = (modo) => {
    let aparos = 0; let limpos = 0;
    for (const seed of [1, 2, 3, 4]) { // uma semente só varia de 1 a 14 aparos por golpe limpo
    const t = { s: createMatch({ beys: DUPLA, seed, treino: true }), boneco: criarBoneco({ modo }) }; const eu = ataca();
    ate(t.s, 'battle');
    for (let i = 0; i < 180 / DT; i++) {
      const tinha = t.s.beys[0].bote;
      for (const b of t.s.beys) b.special = 0; // só investida: poder de fera não se apara
      stepMatch(t.s, [eu(t.s), t.boneco.pensar(t.s)]);
      if (t.s.events.some((e) => e.type === 'leitura' && e.slot === 1 && e.tipo === 'aparo')) aparos++;
      else if (tinha && t.s.events.some((e) => e.type === 'hit')) limpos++;
    }
    }
    return { aparos, limpos };
  };
  const { aparos, limpos } = medir('apara');
  assert.ok(aparos >= 12 && aparos > 1.5 * limpos, `${aparos} aparos, ${limpos} golpes limpos`);
  assert.equal(medir('parado').aparos, 0);
});

test('the recorded dummy repeats the same moves in a loop', () => {
  const gravacao = Array.from({ length: 60 }, (_, i) => ({ ...NEUTRAL_INPUT, held: { jump: i === 5 } }));
  assert.equal(rodar(treino('gravacao', { gravacao }), 6).jump, 3);
});

test('training measures the hit, never ends and can go back to the start', () => {
  const { s, boneco } = treino('parado');
  s.treinando.giro = true;
  const cpu = createCpu({ slot: 0, nivel: 4, seed: 2 });
  ate(s, 'battle');
  for (let i = 0; i < 60 / DT; i++) stepMatch(s, [cpu.pensar(s), boneco.pensar(s)]);
  assert.ok(s.treinando.maior > 0.01 && s.treinando.maior < 1, String(s.treinando.maior));
  assert.equal(s.winner, 0);
  recomecarRodada(s);
  assert.deepEqual([s.phase, s.treinando.maior], ['launch', 0]);
});
