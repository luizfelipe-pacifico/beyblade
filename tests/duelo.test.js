import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCpu, escolherNoDuelo } from '../src/sim/ai.js';
import { DT, FERA, PHYSICS } from '../src/sim/constants.js';
import { CEU, comecarDuelo, contra, DUELO, ESCOLHAS, julgar, podeDuelar, VENCE } from '../src/sim/duelo.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';
import { SUPREMA, TIPO_SUPREMO } from '../src/sim/suprema.js';

const attrs = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (over = {}) => ({ slug: 't', id: 'driger-g', nome: 'T', tipo: 'balance', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ponta: 'semi-flat', ...over });
const aperta = (held) => ({ ...NEUTRAL_INPUT, held: { ...NEUTRAL_INPUT.held, ...held } });
const BOTAO = { ataque: 'attack', defesa: 'defend', esquiva: 'dodge' };

function luta(tipos = ['balance', 'balance']) {
  const s = createMatch({ beys: tipos.map((tipo) => bey({ tipo })), seed: 7 });
  while (s.phase === 'launch') stepMatch(s);
  s.beys.forEach((b, i) => {
    Object.assign(b, { x: i ? 200 : -200, y: 0, vx: 0, vy: 0, spin: 0.9, folego: 1 });
    b.effects.push({ t: FERA.seconds, fx: 'fera', saiu: 20 });
  });
  return s;
}
// Joga o duelo inteiro com as escolhas de cada troca.
function duelar(s, a, b) {
  comecarDuelo(s);
  const eventos = [];
  for (let t = 0; t < 16 / DT && s.duelo; t++) {
    const d = s.duelo;
    const agora = d.etapa === 'escolhe' && d.t > 0.2;
    stepMatch(s, [a, b].map((l) => (agora && l[d.troca] ? aperta({ [BOTAO[l[d.troca]]]: true }) : NEUTRAL_INPUT)));
    eventos.push(...s.events);
  }
  return { fim: eventos.find((e) => e.type === 'dueloFim'), trocas: eventos.filter((e) => e.type === 'dueloTroca'), eventos };
}

test('each choice beats one and loses to another (D-204)', () => {
  for (const e of ESCOLHAS) {
    assert.equal(julgar(luta().beys, [e, VENCE[e]]), 0);
    assert.equal(julgar(luta().beys, [VENCE[e], e]), 1);
    assert.equal(VENCE[contra(e)], e);
  }
});

test('who reads the other wins the duel: throws it away, shortens its beast and earns the bond', () => {
  const s = luta();
  const { fim, trocas } = duelar(s, ['defesa', 'esquiva', 'ataque'], ['ataque', 'defesa', 'esquiva']);
  assert.equal(trocas.length, 2, 'dois pontos bastam');
  assert.equal(fim.slot, 0);
  const [a, b] = s.beys;
  assert.ok(a.laco && !b.laco);
  const tempo = (x) => x.effects.find((e) => e.fx === 'fera').t;
  assert.ok(tempo(a) - tempo(b) > DUELO.tempo - 1);
  assert.ok(Math.hypot(b.vx, b.vy) > 3 * Math.hypot(a.vx, a.vy));
});

test('nobody loses control for long, and the duel does not start again at once', () => {
  const s = luta();
  const antes = s.tick;
  duelar(s, ['ataque', 'ataque', 'ataque'], ['ataque', 'ataque', 'ataque']);
  // As três trocas com respostas rápidas: quem demora tem até 3,5 s em cada uma (6 na primeira, D-265).
  assert.ok((s.tick - antes) * DT < 9, `${((s.tick - antes) * DT).toFixed(1)} s`);
  assert.equal(podeDuelar(s, 1e9), false);
});

test('in a tie the way of the type decides, and who does not choose loses to who does', () => {
  assert.equal(julgar(luta(['attack', 'defense']).beys, ['ataque', 'ataque']), 0);
  assert.equal(julgar(luta(['attack', 'defense']).beys, ['defesa', 'defesa']), 1);
  assert.equal(julgar(luta().beys, [null, 'ataque']), 1);
});

test('the same button held since the clash is not a choice', () => {
  const s = luta();
  comecarDuelo(s);
  while (s.duelo.etapa !== 'escolhe') stepMatch(s, [aperta({ attack: true }), NEUTRAL_INPUT]);
  for (let i = 0; i < 20; i++) stepMatch(s, [aperta({ attack: true }), NEUTRAL_INPUT]);
  assert.equal(s.duelo.escolhas[0], null);
});

