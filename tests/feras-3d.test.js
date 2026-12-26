import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { ORCAMENTOS, contarTriangulos } from '../scripts/lib/modelos-3d.js';
import { APARENCIAS_FERA, FERAS_3D, pastasDasFeras } from '../src/content/feras-3d.js';
import { peludos } from '../src/render/pelo.js';
import { fileURLToPath } from 'node:url';

const raiz = new URL('../', import.meta.url);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const { feras } = JSON.parse(readFileSync(new URL('public/3d/feras/index.json', raiz), 'utf8'));

test('the preview lists every bit beast of the project, with the glow of its own drawing', () => {
  const pasta = new URL('pesquisa-bakuten/feras-bit/', raiz);
  const fichas = readdirSync(pasta).filter((f) => existsSync(new URL(`${f}/dados.json`, pasta)));
  assert.deepEqual(Object.keys(FERAS_3D).sort(), fichas.sort());
  for (const f of fichas) assert.equal(FERAS_3D[f].aura, JSON.parse(readFileSync(new URL(`${f}/dados.json`, pasta), 'utf8')).cores.brilho);
});

test('the beasts faithful to the anime stay on this PC and win in the preview (D-095)', () => {
  assert.deepEqual(pastasDasFeras(['dragoon'], ['draciel', 'dragoon', 'intruso']), { draciel: 'feras-local', dragoon: 'feras-local' });
  assert.deepEqual(pastasDasFeras(['dragoon'], null), { dragoon: 'feras' });
  assert.deepEqual(pastasDasFeras(null, null), {});
  const ignorado = readFileSync(new URL('.gitignore', raiz), 'utf8').split('\n');
  for (const p of ['/scripts/blender/feras/local', '/public/3d/feras-local', '/assets/3d/feras*/']) assert.ok(ignorado.includes(p), p);
});

test('a beast whose texture islands overlap is refused: parts were painted with the colour of others', () => {
  const kit = readFileSync(new URL('scripts/blender/feras/escultura.py', raiz), 'utf8');
  assert.match(kit, /repetido = sobreposto\(leve\)\n\s+if repetido > 0\.002:.*\n\s+raise ValueError/);
});

test('the realistic look comes first, as the user asked (D-099)', () => {
  assert.equal(Object.keys(APARENCIAS_FERA)[0], 'solida');
});

test('fur grows only on the triangles that have hair, never on armour or claws', () => {
  const lista = (v, n) => ({ count: v.length / n, getX: (i) => v[i * n], getY: (i) => v[i * n + 1], getZ: (i) => v[i * n + 2] });
  const pelo = lista([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.02, 0, 0, 0.001, 0], 3);
  assert.deepEqual(peludos(lista([0, 1, 2, 1, 2, 3, 0, 2, 4], 1), pelo), [1, 2, 3]);
});

for (const slug of feras) {
  test(`${slug}: stands on the floor, centred, near two meters tall and within the budget`, async () => {
    assert.ok(slug in FERAS_3D);
    assert.ok(existsSync(new URL(`scripts/blender/feras/${slug.replaceAll('-', '_')}.py`, raiz)), 'o modelo sai do gerador');
    const doc = await io.read(fileURLToPath(new URL(`public/3d/feras/${slug}.glb`, raiz)));
    const { min, max } = getBounds(doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0]);
    assert.ok(Math.abs(min[1]) < 0.02, `pés em ${min[1].toFixed(3)} m`);
    assert.ok(Math.abs(min[0] + max[0]) < 0.05 && Math.abs(min[2] + max[2]) < 0.05, 'no centro');
    assert.ok(max[1] > 1.4 && max[1] < 2.6, `altura ${max[1].toFixed(2)} m`);
    assert.ok(contarTriangulos(doc) <= ORCAMENTOS.feras.triangulos);
    const materiais = doc.getRoot().listMaterials();
    const pele = materiais.find((m) => m.getName() === 'pele');
    assert.ok(pele?.getBaseColorTexture() && pele.getNormalTexture(), 'pele com cor e relevo');
    assert.ok(pele.getMetallicRoughnessTexture() && pele.getOcclusionTexture(), 'pele com brilho por área e sombra das dobras');
    assert.equal(pele.getBaseColorTexture().getSize()[0], 4096);
    // Hair, horn and metal are never one flat colour: each has its own surface (texturas.py).
    for (const m of materiais) if (m !== pele && m.getName() !== 'joia') assert.ok(m.getBaseColorTexture() && m.getNormalTexture(), `sem textura: ${m.getName()}`);
    assert.ok(materiais.some((m) => m.getName() === 'olhos'), 'olhos');
    // Horns, claws and hair carry their colours in the vertices.
    for (const malha of doc.getRoot().listMeshes()) for (const p of malha.listPrimitives()) if (p.getMaterial() !== pele) assert.ok(p.getAttribute('COLOR_0'), `sem cor: ${p.getMaterial().getName()}`);
  });
}
