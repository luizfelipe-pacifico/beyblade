// npm run art:beys3d [-- <slug>]: builds the real beys part by part (D-088): stickers from the traced
// sheet, geometry in Blender (scripts/blender/beys/), optimized into public/3d/beys/.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { candidatosBlender } from './lib/blender.js';
import { travar } from './lib/trava.js';
import { esperarVez } from './lib/vez.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const pasta = join(raiz, 'scripts', 'blender', 'beys');
const pedido = process.argv[2];
const fichas = readdirSync(pasta).filter((a) => a.endsWith('.json')).map((a) => a.slice(0, -5)).filter((s) => !pedido || s === pedido);
if (!fichas.length) throw new Error(`bey sem ficha 3D: ${pedido ?? '(nenhuma)'}`);

const tools = join(homedir(), 'Tools');
const ferramentas = existsSync(tools) ? readdirSync(tools) : [];
const blender = candidatosBlender({ env: process.env, home: homedir(), platform: process.platform, ferramentas })
  .find((c) => spawnSync(c, ['--version']).status === 0);
if (!blender) throw new Error('Blender não encontrado (docs/arte/ART.md)');

// Sessions working in parallel take turns (D-093).
const soltar = travar(join(raiz, 'assets', '3d', 'beys', '.trava'), { aviso: (pid) => console.log(`Esperando outro gerador (processo ${pid})...`) });
process.on('exit', soltar);
for (const slug of fichas) {
  const ficha = JSON.parse(readFileSync(join(pasta, `${slug}.json`), 'utf8'));
  const saida = join(raiz, 'assets', '3d', 'beys', slug);
  mkdirSync(saida, { recursive: true });
  // Stickers of this bey: scripts/lib/adesivos-<slug>.js, or the Dragoon G ones (adesivos-bey.js).
  const proprio = join(raiz, 'scripts', 'lib', `adesivos-${slug}.js`);
  const { default: bey } = await import(existsSync(proprio) ? pathToFileURL(proprio).href : './lib/adesivos-bey.js');
  const fera = readFileSync(join(raiz, 'pesquisa-bakuten', 'feras-bit', bey.fera, 'idle.svg'), 'utf8');
  const adesivos = bey.adesivos(ficha, await sharp(Buffer.from(bey.ajuste(fera)), { density: 144 }).resize(900).png().toBuffer());
  for (const [nome, svg] of Object.entries(adesivos)) await sharp(Buffer.from(svg)).png().toFile(join(saida, `adesivo-${nome}.png`));
  // Shares the memory slots with the characters: without it the machine ran out of memory (2026-12-26).
  const soltarVaga = await esperarVez(join(tmpdir(), 'beyblade-blender.vez'), { avisar: () => console.log(`${slug}: esperando uma vaga do Blender...`) });
  const r = spawnSync(blender, ['-b', '--python-exit-code', '1', '--python', join(pasta, 'gerar.py'), '--', slug, saida, ...process.argv.slice(3)], { encoding: 'utf8', maxBuffer: 1e8 });
  soltarVaga();
  for (const l of `${r.stdout}\n${r.stderr}`.split('\n')) if (/^(PECA|EXPORTADO|RENDER)|Error|Traceback|File .*beys/.test(l)) console.log(`  ${slug}: ${l}`);
  if (r.status !== 0) process.exit(1);
}
const o = spawnSync(process.execPath, [join(raiz, 'scripts', 'otimizar-3d.js'), 'beys', ...(pedido ? [pedido] : [])], { stdio: 'inherit' });
process.exit(o.status ?? 1);
