import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Euler, Group, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { MECANISMOS, mecanismoDe } from '../src/content/mecanismos.js';
import { PONTAS_3D, troca3d } from '../src/content/pontas-3d.js';
import { PontaViva, poseDaTroca } from '../src/render/ponta-3d.js';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const ler = (slug) => io.read(fileURLToPath(new URL(`../public/3d/beys/${slug}.glb`, import.meta.url)));
const nosDe = (doc) => doc.getRoot().listNodes().filter((n) => n.getMesh());

// Every point of the bey in mm, with the pieces where the mode puts them.
function pontos(doc, troca, modo) {
  const pose = poseDaTroca(troca, null, modo, 1);
  const saida = {};
  for (const no of nosDe(doc)) {
    const m = new Matrix4().fromArray(no.getWorldMatrix());
    const q = pose.pecas[no.getName()];
    if (q) {
      const p = new Vector3(...(troca.pivo?.[no.getName()] ?? [0, 0, 0])).multiplyScalar(0.001);
      const g = new Quaternion().setFromEuler(new Euler(...['gx', 'gy', 'gz'].map((e) => (q[e] * Math.PI) / 180)));
      m.premultiply(new Matrix4().makeTranslation(-p.x, -p.y, -p.z));
      m.premultiply(new Matrix4().compose(new Vector3(q.x, q.y, q.z).multiplyScalar(0.001).add(p), g, new Vector3(1, 1, 1)));
    }
    const lista = saida[no.getName()] = [];
    for (const prim of no.getMesh().listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      for (let i = 0; i < pos.getCount(); i++) lista.push(new Vector3(...pos.getElement(i, [])).applyMatrix4(m).multiplyScalar(1000));
    }
  }
  return { pose, pecas: saida };
}

test('every bey whose tip changes by hand or by itself changes on the model too', () => {
  for (const [id, m] of Object.entries(MECANISMOS)) {
    const pontas = new Set(m.modos.map((x) => x.ponta));
    // Only the side of the spin, the angle of the launch or the lean: no part moves.
    if (['lancamento', 'inclina'].includes(m.tipo) || (m.modos.length < 2) || (m.modos[0].dir && pontas.size === 1)) continue;
    assert.ok(troca3d(id), `sem troca no modelo: ${id}`);
    assert.equal(troca3d(id).modos.length, m.modos.length, id);
  }
  for (const id of Object.keys(PONTAS_3D)) assert.ok(mecanismoDe(id), id);
  assert.equal(troca3d('constructor'), null);
});

for (const [slug, troca] of Object.entries(PONTAS_3D)) {
  test(`${slug}: the pieces that move exist and the new tip lands on the floor`, async () => {
    const doc = await ler(slug);
    const nomes = nosDe(doc).map((n) => n.getName());
    for (const n of Object.keys({ ...Object.assign({}, ...troca.modos), ...troca.passa, ...troca.pivo })) {
      if (!['desce', 'livre'].includes(n)) assert.ok(nomes.includes(n), `falta a peça ${n}: ${nomes}`);
    }
    troca.modos.forEach((_, i) => {
      const { pose, pecas } = pontos(doc, troca, i);
      const baixo = Math.min(...Object.values(pecas).flat().map((v) => v.y)) - pose.desce;
      assert.ok(Math.abs(baixo) < 0.12, `modo ${i}: a ponta fica a ${baixo.toFixed(2)} mm do piso`);
    });
  });
}

test('each tip of the Dranzer F has its own width on the floor', async () => {
  const doc = await ler('dranzer-f');
  // Radius of what touches the first 0.3 mm: flat, semi flat, sharp.
  const largura = [0, 1, 2].map((i) => Math.max(...pontos(doc, PONTAS_3D['dranzer-f'], i).pecas.nucleo_roda.filter((v) => v.y < 0.3).map((v) => Math.hypot(v.x, v.z))));
  assert.ok(largura[0] > largura[1] + 0.2 && largura[1] > largura[2] + 0.2, `${largura}`);
});

test('the change starts where the piece is and ends in the mode, without a jump', () => {
  const troca = PONTAS_3D['dranzer-v2'];
  const parada = poseDaTroca(troca, null, 0, 1);
  assert.equal(poseDaTroca(troca, parada, 1, 0).pecas.base_ponta.y, 0);
  assert.ok(Math.abs(poseDaTroca(troca, parada, 1, 1).pecas.base_ponta.y - 3.1) < 1e-9);
  let antes = 0;
  for (let k = 0; k <= 1.0001; k += 0.05) {
    const { y } = poseDaTroca(troca, parada, 1, k).pecas.base_ponta;
    assert.ok(Math.abs(y - antes) < 1.1, `salto em ${k}`);
    antes = y;
  }
});

function fingida(nomes) {
  const cena = new Group();
  for (const n of nomes) { const o = new Object3D(); o.name = n; cena.add(o); }
  return cena;
}

test('interrupted in the middle, it goes on from where it is; reduced motion goes straight', () => {
  const cena = fingida(['nucleo_roda']);
  const p = new PontaViva(cena, 'dranzer-f@kai-hiwatari');
  p.mudar(1);
  p.andar(0.3);
  const meio = p.pose.pecas.nucleo_roda.gz;
  assert.ok(meio > 0 && p.mudando);
  p.mudar(2);
  p.andar(0);
  assert.ok(Math.abs(p.pose.pecas.nucleo_roda.gz - meio) < 1e-6);
  p.mudar(0, true);
  assert.ok(!p.mudando && p.pose.pecas.nucleo_roda.gz === 0);
});

test('the shaft of the Driger F only stays behind the body after the clutch opens', () => {
  const cena = fingida(['nucleo_eixo', 'base_pesoA', 'base_pesoB']);
  const p = new PontaViva(cena, 'driger-f');
  const eixo = cena.getObjectByName('nucleo_eixo');
  p.andar(0.1, 1);
  assert.ok(Math.abs(eixo.rotation.y) < 1e-9);
  p.mudar(1);
  p.andar(1, 0);
  p.andar(0.1, 1);
  assert.ok(eixo.rotation.y < -0.9);
});

test('a model without the pieces still plays', () => {
  const p = new PontaViva(fingida(['base']), 'dranzer-v2');
  p.mudar(1);
  p.andar(1);
  const q = new PontaViva(fingida([]), 'dragoon-g');
  q.mudar(0);
  q.andar(1, 1);
  assert.ok(readdirSync(new URL('../public/3d/beys/', import.meta.url)).length > 40);
});

// Bug: the two tips of the Dranzer MS were 0.75 mm apart and looked the same in the picture.
test('the two tips of the Dranzer MS look different: a thin point well out of the ring, or only the flat ring', async () => {
  const doc = await ler('dranzer-ms');
  const [ataque, resistencia] = [0, 1].map((i) => {
    const { pecas } = pontos(doc, PONTAS_3D['dranzer-ms'], i);
    const baixo = (n) => Math.min(...pecas[n].map((v) => v.y));
    return baixo('nucleo') - baixo('nucleo_pino'); // how far the point sticks out
  });
  assert.ok(resistencia > 1.5, `${resistencia}`);
  assert.ok(ataque <= 0, `${ataque}`);
});
