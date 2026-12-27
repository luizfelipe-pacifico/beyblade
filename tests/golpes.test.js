import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BEYS_COM_GOLPE, golpesDaBey } from '../src/content/golpes.js';
import { nomeDoGolpe } from '../src/content/especiais.js';
import { makeFrame, readKeys, readPad, KEYBOARD } from '../src/input/frame.js';
import { acharGolpe, comandoNovo, lerGesto, passosFeitos } from '../src/sim/comandos.js';
import { DT } from '../src/sim/constants.js';
import { GOLPES } from '../src/sim/golpes.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';

const beys = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url), 'utf8'));
const V = { cima: { x: 0, y: -1 }, baixo: { x: 0, y: 1 }, esq: { x: -1, y: 0 }, dir: { x: 1, y: 0 }, meio: { x: 0, y: 0 } };
const quadro = (o = {}) => ({ ...NEUTRAL_INPUT, gesto: V.meio, ...o });

function luta(p1, p2 = 'draciel-g', seed = 3) {
  const s = createMatch({ beys: [beys[p1], beys[p2]], seed });
  s.launch.forEach((l) => { l.pronto = true; });
  while (s.phase === 'launch') stepMatch(s);
  s.beys.forEach((b, i) => Object.assign(b, { x: i ? 120 : -120, y: 0, vx: 0, vy: 0, spin: 0.9, tx: 0, ty: 0, bank: 0 }));
  return s;
}
const comFera = (b) => b.effects.push({ t: 8, fx: 'fera' });
// Faz a sequência como uma pessoa: cada direção por alguns quadros, com a diagonal no meio, e o botão no fim.
function fazer(s, g, { quadros = 5, antes = () => {} } = {}) {
  const eventos = [];
  const passo = (o) => { antes(); stepMatch(s, [quadro(o), NEUTRAL_INPUT]); eventos.push(...s.events); };
  passo({ held: { tecnica: true } });
  let anterior = null;
  for (const d of g.seq) {
    if (d === anterior) for (let k = 0; k < 3; k++) passo({ held: { tecnica: true }, gesto: V.meio });
    for (let k = 0; k < quadros; k++) passo({ held: { tecnica: true }, gesto: V[d] });
    anterior = d;
  }
  passo({ held: { tecnica: true, [g.botao]: true }, gesto: V.meio });
  passo({ held: {} });
  return eventos;
}

test('every bey of the catalog has its main move of the anime plus the technique of its type, each with its own command', () => {
  for (const [id, b] of Object.entries(beys)) {
    assert.ok(BEYS_COM_GOLPE.includes(id) || BEYS_COM_GOLPE.includes(id.split('@')[0]), `${id} sem golpe próprio`);
    const golpes = golpesDaBey(id, b.tipo);
    assert.equal(golpes[0].papel, 'principal');
    assert.equal(golpes.at(-1).papel, 'tecnica');
    assert.ok(nomeDoGolpe(b.especial).toLowerCase().startsWith(golpes[0].nome.toLowerCase().slice(0, 5)), `${id}: ${golpes[0].nome} × ${b.especial}`);
    const comandos = golpes.map((g) => `${g.seq}+${g.botao}`);
    assert.equal(new Set(comandos).size, comandos.length, `${id}: comandos repetidos ${comandos}`);
    for (const g of golpes) assert.ok(g.seq.length >= 2 && g.faz && ['attack', 'jump', 'defend'].includes(g.botao), `${id} ${g.nome}`);
  }
});

test('a move that flies ends its command with the jump button', () => {
  for (const id of Object.keys(beys)) for (const g of golpesDaBey(id, beys[id].tipo)) assert.equal(g.forma === 'mergulho', g.botao === 'jump', `${id} ${g.nome}`);
});

test('every move of every bey comes out when its sequence is done, and only then', () => {
  for (const [id, b] of Object.entries(beys)) {
    golpesDaBey(id, b.tipo).forEach((g, i) => {
      const s = luta(id);
      const a = s.beys[0];
      a.special = 1;
      if (g.papel === 'principal') comFera(a);
      const ev = fazer(s, g);
      const saiu = ev.filter((e) => e.slot === 0 && (e.type === 'special' || e.type === 'golpe')).map((e) => e.nome);
      assert.deepEqual(saiu, [g.nome], `${id} golpe ${i} (${g.seq})`);
      assert.ok(!ev.some((e) => e.type === 'attack' && e.slot === 0), 'o botão do fim virou uma investida comum');
    });
  }
});

