// A batalha se ganha lendo o outro e mudando de plano, não repetindo um recurso nem pelo atributo (D-142).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { confronto } from '../scripts/estrategia.js';
import { ARENA_RADIUS, DT, ESTRATEGIA as E, PHYSICS, ROUND_SECONDS } from '../src/sim/constants.js';
import { frescor, registrarAcao } from '../src/sim/estrategia.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';

const at = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (o = {}) => ({ slug: 't', nome: 'T', tipo: 'attack', ponta: 'flat', rotacao: 'direita', atributos: at, medidas: { diametro_mm: 46, peso_g: 38 }, ...o });
const input = (held = {}, move = { x: 0, y: 0 }) => ({ move, held, pressed: {} });
const ticks = (s) => Math.round(s / DT);
function batalha(beys = [bey(), bey()]) {
  const s = createMatch({ beys, seed: 5 });
  s.launch.forEach((l) => { l.pronto = true; });
  while (s.phase === 'launch') stepMatch(s);
  Object.assign(s.beys[0], { x: -90, y: 0, vx: 0, vy: 0 });
  Object.assign(s.beys[1], { x: 90, y: 0, vx: 0, vy: 0 });
  return s;
}
// P1 investe com a carga dada; o P2 faz `resposta(tick)`. Devolve os eventos.
function investir(s, carga, resposta = () => NEUTRAL_INPUT, dura = 0.6) {
  const [a, b] = s.beys;
  Object.assign(a, { attackCharge: carga, btn: { ...a.btn, attack: true } });
  const eventos = [];
  for (let t = 0; t < ticks(dura); t++) { stepMatch(s, [NEUTRAL_INPUT, resposta(t, a, b)]); eventos.push(...s.events); }
  return eventos;
}
const leitura = (ev) => ev.find((e) => e.type === 'leitura');

test('raising the guard right before the hit parries it and exposes the attacker; holding it early does not', () => {
  const noTempo = batalha();
  const ev = investir(noTempo, 0.9, () => input({ defend: true }));
  assert.deepEqual([leitura(ev)?.tipo, leitura(ev)?.slot], ['aparo', 1]);
  assert.ok(noTempo.beys[0].exposta > 0);
  assert.equal(noTempo.beys[1].shield, 1, 'o aparo gastou o escudo');
  const cedo = batalha();
  for (let t = 0; t < ticks(0.6); t++) { Object.assign(cedo.beys[0], { x: -90, y: 0, vx: 0, vy: 0 }); stepMatch(cedo, [NEUTRAL_INPUT, input({ defend: true })]); }
  assert.equal(leitura(investir(cedo, 0.9, () => input({ defend: true }))), undefined);
});

test('mashing the guard never parries', () => {
  const s = batalha();
  for (let t = 0; t < 30; t++) { Object.assign(s.beys[0], { x: -90, y: 0, vx: 0, vy: 0 }); stepMatch(s, [NEUTRAL_INPUT, input({ defend: t % 6 < 3 })]); }
  assert.equal(leitura(investir(s, 0.9, (t) => input({ defend: t % 6 < 3 }))), undefined);
});

test('a dodge in time leaves a charged rush in the void, but a quick rush is not punished by it', () => {
  const desvia = (t) => input({ dodge: t < 1 });
  const ev = investir(batalha(), 0.9, desvia);
  assert.deepEqual([leitura(ev)?.tipo, leitura(ev)?.slot], ['esquiva', 1]);
  assert.equal(leitura(investir(batalha(), 0.1, desvia)), undefined);
});

test('a quick rush interrupts who is charging', () => {
  const s = batalha();
  s.beys[1].attackCharge = 0.6;
  s.beys[1].btn.attack = true;
  const ev = investir(s, 0.1, () => input({ attack: true }), 0.25);
  assert.equal(leitura(ev)?.tipo, 'interrupcao');
});

test('jumping on a raised guard breaks it', () => {
  const s = batalha();
  const ev = [];
  for (let t = 0; t < ticks(0.8); t++) { stepMatch(s, [input({ jump: t < 2 }, { x: 1, y: 0 }), input({ defend: true })]); ev.push(...s.events); }
  assert.equal(leitura(ev)?.tipo, 'pisao');
  assert.ok(ev.some((e) => e.type === 'shieldBreak' && e.slot === 1));
});

test('the hit that finds the other exposed takes several times more spin than the same hit on a ready bey', () => {
  const perda = (exposta) => { const s = batalha(); s.beys[1].exposta = exposta; investir(s, 0.1); return 1 - s.beys[1].spin; };
  assert.ok(perda(1.5) > 3 * perda(0), `${perda(1.5).toFixed(3)} × ${perda(0).toFixed(3)}`);
});

test('repeating the same action makes it weaker, and changing it keeps the new one fresh', () => {
  const s = batalha();
  const b = s.beys[0];
  const forcas = Array.from({ length: 4 }, () => registrarAcao(s, b, 'cheia'));
  assert.ok(forcas.every((f, i) => !i || f < forcas[i - 1]), forcas.join(' '));
  assert.equal(frescor(b, 'rapida'), 1);
  assert.ok(s.events.some((e) => e.type === 'manjado'));
});

