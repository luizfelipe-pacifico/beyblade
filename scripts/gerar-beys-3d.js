// npm run art:beys3d [-- <slug>]: builds the real beys part by part (D-088): stickers from the traced
// sheet, geometry in Blender (scripts/blender/beys/), optimized into public/3d/beys/.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { adesivoAnel, adesivoBase, adesivoChip, adesivoMotor, dragaoDoChip } from './lib/adesivos-bey.js';
import { candidatosBlender } from './lib/blender.js';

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

for (const slug of fichas) {
  const ficha = JSON.parse(readFileSync(join(pasta, `${slug}.json`), 'utf8'));
  const saida = join(raiz, 'assets', '3d', 'beys', slug);
  mkdirSync(saida, { recursive: true });
  const dragao = await sharp(Buffer.from(dragaoDoChip(readFileSync(join(raiz, 'pesquisa-bakuten/feras-bit/dragoon/idle.svg'), 'utf8'))), { density: 144 }).resize(900).png().toBuffer();
  const adesivos = { anel: adesivoAnel(ficha), base: adesivoBase(ficha), chip: adesivoChip(dragao), motor: adesivoMotor() };
  for (const [nome, svg] of Object.entries(adesivos)) await sharp(Buffer.from(svg)).png().toFile(join(saida, `adesivo-${nome}.png`));
  const r = spawnSync(blender, ['-b', '--python-exit-code', '1', '--python', join(pasta, 'gerar.py'), '--', slug, saida, ...process.argv.slice(3)], { encoding: 'utf8', maxBuffer: 1e8 });
  for (const l of `${r.stdout}\n${r.stderr}`.split('\n')) if (/^(PECA|EXPORTADO|RENDER)|Error|Traceback|File .*beys/.test(l)) console.log(`  ${slug}: ${l}`);
  if (r.status !== 0) process.exit(1);
}
const o = spawnSync(process.execPath, [join(raiz, 'scripts', 'otimizar-3d.js'), 'beys'], { stdio: 'inherit' });
process.exit(o.status ?? 1);