test('the main move needs the bit beast on the field and comes out once per beast; the others spend the bar', () => {
  const s = luta('dranzer-s');
  const a = s.beys[0];
  const [principal, segundo] = golpesDaBey('dranzer-s', 'balance');
  a.special = 0.7;
  assert.ok(fazer(s, principal).some((e) => e.type === 'golpeNegado' && e.motivo === 'barra'));
  a.special = 1;
  assert.ok(fazer(s, segundo).some((e) => e.type === 'golpe'));
  assert.ok(a.special < 0.5);
  for (let t = 0; t < 120; t++) stepMatch(s);
  a.special = 0.1;
  assert.ok(fazer(s, segundo).some((e) => e.type === 'golpeNegado' && e.motivo === 'barra'));
  comFera(a);
  assert.ok(fazer(s, principal).some((e) => e.type === 'special'));
  for (let t = 0; t < 90; t++) stepMatch(s);
  assert.ok(fazer(s, principal).some((e) => e.type === 'golpeNegado' && e.motivo === 'usado'));
});

test('a half circle is not read as the quarter circle of another move, and a full circle works both ways', () => {
  const golpes = [{ seq: ['baixo', 'dir'], botao: 'attack' }, { seq: ['esq', 'baixo', 'dir'], botao: 'attack' }, { seq: ['dir', 'baixo', 'esq', 'cima'], botao: 'attack', volta: true }];
  const le = (ds) => { const c = comandoNovo(); let t = 0; for (const d of ds) for (let k = 0; k < 4; k++) lerGesto(c, V[d], t++); return acharGolpe(c, golpes, 'attack'); };
  assert.equal(le(['baixo', 'dir']), 0);
  assert.equal(le(['esq', 'baixo', 'dir']), 1);
  assert.equal(le(['cima', 'dir', 'baixo', 'esq']), 2);
  assert.equal(le(['esq', 'baixo', 'dir', 'cima']), 2);
  assert.equal(le(['cima', 'baixo']), -1);
});

test('a slow sequence is forgotten', () => {
  const c = comandoNovo();
  lerGesto(c, V.baixo, 0);
  lerGesto(c, V.dir, 60);
  assert.equal(acharGolpe(c, [{ seq: ['baixo', 'dir'], botao: 'attack' }], 'attack'), -1);
});

test('on the pad L2 turns the right stick into the sequence, R2 into attack and R1 into defense', () => {
  const pad = (held, axes = [0, 0, 0, 0]) => ({ axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i), value: Number(held.includes(i)) })) });
  const solto = readPad(pad([5, 7], [0.9, 0, 0, 0]));
  assert.ok(solto.held.dodge && !solto.held.attack && !solto.held.defend);
  const r = readPad(pad([6, 5, 7], [0.9, 0, 0, 1]));
  assert.ok(r.held.tecnica && r.held.attack && r.held.defend && !r.held.dodge);
  assert.ok(r.move.x > 0.8 && r.gesto.y === 1, 'o esquerdo continua andando');
});

test('on the keyboard the directions become the sequence while the technique key is held', () => {
  const f = makeFrame([readKeys(new Set(['Space', 'KeyS']), KEYBOARD[0])]);
  assert.deepEqual([f.move, f.gesto], [{ x: 0, y: 0 }, { x: 0, y: 1 }]);
  assert.deepEqual(makeFrame([readKeys(new Set(['KeyS']), KEYBOARD[0])]).move, { x: 0, y: 1 });
});

// O que cada forma promete na lista de golpes tem de acontecer na arena.
function efeitoDe(id, i, { arruma = () => {}, segundos = 5 } = {}) {
  const s = luta(id, 'draciel-g');
  const [a, o] = s.beys;
  a.special = 1;
  comFera(a);
  arruma(s, a, o);
  const antes = { spin: o.spin };
  fazer(s, golpesDaBey(id, beys[id].tipo)[i], { quadros: 2, antes: () => { Object.assign(o, { x: 120, y: 0, vx: 0, vy: 0, spin: antes.spin }); Object.assign(a, { x: -120, y: 0, vx: 0, vy: 0 }); } });
  const r = { v: 0, alto: 0, meuAlto: 0, acertos: 0 };
  for (let t = 0; t < segundos / DT; t++) {
    stepMatch(s);
    r.v = Math.max(r.v, Math.hypot(o.vx, o.vy));
    r.alto = Math.max(r.alto, o.alto);
    r.meuAlto = Math.max(r.meuAlto, a.alto);
    r.acertos += s.events.filter((e) => e.type === 'golpeAcerta' || (e.type === 'hit')).length;
  }
  return { ...r, perdeu: antes.spin - o.spin };
}

