import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { alturaDaRocha, alturaDoPiso, FORMA_ARENA } from '../src/content/arenas-3d.js';
import { CENARIOS } from '../src/content/cenarios.js';
import { medirPiso } from '../src/render/piso-da-arena.js';

const liso = (u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); }; // smoothstep
const desenha = ({ piso, curva }, r) => piso + curva.x * r * r + curva.z * liso((1 - r / curva.y) / 0.26); // what SOBE does

test('the marks on the floor follow it in every place, with or without a rock in the middle', () => {
  const lugares = Object.values(CENARIOS);
  assert.ok(lugares.some((c) => c.regras?.rocha), 'one place has the rock');
  for (const c of lugares) {
    const chao = (x, z) => { const r = Math.hypot(x, z); return 0.4 + alturaDoPiso(r) + alturaDaRocha(r, c.regras?.rocha); };
    const m = medirPiso(chao);
    for (let r = 0; r < FORMA_ARENA.raio; r += 0.01) assert.ok(Math.abs(desenha(m, r) - chao(r, 0)) < 0.001, `${c.slug ?? c.nome} at ${r.toFixed(2)}`);
  }
});

test('no drawing guesses the floor from the height of the middle', () => {
  for (const f of readdirSync('src/render').filter((x) => x.endsWith('.js'))) assert.doesNotMatch(readFileSync(`src/render/${f}`, 'utf8'), /chao\(0\.6, 0\)|curva\*dot/, f);
});
