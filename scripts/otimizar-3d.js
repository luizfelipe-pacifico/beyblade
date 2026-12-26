// npm run art:3d: optimizes the .glb exported from Blender/MPFB (D-057, D-058)
// from assets/3d/<categoria>/<slug>/<slug>.glb into public/3d/<categoria>/<slug>.glb.
import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { ORCAMENTO_3D, ORCAMENTOS, planejarModelos, otimizarDocumento, montarIndice } from './lib/modelos-3d.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
// As variáveis são da prova do gerador (npm run art:prova), que não pode mexer nos modelos do jogo.
const origem = process.env.ORIGEM_3D ?? join(raiz, 'assets', '3d');
const destino = process.env.DESTINO_3D ?? join(raiz, 'public', '3d');

async function listar(pasta) {
  try {
    const itens = await readdir(pasta, { recursive: true, withFileTypes: true });
    return itens.filter((i) => i.isFile()).map((i) => relative(pasta, join(i.parentPath, i.name)));
  } catch (erro) {
    if (erro.code === 'ENOENT') return [];
    throw erro;
  }
}

// `node scripts/otimizar-3d.js beys` cuida só de uma categoria: as outras podem estar em edição.
const [so, umSo] = process.argv.slice(2); // o segundo cuida de um modelo só
const { jobs, ignorados } = planejarModelos((await listar(origem)).filter((a) => !so || a.split(/[\\/]/)[0] === so).filter((a) => !umSo || a.split(/[\\/]/)[1] === umSo));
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
  const { antes, depois, problemas } = await otimizarDocumento(doc, { sharp, orcamento: ORCAMENTOS[job.categoria] ?? ORCAMENTO_3D });
  const saida = join(destino, job.saida);
  await mkdir(dirname(saida), { recursive: true });
  await io.write(saida, doc);
  console.log(`${job.saida}: ${antes} → ${depois} triângulos`);
  for (const problema of problemas) {
    console.error(`  fora do orçamento: ${problema}`);
    falhou = true;
  }
}
// Índice de cada categoria com tudo o que está em public/3d (inclusive modelos já versionados).
const indice = montarIndice((await listar(destino)).filter((a) => a.endsWith('.glb')));
for (const [categoria, slugs] of Object.entries(indice)) {
  if (so && categoria !== so) continue;
  await writeFile(join(destino, categoria, 'index.json'), `${JSON.stringify({ [categoria]: slugs }, null, 2)}\n`);
  console.log(`${categoria}/index.json: ${slugs.join(', ')}`);
}
process.exit(falhou ? 1 : 0);