// O céu do duelo (D-255)
const VITORIA = [['defesa', 'esquiva', 'ataque'], ['ataque', 'defesa', 'esquiva']];
function ateOCeu(s) {
  comecarDuelo(s);
  while (s.duelo && s.duelo.etapa !== 'ceu') { const d = s.duelo; const ok = d.etapa === 'escolhe' && d.t > 0.2; stepMatch(s, VITORIA.map((l) => (ok ? aperta({ [BOTAO[l[d.troca]]]: true }) : NEUTRAL_INPUT))); }
  assert.equal(s.duelo?.etapa, 'ceu');
}
function terminar(s, quando = null) {
  const giro = s.beys[1].spin;
  const eventos = [];
  while (s.duelo) { stepMatch(s, [NEUTRAL_INPUT, quando !== null && s.duelo.t >= quando && s.duelo.t < quando + 0.1 ? aperta({ defend: true }) : NEUTRAL_INPUT]); eventos.push(...s.events); }
  return { eventos, perdeu: giro - s.beys[1].spin, fera: s.beys[1].effects.find((e) => e.fx === 'fera')?.t ?? 0 };
}

test('the winner takes the other one to the sky and falls with it; the second time the scene is short', () => {
  const s = luta();
  ateOCeu(s);
  const t0 = s.tick;
  const { eventos } = terminar(s);
  assert.ok(Math.abs((s.tick - t0) * DT - CEU.dura) < 0.1);
  assert.deepEqual(eventos.map((e) => e.type).filter((t) => t.startsWith('duelo')), ['dueloCerca', 'dueloMergulha', 'dueloQueda', 'dueloFim']);
  s.beys.forEach((b, i) => { Object.assign(b, { x: i ? 200 : -200, y: 0, vx: 0, vy: 0, vz: 0, alto: 0, spin: 0.9 }); b.effects = [{ t: FERA.seconds, fx: 'fera', saiu: 20 }]; });
  ateOCeu(s);
  const t1 = s.tick;
  terminar(s);
  assert.ok((s.tick - t1) * DT < 3.2);
});

test('guarding at the right moment of the dive halves the loss, too early does not', () => {
  const cai = (quando) => { const s = luta(); ateOCeu(s); return terminar(s, quando); };
  const [nada, cedo, certo] = [cai(null), cai(CEU.abre - 0.5), cai(CEU.abre + 0.2)];
  assert.equal(certo.eventos.find((e) => e.type === 'dueloQueda').aparou, true);
  assert.equal(cedo.eventos.find((e) => e.type === 'dueloQueda').aparou, false);
  assert.ok(Math.abs(cedo.perdeu - nada.perdeu) < 1e-6);
  assert.ok(certo.perdeu < 0.6 * nada.perdeu, `${certo.perdeu} e ${nada.perdeu}`);
  assert.ok(certo.fera > nada.fera + 5);
});

test('a much stronger beast sends the other one back to the bit, unless it guards', () => {
  const cai = (quando) => { const s = luta(); s.beys[1].spin = 0.55; ateOCeu(s); const r = terminar(s, quando); for (let i = 0; i < 1 / DT; i++) stepMatch(s); return s.beys[1].effects.some((e) => e.fx === 'fera'); };
  assert.equal(cai(null), false);
  assert.equal(cai(CEU.abre + 0.2), true);
});

test('a skilled computer guards the dive more often than a beginner, and none does it always', () => {
  const vezes = (nivel) => {
    let n = 0;
    for (let k = 0; k < 40; k++) { const s = luta(); ateOCeu(s); const cpu = createCpu({ slot: 1, nivel, seed: k + 1 }); while (s.duelo) { stepMatch(s, [NEUTRAL_INPUT, cpu.pensar(s)]); n += s.events.some((e) => e.type === 'dueloAparou'); } }
    return n;
  };
  const [novo, mestre] = [vezes(1), vezes(5)];
  assert.ok(mestre > novo + 5 && mestre < 38, `${novo} e ${mestre} de 40`);
});

// Modo supremo (D-205)
function suprema(tipos, piloto = () => NEUTRAL_INPUT, dono = () => NEUTRAL_INPUT) {
  const s = luta(tipos);
  s.beys[0].laco = true;
  const eventos = [];
  stepMatch(s, [aperta({ jump: true, dodge: true }), NEUTRAL_INPUT]);
  eventos.push(...s.events);
  for (let t = 0; t < 20 / DT && s.suprema && s.phase === 'battle'; t++) {
    s.beys[1].spin = Math.max(s.beys[1].spin, 0.7);
    stepMatch(s, [dono(s), piloto(s)]);
    eventos.push(...s.events);
  }
  return { s, eventos, n: (tipo) => eventos.filter((e) => e.type === tipo).length };
}

test('the bond turns L1 + R1 into the supreme beast, once a round (D-205)', () => {
  const { s, n } = suprema();
  assert.equal(n('suprema'), 1);
  assert.equal(n('special'), 0, 'não gasta o golpe principal');
  assert.equal(n('supremaFim'), 1);
  assert.ok(s.beys[0].supremaUsada && !s.beys[0].laco);
});

