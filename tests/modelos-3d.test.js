import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Document } from '@gltf-transform/core';
import {
  ORCAMENTO_3D,
  planejarModelos,
  contarTriangulos,
  razaoSimplificacao,
  checarOrcamento,
  otimizarDocumento,
  montarIndice,
} from '../scripts/lib/modelos-3d.js';

// Flat grid of n×n quads (2n² triangles), indexed like a Blender export.
function grade(n) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const pos = [];
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) pos.push(x / n, Math.sin(x / 3) * 0.05, y / n);
  const idx = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const a = y * (n + 1) + x;
      idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
  }
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buffer));
  const mesh = doc.createMesh('corpo').addPrimitive(prim);
  doc.createScene().addChild(doc.createNode('corpo').setMesh(mesh));
  return doc;
}

test('plans only <categoria>/<slug>/<slug>.glb and reports other glb files', () => {
  const { jobs, ignorados } = planejarModelos([
    'personagens/tyson-granger/tyson-granger.glb',
    'personagens/tyson-granger/tyson-granger.blend',
    'personagens/kai-hiwatari/rascunho.glb',
    'solto.glb',
    'personagens/Ray Kon/Ray Kon.glb',
  ]);
  assert.deepEqual(jobs, [{
    categoria: 'personagens',
    slug: 'tyson-granger',
    entrada: 'personagens/tyson-granger/tyson-granger.glb',
    saida: 'personagens/tyson-granger.glb',
  }]);
  assert.deepEqual(ignorados.sort(), [
    'personagens/Ray Kon/Ray Kon.glb',
    'personagens/kai-hiwatari/rascunho.glb',
    'solto.glb',
  ]);
});

test('accepts windows path separators', () => {
  const { jobs } = planejarModelos(['personagens\\max-tate\\max-tate.glb']);
  assert.equal(jobs[0].saida, 'personagens/max-tate.glb');
});

test('keeps models within budget and aims a little under the limit', () => {
  assert.equal(razaoSimplificacao(9000), 1);
  assert.equal(razaoSimplificacao(ORCAMENTO_3D.triangulos), 1);
  const r = razaoSimplificacao(ORCAMENTO_3D.triangulos * 4);
  assert.ok(r < 0.25 && r > 0.2);
});

test('flags triangles and textures above the integrated gpu budget', () => {
  assert.deepEqual(checarOrcamento({ triangulos: 12000, texturas: [[1024, 1024]] }), []);
  const problemas = checarOrcamento({ triangulos: ORCAMENTO_3D.triangulos + 1, texturas: [[2048, 1024]] });
  assert.equal(problemas.length, 2);
});

test('counts triangles of an indexed mesh', () => {
  assert.equal(contarTriangulos(grade(10)), 200);
});

test('simplifies a model over budget and leaves one within budget untouched', async () => {
  const grande = grade(100); // 20 000 triangles
  const r = await otimizarDocumento(grande, { orcamento: { triangulos: 15000, textura: 1024 } });
  assert.equal(r.antes, 20000);
  assert.ok(r.depois <= 15000, `ficou com ${r.depois}`);
  assert.deepEqual(r.problemas, []);

  const pequeno = grade(20); // 800 triangles
  const s = await otimizarDocumento(pequeno);
  assert.equal(s.depois, 800);
});

test('compresses geometry with meshopt for the three.js loader', async () => {
  const doc = grade(10);
  await otimizarDocumento(doc);
  const usados = doc.getRoot().listExtensionsUsed().map((e) => e.extensionName);
  assert.ok(usados.includes('EXT_meshopt_compression'));
});

test('index lists the optimized models per category, ignoring strays', () => {
  assert.deepEqual(montarIndice([
    'personagens/tyson-granger.glb',
    'personagens/kai-hiwatari.glb',
    'personagens/index.json',
    'personagens/sub/x.glb',
    'personagens/Ray.glb',
  ]), { personagens: ['kai-hiwatari', 'tyson-granger'] });
});
