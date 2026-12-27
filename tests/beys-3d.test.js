import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { chipsDasBeys } from '../scripts/lib/feras-bit.js';
import { ORCAMENTOS, contarTriangulos } from '../scripts/lib/modelos-3d.js';
import { ACABAMENTOS_BEY, arteDoChip, PECAS_BEY } from '../src/content/beys-3d.js';
import { FAISCAS_GIRO, faiscaGiro } from '../src/render/efeito-giro.js';
import { fileURLToPath } from 'node:url';

const raiz = new URL('../', import.meta.url);
const pastaFichas = new URL('scripts/blender/beys/', raiz);
const fichas = readdirSync(pastaFichas).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(f, pastaFichas), 'utf8')));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const materiais = new Set();

// By the radius: the tips of a part may be on the diagonal, where the bounding box misses them.
function medir(no) {
  const { min, max } = getBounds(no);
  const m = no.getWorldMatrix();
  let maior = 0;
  const pontos = []; // [radius, height] in mm
  for (const p of no.getMesh().listPrimitives()) {
    const pos = p.getAttribute('POSITION');
    for (let i = 0; i < pos.getCount(); i++) {
      const [x, y, z] = pos.getElement(i, []);
      const raio = Math.hypot(m[0] * x + m[4] * y + m[8] * z + m[12], m[2] * x + m[6] * y + m[10] * z + m[14]);
      maior = Math.max(maior, raio);
      pontos.push([raio * 1000, (m[1] * x + m[5] * y + m[9] * z + m[13]) * 1000]);
    }
  }
  return { diametro: maior * 2000, base: min[1] * 1000, topo: max[1] * 1000, altura: (max[1] - min[1]) * 1000, pontos };
}

