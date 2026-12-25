// Lets the Claude sessions of this folder know about each other (D-090). The hooks of .claude/settings.json
// call it with the event on stdin; by hand, `npm run equipe` shows the board. It only informs: any failure
// exits 0 in silence, so it can never stop a session.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { anotar, conflito, nova, outras, resumo } from './lib/equipe.js';

const raiz = join(import.meta.dirname, '..');
const agora = Date.now();
const SEM_PID_MS = 60 * 60 * 1000;

// Inside .git: shared by the worktrees and impossible to commit.
function pastaDoQuadro() {
  if (process.env.EQUIPE_DIR) return process.env.EQUIPE_DIR;
  const git = execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: raiz, encoding: 'utf8' }).trim();
  return join(resolve(raiz, git), 'equipe');
}

// The Claude process above this hook (Linux). Elsewhere there is no pid and the age decides.
function pidDoClaude() {
  try {
    for (let pid = process.ppid, i = 0; pid > 1 && i < 8; i++) {
      if (readFileSync(`/proc/${pid}/comm`, 'utf8').trim() === 'claude') return pid;
      pid = Number(readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').pop().split(' ')[1]);
    }
  } catch { /* not Linux */ }
  return null;
}
function vivo(s) {
  if (!s.pid) return agora - s.visto < SEM_PID_MS;
  try { return readFileSync(`/proc/${s.pid}/comm`, 'utf8').trim() === 'claude'; } catch { return false; }
}
function enderecoDe(pid) {
  const soquete = pid && `/run/user/${process.getuid?.()}/cc-socks/${pid}.sock`;
  return soquete && existsSync(soquete) ? `uds:${soquete}` : null;
}

function lerTodas(pasta) {
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta).filter((f) => f.endsWith('.json')).flatMap((f) => {
    try { return [JSON.parse(readFileSync(join(pasta, f), 'utf8'))]; } catch { return []; }
  });
}

function relativo(arquivo) {
  const r = relative(raiz, arquivo).replaceAll('\\', '/');
  return r.startsWith('..') || isAbsolute(r) ? null : r;
}

function gancho(evento) {
  const id = evento.session_id;
  if (!/^[\w-]+$/.test(id ?? '')) return;
  const pasta = pastaDoQuadro();
  const destino = join(pasta, `${id}.json`);
  if (evento.hook_event_name === 'SessionEnd') { rmSync(destino, { force: true }); return; }
  mkdirSync(pasta, { recursive: true });
  const todas = lerTodas(pasta);
  for (const s of todas) if (s.id !== id && !vivo(s)) rmSync(join(pasta, `${s.id}.json`), { force: true });
  const pid = pidDoClaude();
  const minha = { ...anotar(todas.find((s) => s.id === id) ?? nova(id), evento, { agora, relativo }), pid, endereco: enderecoDe(pid) };
  writeFileSync(`${destino}.${process.pid}.tmp`, JSON.stringify(minha));
  renameSync(`${destino}.${process.pid}.tmp`, destino);
  const lista = outras(todas, id, vivo);
  const alvo = evento.tool_input?.file_path ?? evento.tool_input?.notebook_path;
  const texto = evento.hook_event_name === 'PreToolUse' ? alvo && conflito(lista, relativo(alvo), agora) : resumo(lista, agora);
  if (texto) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: evento.hook_event_name, additionalContext: texto } }));
}

try {
  if (process.argv[2] === 'gancho') gancho(JSON.parse(readFileSync(0, 'utf8')));
  else console.log(resumo(outras(lerTodas(pastaDoQuadro()), null, vivo), agora).replace(/^.*\n/, '') || 'Nenhuma sessão no quadro.');
} catch (e) {
  if (process.argv[2] !== 'gancho') throw e;
}
