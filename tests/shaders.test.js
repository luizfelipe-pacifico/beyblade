import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// Regressão: na borda de um cilindro de luz a coordenada passa um fio de 1, `pow` de número negativo não tem valor em GLSL, e
// aparecia um arco de pontos pretos sobre o piso claro.
test('no shader raises to a power a number that may be negative at the edge', () => {
  const pasta = new URL('../src/render/', import.meta.url);
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith('.js'))) {
    const achados = readFileSync(new URL(arquivo, pasta), 'utf8').match(/(?<!Math\.)\bpow\(1\.-[^,]*,/g) ?? [];
    assert.deepEqual(achados, [], arquivo);
  }
});
