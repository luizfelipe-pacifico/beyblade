import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proxima } from '../scripts/lib/fila-beys.js';
import { dono, tentar, travar } from '../scripts/lib/trava.js';

test('the queue gives a free bey with photos, engine gear first', () => {
  const b = (slug, sistema, resto) => ({ slug, sistema, fotos: 3, dono: null, pronta: false, ...resto });
  const l = [b('a', 'hms'), b('b', 'engine-gear', { dono: 'x' }), b('c', 'engine-gear', { fotos: 0 }), b('d', 'magnacore'), b('e', 'engine-gear', { pronta: true })];
  assert.equal(proxima(l).slug, 'd');
  assert.equal(proxima(l, { chrome: true }).slug, 'c');
  assert.equal(proxima([]), null);
});

test('two sessions never hold the same bey and a dead process does not hold the lock', () => {
  const base = mkdtempSync(join(tmpdir(), 'trava-'));
  try {
    const p = join(base, 'fila', 'bey');
    assert.equal(tentar(p, { nome: 'um' }), true);
    assert.equal(tentar(p, { nome: 'dois' }), false);
    assert.equal(dono(p).nome, 'um');
    const t = join(base, 'blender');
    tentar(t, { pid: 2 ** 30 });
    const soltar = travar(t, { espera: 5, limite: 500 });
    assert.equal(dono(t).pid, process.pid);
    assert.throws(() => travar(t, { espera: 5, limite: 20 }), /trava ocupada/);
    soltar();
    assert.equal(existsSync(t), false);
  } finally { rmSync(base, { recursive: true, force: true }); }
});
