import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisoDaEstrategia, costumeDe, criarFila } from '../src/content/leituras.js';
import { ESTRATEGIA as E } from '../src/sim/constants.js';
import { registrarAcao, resolverChoque } from '../src/sim/estrategia.js';
import { anotar, habito, HABITO, situacao } from '../src/sim/habitos.js';
import { createMatch, stepMatch } from '../src/sim/match.js';

const attrs = { ataque: 6, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (id) => ({ slug: 't', id, nome: 'T', tipo: 'attack', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ponta: 'flat' });
function luta() {
  const s = createMatch({ beys: [bey('dranzer-g'), bey('dragoon-g')], seed: 3 });
  while (s.phase === 'launch') stepMatch(s);
  s.beys.forEach((b) => Object.assign(b, { x: b.slot * 90, y: 0, vx: 0, vy: 0, folego: 1, invuln: 0, exposta: 0 }));
  s.events = [];
  return s;
}
const apanhou = (s, slot) => { s.beys[slot].momento = { tipo: 'apanhou', tick: s.tick }; };
const tipos = (s) => s.events.map((e) => e.type);

test('three of the last four choices in the same situation are a habit, shown once; in the open fight none is (D-260)', () => {
  const s = luta();
  const [a] = s.beys;
  assert.equal(situacao(s, a), null);
  for (let i = 0; i < 4; i++) anotar(s, a, 'cheia');
  assert.deepEqual(s.habitos[0], {});
  apanhou(s, 0);
  for (const j of ['cheia', 'rapida', 'cheia']) anotar(s, a, j);
  assert.equal(habito(s, 0, 'apanhou'), null);
  anotar(s, a, 'cheia');
  anotar(s, a, 'cheia');
  assert.equal(habito(s, 0, 'apanhou'), 'cheia');
  assert.equal(tipos(s).filter((t) => t === 'costume').length, 1);
  assert.equal(costumeDe(s.habitos, 0, 'Kai'), 'Depois de apanhar, Kai carrega a investida');
  assert.equal(costumeDe(s.habitos, 1, 'Tyson'), '');
  assert.equal(avisoDaEstrategia(s.events.at(-1), { nomes: ['Kai', 'Tyson'], humano: () => true }).sub, 'Depois de apanhar, Kai carrega a investida');
});

// `a` ataca com a cheia e `b` apara: devolve quanto tempo `a` fica aberta.
function aparar(s, a, b) {
  a.bote = { tipo: 'cheia', t: 0.4, forca: 1 };
  Object.assign(b, { guard: true, guardaHa: 0 });
  assert.ok(resolverChoque(s, a, b, 9999).aparou);
  return a.exposta;
}

test('beating a habit keeps the guard open longer, and gives no damage', () => {
  const normal = luta();
  registrarAcao(normal, normal.beys[0], 'cheia');
  const curta = aparar(normal, ...normal.beys);
  const s = luta();
  s.habitos[0].apanhou = ['cheia', 'cheia', 'cheia'];
  apanhou(s, 0);
  registrarAcao(s, s.beys[0], 'cheia');
  assert.ok(Math.abs(aparar(s, ...s.beys) / curta - HABITO.aberta) < 1e-9);
  assert.ok(tipos(s).includes('padraoLido'));
  assert.ok(Math.abs(curta - E.abre.aparo) < 1e-9);
});

test('who is read can bluff: breaking the own habit and winning pays the same, and the habit is forgotten', () => {
  const s = luta();
  const [a, b] = s.beys;
  s.habitos[1].apanhou = ['esquiva', 'esquiva', 'esquiva'];
  apanhou(s, 1);
  aparar(s, a, b); // everybody waited for the dodge
  assert.ok(tipos(s).includes('blefe'));
  assert.equal(habito(s, 1, 'apanhou'), null);
});

test('what was learned goes on to the next round', () => {
  const s = luta();
  s.habitos[1].borda = ['pisao', 'pisao', 'pisao'];
  s.beys[1].spin = 0.0001;
  for (let i = 0; i < 60 * 30 && s.round === 1; i++) stepMatch(s);
  assert.equal(s.round, 2);
  assert.equal(habito(s, 1, 'borda'), 'pisao');
});

// "Leu o padrão!" and "Blefe!" came in the same tick as "Aparou!", which covered them: nobody ever saw them.
test('the notice of a read says when it was the habit or a bluff', () => {
  const nomes = { nomes: ['Kai', 'Tyson'], humano: () => true, sozinho: true };
  const e = { type: 'leitura', tipo: 'aparo', slot: 1, alvo: 0 };
  assert.equal(avisoDaEstrategia(e, nomes).titulo, 'Aparou!');
  assert.deepEqual([avisoDaEstrategia({ ...e, habito: 'padraoLido' }, nomes).titulo, avisoDaEstrategia({ ...e, habito: 'blefe' }, nomes).titulo], ['Leu o padrão!', 'Blefe!']);
  assert.ok(avisoDaEstrategia({ ...e, habito: 'blefe' }, nomes).sub.includes('Tyson'));
  for (const type of ['padraoLido', 'blefe']) assert.equal(avisoDaEstrategia({ type, slot: 1, alvo: 0 }, nomes), null);

  const s = luta();
  const [a, b] = s.beys;
  for (let i = 0; i < 4; i++) { apanhou(s, 0); anotar(s, a, 'cheia'); }
  apanhou(s, 0);
  s.events = [];
  aparar(s, a, b);
  assert.equal(s.events.find((x) => x.type === 'leitura').habito, 'padraoLido');
});

// The habit is said only once, and it was lost when another notice was on the screen (seen in Tyson x Kai at the BEGA stadium).
test('a habit waits for a free screen, the newest of each player, and does not wait forever', () => {
  const f = criarFila(1000);
  f.por(0, 'velho', 0);
  f.por(0, 'novo', 100);
  f.por(1, 'outro', 100);
  assert.equal(f.tirar(200, false), null);
  assert.equal(f.tirar(300, true), 'novo');
  assert.equal(f.tirar(400, true), 'outro');
  assert.equal(f.tirar(500, true), null);
  f.por(0, 'tarde', 500);
  assert.equal(f.tirar(1600, true), null);
});