test('without the bond the same buttons keep giving the main attack', () => {
  const s = luta();
  stepMatch(s, [aperta({ jump: true, dodge: true }), NEUTRAL_INPUT]);
  assert.equal(s.suprema, null);
});

test('the supreme beast hits who stands still, and misses who leaves the mark', () => {
  const parado = suprema();
  const foge = suprema(undefined, (s) => {
    const S = s.suprema;
    if (S?.etapa !== 'arma') return NEUTRAL_INPUT;
    const o = s.beys[1];
    const d = Math.hypot(o.x - S.alvo.x, o.y - S.alvo.y) || 1;
    return { ...NEUTRAL_INPUT, move: { x: (o.x - S.alvo.x) / d || 1, y: (o.y - S.alvo.y) / d } };
  });
  const taxa = ({ eventos }) => { const g = eventos.filter((e) => e.type === 'supremaBate' && !e.chegada); return g.filter((e) => e.pegou).length / g.length; };
  assert.ok(parado.n('supremaBate') >= 4, `${parado.n('supremaBate')} golpes`);
  assert.ok(taxa(parado) > 0.6, `parado: ${taxa(parado)}`);
  assert.ok(taxa(foge) < taxa(parado) - 0.3, `fugindo: ${taxa(foge)}`);
});

test('every type has its own supreme, and good plays with the beast out build the bond', () => {
  assert.deepEqual(Object.keys(TIPO_SUPREMO).sort(), ['attack', 'balance', 'defense', 'stamina']);
  const { s, n } = suprema(['stamina', 'balance']);
  assert.ok(n('supremaFim') && s.beys[0].spin > 0.85, 'a de resistência recupera giro');
  assert.ok(SUPREMA.laco > 1);
});

test('the good plays of the clashes count for the bond, not only the duel', () => {
  const s = createMatch({ beys: ['attack', 'stamina'].map((tipo) => bey({ tipo })), seed: 11 });
  const cpus = [0, 1].map((slot) => createCpu({ slot, nivel: 5, seed: slot + 3 }));
  let contou = 0;
  for (let t = 0; t < 120 / DT && !contou; t++) {
    for (const b of s.beys) if (s.phase === 'battle') { b.spin = 0.9; if (!b.effects.some((e) => e.fx === 'fera')) b.effects.push({ t: FERA.seconds, fx: 'fera' }); }
    stepMatch(s, cpus.map((c) => c.pensar(s)));
    s.dueloEspera = 99; // sem duelo
    contou = Math.max(...s.beys.map((b) => b.jogadas ?? 0));
  }
  assert.ok(contou > 0);
});

// Regressões da rodada de observação 5.
test('the bond waits for the player, even after the beast is gone (O-67)', () => {
  const s = luta();
  s.beys[0].laco = true;
  s.beys[0].effects = [];
  stepMatch(s);
  assert.ok(s.beys[0].laco, 'o laço sumia junto com a fera');
  stepMatch(s, [aperta({ jump: true, dodge: true }), NEUTRAL_INPUT]);
  assert.equal(s.suprema?.slot, 0);
  assert.ok(s.beys[0].effects.some((e) => e.fx === 'fera'));
});

test('nobody gives the main attack over the supreme beast (O-64)', () => {
  const s = luta();
  s.beys[0].laco = true;
  stepMatch(s, [aperta({ jump: true, dodge: true }), NEUTRAL_INPUT]);
  for (let i = 0; i < 30; i++) stepMatch(s);
  const tipos = [];
  for (let i = 0; i < 4; i++) { stepMatch(s, [NEUTRAL_INPUT, i % 2 ? NEUTRAL_INPUT : aperta({ jump: true, dodge: true })]); tipos.push(...s.events.map((e) => e.type)); }
  assert.ok(s.suprema && !tipos.includes('special'));
});

test('after a long time face to face a lighter clash already opens the duel (O-71)', () => {
  const leve = PHYSICS.strongImpact * 0.3;
  const s = luta();
  s.beys.forEach((b) => { b.effects[0].saiu = 10; });
  assert.equal(podeDuelar(s, leve), false);
  s.beys.forEach((b) => { b.effects[0].saiu = DUELO.tarde + 1; });
  assert.equal(podeDuelar(s, leve), true);
});

test('there is a real fight between two main attacks, from any side (O-73)', () => {
  const s = luta();
  s.beys.forEach((b) => { b.special = 1; });
  stepMatch(s, [aperta({ jump: true, dodge: true }), NEUTRAL_INPUT]);
  assert.ok(s.events.some((e) => e.type === 'special' && e.slot === 0));
  let t = 0;
  for (; t < 60 * 20 && s.beys[1].superUsed; t++) stepMatch(s);
  assert.ok(t / 60 > 7, `${(t / 60).toFixed(1)} s`);
});

