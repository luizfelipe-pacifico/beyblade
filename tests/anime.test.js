import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TONS, tomDaLuz } from '../src/render/anime.js';
import { olhada, rostoEm } from '../src/content/expressoes.js';

test('the anime shade has three flat tones with thin borders, not a gradient (D-101)', () => {
  const tons = Array.from({ length: 1001 }, (_, i) => tomDaLuz(i / 1000));
  const chapados = tons.filter((v) => [TONS.sombra, TONS.meio, TONS.luz].some((t) => Math.abs(v - t) < 1e-9)).length;
  assert.ok(chapados / tons.length > 0.93, `${chapados} of ${tons.length} flat`);
  assert.ok(tons.every((v, i) => !i || v >= tons[i - 1]), 'the light never goes back');
});

test('the resting face smiles to one side and the eyes glance now and then', () => {
  const [, fora, sobe, , , , torto] = rostoEm('neutro', 0, true);
  assert.ok(fora > 0 && sobe > 0 && torto > 0.03, 'a flat line of a mouth looks bored');
  const t = Array.from({ length: 6000 }, (_, i) => olhada(i / 100));
  const olhando = t.filter(Boolean).length / t.length;
  assert.ok(olhando > 0.05 && olhando < 0.25, `${olhando}`);
  assert.ok(Math.max(...t) > 0.9 && Math.min(...t) < -0.9, 'to both sides');
});
