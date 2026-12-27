import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAMERA, comandoNaArena, criarCamera, frenteDe, ladoComLugar, moverCamera, passarPalco, sobreABorda, tapaALente } from '../src/game/camera-batalha.js';

const perto = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

// A bey está dentro do quadro? Projeta no plano da câmera, só na horizontal.
function deLado({ de, para }, p) {
  const f = [para.x - de.x, para.z - de.z];
  const m = Math.hypot(...f);
  const [x, z] = [p.x - de.x, p.z - de.z];
  const fundo = (x * f[0] + z * f[1]) / m;
  return { fundo, lado: Math.abs((-x * f[1] + z * f[0]) / m) / Math.max(1e-6, fundo) };
}

test('the stick follows the picture: up always goes away from the camera, and the size never changes', () => {
  assert.deepEqual(comandoNaArena({ x: 0.3, y: -0.8 }, 0), { x: 0.3, y: -0.8 });
  for (const az of [0.4, Math.PI / 2, 2.8, -1.9]) {
    const f = frenteDe(az);
    const cima = comandoNaArena({ x: 0, y: -1 }, az);
    perto(cima.x, f.x); perto(cima.y, f.z);
    const lado = comandoNaArena({ x: 0.6, y: 0.8 }, az);
    perto(Math.hypot(lado.x, lado.y), 1);
  }
  const direita = comandoNaArena({ x: 1, y: 0 }, Math.PI / 2); // looking to +x, right is +z
  perto(direita.x, 0); perto(direita.y, 1);
});

test('against the cpu the camera stays behind the bey of the player, looking at the opponent', () => {
  const c = criarCamera({ perseguir: true });
  const [p1, p2] = [{ x: 0.1, z: 0.4 }, { x: -0.1, z: -0.3 }];
  let q;
  for (let i = 0; i < 240; i++) q = moverCamera(c, p1, p2, 1 / 60);
  assert.ok(Math.hypot(q.de.x - p1.x, q.de.z - p1.z) < Math.hypot(q.de.x - p2.x, q.de.z - p2.z));
  assert.ok(q.de.y > 0.1);
});

test('two players share a camera that never turns', () => {
  const c = criarCamera();
  for (let i = 0; i < 200; i++) moverCamera(c, { x: Math.cos(i / 9), z: Math.sin(i / 9) }, { x: -Math.cos(i / 9), z: 0 }, 1 / 60);
  assert.equal(c.azimute, 0);
});

// Regressão (D-135): as beys saíam pela lateral do quadro quando corriam em volta uma da outra.
test('the two beys stay in the picture while they run around each other', () => {
  const meia = Math.tan((CAMERA.fov * Math.PI) / 360) * (16 / 9);
  for (const perseguir of [true, false]) {
    const c = criarCamera({ perseguir });
    let fora = 0;
    for (let i = 0; i < 900; i++) {
      const a = (i / 60) * 2.2;
      const [p1, p2] = [{ x: 0.6 * Math.cos(a), z: 0.6 * Math.sin(a) }, { x: 0.35 * Math.cos(-a * 0.7), z: 0.35 * Math.sin(-a * 0.7) }];
      const q = moverCamera(c, p1, p2, 1 / 60);
      if (i > 60 && [p1, p2].some((p) => { const v = deLado(q, p); return v.fundo <= 0 || v.lado > meia; })) fora++;
    }
    assert.ok(fora < 25, `perseguir ${perseguir}: ${fora} de 840 quadros com bey fora`);
  }
});

test('when the beys touch, the camera does not spin around them', () => {
  const c = criarCamera({ perseguir: true });
  moverCamera(c, { x: 0, z: 0.3 }, { x: 0, z: -0.3 }, 0, { ja: true });
  const antes = c.azimute;
  for (let i = 0; i < 60; i++) moverCamera(c, { x: 0.04 * Math.cos(i), z: 0.04 * Math.sin(i) }, { x: 0, z: 0 }, 1 / 60);
  assert.equal(c.azimute, antes);
});

