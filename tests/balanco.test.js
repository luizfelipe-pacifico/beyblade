import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bone, Group, Vector3 } from 'three';
import { Balanco, BALANCO } from '../src/render/balanco.js';

const GRAU = 180 / Math.PI;
const BAIXO = new Vector3(0, -1, 0);

// One loose bone hanging from the body, 20 cm long.
function montar(solto) {
  const modelo = new Group();
  const osso = new Bone();
  osso.position.set(0, 1.4, 0.1);
  osso.userData = { solto, ponta: [0, -0.2, 0] };
  modelo.add(osso);
  modelo.updateMatrixWorld(true);
  const direcao = () => {
    modelo.updateMatrixWorld(true);
    return osso.localToWorld(new Vector3(0, -0.2, 0)).sub(osso.getWorldPosition(new Vector3())).normalize();
  };
  return { modelo, osso, balanco: new Balanco(modelo), direcao, saiu: () => direcao().angleTo(BAIXO) * GRAU };
}
const rodar = (m, segundos, { vento = 0, passo } = {}) => {
  let maior = 0;
  for (let i = 0; i < Math.round(segundos * 60); i++) {
    passo?.(i);
    m.balanco.mover(1 / 60, vento);
    maior = Math.max(maior, m.saiu());
  }
  return maior;
};

test('with no wind and no movement everything stays at rest', () => {
  for (const tipo of Object.keys(BALANCO)) assert.ok(rodar(montar(tipo), 1) < 0.01, tipo);
});

test('when the body moves the tip lags behind and then comes back', () => {
  for (const tipo of Object.keys(BALANCO)) {
    const m = montar(tipo);
    rodar(m, 0.2);
    rodar(m, 0.1, { passo: () => { m.modelo.position.x += 0.02; } });
    assert.ok(m.direcao().x < -0.02, `${tipo}: a ponta fica para trás (${m.direcao().x})`);
    rodar(m, 4);
    assert.ok(m.saiu() < 0.5, `${tipo}: volta (${m.saiu()} graus)`);
  }
});

test('never leaves the rest further than its limit', () => {
  for (const [tipo, { limite }] of Object.entries(BALANCO)) {
    const m = montar(tipo);
    const maior = rodar(m, 3, { vento: 60, passo: (i) => { m.modelo.position.x = 0.4 * Math.sin(i * 0.5); m.modelo.position.z = 0.3 * Math.cos(i * 0.8); } });
    assert.ok(maior <= limite + 0.1, `${tipo}: ${maior} de ${limite} graus`);
    assert.ok(maior > limite * 0.5, `${tipo}: o teste precisa forçar o limite (${maior})`);
  }
});

test('the wind pushes to its own side', () => {
  for (const tipo of Object.keys(BALANCO)) {
    const m = montar(tipo);
    rodar(m, 2, { vento: 8 });
    assert.ok(m.direcao().x > 0.005, `${tipo}: ${m.direcao().x}`);
  }
});

test('an open flap hardly goes into the body', () => {
  const m = montar('aba');
  rodar(m, 0.1);
  let dentro = 0;
  // The body goes forward: the flap is pushed back, against the chest.
  rodar(m, 0.5, { passo: () => { m.modelo.position.z += 0.03; dentro = Math.min(dentro, m.direcao().z); } });
  const graus = Math.asin(-dentro) * GRAU;
  assert.ok(graus <= BALANCO.aba.dentro + 0.5, `entra ${graus} graus`);
});

test('stopping puts the tips back at rest at once', () => {
  const m = montar('rabo');
  rodar(m, 0.2, { passo: () => { m.modelo.position.x += 0.03; } });
  assert.ok(m.saiu() > 3);
  m.balanco.parar();
  m.balanco.mover(1 / 60);
  assert.ok(m.saiu() < 0.01, `${m.saiu()} graus`);
});

test('a scarf is light cloth: the wind lifts both tails and they flutter out of step, unlike a jacket front', async () => {
  // Regression: the scarf moved like the clothes, just hanging.
  const { Group, Bone, Vector3 } = await import('three');
  const { Balanco } = await import('../src/render/balanco.js');
  const montar = (tipo, elos) => {
    const modelo = new Group();
    const pontas = ['l', 'r'].map((l) => {
      let pai = modelo;
      for (let i = 0; i < elos; i++) {
        const osso = new Bone();
        osso.name = `solto_${tipo}_${l}_${i}`;
        osso.position.set(i ? 0 : (l === 'l' ? 0.05 : -0.05), i ? -0.12 : 1.4, i ? 0 : -0.1);
        osso.userData = { solto: tipo, ponta: [0, -0.12, 0] };
        pai.add(osso);
        pai = osso;
      }
      return pai;
    });
    modelo.updateMatrixWorld(true);
    const balanco = new Balanco(modelo);
    const alturas = [[], []];
    for (let q = 0; q < 240; q++) {
      balanco.mover(1 / 60, 9);
      if (q > 90) pontas.forEach((o, i) => alturas[i].push(o.localToWorld(new Vector3(0, -0.12, 0)).y));
    }
    return alturas;
  };
  const media = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const [l, r] = montar('cachecol', 4);
  const repouso = 1.4 - 4 * 0.12;
  for (const v of [l, r]) {
    assert.ok(media(v) > repouso + 0.2, `tail lifted only ${(media(v) - repouso).toFixed(2)} m`);
    assert.ok(Math.max(...v) - Math.min(...v) > 0.05, 'the tail does not flutter');
  }
  assert.ok(Math.max(...l.map((y, i) => Math.abs(y - r[i]))) > 0.03, 'both tails move as one');
  const [aba] = montar('aba', 1);
  assert.ok(media(aba) < 1.4 - 0.12 * 0.8, 'the jacket front flies like a scarf');
});
