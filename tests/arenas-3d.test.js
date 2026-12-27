import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { ORCAMENTOS, contarTriangulos } from '../scripts/lib/modelos-3d.js';
import { ARENAS_3D, FORMA_ARENA, MARCAS, alturaDoPiso, inclinacaoDoPiso, MM } from '../src/content/arenas-3d.js';
import { CENARIOS } from '../src/content/cenarios.js';
import { ARENA_RADIUS, ESCALA_ARENA, TAMANHO_BEY, POCKETS, POCKET_HALF_WIDTH } from '../src/sim/constants.js';
import { createMatch } from '../src/sim/match.js';
import { fileURLToPath } from 'node:url';

const raiz = new URL('../', import.meta.url);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
// The bowl of every scenario has the same parts, and the look is what changes (D-127). Without ring out there are no exits.
const FECHADAS = ['bb-shop', 'estadio-bega'];
const PARTES = ['piso', 'circulo_1', 'circulo_2', 'linha_1', 'linha_2', 'parede', 'saidas', 'borda', 'base'];

const ficha = JSON.parse(readFileSync(new URL('scripts/blender/arenas/prototipo.json', raiz), 'utf8'));

for (const slug of Object.keys(ARENAS_3D)) {
  const aberta = !FECHADAS.includes(slug);
  const doc = await io.read(fileURLToPath(new URL(`public/3d/arenas/${slug}.glb`, raiz)));
  const no = (nome) => doc.getRoot().listNodes().find((n) => n.getName() === nome);
  const altura = no('arena').getWorldTranslation()[1];
  // Points of a part, from the bottom of the bowl.
  const pontos = (nome) => {
    const m = no(nome).getWorldMatrix();
    return no(nome).getMesh().listPrimitives().flatMap((p) => {
      const pos = p.getAttribute('POSITION');
      return Array.from({ length: pos.getCount() }, (_, i) => {
        const [x, y, z] = pos.getElement(i, []);
        return [m[0] * x + m[12], m[5] * y + m[13] - altura, m[10] * z + m[14]];
      });
    });
  };

  test(`${slug}: every part is separate, so a scenario can change the look of each one`, () => {
    const nomes = doc.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => n.getName());
    const esperadas = PARTES.filter((p) => aberta || p !== 'saidas');
    // The rest is the place around: one mesh for each material.
    assert.deepEqual(nomes.filter((n) => !n.startsWith('amb_') && !['base', 'placar'].includes(n)).sort(), esperadas.filter((p) => p !== 'base').sort());
    assert.equal(nomes.some((n) => n.startsWith('amb_')), slug !== 'prototipo');
    assert.ok(contarTriangulos(doc) <= ORCAMENTOS.arenas.triangulos);
  });

  test(`${slug}: the floor is the parabola of the Burst app, twice as large: 75 beys wide (D-126, D-185, D-252)`, () => {
    assert.equal(ficha.escala, ESCALA_ARENA);
    assert.deepEqual([(ficha.medidas_mm.raio * ficha.escala) / 1000, (ficha.medidas_mm.profundidade * ficha.escala) / 1000].map((v) => v.toFixed(6)), [FORMA_ARENA.raio, FORMA_ARENA.profundidade].map((v) => v.toFixed(6)));
    const piso = pontos('piso');
    for (const [x, y, z] of piso) assert.ok(Math.abs(y - alturaDoPiso(Math.hypot(x, z))) < 0.0005);
    const raio = Math.max(...piso.map(([x, , z]) => Math.hypot(x, z)));
    assert.ok(Math.abs((2 * raio) / 0.046 - 75) < 0.6);
    assert.ok(Math.abs((inclinacaoDoPiso(raio) * 180) / Math.PI - 23) < 0.5);
  });

  test(`${slug}: the wall opens exactly at the exits of the simulation`, () => {
    ficha.saidas.angulos.forEach((a, i) => assert.ok(Math.abs((a * Math.PI) / 180 - POCKETS[i]) < 1e-9));
    assert.equal(ficha.saidas.meia_abertura_rad, POCKET_HALF_WIDTH);
    const distancia = ([x, , z]) => Math.min(...POCKETS.map((p) => Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - p), Math.cos(Math.atan2(z, x) - p)))));
    if (!aberta) { assert.ok(Math.min(...pontos('parede').map(distancia)) < 0.02); return; }
    assert.ok(Math.abs(Math.min(...pontos('parede').map(distancia)) - POCKET_HALF_WIDTH) < 0.002);
    assert.ok(Math.max(...pontos('saidas').map(distancia)) < POCKET_HALF_WIDTH + 0.002);
  });

  if (slug === 'prototipo') continue;

  // The optimization used to delete the empty nodes, and with them the places of the bladers.
  test(`${slug}: has the two places of the bladers, face to face, and the way in of each one (D-129)`, () => {
    const [e1, b1, e2, b2] = MARCAS.map((m) => { assert.ok(no(m), `${m} is missing`); return no(m).getWorldTranslation(); });
    for (const [e, b, lado] of [[e1, b1, -1], [e2, b2, 1]]) {
      assert.ok(Math.abs(b[0] - lado * 2.6) < 0.25 && Math.abs(b[2]) < 0.01, 'stands beside the arena');
      assert.ok(lado * e[0] >= 3.5, 'walks in from outside');
      assert.ok(altura - b[1] < 0.95 && altura - b[1] > -0.1, 'the arena is under the hands');
    }
    assert.ok(Math.abs(b1[1] - b2[1]) < 0.01);
  });

  // User's request: the player has to see where the middle is, and the place cannot look unfinished.
  test(`${slug}: the lines of the arena stand out and the place closes around it (D-129)`, () => {
    const cor = (parte) => no(parte).getMesh().listPrimitives()[0].getMaterial();
    assert.notEqual(cor('linha_1').getName(), cor('piso').getName());
    const giro = new Set();
    for (const n of doc.getRoot().listNodes().filter((n) => n.getMesh() && n.getName().startsWith('amb_') && !/^amb_(ceu|chao|agua|mar)/.test(n.getName()))) {
      for (const [x, y, z] of pontos(n.getName())) if (y > 0.6 && Math.hypot(x, z) > 2.4) giro.add(Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 23.999));
    }
    assert.ok(giro.size >= 22, `only ${giro.size} of 24 directions have something to see`);
  });

  test(`${slug}: has a scoreboard above the ground, facing the camera and with room for the drawing (D-132)`, () => {
    assert.ok(no('placar'), 'placar is missing');
    const [p] = no('placar').getMesh().listPrimitives();
    assert.ok(p.getAttribute('TEXCOORD_0'), 'without UV the drawing does not show');
    const cantos = pontos('placar').map(([x, y, z]) => [x, y + altura, z]);
    const lado = (i) => Math.max(...cantos.map((c) => c[i])) - Math.min(...cantos.map((c) => c[i]));
    assert.ok(Math.abs(lado(0) / Math.hypot(lado(1), lado(2)) - 2.2) < 0.02);
    assert.ok(lado(0) >= 2.2 && Math.min(...cantos.map((c) => c[1])) > 0.8);
    assert.ok(p.getAttribute('NORMAL').getElement(0, [])[2] > 0.9, 'faces the camera of the battle');
  });
}

