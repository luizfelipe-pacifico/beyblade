import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { anotar, conflito, nova, outras, resumo, VALE_MS } from '../scripts/lib/equipe.js';

const raiz = join(import.meta.dirname, '..');
const T = 1_000_000_000;

test('keeps the last request of the user and ignores machine messages', () => {
  let s = anotar(nova('a'), { prompt: 'crie a rota\nbeys-3d' }, { agora: T });
  s = anotar(s, { prompt: '<cross-session-message>oi</cross-session-message>' }, { agora: T + 1 });
  assert.equal(s.pedido, 'crie a rota beys-3d');
  assert.equal(s.visto, T + 1);
});

test('pasted text does not replace the request of the user on the board', () => {
  const s = anotar(nova('a'), { prompt: 'faça a Dranzer G' }, { agora: T });
  assert.equal(anotar(s, { prompt: '" <pasted_content id="1"> /login lixo </pasted_content id="1"> "' }, { agora: T }).pedido, 'faça a Dranzer G');
  assert.equal(anotar(s, { prompt: 'veja isto <pasted_content id="1">log</pasted_content id="1">' }, { agora: T }).pedido, 'veja isto');
});

test('warns about a file another session edited, until the edit gets old', () => {
  const b = anotar(nova('b'), { tool_input: { file_path: 'x.js' } }, { agora: T });
  assert.match(conflito([b], 'x.js', T + 60000), /x\.js.*sessão b, há 1 min/);
  assert.equal(conflito([b], 'y.js', T), '');
  assert.equal(conflito([b], 'x.js', T + VALE_MS), '');
});

test('the board leaves out the session itself and the closed ones', () => {
  const lista = outras([nova('a'), nova('b'), nova('c')], 'a', (s) => s.id !== 'c');
  assert.deepEqual(lista.map((s) => s.id), ['b']);
  assert.equal(resumo([], T), '');
});

test('two terminals asked for the same route: the second one is told (D-090)', () => {
  const EQUIPE_DIR = mkdtempSync(join(tmpdir(), 'equipe-'));
  const rodar = (evento) => {
    const r = spawnSync(process.execPath, [join(raiz, 'scripts/equipe.js'), 'gancho'], { input: typeof evento === 'string' ? evento : JSON.stringify(evento), env: { ...process.env, EQUIPE_DIR }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout && JSON.parse(r.stdout).hookSpecificOutput;
  };
  try {
    const arquivo = join(raiz, 'app/design-system/beys-3d/page.js');
    assert.equal(rodar({ session_id: 'um', hook_event_name: 'UserPromptSubmit', prompt: 'beys em 3D' }), '');
    assert.equal(rodar({ session_id: 'um', hook_event_name: 'PreToolUse', tool_input: { file_path: arquivo } }), '');
    const aviso = rodar({ session_id: 'dois', hook_event_name: 'UserPromptSubmit', prompt: 'crie a rota das beys' });
    assert.equal(aviso.hookEventName, 'UserPromptSubmit');
    assert.match(aviso.additionalContext, /beys em 3D.*app\/design-system\/beys-3d\/page\.js/);
    assert.match(rodar({ session_id: 'dois', hook_event_name: 'PreToolUse', tool_input: { file_path: arquivo } }).additionalContext, /também está sendo editado/);
    // Never blocks: broken input, hostile id and files outside the project are harmless.
    assert.equal(rodar('isto não é json'), '');
    assert.equal(rodar({ session_id: '../fora', hook_event_name: 'UserPromptSubmit', prompt: 'x' }), '');
    assert.equal(rodar({ session_id: 'dois', hook_event_name: 'PreToolUse', tool_input: { file_path: '/etc/hosts' } }), '');
    rodar({ session_id: 'um', hook_event_name: 'SessionEnd' });
    assert.deepEqual(readdirSync(EQUIPE_DIR), ['dois.json']);
  } finally {
    rmSync(EQUIPE_DIR, { recursive: true, force: true });
  }
});
