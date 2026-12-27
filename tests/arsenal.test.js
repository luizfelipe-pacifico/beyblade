import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ARSENAL, arsenalDaFera } from '../src/content/arsenal.js';
import { PODERES } from '../src/content/poderes.js';
import { usarArsenal } from '../src/sim/arsenal.js';
import { DT } from '../src/sim/constants.js';
import { NEUTRAL_INPUT, createMatch, stepMatch } from '../src/sim/match.js';

const beys = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url)));
const BEY = { dragoon: 'dragoon-g', dranzer: 'dranzer-g', 'black-dranzer': 'black-dranzer', driger: 'driger-g', draciel: 'draciel-g', 'gaia-dragoon': 'gaia-dragoon-g', wolborg: 'wolborg-4', falborg: 'falborg-2', galeon: 'galeon-2', griffolyon: 'griffolyon', zeus: 'zeus' };
export function comFera(id, o = 'draciel-g', seed = 5) {
  const s = createMatch({ beys: [beys[id], beys[o]], seed });
  while (s.phase !== 'battle') stepMatch(s, []);
  const [a, b] = s.beys;
  a.effects.push({ t: 40, fx: 'fera' });
  for (let i = 0; i < 1.2 / DT; i++) stepMatch(s, []);
  Object.assign(a, { x: -260, y: 0, vx: 0, vy: 0, invuln: 0, folego: 1, exposta: 0, golpe: null, spin: 0.35 });
  Object.assign(b, { x: 120, y: 0, vx: 200, vy: 0, invuln: 0 });
  return s;
}

test('every beast has ten powers of its own, all on the same pad grid, with how to escape', () => {
  assert.deepEqual(Object.keys(ARSENAL).sort(), Object.keys(PODERES).sort());
  const nomes = new Set();
  for (const f of Object.keys(ARSENAL)) {
    const l = arsenalDaFera(f);
    assert.equal(l.length, 10, f);
    assert.equal(new Set(l.map((x) => x.seq[0] + x.botao)).size, 10);
    for (const x of l) { assert.ok(x.faz.length <= 90 && x.foge, x.nome); nomes.add(x.nome); }
  }
  assert.equal(nomes.size, 110);
});

test('all 110 powers do something to the other bey, end by themselves and never break the physics', () => {
  const nada = [];
  for (const [fera, id] of Object.entries(BEY)) for (let i = 0; i < 10; i++) {
    let fez = false;
    // Uns pegam quem está parado, outros quem corre: basta um dos dois.
    for (const corre of [true, false]) {
    const sem = comFera(id);
    const s = comFera(id);
    assert.equal(usarArsenal(s, s.beys[0], s.beys[1], i), true, `${fera} ${i}`);
    for (let k = 0; k < 14 / DT; k++) {
      // O oponente guia em círculos; de tempos em tempos as duas se chocam (é quando a marca e os espinhos valem).
      for (const st of [s, sem]) {
        const [a, b] = st.beys;
        if (corre && k % 150 === 100 && b.alto <= 0 && !b.levada) Object.assign(b, { x: a.x + 90, y: a.y, vx: -900, vy: 0 });
        const r = Math.hypot(b.x, b.y) || 1;
        stepMatch(st, [NEUTRAL_INPUT, { ...NEUTRAL_INPUT, move: corre ? { x: -b.y / r * b.dir, y: b.x / r * b.dir } : { x: 0, y: 0 } }]);
      }
      if (s.phase !== 'battle') { fez = true; break; }
      const [b, c] = [s.beys[1], sem.beys[1]];
      assert.ok(s.beys.every((x) => Number.isFinite(x.x + x.y + x.vx + x.spin + x.alto)), `${fera} ${i} quebrou a conta`);
      if (Math.hypot(b.x - c.x, b.y - c.y) > 30 || s.events.some((e) => e.type === 'arsenalAcerta')) fez = true;
    }
    if (s.phase === 'battle') assert.ok(!s.pecas.some((p) => p.m.des !== 'raio-gigante'), `${fera} ${i} ficou na arena`);
    }
    if (!fez) nada.push(`${fera} ${ARSENAL[fera][i].nome}`);
  }
  assert.deepEqual(nada, []);
});

test('L2, one direction and a button use the power with or without the beast, which makes it bigger, and then it waits', () => {
  const s = comFera('driger-g');
  const f = (held, gesto) => ({ ...NEUTRAL_INPUT, held: { ...NEUTRAL_INPUT.held, ...held }, gesto });
  const vai = (st) => { const nomes = []; for (const q of [f({ tecnica: true }, { x: 0, y: 0 }), f({ tecnica: true }, { x: 0, y: -1 }), f({ tecnica: true, attack: true }, { x: 0, y: -1 }), f({}, { x: 0, y: 0 })]) { stepMatch(st, [q, NEUTRAL_INPUT]); nomes.push(...st.events.filter((e) => ['arsenal', 'golpeNegado', 'golpeErrado'].includes(e.type)).map((e) => e.nome ?? e.type)); if (st.events.some((e) => e.type === 'golpeNegado')) nomes.push('negado'); } return nomes; };
  assert.deepEqual(vai(s), ['Garra condutora']);
  assert.deepEqual(vai(s), ['Garra condutora', 'negado']);
  const sem = comFera('driger-g');
  sem.beys[0].effects = [];
  sem.beys[0].poder = null;
  assert.deepEqual(vai(sem), ['Garra condutora'], 'especial não depende da fera (D-182)');
  const maior = (st) => Math.max(...st.pecas.map((c) => c.m.r));
  assert.ok(maior(sem) < 0.8 * maior(s), 'a fera deixa o poder maior');
});

test('Zeus, the final boss, hits harder than any other beast and brings his own storm', () => {
  const dano = (f) => ARSENAL[f].flatMap((x) => x.pecas).reduce((s, p) => s + (p.dano ?? 0) * (p.n ?? 1), 0);
  for (const f of Object.keys(ARSENAL)) if (f !== 'zeus') assert.ok(dano('zeus') > dano(f), f);
  const s = comFera('zeus');
  let raios = 0;
  for (let i = 0; i < 12 / DT && s.phase === 'battle'; i++) { stepMatch(s, []); raios += s.events.filter((e) => e.type === 'pecaNasce' && e.des === 'raio-gigante').length; }
  assert.ok(raios >= 3, `${raios} trovões`);
});