// User's requests: the stadiums 35% and then 50% larger, with the beys and the bladers in their real size (D-185, D-252).
test('the arena grew twice and the simulation, the model and the drawing agree on it', () => {
  assert.ok(ESCALA_ARENA >= 1.35 * 1.45 && ESCALA_ARENA <= 1.35 * 1.55);
  assert.ok(Math.abs(ARENA_RADIUS * MM - FORMA_ARENA.raio) < 1e-9);
  const ficha46 = { medidas: { diametro_mm: 46 } };
  const bey = createMatch({ beys: [ficha46, ficha46] }).beys[0];
  assert.ok(Math.abs(bey.r * MM - 0.023 * TAMANHO_BEY) < 1e-9, 'the screen and the simulation agree on the size of the bey');
});

test('the scenarios are places the game already has', () => {
  const lugares = Object.keys(ARENAS_3D).filter((s) => s !== 'prototipo');
  assert.equal(lugares.length, 13);
  for (const s of lugares) assert.ok((Array.isArray(CENARIOS) ? CENARIOS.map((c) => c.slug ?? c.id) : Object.keys(CENARIOS)).includes(s), s);
});

test('the rock the bey stands on is the one of the model (D-263)', async () => {
  const { alturaDaRocha } = await import('../src/content/arenas-3d.js');
  const { regras: { rocha } } = CENARIOS.find((c) => c.slug === 'estadio-ayers-rock');
  const raio = rocha.r * FORMA_ARENA.raio;
  assert.equal(alturaDaRocha(raio, rocha), 0);
  assert.equal(alturaDaRocha(0, rocha), rocha.alto * MM);
  assert.equal(alturaDaRocha(0.1, null), 0);
  const doc = await io.read(fileURLToPath(new URL('public/3d/arenas/estadio-ayers-rock.glb', raiz)));
  const no = doc.getRoot().listNodes().find((n) => n.getName() === 'amb_rocha');
  const arena = doc.getRoot().listNodes().find((n) => n.getName() === 'arena').getWorldTranslation()[1];
  const m = no.getWorldMatrix();
  const p = no.getMesh().listPrimitives()[0].getAttribute('POSITION');
  let topo = -Infinity;
  for (let i = 0; i < p.getCount(); i++) { const [x, y, z] = p.getElement(i, []); topo = Math.max(topo, m[1] * x + m[5] * y + m[9] * z + m[13]); }
  const jogo = Math.max(...Array.from({ length: 50 }, (_, i) => alturaDoPiso((i / 50) * raio) + alturaDaRocha((i / 50) * raio, rocha))); // the curve of the dish goes on under it
  assert.ok(Math.abs(topo - arena - jogo) < 0.008, `${topo - arena} × ${jogo}`);
});
