import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { ORCAMENTOS, contarTriangulos } from '../scripts/lib/modelos-3d.js';
import { ARENAS_3D, FORMA_ARENA, alturaDoPiso, inclinacaoDoPiso } from '../src/content/arenas-3d.js';
import { POCKETS, POCKET_HALF_WIDTH } from '../src/sim/constants.js';

const raiz = new URL('../', import.meta.url);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const PARTES = ['piso', 'circulo_1', 'circulo_2', 'linha_1', 'linha_2', 'parede', 'saidas', 'borda', 'base'];

for (const slug of Object.keys(ARENAS_3D)) {
  const ficha = JSON.parse(readFileSync(new URL(`scripts/blender/arenas/${slug}.json`, raiz), 'utf8'));
  const doc = await io.read(new URL(`public/3d/arenas/${slug}.glb`, raiz).pathname);
  const pontos = (nome) => {
    const no = doc.getRoot().listNodes().find((n) => n.getName() === nome);
    const m = no.getWorldMatrix();
    return no.getMesh().listPrimitives().flatMap((p) => {
      const pos = p.getAttribute('POSITION');
      return Array.from({ length: pos.getCount() }, (_, i) => {
        const [x, y, z] = pos.getElement(i, []);
        return [m[0] * x + m[12], m[5] * y + m[13], m[10] * z + m[14]];
      });
    });
  };

  test(`${slug}: every part is separate, so a scenario can change the look of each one`, () => {
    const nomes = doc.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => n.getName());
    assert.deepEqual(nomes.sort(), [...PARTES].sort());
    assert.ok(contarTriangulos(doc) <= ORCAMENTOS.arenas.triangulos);
  });

  test(`${slug}: the floor is the parabola of the Burst app, 37 beys wide (D-126)`, () => {
    assert.deepEqual([ficha.medidas_mm.raio, ficha.medidas_mm.profundidade], [FORMA_ARENA.raio * 1000, FORMA_ARENA.profundidade * 1000]);
    const piso = pontos('piso');
    for (const [x, y, z] of piso) assert.ok(Math.abs(y - alturaDoPiso(Math.hypot(x, z))) < 0.0005);
    const raio = Math.max(...piso.map(([x, , z]) => Math.hypot(x, z)));
    assert.ok(Math.abs((2 * raio) / 0.046 - 37) < 0.5);
    assert.ok(Math.abs((inclinacaoDoPiso(raio) * 180) / Math.PI - 23) < 0.5);
  });

  test(`${slug}: the wall opens exactly at the exits of the simulation`, () => {
    ficha.saidas.angulos.forEach((a, i) => assert.ok(Math.abs((a * Math.PI) / 180 - POCKETS[i]) < 1e-9));
    assert.equal(ficha.saidas.meia_abertura_rad, POCKET_HALF_WIDTH);
    const distancia = ([x, , z]) => Math.min(...POCKETS.map((p) => Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - p), Math.cos(Math.atan2(z, x) - p)))));
    assert.ok(Math.abs(Math.min(...pontos('parede').map(distancia)) - POCKET_HALF_WIDTH) < 0.002);
    assert.ok(Math.max(...pontos('saidas').map(distancia)) < POCKET_HALF_WIDTH + 0.002);
  });
}
