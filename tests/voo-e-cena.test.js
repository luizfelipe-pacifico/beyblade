import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { CENAS_DAS_FERAS, ROTEIRO } from '../src/content/especiais.js';
import { JEITO, PEDRA, percurso, POUSO } from '../src/content/percurso-da-fera.js';
import { JANELA, lenteDaJanela, passarJanela, raioDoAro, tamanhoDaBey } from '../src/render/beys-por-cima.js';
import { gesto } from '../src/render/gesto-da-fera.js';
import { matrizes, ossosDa } from '../src/render/ossos-da-fera.js';
import { DEITADAS, deitarNoAr, quantoDeita, VOO } from '../src/render/voo-do-dragao.js';

// Onde está cada ponta de osso com o corpo na pose.
const posar = (fera, t, k = 1) => {
  const ossos = ossosDa(fera);
  const m = matrizes(ossos, deitarNoAr(ossos, gesto(fera, { t }), k, { t }));
  return Object.fromEntries(ossos.map((o, i) => [o.n, new Vector3(...o.b).applyMatrix4(new Matrix4().fromArray(m, i * 16))]));
};

// Regressão (pedido do usuário): "a dragão parece que anda ao invés de ficar parecendo deitado e voando".
test('the dragons fly lying: longer than tall, with the head in front and the tail behind', () => {
  for (const fera of DEITADAS) for (const t of [0, 0.9, 2.1, 5.3]) {
    const p = posar(fera, t);
    const pontas = Object.values(p);
    const mede = (e) => Math.max(...pontas.map((v) => v[e])) - Math.min(...pontas.map((v) => v[e]));
    const cauda = p[Object.keys(p).filter((n) => /^cauda/.test(n)).at(-1)];
    assert.ok(mede('z') > 1.5 * mede('y'), `${fera}: ${mede('z').toFixed(2)} × ${mede('y').toFixed(2)}`);
    assert.ok(p.cabeca.z > 0.4 && cauda.z < -1.2, `${fera}: cabeça ${p.cabeca.z.toFixed(2)}, cauda ${cauda.z.toFixed(2)}`);
  }
});

// Regressão (pedido do usuário): a coluna e a cauda pareciam travadas.
test('the wave runs along the spine and the tail, and the tip answers late', () => {
  for (const fera of DEITADAS) {
    const n = Array.from({ length: 60 }, (_, i) => posar(fera, (i / 60) * VOO.periodo));
    const vai = (osso) => { const x = n.map((p) => p[osso].x); return { largo: Math.max(...x) - Math.min(...x), pico: x.indexOf(Math.max(...x)) }; };
    const caudas = Object.keys(n[0]).filter((o) => /^cauda/.test(o));
    assert.ok(vai(caudas.at(-1)).largo > 0.5, `${fera}: ponta ${vai(caudas.at(-1)).largo.toFixed(2)}`);
    assert.ok(vai(caudas.at(-1)).largo > 1.6 * vai(caudas[1]).largo, 'cresce para a ponta');
    assert.notEqual(vai(caudas.at(-1)).pico, vai(caudas[1]).pico);
  }
  assert.equal(quantoDeita('driger'), 0);
  assert.ok(quantoDeita('dragoon', { golpe: 'soco', k: 0.4 }) < 0.7, 'levanta o corpo para bater');
});

test('each beast arrives its own way and is in place before the roar', () => {
  assert.deepEqual(Object.keys(JEITO).sort(), Object.keys(CENAS_DAS_FERAS).sort());
  for (const fera of Object.keys(JEITO)) {
    const fim = percurso(fera, ROTEIRO.folego);
    assert.ok(Math.abs(fim.z) < 0.05 && Math.abs(fim.x) < 0.05 && fim.passo < 0.05, `${fera} ${JSON.stringify(fim)}`);
    let antes = percurso(fera, 0);
    assert.ok(antes.z < -4, fera);
    for (let t = 1 / 30; t < ROTEIRO.fim; t += 1 / 30) { const p = percurso(fera, t); assert.ok(p.z >= antes.z - 1e-6 && Math.hypot(p.x - antes.x, p.y - antes.y, p.z - antes.z) < 0.75, `${fera} salta em ${t.toFixed(2)}`); antes = p; }
  }
  assert.ok(Math.abs(percurso('driger', 4.2).y - PEDRA.alto) < 0.01, 'o tigre ruge em cima da pedra');
  assert.ok(percurso('draciel', 0).y < -1.5, 'a tartaruga começa debaixo da água');
});

// Regressão (pedido do usuário): "não consegue ver as beyblade direito" com as feras em campo.
test('from far the bey is larger, its ring never gets too small and the window opens', () => {
  assert.equal(tamanhoDaBey(1), 1);
  assert.ok(tamanhoDaBey(3) > 1.35);
  assert.ok(raioDoAro(0.025, 2) > 0.06);
  let j = 0;
  for (let i = 0; i < 30; i++) j = passarJanela(j, 3, 1 / 60);
  assert.equal(j, 1);
  assert.equal(passarJanela(1, JANELA.longe - 0.1, 1 / 60), 1, 'não pisca no limite');
  const { de, para } = lenteDaJanela({ x: -0.5, z: 0.1 }, { x: 0.4, z: -0.2 }, 0, 1.6);
  const longe = Math.hypot(de.x - para.x, de.y, de.z - para.z);
  assert.ok(0.45 / (longe * Math.tan((JANELA.fov * Math.PI) / 360) * 1.6) < 0.85, 'as duas cabem na janela');
});

// Pedido do usuário (D-258): "a Dragoon pousa no chão tremendo tudo, com poeira"; "a cauda da Dranzer com as penas soltas, aleatórias".
test('the dragons fall from high on their feet, take the fall with the legs and then stand', () => {
  for (const fera of ['dragoon', 'gaia-dragoon']) {
    const [alto, bate, fim] = [percurso(fera, POUSO.cai), percurso(fera, POUSO.bate + 0.1), percurso(fera, ROTEIRO.folego)];
    assert.ok(alto.y > 3.5 && alto.agacha === 0, fera);
    assert.ok(bate.y < 0.01 && bate.agacha > 0.8 && bate.deita < 0.05, `${fera} ${JSON.stringify(bate)}`);
    assert.ok(fim.y === 0 && fim.agacha < 0.05, 'em pé antes do rugido');
  }
  const pose = (agacha) => gesto('dragoon', { t: 1, agacha });
  assert.ok(pose(1).coxaE[0] < pose(0).coxaE[0] - 0.5 && pose(1).canelaE[0] > pose(0).canelaE[0] + 0.5, 'os joelhos dobram');
});

test('the feathers of the tail never repeat the same swing', () => {
  const ponta = (fera, t) => gesto(fera, { t }).cauda5[1];
  const volta = (2 * Math.PI) / 1.7; // one whole swing of the slow wave
  const difere = (fera) => { let d = 0; for (let t = 0; t < 12; t += 0.1) d = Math.max(d, Math.abs(ponta(fera, t) - ponta(fera, t + volta))); return d; };
  assert.ok(difere('dranzer') > 0.1, String(difere('dranzer')));
});