test('every action spends stamina of the blader and a tired bey neither parries nor escapes', () => {
  const s = batalha();
  Object.assign(s.beys[1], { folego: 0.05 });
  const ev = investir(s, 0.9, (t) => input({ dodge: t < 1 }));
  assert.ok(ev.some((e) => e.type === 'cansou' && e.slot === 1));
  assert.equal(leitura(ev), undefined);
  assert.ok(s.beys[0].folego < 1 - E.custo.cheia / 2);
});

// O pedido do usuário, em partidas inteiras: quem faz uma coisa só perde para quem se adapta.
test('the one who adapts beats who only spins, only attacks, only charges or only defends', () => {
  for (const estilo of ['só gira', 'só ataca', 'só carrega', 'só defende']) {
    const r = confronto(['dranzer-f', 4], ['draciel-g', estilo], 4);
    assert.ok(r.vitorias[0] >= 3, `${estilo}: ${r.vitorias.join(' × ')}`);
  }
});

test('with the same bey and the same reflexes, reading the other wins most matches', () => {
  // Medido em 160 partidas: 67% a 70% (era 78% na D-215). Com 24 partidas o teste caía por sorteio, sem nada ter mudado.
  const r = ['draciel-g', 'dranzer-g', 'zeus', 'dragoon-g'].map((b) => confronto([b, 4], [b, 'teimoso'], 25).vitorias[0]);
  assert.ok(r.reduce((x, y) => x + y) >= 55, `venceu ${r.join(', ')} de 25`);
});

test('a weak bey well played beats a strong one badly played', () => {
  // Quatro pares e 10 partidas cada: com 6 o resultado virava com qualquer ajuste.
  const r = [['driger-ms', 'draciel-g'], ['galeon', 'zeus'], ['draciel-s', 'dragoon-gt'], ['dragoon-v', 'draciel-g']].map(([f, g]) => confronto([f, 5], [g, 1], 10).vitorias[0]);
  assert.ok(r.reduce((x, y) => x + y) >= 28, `venceu ${r.join(', ')} de 10`);
  // Regressão: o Engine Gear da Zeus valia oito punições por rodada e ela empatava mal jogada.
  assert.ok(r[1] >= 7, `Galeon venceu ${r[1]} de 10 contra a Zeus`);
});

test('a round between equal players lasts about three times what it did (62 to 78 s before)', () => {
  const r = [['dragoon-g', 'draciel-g'], ['dranzer-g', 'dragoon-g'], ['draciel-g', 'dranzer-g']].map(([a, b]) => confronto([a, 4], [b, 4], 6).media);
  const media = r.reduce((x, y) => x + y, 0) / r.length;
  assert.ok(media > 170 && media < ROUND_SECONDS, `${r.map((x) => x.toFixed(0))} s`);
  assert.ok(PHYSICS.spinDecay * PHYSICS.perda * ROUND_SECONDS < 0.3, 'rodar à toa voltou a decidir a rodada');
});

// Regressão: uma bey de giro cheio saía pelo bolso com um empurrão e a rodada acabava em 3 s.
test('a fresh bey holds in the dish where a tired one is thrown out', () => {
  const sai = (spin) => {
    const s = createMatch({ beys: [bey(), bey({ tipo: 'defense' })], seed: 3 });
    s.launch.forEach((l) => { l.pronto = true; });
    while (s.phase === 'launch') stepMatch(s);
    Object.assign(s.beys[1], { x: 0, y: ARENA_RADIUS - s.beys[1].r - 1, vx: 0, vy: PHYSICS.pocketOutSpeed * 1.15, spin });
    stepMatch(s);
    return s.beys[1].state;
  };
  assert.equal(sai(0.95), 'active');
  assert.equal(sai(0.4), 'out');
});

test('between equal players no bey decides alone: the defense lost 24 to 0 to a balance one', () => {
  for (const [a, b] of [['draciel-g', 'dranzer-g'], ['draciel-g', 'zeus'], ['dragoon-g', 'draciel-g']]) {
    const { vitorias } = confronto([a, 4], [b, 4], 12);
    assert.ok(Math.min(...vitorias) >= 1, `${a} ${vitorias.join(' × ')} ${b}`);
  }
});

// Regressão (D-208): 90 golpes acertados em quem largou o controle não tiravam quase nada, porque o golpe ficava manjado sozinho.
test('who let go of the pad reads nothing: repeated hits stay fresh and hurt more', () => {
  const perda = (parada) => { const s = batalha(); s.beys[1].parada = parada; for (let i = 0; i < 4; i++) registrarAcao(s, s.beys[0], 'rapida'); s.events = []; investir(s, 0.1); return 1 - s.beys[1].spin; };
  assert.ok(perda(10) > 1.5 * perda(0), `${perda(10).toFixed(4)} × ${perda(0).toFixed(4)}`);
  const s = batalha();
  s.beys[1].parada = 10;
  assert.ok(Array.from({ length: 5 }, () => registrarAcao(s, s.beys[0], 'cheia')).every((f) => f === 1));
});

test('any command counts as playing, and only its absence counts the seconds', () => {
  const s = batalha();
  for (let i = 0; i < 60; i++) stepMatch(s, [input({ defend: true }), NEUTRAL_INPUT]);
  assert.equal(s.beys[0].parada, 0);
  assert.ok(s.beys[1].parada > 0.9);
});
