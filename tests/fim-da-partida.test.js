import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { Batalha3D } from '../src/render/batalha-3d.js';

// The last hit (D-219) and the camera of the victory (D-165) shared one object, and every match ended on an empty sky.
test('the camera of the victory keeps finite numbers after the last hit', () => {
  const blader = () => ({ altura: 1.2, caminho: [[0.5, 0, 0.2]], modelo: { position: new Vector3(0.5, 0, 0.2), visible: true }, tocar() {}, clarear() {} });
  const cena = Object.assign(Object.create(Batalha3D.prototype), { bladers: [blader(), blader()], camera: new PerspectiveCamera(), movimentoReduzido: false, dtReal: 0.1, w: 1280, h: 720 });
  cena.acabou(1, true);
  for (let i = 0; i < 80; i++) {
    if (i === 50) cena.abrirPainel();
    assert.ok(cena.filmarFim({ phase: 'matchOver', winner: 1 }));
    const { camera } = cena;
    assert.ok([...camera.projectionMatrix.elements, ...camera.matrixWorld.elements].every(Number.isFinite), `frame ${i}`);
  }
  assert.equal(cena.vitoria.painel, 1, 'the blader makes room for the panel');
});
