// npm run art:feras3d [-- <fera> [--render <pasta>] [--rapido]]: the bit beasts in 3D (D-095), sculpted in Blender
// (scripts/blender/feras/) and optimized into public/3d/. `--publica` makes the project's own design.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { candidatosBlender } from './lib/blender.js';
import { travar } from './lib/trava.js';
import { esperarVez } from './lib/vez.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const pasta = join(raiz, 'scripts', 'blender', 'feras');
const [pedido, ...resto] = process.argv.slice(2);
// The faithful sculptures live in feras/local, only on the user's PC, and win over the project's own design.
const arquivo = (s) => `${s.replaceAll('-', '_')}.py`;
const ehLocal = (s) => existsSync(join(pasta, 'local', arquivo(s))) && !resto.includes('--publica');
const feras = readdirSync(join(raiz, 'pesquisa-bakuten', 'feras-bit')).filter((s) => (ehLocal(s) || existsSync(join(pasta, arquivo(s)))) && (!pedido || s === pedido));
if (!feras.length) throw new Error(`fera sem escultura 3D: ${pedido ?? '(nenhuma)'}`);

const tools = join(homedir(), 'Tools');
const blender = candidatosBlender({ env: process.env, home: homedir(), platform: process.platform, ferramentas: existsSync(tools) ? readdirSync(tools) : [] })
  .find((c) => spawnSync(c, ['--version']).status === 0);
if (!blender) throw new Error('Blender não encontrado (docs/arte/ART.md)');

// One beast at a time. Not the lock of the beys, or the beast would wait behind every session of that queue (D-093).
const soltar = travar(join(raiz, 'assets', '3d', 'feras', '.trava'), { aviso: (pid) => console.log(`Esperando outro gerador (processo ${pid})...`) });
process.on('exit', soltar);
for (const slug of feras) {
  const categoria = ehLocal(slug) ? 'feras-local' : 'feras';
  const saida = join(raiz, 'assets', '3d', categoria, slug);
  mkdirSync(saida, { recursive: true });
  const soltarVaga = await esperarVez(join(tmpdir(), 'beyblade-blender.vez'), { avisar: () => console.log(`${slug}: esperando uma vaga do Blender...`) });
  const r = spawnSync(blender, ['-b', '--python-exit-code', '1', '--python', join(pasta, 'gerar.py'), '--', slug, saida, ...(ehLocal(slug) ? ['--local'] : []), ...resto], { encoding: 'utf8', maxBuffer: 1e8 });
  soltarVaga();
  for (const l of `${r.stdout}\n${r.stderr}`.split('\n')) if (/^(PELE|SOBREPOSTO|PARTE|MEDIDA|EXPORTADO)|Error|Traceback|File .*feras/.test(l)) console.log(`  ${slug}: ${l}`);
  if (r.status !== 0) process.exit(1);
  const o = spawnSync(process.execPath, [join(raiz, 'scripts', 'otimizar-3d.js'), categoria, slug], { stdio: 'inherit' });
  if (o.status !== 0) process.exit(1);
}
