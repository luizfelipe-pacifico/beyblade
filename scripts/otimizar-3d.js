// npm run art:3d: optimizes the .glb exported from Blender/MPFB (D-057, D-058)
// from assets/3d/<categoria>/<slug>/<slug>.glb into public/3d/<categoria>/<slug>.glb.
import { readdir, mkdir } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { planejarModelos, otimizarDocumento } from './lib/modelos-3d.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origem = join(raiz, 'assets', '3d');
const destino = join(raiz, 'public', '3d');

async function listar(pasta) {
  try {
    const itens = await readdir(pasta, { recursive: true, withFileTypes: true });
    return itens.filter((i) => i.isFile()).map((i) => relative(pasta, join(i.parentPath, i.name)));
  } catch (erro) {
    if (erro.code === 'ENOENT') return [];
    throw erro;
  }
}

const { jobs, ignorados } = planejarModelos(await listar(origem));
for (const arquivo of ignorados) {
  console.warn(`ignorado: assets/3d/${arquivo} (use <categoria>/<slug>/<slug>.glb)`);
}
if (jobs.length === 0) {
  console.log('Nenhum modelo em assets/3d/<categoria>/<slug>/<slug>.glb.');
  process.exit(0);
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

let falhou = false;
for (const job of jobs) {
  const doc = await io.read(join(origem, job.entrada));
  const { antes, depois, problemas } = await otimizarDocumento(doc, { sharp });
  const saida = join(destino, job.saida);
  await mkdir(dirname(saida), { recursive: true });
  await io.write(saida, doc);
  console.log(`${job.saida}: ${antes} → ${depois} triângulos`);
  for (const problema of problemas) {
    console.error(`  fora do orçamento: ${problema}`);
    falhou = true;
  }
}
process.exit(falhou ? 1 : 0);
