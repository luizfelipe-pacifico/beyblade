import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { adesivoAnel, adesivoBase, adesivoChip, adesivoMotor, dragaoDoChip } from '../scripts/lib/adesivos-bey.js';
import { chipsDasBeys } from '../scripts/lib/feras-bit.js';
import { ORCAMENTOS, contarTriangulos } from '../scripts/lib/modelos-3d.js';
import { ACABAMENTOS_BEY, arteDoChip, PECAS_BEY } from '../src/content/beys-3d.js';
import { FAISCAS_GIRO, faiscaGiro } from '../src/render/efeito-giro.js';

const raiz = new URL('../', import.meta.url);
const ficha = JSON.parse(readFileSync(new URL('scripts/blender/beys/dragoon-g.json', raiz), 'utf8'));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(new URL('public/3d/beys/dragoon-g.glb', raiz).pathname);
const no = (nome) => doc.getRoot().listNodes().find((n) => n.getName() === nome);
const medida = (nome) => {
  const { min, max } = getBounds(no(nome));
  return { x: (max[0] - min[0]) * 1000, y: (max[1] - min[1]) * 1000, z: (max[2] - min[2]) * 1000, base: min[1] * 1000, topo: max[1] * 1000 };
};

test('the real bey has every part as its own object', () => {
  for (const nome of Object.keys(PECAS_BEY)) assert.ok(no(nome), `falta a peça ${nome}`);
});

// By the radius: the tips of a part may be on the diagonal, where the bounding box misses them.
const diametro = (nome) => {
  const m = no(nome).getWorldMatrix();
  let maior = 0;
  for (const p of no(nome).getMesh().listPrimitives()) {
    const pos = p.getAttribute('POSITION');
    for (let i = 0; i < pos.getCount(); i++) {
      const [x, y, z] = pos.getElement(i, []);
      maior = Math.max(maior, Math.hypot(m[0] * x + m[4] * y + m[8] * z + m[12], m[2] * x + m[6] * y + m[10] * z + m[14]));
    }
  }
  return maior * 2000;
};

test('part sizes match the ones measured on the photos', () => {
  const esperado = { anel: [44.9, 3.8], disco: [42.2, 3.6], base: [45.8, 10.4] };
  for (const [nome, [largura, altura]] of Object.entries(esperado)) {
    const m = medida(nome);
    assert.ok(Math.abs(diametro(nome) - largura) < 0.5, `${nome}: ${diametro(nome).toFixed(1)} mm`);
    assert.ok(Math.abs(m.y - altura) < 0.4, `${nome}: altura ${m.y.toFixed(1)} mm`);
  }
  assert.ok(Math.abs(medida('chip').topo - 28.4) < 0.3, 'altura total de 28,4 mm');
  assert.ok(Math.abs(medida('motor').base) < 0.1, 'a ponta toca o chão');
});

test('assembled parts stack without sinking into each other', () => {
  const [base, disco, anel] = ['base', 'disco', 'anel'].map(medida);
  assert.ok(disco.base >= base.topo && disco.base - base.topo < 0.5);
  assert.ok(anel.base >= disco.topo && anel.base - disco.topo < 0.7);
});

test('the bey stays inside its own GPU budget', () => {
  assert.ok(contarTriangulos(doc) <= ORCAMENTOS.beys.triangulos);
});

test('ring stickers stay inside the traced ring', () => {
  const [cx, cy] = ficha.anel.centro;
  const raio = Math.max(...ficha.anel.meio_contorno.map(([x, y]) => Math.hypot(x - cx, y - cy)));
  for (const p of Object.values(ficha.anel.adesivos).flat(2)) {
    const r = Math.hypot(p[0] - cx, p[1] - cy);
    assert.ok(r < raio && r > ficha.anel.raio_assento, `ponto fora do anel: ${p}`);
  }
});

test('stickers are drawn by us: no file or address from outside', () => {
  const dragao = dragaoDoChip(readFileSync(new URL('pesquisa-bakuten/feras-bit/dragoon/idle.svg', raiz), 'utf8'));
  assert.ok(!dragao.includes('#2a6fd1'), 'dragão nas cores do brinquedo');
  for (const svg of [adesivoAnel(ficha), adesivoBase(ficha), adesivoChip(Buffer.from('x')), adesivoMotor()]) {
    assert.doesNotMatch(svg, /href="(?!data:image\/png)/);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
});

test('finishes only recolour materials that exist in the model', () => {
  const nomes = new Set(doc.getRoot().listMaterials().map((m) => m.getName()));
  for (const m of Object.keys(ACABAMENTOS_BEY.anime.materiais)) assert.ok(nomes.has(m), m);
});

test('spin sparks repeat for the same time, stay above the floor and follow the left spin', () => {
  let acesas = 0;
  let giro = 0;
  for (let i = 0; i < FAISCAS_GIRO; i++) {
    for (const t of [0.1, 0.77, 5.3]) {
      const q = faiscaGiro(i, t);
      assert.deepEqual(q, faiscaGiro(i, t));
      if (!q) continue;
      acesas++;
      assert.ok(q.pos[1] >= 0);
      giro += q.pos[2] * q.dir[0] - q.pos[0] * q.dir[2]; // y of r × v: positive is counterclockwise from above
    }
  }
  assert.ok(acesas > 60);
  assert.ok(giro > 0);
  assert.equal(faiscaGiro(0, -1), null);
});

test('each bey takes its own chip art, and none when this PC does not have it (D-092)', () => {
  const fichas = [{ id: 'dragoon-s', pecas: { bit_chip: 'bit-chip/dragoon' } }, { id: 'dragoon-g', pecas: { bit_chip: 'bit-chip/dragoon-g' } }, { id: 'sem-ficha' }];
  const indice = chipsDasBeys(fichas, ['dragoon']);
  assert.deepEqual(indice, { 'dragoon-s': 'dragoon' });
  assert.equal(arteDoChip(indice, 'dragoon-s'), '/3d/chips/dragoon.webp');
  for (const [i, bey] of [[indice, 'dragoon-g'], [null, 'dragoon-s'], [indice, 'toString']]) assert.equal(arteDoChip(i, bey), null);
});

test('original art of third parties never goes to git (D-092)', () => {
  const regras = readFileSync(new URL('.gitignore', raiz), 'utf8').split(/\r?\n/);
  for (const r of ['/public/3d/chips', '/assets-usuario']) assert.ok(regras.includes(r), r);
});