// Regressão (D-181): com a fera em campo a câmera ficava longe o tempo todo e as beys viravam pontinhos.
test('with the beast out the camera stays close and only opens for the main special', () => {
  let abre = 0;
  const anda = (s, especial = false) => { for (let i = 0; i < s * 60; i++) abre = passarPalco(abre, especial, 1 / 60); return abre; };
  assert.equal(anda(5), 0, 'fera em campo não afasta');
  assert.ok(anda(1, true) > 0.95, 'o especial abre');
  assert.ok(anda(1.5) < 0.05, 'e volta para o close');
  const longe = (fera) => { const c = criarCamera({ perseguir: true }); let q; for (let i = 0; i < 300; i++) q = moverCamera(c, { x: -0.1, z: 0 }, { x: 0.1, z: 0 }, 1 / 60, { fera }); return Math.hypot(q.de.x - q.para.x, q.de.y, q.de.z); };
  assert.ok(longe(0) < 0.55 && longe(1) > 1.2);
});

// Regressão (O-92, O-80): o blader de costas tapava a arena na chegada da fera, e o do fundo cobria a cabeça dela no duelo.
test('a blader between the lens and the action, or right behind the beasts, goes out of the shot', () => {
  const [lente, alvo] = [{ x: 0, z: 4 }, { x: 0, z: 0 }];
  assert.ok(tapaALente({ x: 0.2, z: 2 }, lente, alvo), 'no meio do caminho');
  assert.ok(!tapaALente({ x: 1.6, z: 0 }, lente, alvo), 'ao lado, fica');
  assert.ok(!tapaALente({ x: 0.1, z: -2 }, lente, alvo), 'no fundo, fica');
  assert.ok(tapaALente({ x: 0.1, z: -2 }, lente, alvo, { feras: true }), 'atrás das feras, sai');
  assert.ok(!tapaALente({ x: 1.6, z: -2 }, lente, alvo, { feras: true }));
  assert.ok(!tapaALente({ x: 0, z: 6 }, lente, alvo), 'atrás da câmera não importa');
  // Regressão (O-114): no duelo, o braço de um blader a 0,8 m do eixo ainda tapava a fera.
  assert.ok(tapaALente({ x: 0.8, z: 2 }, lente, alvo, { largo: 0.95 }) && tapaALente({ x: 1.4, z: -2 }, lente, alvo, { feras: true, largo: 0.95 }) && !tapaALente({ x: 0.8, z: 2 }, lente, alvo));
});

// Regressão (O-114, O-117): fora do prato e baixa, a câmera filmava só a borda alta do bb-shop.
test('outside the dish the lens goes over the rim, and inside it stays free to go low', () => {
  assert.equal(sobreABorda(0.7), 0);
  assert.ok(sobreABorda(1.05) > 0.7 && sobreABorda(2) > 0.7);
  for (let r = 0.7; r < 1.2; r += 0.02) assert.ok(sobreABorda(r + 0.02) - sobreABorda(r) < 0.08, 'sobe sem salto');
});

// Regressão (O-118): nas torres da China o duelo inteiro foi filmado de dentro de uma pedra.
test('the duel turns to a side with room before it begins, and stays where it is when there is room', () => {
  const perto = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const pedras = [0.4, 2.2, 4.1]; // rumos com pedra a 1,2 m, com 0,5 rad para cada lado
  const livre = (a) => (pedras.some((p) => perto(a, p) < 0.5) ? 1.2 : 3);
  for (let i = 0; i < 48; i++) {
    const az = (i / 48) * Math.PI * 2;
    const lado = ladoComLugar(az, livre, 2.35);
    for (const d of [-0.26, 0, 0.26]) assert.ok(livre(lado + d) >= 2.35, `rumo ${i} ficou na pedra`);
    if ([-0.26, -0.13, 0, 0.13, 0.26].every((d) => livre(az + d) >= 2.35)) assert.equal(lado, az);
  }
  assert.ok(Number.isFinite(ladoComLugar(1, () => 1, 2.35)), 'sem lado livre, ainda escolhe um');
});
