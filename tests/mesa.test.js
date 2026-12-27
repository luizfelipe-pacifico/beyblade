import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { curva, MESA, salaGrande } from '../src/audio/mesa.js';
import { choque } from '../scripts/lib/rock.js';
import { CHOQUES } from '../scripts/trilhas.js';

// D-250: hall em volta, sub com harmônicos e o bumbo marcando.
test('the hall starts after the hit, lasts seconds and dies away', () => {
  const taxa = 8000;
  const [e, d] = salaGrande(taxa);
  const forca = (a, b) => e.slice(a * taxa, b * taxa).reduce((s, x) => s + x * x, 0);
  assert.equal(forca(0, MESA.hall.antes * 0.95), 0, 'a batida chega limpa');
  assert.ok(forca(0.05, 0.5) > 5 * forca(1.2, 1.7) && forca(1.2, 1.7) > 0);
  assert.notDeepEqual(e.slice(400, 500), d.slice(400, 500), 'cada lado é uma sala diferente');
});

test('the curve turns a pure low note into its harmonics', () => {
  const c = curva();
  const n = 4096;
  const y = Array.from({ length: n }, (_, i) => c[Math.round((0.6 * Math.sin((2 * Math.PI * 8 * i) / n) + 1) * 511.5)]);
  const h = (k) => Math.hypot(...['sin', 'cos'].map((f) => y.reduce((s, v, i) => s + v * Math[f]((2 * Math.PI * 8 * k * i) / n), 0))) / n;
  assert.ok(h(2) > 0.04 * h(1) && h(3) > 0.04 * h(1));
});

// O usuário quer metal batendo, e a D-241 já tirou o som de sino: o choque morre em centésimos e nenhum é igual ao outro.
test('the clash is metal and does not ring', () => {
  const SR = 44100;
  const forca = (o, a, b) => o.slice(a * SR, b * SR).reduce((s, x) => s + x * x, 0) / ((b - a) * SR);
  for (let i = 1; i <= CHOQUES; i++) {
    const [forte] = choque(i, true);
    assert.ok(forca(forte, 0, 0.05) > 30 * forca(forte, 0.35, 0.45), `${i}`);
    for (const tipo of ['forte', 'leve']) assert.ok(existsSync(`pesquisa-bakuten/sons-batalha/sons/choque-${tipo}-${i}.wav`));
  }
  assert.notDeepEqual(choque(1)[0].slice(0, 200), choque(2)[0].slice(0, 200));
});
