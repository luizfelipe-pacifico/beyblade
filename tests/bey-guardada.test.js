import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Mesh, MeshBasicMaterial, Object3D } from 'three';
import { guardarBey, semBolsa } from '../src/render/bey-guardada.js';

function boneco(material) {
  const modelo = new Group();
  const [bey, tampa] = ['bey', 'estojo_tampa'].map((name) => Object.assign(new Object3D(), { name }));
  const malha = new Mesh(undefined, new MeshBasicMaterial());
  malha.material.name = material;
  modelo.add(bey, tampa, malha);
  return { modelo, bey };
}

test('without a pouch the bey does not float on the arm, and shows again in the hand', () => {
  const { modelo, bey } = boneco('pele');
  assert.equal(semBolsa(modelo), true);
  guardarBey(modelo);
  assert.ok(bey.scale.x < 0.01);
  bey.position.x = 0.3;
  guardarBey(modelo);
  assert.equal(bey.scale.x, 1);
});

test('a drawn pouch keeps the bey as the clips have it', () => {
  assert.equal(semBolsa(boneco('estojo').modelo), false);
});