// Regressão (O-108): em 14 de 30 rodadas o duelo não acontecia, porque a arena de um golpe principal o bloqueava.
test('the arena of a main attack does not stop the duel, and waits while it goes on', () => {
  const s = luta();
  s.ambiente = { slot: 0, t: 5, total: 9, fera: 'dranzer' };
  assert.equal(podeDuelar(s, PHYSICS.strongImpact * 2), true);
  s.fusao = { enorme: true };
  assert.equal(podeDuelar(s, PHYSICS.strongImpact * 2), false, 'a fusão enorme é a cena da vez');
  s.fusao = null;
  comecarDuelo(s);
  const antes = s.ambiente.t;
  for (let i = 0; i < 60; i++) stepMatch(s);
  assert.equal(s.ambiente.t, antes);
});

test('who reads bets on what the other does most, and can be fooled', () => {
  let n = 0;
  let x = 7;
  const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) n += escolherNoDuelo({ tipo: 'balance' }, { tipo: 'balance', duelou: { ataque: 3 } }, { leitura: 1 }, rnd) === contra('ataque');
  assert.ok(n > 300 && n < 390, `${n} de 400`);
});

test('at one all the exchange that decides gives more time, never ties by a hair and says so', () => {
  const s = luta();
  s.beys[0].spin = 0.92; // uma diferença que, numa troca comum, seria empate
  const { fim, trocas, eventos } = duelar(s, ['ataque', 'ataque', 'ataque'], ['esquiva', 'defesa', 'ataque']);
  assert.deepEqual(trocas.map((t) => t.slot), [0, 1, 0]);
  assert.equal(fim.slot, 0);
  assert.equal(eventos.filter((e) => e.type === 'dueloTudo').length, 1);
  assert.deepEqual(eventos.filter((e) => e.type === 'dueloPancada').map((e) => Boolean(e.tudo)).at(-1), true);
  assert.equal(julgar(s.beys.map((b, i) => ({ ...b, spin: i ? 0.9 : 0.92, folego: 1 })), ['ataque', 'ataque']), null, 'a troca comum ainda empata');
});

// Regressão (O-116): metade dos duelos era morna, com as duas feras se defendendo ou esquivando sem ninguém bater.
test('two beasts that repeat the same guard lose spin, and after a cold exchange the CPU goes for the attack', () => {
  const s = luta();
  let antes;
  comecarDuelo(s);
  while (s.duelo.mornas === undefined) {
    antes = s.beys.map((b) => b.spin);
    const guarda = aperta({ defend: s.duelo.etapa === 'escolhe' && s.duelo.t > 0.2 });
    stepMatch(s, [guarda, guarda]);
  }
  assert.equal(s.duelo.mornas, 1);
  s.beys.forEach((b, i) => assert.ok(antes[i] - b.spin > 0.99 * DUELO.medo * PHYSICS.perda, `bey ${i}: ${antes[i]} → ${b.spin}`));

  let x = 0.5;
  const rnd = () => (x = (x * 9301 + 0.49297) % 1);
  const [eu, ele] = luta(['defense', 'defense']).beys;
  const ataques = (mornas) => Array.from({ length: 400 }, () => escolherNoDuelo(eu, ele, { leitura: 0.5 }, rnd, mornas)).filter((e) => e === 'ataque').length;
  assert.ok(ataques(1) > 1.3 * ataques(0), `${ataques(0)} e ${ataques(1)}`);
});

// Regressão (O-115): a fusão enorme vinha menos de 1 s depois do duelo e uma cena cobria a outra.
test('the end of the duel leaves some seconds without an enormous fusion', () => {
  const s = luta();
  duelar(s, ['ataque', 'ataque', 'ataque'], ['esquiva', 'esquiva', 'esquiva']);
  assert.ok(s.calma > DUELO.calma - 0.2);
});

test('there is time to read and choose in the duel, more in the first one, and nobody waits when both have chosen (D-265)', () => {
  const s = luta();
  const espera = () => { comecarDuelo(s); let t = 0; while (s.duelo.etapa !== 'mostra') { stepMatch(s); if (s.duelo.etapa === 'escolhe') t += DT; } s.duelo = null; return t; };
  assert.ok(espera() > 5.5, 'na primeira vez dá para ler a regra');
  const depois = espera();
  assert.ok(depois > 3 && depois < 4, `${depois.toFixed(1)} s`);
  comecarDuelo(s);
  let t = 0;
  while (s.duelo.etapa !== 'mostra') { const e = s.duelo.etapa === 'escolhe'; const a = aperta({ attack: e && s.duelo.t > 0.1 }); stepMatch(s, [a, a]); if (e) t += DT; }
  assert.ok(t < 0.7, `os dois escolheram e ainda esperaram ${t.toFixed(1)} s`);
});