for (const ficha of fichas) {
  const { slug } = ficha;
  test(`${slug}: every part is its own object, in the measured size, and the tip touches the floor`, async () => {
    const doc = await io.read(fileURLToPath(new URL(`public/3d/beys/${slug}.glb`, raiz)));
    // The pieces that move in the game ('nucleo_roda', D-264) are measured with the part they belong to.
    const pecas = {};
    for (const n of doc.getRoot().listNodes().filter((x) => x.getMesh())) {
      const [nome, m] = [n.getName().split('_')[0], medir(n)];
      const p = pecas[nome];
      pecas[nome] = p ? { diametro: Math.max(p.diametro, m.diametro), base: Math.min(p.base, m.base), topo: Math.max(p.topo, m.topo), pontos: [...p.pontos, ...m.pontos] } : m;
      pecas[nome].altura = pecas[nome].topo - pecas[nome].base;
    }
    for (const nome of Object.keys(pecas)) assert.ok(nome in PECAS_BEY, `peça sem nome na prévia: ${nome}`);
    for (const nome of ['chip', 'anel', 'disco']) assert.ok(pecas[nome], `falta a peça ${nome}`);
    const { total, ...medidas } = ficha.medidas; // [diameter, height] in mm, measured on the photos
    for (const [nome, [largura, altura]] of Object.entries(medidas)) {
      assert.ok(Math.abs(pecas[nome].diametro - largura) < 0.5, `${nome}: ${pecas[nome].diametro.toFixed(1)} mm`);
      assert.ok(Math.abs(pecas[nome].altura - altura) < 0.4, `${nome}: altura ${pecas[nome].altura.toFixed(1)} mm`);
    }
    const todas = Object.values(pecas);
    assert.ok(Math.abs(Math.min(...todas.map((p) => p.base))) < 0.1, 'a ponta toca o chão');
    assert.ok(Math.abs(Math.max(...todas.map((p) => p.topo)) - total) < 0.3, `altura total de ${total} mm`);
    if (pecas.base) {
      // A base with the gear built in (Griffolyon) rises through the disk: the disk rests on its rim.
      const borda = ficha.base.motor_preso ? ficha.base.z[1] : pecas.base.topo;
      assert.ok(pecas.disco.base >= borda - 0.1 && pecas.disco.base - borda < 0.7, 'disco apoiado na base');
    }
    // The claws of some rings (Driger G) come down around the disk: only what is over it rests on it.
    const sobre = pecas.anel.pontos.filter(([r]) => r < pecas.disco.diametro * 0.45).map(([, y]) => y);
    const apoio = Math.min(...sobre) - pecas.disco.topo;
    assert.ok(Math.abs(apoio) < 1.2, `anel apoiado no disco: ${apoio.toFixed(2)} mm`);
    assert.ok(contarTriangulos(doc) <= ORCAMENTOS.beys.triangulos);
    const nomes = doc.getRoot().listMaterials().map((m) => m.getName());
    assert.ok(nomes.includes('adesivo_chip'), 'o chip troca de arte pelo material adesivo_chip');
    for (const n of nomes) materiais.add(n);
    // Every plastic has its colour in the anime finish.
    for (const n of nomes.filter((m) => m.startsWith('plastico_'))) assert.ok(n in ACABAMENTOS_BEY.anime.materiais, `sem cor de anime: ${n}`);
  });

  test(`${slug}: stickers are drawn by us: no file or address from outside`, async () => {
    const proprio = new URL(`scripts/lib/adesivos-${slug}.js`, raiz);
    const { default: bey } = await import(existsSync(proprio) ? proprio.href : '../scripts/lib/adesivos-bey.js');
    const fera = bey.ajuste(readFileSync(new URL(`pesquisa-bakuten/feras-bit/${bey.fera}/idle.svg`, raiz), 'utf8'));
    assert.match(fera, /^<svg/);
    const adesivos = bey.adesivos(ficha, Buffer.from('x'));
    assert.ok(adesivos.chip);
    for (const svg of Object.values(adesivos)) {
      assert.doesNotMatch(svg, /href="(?!data:image\/png)/);
      assert.doesNotMatch(svg, /NaN|undefined/);
    }
  });
}

// Bug: the four blades in one outline made the mesh lose faces in some of them.
test('gaia-dragoon-v: the four blades of the Sub-AR are whole and equal', async () => {
  const doc = await io.read(fileURLToPath(new URL('public/3d/beys/gaia-dragoon-v.glb', raiz)));
  const no = doc.getRoot().listNodes().find((n) => n.getName() === 'subanel');
  const m = no.getWorldMatrix();
  const triangulos = [];
  for (const p of no.getMesh().listPrimitives()) {
    const pos = p.getAttribute('POSITION');
    const indices = p.getIndices().getArray();
    const ponto = (i) => {
      const [x, y, z] = pos.getElement(i, []);
      return [(m[0] * x + m[4] * y + m[8] * z + m[12]) * 1000, (m[2] * x + m[6] * y + m[10] * z + m[14]) * 1000];
    };
    for (let i = 0; i < indices.length; i += 3) triangulos.push([0, 1, 2].map((j) => ponto(indices[i + j])));
  }
  const lado = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  const coberto = (q) => triangulos.some(([a, b, c]) => {
    const s = [lado(a, b, q), lado(b, c, q), lado(c, a, q)];
    return s.every((v) => v >= 0) || s.every((v) => v <= 0);
  });
  let diferentes = 0;
  let total = 0;
  for (const raio of [14, 16, 18, 20, 22]) {
    for (let g = 0; g < 90; g += 3) {
      const quatro = [0, 90, 180, 270].map((d) => coberto([raio * Math.cos((g + d) * Math.PI / 180), raio * Math.sin((g + d) * Math.PI / 180)]));
      if (raio < 16.5) assert.ok(quatro.every(Boolean), `faixa furada em ${raio} mm, ${g} graus`);
      total++;
      if (new Set(quatro).size > 1) diferentes++;
    }
  }
  assert.ok(diferentes / total < 0.04, `lâminas diferentes em ${diferentes} de ${total} pontos`);
});

// Bug: the engine of the Black Dranzer came out mirrored, with the round lugs on the wrong side.
for (const slug of ['black-dranzer', 'dranzer-f']) {
  test(`${slug}: the round lugs of the Spin Gear are on the side of the photo`, async () => {
    const doc = await io.read(fileURLToPath(new URL(`public/3d/beys/${slug}.glb`, raiz)));
    const no = doc.getRoot().listNodes().find((n) => n.getName() === 'nucleo');
    const m = no.getWorldMatrix();
    const lados = [];
    for (const p of no.getMesh().listPrimitives()) {
      const pos = p.getAttribute('POSITION');
      for (let i = 0; i < pos.getCount(); i++) {
        const [a, b, c] = pos.getElement(i, []);
        const x = (m[0] * a + m[4] * b + m[8] * c + m[12]) * 1000;
        const z = (m[2] * a + m[6] * b + m[10] * c + m[14]) * 1000;
        if (Math.abs(x) > 12.75) lados.push(x * z);
      }
    }
    assert.ok(lados.length > 10);
    assert.ok(lados.every((v) => v < 0), 'orelhas do outro lado');
  });
}

// Bug: the R of the Draciel F Spin Gear was upside down (and less than half the size of the photo).
for (const [slug, raio, altura] of [['draciel-f', 9.2, 16.25], ['driger-f', 9.2, 15.15]]) {
  test(`${slug}: the R sunk in the Spin Gear stands up and is not mirrored`, async () => {
    const doc = await io.read(fileURLToPath(new URL(`public/3d/beys/${slug}.glb`, raiz)));
    const no = doc.getRoot().listNodes().find((n) => n.getName() === 'nucleo');
    const m = no.getWorldMatrix();
    const pontos = [];
    for (const p of no.getMesh().listPrimitives()) {
      const pos = p.getAttribute('POSITION');
      for (let i = 0; i < pos.getCount(); i++) {
        const [a, b, c] = pos.getElement(i, []);
        const [x, y, z] = [0, 1, 2].map((k) => (m[k] * a + m[4 + k] * b + m[8 + k] * c + m[12 + k]) * 1000);
        // Blender 300 degrees is (0.5, 0.87) on the glTF floor; "lado" grows to the right of who looks at it.
        const fora = x * 0.5 + z * 0.866;
        const lado = x * 0.866 - z * 0.5;
        if (fora > raio - 1 && fora < raio - 0.6 && Math.abs(lado) < 2.2 && Math.abs(y - altura) < 2.6) pontos.push([lado, y]);
      }
    }
    assert.ok(pontos.length > 8, 'letra ausente');
    const ys = pontos.map((q) => q[1]);
    const faixa = (y) => pontos.filter((q) => Math.abs(q[1] - y) < 0.15).map((q) => q[0]);
    const [pe, topo] = [faixa(Math.min(...ys)), faixa(Math.max(...ys))];
    const vao = (q) => { const o = q.toSorted((a, b) => a - b); return Math.max(...o.slice(1).map((v, i) => v - o[i])); };
    assert.ok(Math.abs(Math.min(...pe) - Math.min(...topo)) < 0.25, 'letra espelhada');
    assert.ok(Math.max(...pe) > Math.max(...topo) + 0.4, 'letra de ponta-cabeça');
    assert.ok(vao(pe) < Math.max(...topo) - Math.min(...topo));
  });
}

test('finishes only recolour materials that exist in some model', () => {
  for (const m of Object.keys(ACABAMENTOS_BEY.anime.materiais)) assert.ok(materiais.has(m), m);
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
  const lobos = ['wolborg-2', 'wolborg-4'].map((id) => ({ id, pecas: { bit_chip: 'bit-chip/wolborg' } }));
  assert.deepEqual(chipsDasBeys(lobos, ['wolborg', 'wolborg-2']), { 'wolborg-2': 'wolborg-2', 'wolborg-4': 'wolborg' });
  for (const [i, bey] of [[indice, 'dragoon-g'], [null, 'dragoon-s'], [indice, 'toString']]) assert.equal(arteDoChip(i, bey), null);
});

test('original art of third parties never goes to git (D-092)', () => {
  const regras = readFileSync(new URL('.gitignore', raiz), 'utf8').split(/\r?\n/);
  for (const r of ['/public/3d/chips', '/assets-usuario']) assert.ok(regras.includes(r), r);
});
