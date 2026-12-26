// One heavy job at a time between processes (Blender takes about 1 GB): a folder is the lock, because
// mkdir is atomic everywhere. A lock whose process died is taken over.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const vivo = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function tentar(pasta, dono = { pid: process.pid }) {
  mkdirSync(dirname(pasta), { recursive: true });
  try { mkdirSync(pasta); } catch (e) { if (e.code === 'EEXIST') return false; throw e; }
  writeFileSync(join(pasta, 'dono.json'), JSON.stringify(dono));
  return true;
}
export function dono(pasta) {
  try { return JSON.parse(readFileSync(join(pasta, 'dono.json'), 'utf8')); } catch { return null; }
}
export function travar(pasta, { espera = 500, limite = 30 * 60 * 1000, aviso = () => {} } = {}) {
  const fim = Date.now() + limite;
  for (let i = 0; !tentar(pasta); i++) {
    const d = dono(pasta);
    if (d && !vivo(d.pid)) { rmSync(pasta, { recursive: true, force: true }); continue; }
    if (Date.now() > fim) throw new Error(`trava ocupada: ${pasta}`);
    if (i === 0) aviso(d?.pid);
    dormir(espera);
  }
  return () => rmSync(pasta, { recursive: true, force: true });
}
