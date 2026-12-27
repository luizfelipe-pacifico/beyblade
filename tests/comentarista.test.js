import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DA_FERA, DO_TIPO, MOMENTOS } from '../src/content/comentarios.js';
import { FERAS_3D } from '../src/content/feras-3d.js';
import { roster } from '../src/content/roster.js';
import { criarComentarista, RITMO } from '../src/game/comentarista.js';

const gerador = (r) => () => (r = (r * 7.31 + 0.137) % 1);
const nomes = Object.values(DA_FERA).map((f) => f.nome);
const citados = (texto) => nomes.filter((n) => new RegExp(`(?<!Gaia |Black )\\b${n}\\b`).test(texto));

test('the general lines never name a blader or a beast by hand', () => {
  const gerais = [...Object.values(MOMENTOS).flatMap((m) => m.falas), ...Object.values(DO_TIPO).flat()];
  for (const f of gerais) for (const n of [...nomes, ...roster.map((r) => r.nome)]) assert.ok(!new RegExp(`\\b${n}\\b`).test(f), f);
});

test('every beast of the game has lines, and they only speak of it', () => {
  assert.deepEqual(Object.keys(DA_FERA).sort(), Object.keys(FERAS_3D).sort());
  for (const f of Object.values(DA_FERA)) for (const fala of [...f.chega, ...f.luta]) for (const c of citados(fala)) assert.equal(c, f.nome, fala);
});

// O pedido do usuário: Draciel contra Dranzer, e o comentarista falando da Dragoon, não faz sentido.
test('in a fight of Draciel and Dranzer nobody else is mentioned', () => {
  const lutadores = [{ nome: 'Max', bey: 'Draciel G', fera: 'draciel', tipo: 'defense' }, { nome: 'Kai', bey: 'Dranzer G', fera: 'dranzer', tipo: 'balance' }];
  const eventos = [{ type: 'go' }, { type: 'fera', slot: 0 }, { type: 'fera', slot: 1 }, { type: 'critical', slot: 0 }, { type: 'dodge', slot: 1 }, { type: 'suprema', slot: 0 }, { type: 'virada', slot: 1 }, { type: 'hit', impact: 1 }];
  for (let s = 1; s < 12; s++) {
    const random = gerador(s / 12);
    const c = criarComentarista({ lutadores, random });
    const ditas = [];
    for (let t = 0; t < 240; t += 0.1) {
      const d = c.passar({ phase: 'battle', beys: [{ spin: 0.8 }, { spin: 0.4 }], events: random() < 0.05 ? [eventos[Math.floor(random() * eventos.length)]] : [] }, 0.1);
      if (d) ditas.push(d.texto);
    }
    assert.ok(ditas.length > 10, `${ditas.length}`);
    for (const d of ditas) {
      assert.ok(!/[{}]/.test(d), d);
      for (const n of citados(d)) assert.ok(['Draciel', 'Dranzer'].includes(n), d);
      for (const r of roster) if (!['Max', 'Kai'].includes(r.nome)) assert.ok(!new RegExp(`\\b${r.nome}\\b`).test(d), d);
    }
  }
});

test('the commentator speaks little and does not repeat himself', () => {
  const c = criarComentarista({ lutadores: [{ nome: 'A', bey: 'X' }, { nome: 'B', bey: 'Y' }], random: gerador(0.3) });
  const quando = [];
  const textos = [];
  for (let t = 0; t < 180; t += 0.1) { const d = c.passar({ phase: 'battle', beys: [{ spin: 1 }, { spin: 1 }], events: [{ type: 'hit', impact: 1 }] }, 0.1); if (d) { quando.push(t); textos.push(d.texto); } }
  for (let i = 1; i < quando.length; i++) assert.ok(quando[i] - quando[i - 1] >= RITMO.folga);
  assert.equal(new Set(textos.slice(0, 6)).size, Math.min(6, textos.length));
});

test('the end of the round cuts any other line: a broken shield was still on the screen after its owner had won', () => {
  const lutadores = [{ nome: 'Tyson', bey: 'Dragoon G', fera: 'dragoon', tipo: 'attack' }, { nome: 'Max', bey: 'Draciel G', fera: 'draciel', tipo: 'defense' }];
  const c = criarComentarista({ lutadores, random: () => 0 });
  const passo = (events) => c.passar({ phase: 'battle', beys: [{ spin: 0.1 }, { spin: 0.1 }], events }, 0.5);
  assert.ok(passo([{ type: 'shieldBreak', slot: 1 }]));
  assert.match(passo([{ type: 'finish', winner: 2 }]).texto, /Max/);
});
