// Pipeline of the 3D models exported from Blender/MPFB (D-057, D-058): which
// files to optimize, the budget for an integrated GPU and the transforms.
import { dedup, prune, weld, simplify, textureCompress, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

// Per model, measured on the exported .glb (ART.md, "Regras dos modelos").
// 80 thousand for the character plus 15 thousand for the launcher and the bey (D-083).
export const ORCAMENTO_3D = { triangulos: 95000, textura: 1024 };

// Real beys (D-088): seen up close and part by part; the sticker lettering needs 2048.
const DE_PERTO = { triangulos: 75000, textura: 2048 };
// Bit beasts (D-095): realistic skin in 4096; one on screen at a time.
const FERA = { triangulos: 170000, textura: 4096 };
// Arenas with the whole scenario around (D-127, D-129): on screen with two characters and two beys.
// `marcas`: the empty nodes stay, because they say where each blader enters and stands.
const ARENA = { triangulos: 130000, textura: 2048, marcas: true };
export const ORCAMENTOS = { arenas: ARENA, beys: DE_PERTO, feras: FERA, 'feras-local': FERA };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TRIANGLES = 4;

// assets/3d/<categoria>/<slug>/<slug>.glb → public/3d/<categoria>/<slug>.glb.
// Anything else in assets/3d (the .blend, textures, drafts) is left alone.
export function planejarModelos(arquivos) {
  const jobs = [];
  const ignorados = [];
  for (const arquivo of arquivos) {
    const partes = arquivo.split(/[\\/]/);
    const [categoria, slug, nome] = partes;
    const ok = partes.length === 3 && SLUG.test(categoria) && SLUG.test(slug) && nome === `${slug}.glb`;
    if (ok) jobs.push({ categoria, slug, entrada: arquivo, saida: `${categoria}/${slug}.glb` });
    else if (arquivo.endsWith('.glb')) ignorados.push(arquivo);
  }
  jobs.sort((a, b) => a.saida.localeCompare(b.saida));
  return { jobs, ignorados };
}

// public/3d/<categoria>/*.glb → { <categoria>: [slugs] }, lido pelo jogo (src/content/personagens-3d.js)
// para saber quem tem modelo; quem não tem continua com a arte 2D.
export function montarIndice(arquivos) {
  const indice = {};
  for (const arquivo of arquivos) {
    const partes = arquivo.split(/[\\/]/);
    if (partes.length !== 2 || !partes[1].endsWith('.glb')) continue;
    const [categoria, nome] = partes;
    const slug = nome.slice(0, -4);
    if (!SLUG.test(categoria) || !SLUG.test(slug)) continue;
    (indice[categoria] ??= []).push(slug);
  }
  for (const lista of Object.values(indice)) lista.sort();
  return indice;
}

export function contarTriangulos(doc) {
  let total = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== TRIANGLES) continue;
      const indices = prim.getIndices();
      const vertices = indices ? indices.getCount() : prim.getAttribute('POSITION')?.getCount() ?? 0;
      total += Math.floor(vertices / 3);
    }
  }
  return total;
}

// Share of triangles to keep; a little under the limit, because the
// simplifier stops near the target, not exactly on it.
export function razaoSimplificacao(triangulos, limite = ORCAMENTO_3D.triangulos) {
  if (triangulos <= limite) return 1;
  return (limite / triangulos) * 0.95;
}

export function checarOrcamento({ triangulos, texturas = [] }, orcamento = ORCAMENTO_3D) {
  const problemas = [];
  if (triangulos > orcamento.triangulos) {
    problemas.push(`${triangulos} triângulos (limite ${orcamento.triangulos})`);
  }
  for (const [largura, altura] of texturas) {
    if (largura > orcamento.textura || altura > orcamento.textura) {
      problemas.push(`textura ${largura}×${altura} (limite ${orcamento.textura})`);
    }
  }
  return problemas;
}

// Optimizes in place. `sharp` is optional so the tests can skip textures.
export async function otimizarDocumento(doc, { sharp, orcamento = ORCAMENTO_3D } = {}) {
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  const antes = contarTriangulos(doc);
  const ratio = razaoSimplificacao(antes, orcamento.triangulos);
  const passos = [dedup(), prune({ keepLeaves: !!orcamento.marcas }), weld()];
  // Only over budget: simplifying a model that fits would cost detail for nothing.
  if (ratio < 1) passos.push(simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.01 }));
  if (sharp) {
    passos.push(textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [orcamento.textura, orcamento.textura],
    }));
  }
  passos.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await doc.transform(...passos);
  const texturas = doc.getRoot().listTextures().map((t) => t.getSize()).filter(Boolean);
  const depois = contarTriangulos(doc);
  return { antes, depois, problemas: checarOrcamento({ triangulos: depois, texturas }, orcamento) };
}
