import test from 'node:test';
import assert from 'node:assert/strict';
import { CENARIOS, regrasDe } from '../src/content/cenarios.js';
import { confronto } from '../scripts/estrategia.js';

// The scripted attack of the playtest never beats a still bey in the wind or on the ice; somebody who plays does (D-208).
test('playing beats a bey left alone, in the wind and on the ice too', () => {
  for (const slug of ['terraco-blade-sharks', 'lago-baikal', 'coliseu-de-enrique']) {
    const regras = regrasDe(CENARIOS.find((c) => c.slug === slug));
    const { vitorias } = confronto(['dragoon-g', 4], ['draciel-g', 'só gira'], 4, { regras });
    assert.ok(vitorias[0] >= 3, `${slug}: ${vitorias}`);
  }
});
