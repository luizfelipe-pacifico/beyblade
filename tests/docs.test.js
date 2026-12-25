import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const ler = (p) => readFileSync(new URL(p, raiz), 'utf8');
const docs = readdirSync(new URL('docs/', raiz)).filter((f) => f.endsWith('.md'));
const claude = ler('CLAUDE.md');

test('every doc is listed in CLAUDE.md and every listed doc exists (D-062)', () => {
  const lista = claude.slice(claude.lastIndexOf('## Documentação'));
  const listados = [...lista.matchAll(/^- `docs\/([\w-]+\.md)`/gm)].map((m) => m[1]);
  assert.deepEqual([...listados].sort(), [...docs].sort());
});

test('docs only mention npm scripts that exist (D-062)', () => {
  const { scripts } = JSON.parse(ler('package.json'));
  for (const arquivo of ['CLAUDE.md', 'docs/PROCESSOS.md', 'docs/ART.md', 'docs/PLAYTEST.md', 'docs/IA.md']) {
    for (const [, nome] of ler(arquivo).matchAll(/`(?:p?npm) run ([\w:-]+)/g)) {
      assert.ok(scripts[nome], `${arquivo} cita "npm run ${nome}", que não existe`);
    }
  }
});
