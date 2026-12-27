import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, PerspectiveCamera } from 'three';
import { CenarioQueCai, ilhas, QUEDA, tombo } from '../src/render/cenario-que-cai.js';

// Duas caixas numa malha só, como o cenário vem do Blender (D-233).
function cena() {
  const [a, b] = [new BoxGeometry(0.8, 2, 0.8).translate(3, 1, 0), new BoxGeometry(0.8, 1, 0.8).translate(-3, 0.5, 0)];
  const n = a.getAttribute('position').count;
  for (const k of ['position', 'normal']) { const x = a.getAttribute(k); x.array = Float32Array.from([...x.array, ...b.getAttribute(k).array]); x.count = n * 2; }
  a.setIndex([...a.index.array, ...[...b.index.array].map((i) => i + n)]);
  const g = new Group();
  const m = new Mesh(a);
  m.name = 'amb_rocha';
  g.add(m, Object.assign(new Mesh(new BoxGeometry(1, 1, 1).translate(0, 0.5, 3)), { name: 'amb_parede' }));
  const camera = new PerspectiveCamera(50, 1.8, 0.1, 50);
  camera.position.set(-2, 1, 0); camera.lookAt(3, 1, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  return { q: new CenarioQueCai(g), m, n, camera };
}
const caixa = (m, de, ate) => { const p = m.geometry.getAttribute('position'); let [x, y] = [-9, -9]; for (let i = de; i < ate; i++) { x = Math.max(x, Math.abs(p.getX(i))); y = Math.max(y, p.getY(i)); } return [x, y]; };

test('the pieces are found inside one mesh, and a wall is never one of them', () => {
  const { q } = cena();
  assert.deepEqual(q.pecas.map((p) => Math.round(p.centro.x)).sort(), [-3, 3]);
  assert.equal(ilhas(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 5, 5, 6, 5, 5, 5, 6, 5]), null).length, 2);
});

test('only the piece in the picture falls, away from the dish, and it stays on the ground', () => {
  const { q, m, n, camera } = cena();
  assert.ok(q.derrubar(camera).centro.x > 0);
  assert.equal(q.derrubar(camera), null, 'a outra está atrás da câmera');
  let bateu = 0;
  for (let t = 0; t < 3; t += 1 / 60) bateu += q.mover(1 / 60).length;
  assert.equal(bateu, 1);
  const [, y] = caixa(m, 0, n);
  const pos = m.geometry.getAttribute('position');
  let [perto, lado] = [9, 0];
  for (let i = 0; i < n; i++) { perto = Math.min(perto, Math.hypot(pos.getX(i), pos.getZ(i))); lado = Math.max(lado, Math.abs(pos.getZ(i))); }
  assert.ok(perto > 2.4, `chegou perto do prato: ${perto}`);
  assert.ok(lado > 1.8, `caiu de lado: ${lado}`);
  assert.ok(y < 1.2, `ficou de pé: ${y}`);
  assert.deepEqual(caixa(m, n, n * 2).map((v) => +v.toFixed(2)), [3.4, 1], 'a vizinha não se mexe');
});

test('it never falls on a blader: it takes the other side, or another piece', () => {
  for (const s of [1, -1]) {
    const { q, camera } = cena();
    const blader = { x: 3.4, z: 1.4 * s };
    assert.ok(q.derrubar(camera, [blader]).dir.z * s < 0);
  }
  const { q, camera } = cena();
  assert.equal(q.derrubar(camera, [{ x: 3.4, z: 1.4 }, { x: 3.4, z: -1.4 }]), null);
});

test('with a shot of its own, the tall one is chosen even out of the picture, but never one hidden by another thing', () => {
  const { q, camera } = cena();
  camera.position.set(0, 1, 3); camera.lookAt(0, 1, 9); camera.updateMatrixWorld();
  const tomada = (p) => p.centro.clone().multiplyScalar(-0.6).setY(1.2);
  assert.ok(q.derrubar(camera, [], tomada).centro.x > 0, 'a de 2 m, fora da imagem do jogo');
  const lado = (z) => { const c = cena(); return c.q.derrubar(camera, [{ x: 0.6, z }], tomada); };
  assert.ok(lado(0.65).dir.z < 0 && lado(-0.65).dir.z > 0, 'cai para o lado que o blader não tapa');
  const outra = cena();
  const muro = new Mesh(new BoxGeometry(0.1, 5, 5).translate(1.9, 1, 0));
  outra.q.arena.add(muro); muro.updateMatrixWorld();
  assert.ok(outra.q.derrubar(camera, [], tomada).centro.x < 0, 'a alta está atrás do muro');
  const meia = cena();
  const tapa = new Mesh(new BoxGeometry(0.1, 5, 1.4).translate(1.9, 1, 0.95));
  meia.q.arena.add(tapa); tapa.updateMatrixWorld();
  const caiu = meia.q.derrubar(camera, [], tomada);
  assert.ok(caiu.centro.x > 0 && caiu.dir.z < 0, 'cai para o lado sem muro');
});

test('the fall starts slow, speeds up and settles', () => {
  const { treme, cai, vai } = QUEDA;
  assert.ok(Math.abs(tombo(treme * 0.5)) < 0.05);
  assert.ok(tombo(treme + cai * 0.5) < vai * 0.3 && Math.abs(tombo(treme + cai + 1) - vai) < 1e-6);
});
