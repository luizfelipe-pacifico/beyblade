// npm run art:personagens3d [-- <slug>...]: generates the 3D characters in Blender (D-059)
// from scripts/blender/personagens-3d.json and optimizes them (npm run art:3d).
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { candidatosBlender } from './lib/blender.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(raiz, 'scripts', 'blender', 'personagens-3d.json'), 'utf8'));
const pedidos = process.argv.slice(2);
const slugs = pedidos.length ? pedidos : Object.keys(config);
const desconhecidos = slugs.filter((s) => !config[s]);
if (desconhecidos.length) {
  console.error(`Sem configuração em personagens-3d.json: ${desconhecidos.join(', ')}`);
  process.exit(1);
}

let ferramentas = [];
try {
  ferramentas = readdirSync(join(homedir(), 'Tools'));
} catch {
  // sem ~/Tools: fica só com $BLENDER e o PATH
}
const blender = candidatosBlender({ env: process.env, home: homedir(), platform: process.platform, ferramentas })
  .find((b) => spawnSync(b, ['--version'], { stdio: 'ignore' }).status === 0);
if (!blender) {
  console.error('Blender não encontrado. Instale (docs/ART.md, "Personagens 3D") ou aponte BLENDER=/caminho/blender.');
  process.exit(1);
}

for (const slug of slugs) {
  const saida = join(raiz, 'assets', '3d', 'personagens', slug, `${slug}.glb`);
  console.log(`${slug}: gerando no Blender...`);
  const r = spawnSync(blender, ['-b', '--python', join(raiz, 'scripts', 'blender', 'personagem.py'), '--', '--slug', slug, '--saida', saida], { encoding: 'utf8' });
  const linhas = `${r.stdout}\n${r.stderr}`.split('\n');
  for (const l of linhas) if (/^(TRIANGULOS|EXPORTADO)|Error|Traceback/.test(l)) console.log(`  ${l}`);
  if (r.status !== 0 || !linhas.some((l) => l.startsWith('EXPORTADO'))) {
    console.error(`${slug}: falhou no Blender`);
    process.exit(1);
  }
}
const otimizar = spawnSync(process.execPath, [join(raiz, 'scripts', 'otimizar-3d.js')], { stdio: 'inherit' });
process.exit(otimizar.status ?? 1);
