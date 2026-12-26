// npm run art:arenas3d [-- <arena>]: the 3D arenas (D-127), from the sheets in scripts/blender/arenas/<arena>.json
// to assets/3d/arenas/ (with the .blend) and, optimized, public/3d/arenas/.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { candidatosBlender } from './lib/blender.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const pasta = join(raiz, 'scripts', 'blender', 'arenas');
const pedido = process.argv[2];
const arenas = readdirSync(pasta).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((s) => !pedido || s === pedido);
if (!arenas.length) throw new Error(`arena sem ficha em scripts/blender/arenas: ${pedido ?? '(nenhuma)'}`);

const tools = join(homedir(), 'Tools');
const blender = candidatosBlender({ env: process.env, home: homedir(), platform: process.platform, ferramentas: existsSync(tools) ? readdirSync(tools) : [] })
  .find((c) => spawnSync(c, ['--version']).status === 0);
if (!blender) throw new Error('Blender não encontrado (docs/arte/ART.md)');

for (const slug of arenas) {
  const saida = join(raiz, 'assets', '3d', 'arenas', slug);
  mkdirSync(saida, { recursive: true });
  const r = spawnSync(blender, ['-b', '--python-exit-code', '1', '--python', join(pasta, 'gerar.py'), '--', join(pasta, `${slug}.json`), saida], { encoding: 'utf8', maxBuffer: 1e8 });
  for (const l of `${r.stdout}\n${r.stderr}`.split('\n')) if (/^(PARTE|EXPORTADO)|Error|Traceback|File .*arenas/.test(l)) console.log(`  ${slug}: ${l}`);
  if (r.status !== 0) process.exit(1);
  const o = spawnSync(process.execPath, [join(raiz, 'scripts', 'otimizar-3d.js'), 'arenas', slug], { stdio: 'inherit' });
  if (o.status !== 0) process.exit(1);
}