test('a dive jumps over the other bey and lands on it; a jump avoids it', () => {
  const r = efeitoDe('dranzer-s', 0, { segundos: 1.2 });
  assert.ok(r.meuAlto > 100, `subiu ${r.meuAlto.toFixed(0)}`);
  assert.ok(r.v > 500 && r.alto > 20, `alvo ${r.v.toFixed(0)} mm/s, ${r.alto.toFixed(0)} mm`);
});

test('a tornado, a wave, projectiles and a field all reach the opponent from a distance', () => {
  for (const [id, i] of [['dragoon-g', 0], ['draciel-v2', 0], ['falborg', 0], ['wolborg-2', 0]]) {
    const r = efeitoDe(id, i, { segundos: 3.5 });
    // A onda é para empurrar; as outras, para tirar giro.
    if (id === 'draciel-v2') assert.ok(r.v > 500, `${id} empurrou a ${r.v.toFixed(0)} mm/s`);
    else assert.ok(r.perdeu > 0.8 * GOLPES.unidade, `${id} tirou ${r.perdeu.toFixed(3)}`);
  }
});

test('moves never break the simulation: positions stay finite and the bey does not stay stuck in the move', () => {
  for (const [id, b] of Object.entries(beys)) {
    golpesDaBey(id, b.tipo).forEach((g, i) => {
      const s = luta(id, 'dragoon-g', 7);
      s.beys[0].special = 1;
      comFera(s.beys[0]);
      stepMatch(s, [quadro({ golpe: i }), NEUTRAL_INPUT]);
      for (let t = 0; t < 12 / DT && s.phase === 'battle'; t++) stepMatch(s);
      for (const x of s.beys) assert.ok([x.x, x.y, x.vx, x.vy, x.alto, x.spin].every(Number.isFinite), `${id} ${g.nome}`);
      if (s.phase === 'battle') assert.equal(s.beys[0].golpe, null, `${id} ${g.nome}`);
    });
  }
});

test('landing a hit opens a combo: the next move by command comes out stronger and tires less', () => {
  const sair = (acertou) => {
    const s = luta('dragoon-s', 'draciel-g');
    const a = s.beys[0];
    a.special = 1;
    stepMatch(s);
    if (acertou) s.events.push({ type: 'golpeAcerta', slot: 0 });
    stepMatch(s);
    const antes = a.folego;
    stepMatch(s, [quadro({ golpe: 1 }), NEUTRAL_INPUT]);
    return { poder: a.golpe.poder, gasto: antes - a.folego, combo: s.events.find((e) => e.type === 'combo')?.n };
  };
  const [sem, com] = [sair(false), sair(true)];
  assert.equal(sem.combo, undefined);
  assert.equal(com.combo, 2);
  assert.ok(com.poder > sem.poder * 1.1 && com.gasto < sem.gasto * 0.7, `${JSON.stringify([sem, com])}`);
});

test('a quick dash that touches the opponent opens the combo window', () => {
  const s = luta('driger-g', 'draciel-g');
  const [a, o] = s.beys;
  Object.assign(a, { x: -90, vx: 0 });
  Object.assign(o, { x: 40, vx: 0 });
  stepMatch(s, [quadro({ move: V.dir, held: { attack: true } }), NEUTRAL_INPUT]);
  let abriu = false;
  for (let t = 0; t < 40; t++) { stepMatch(s, [quadro({ move: V.dir }), NEUTRAL_INPUT]); abriu ||= a.encaixe > 0; }
  assert.ok(abriu);
});

test('the move sheet lights the steps already done', () => {
  assert.equal(passosFeitos(['cima', 'baixo'], { seq: ['baixo', 'dir'] }), 1);
  assert.equal(passosFeitos(['baixo', 'dir'], { seq: ['baixo', 'dir'] }), 2);
  assert.equal(passosFeitos(['dir'], { seq: ['baixo', 'dir'] }), 0);
  assert.equal(passosFeitos(['esq', 'cima', 'dir'], { volta: true, seq: ['dir', 'baixo', 'esq', 'cima'] }), 3);
});

// D-182: o ataque especial não depende da fera; ela o deixa mais forte.
test('the main move also comes out without the beast, weaker and for the whole bar', () => {
  const s = luta('dranzer-s');
  const [principal] = golpesDaBey('dranzer-s', 'balance');
  s.beys[0].special = 1;
  const e = fazer(s, principal).find((x) => x.type === 'special');
  assert.equal(e?.fera, false);
  assert.ok(s.beys[0].special < 0.1);
  assert.equal(s.beys[0].superUsed, false);
});
