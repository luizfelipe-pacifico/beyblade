import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const ler = (p) => readFileSync(new URL(p, raiz), 'utf8');
const docs = readdirSync(new URL('docs/', raiz), { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.md') && f !== 'README.md');
const memoria = readdirSync(new URL('memory-ai/', raiz));
const claude = ler('CLAUDE.md');

test('every doc is listed in CLAUDE.md and every listed doc exists (D-062)', () => {
  const lista = claude.slice(claude.lastIndexOf('## Documentação'));
  const listados = [...lista.matchAll(/^- `docs\/([\w-]+\/[\w-]+\.md)`/gm)].map((m) => m[1]);
  assert.deepEqual([...listados].sort(), [...docs].sort());
});

test('docs only mention npm scripts that exist (D-062)', () => {
  const { scripts } = JSON.parse(ler('package.json'));
  for (const arquivo of ['CLAUDE.md', 'docs/projeto/PROCESSOS.md', 'docs/arte/ART.md', 'docs/jogo/PLAYTEST.md', 'docs/jogo/IA.md', 'docs/personagens-3d/PERSONAGENS_3D.md', ...memoria.map((f) => `memory-ai/${f}`)]) {
    for (const [, nome] of ler(arquivo).matchAll(/`(?:p?npm) run ([\w:-]+)/g)) {
      assert.ok(scripts[nome], `${arquivo} cita "npm run ${nome}", que não existe`);
    }
  }
});

test('the memory of the AI is indexed and no link of docs or memory-ai is broken (D-086)', () => {
  const indice = ler('memory-ai/README.md');
  for (const f of memoria) if (f !== 'README.md') assert.ok(indice.includes(`(${f})`), `${f} fora do índice de memory-ai`);
  assert.ok(claude.includes('memory-ai/README.md'), 'CLAUDE.md must send a new session to memory-ai');
  for (const arquivo of ['CLAUDE.md', 'docs/README.md', ...docs.map((d) => `docs/${d}`), ...memoria.map((f) => `memory-ai/${f}`)]) {
    for (const [, alvo] of ler(arquivo).matchAll(/\]\(([\w./-]+\.md)(?:#[^)]*)?\)/g)) {
      assert.ok(existsSync(new URL(alvo, new URL(arquivo, raiz))), `${arquivo} → ${alvo}`);
    }
  }
});
