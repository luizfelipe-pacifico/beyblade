import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipeDaEtapa, faseDaCaminhada, viradaDoLado, slugsComModelo, modelo3d, CLIPES, faixaVisivel } from '../src/content/personagens-3d.js';
import { WALK_IN, walkInPose } from '../src/game/walk-in.js';

test('selection idles while choosing and takes the anime launch pose when locked', () => {
  assert.equal(clipeDaEtapa('character'), 'parado');
  assert.equal(clipeDaEtapa('bey'), 'parado');
  assert.equal(clipeDaEtapa('ready'), 'pronto');
  assert.equal(clipeDaEtapa('qualquer'), 'parado');
  for (const nome of ['parado', 'andando', 'pronto', 'comemorando']) assert.ok(CLIPES[nome]);
});

test('walk phase follows the distance walked, so the feet do not slide while braking', () => {
  // Same distance → same phase, whatever the clock says.
  const a = faseDaCaminhada({ fase: 'andando', avanco: 0.5 }, WALK_IN.passadas);
  const b = faseDaCaminhada({ fase: 'andando', avanco: 0.5 }, WALK_IN.passadas);
  assert.deepEqual(a, b);
  // Near the end the walker brakes: fewer phase per tick than at the start.
  const passo = (t) => {
    const f0 = faseDaCaminhada(walkInPose(t), WALK_IN.passadas);
    const f1 = faseDaCaminhada(walkInPose(t + 1), WALK_IN.passadas);
    return (f1.fase - f0.fase + 1) % 1;
  };
  assert.ok(passo(10) > passo(WALK_IN.andar - 5) * 2);
  // Two steps per cycle: the whole path is passadas / 2 cycles.
  const fim = faseDaCaminhada({ fase: 'andando', avanco: 1 }, 9);
  assert.equal(fim.fase, 0.5);
});

test('stops walking and takes the launch pose once at the bowl', () => {
  const r = faseDaCaminhada(walkInPose(WALK_IN.andar + 3), WALK_IN.passadas);
  assert.deepEqual(r, { clipe: 'pronto', fase: null });
});

test('each side turns toward the centre', () => {
  assert.ok(viradaDoLado(0, 'selecao') > 0 && viradaDoLado(1, 'selecao') < 0);
  assert.equal(viradaDoLado(0, 'entrada'), Math.PI / 2);
  assert.equal(viradaDoLado(1, 'entrada'), -Math.PI / 2);
});

test('index only lists valid slugs', () => {
  const s = slugsComModelo({ personagens: ['tyson-granger', '../x', 'Kai', 3] });
  assert.deepEqual([...s], ['tyson-granger']);
  assert.equal(slugsComModelo(null).size, 0);
  assert.equal(modelo3d('tyson-granger'), '/3d/personagens/tyson-granger.glb');
});

test('3d characters stay slim kids in loose clothes, not muscular bodies in painted clothes', async () => {
  // Tyson v1 and v2 were rejected: an athletic MPFB body and clothes that followed every muscle.
  const { readFile } = await import('node:fs/promises');
  const cfg = JSON.parse(await readFile(new URL('../scripts/blender/personagens-3d.json', import.meta.url)));
  for (const [slug, p] of Object.entries(cfg)) {
    assert.ok(p.corpo.muscle <= 0.2, `${slug}: muscle`);
    assert.ok(p.corpo.proportions <= 0.6, `${slug}: proportions (1.0 is the athletic ideal)`);
    assert.ok(p.estilo.cabeca >= 1.2, `${slug}: anime head`);
    // "The torso is too wide": a high school runner, not a grown man.
    assert.ok(p.estilo.tronco_largura <= 0.8 && p.estilo.ombro <= 0.85, `${slug}: narrow torso and shoulders`);
    for (const peca of ['jaqueta', 'camiseta', 'calca']) assert.ok((p.roupa.folga?.[peca] ?? 0) >= 0.5, `${slug}: loose ${peca}`);
  }
});

test('the camera frames the whole character, from the shoes to the tip of the hair', async () => {
  // Regression: Tyson grew to 1.55 m plus cap and spikes, and the canvas cut off the top of his head.
  const { readFile } = await import('node:fs/promises');
  const { NodeIO } = await import('@gltf-transform/core');
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
  const { MeshoptDecoder } = await import('meshoptimizer');
  const { Matrix4, Vector3 } = await import('three');
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const publico = new URL('../public', import.meta.url).pathname;
  const { base, topo } = faixaVisivel();
  for (const slug of slugsComModelo(JSON.parse(await readFile(`${publico}/3d/personagens/index.json`)))) {
    const raiz = (await io.read(publico + modelo3d(slug))).getRoot();
    const no = raiz.listNodes().find((n) => n.getSkin());
    const ossos = no.getSkin().listJoints().map((osso, i) => (
      new Matrix4().fromArray(osso.getWorldMatrix())
        .multiply(new Matrix4().fromArray(no.getSkin().getInverseBindMatrices().getElement(i, [])))
    ));
    let min = Infinity;
    let max = -Infinity;
    for (const prim of no.getMesh().listPrimitives()) {
      const [pos, jun, pes] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map((n) => prim.getAttribute(n));
      for (let i = 0; i < pos.getCount(); i++) {
        const p = new Vector3(...pos.getElement(i, []));
        const j = jun.getElement(i, []);
        const y = pes.getElement(i, []).reduce((s, w, k) => (w ? s + w * p.clone().applyMatrix4(ossos[j[k]]).y : s), 0);
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
    }
    assert.ok(max > 1.4 && max < topo - 0.02, `${slug}: hair tip at ${max.toFixed(2)} m, frame top at ${topo.toFixed(2)} m`);
    assert.ok(min > base, `${slug}: feet at ${min.toFixed(2)} m, frame bottom at ${base.toFixed(2)} m`);
  }
});

test('the walk really moves the legs when the phase comes from the distance walked', async () => {
  // Regression: the phase pauses the clock, so the cross-fade from idle never ended and Tyson slid in standing still.
  const { AnimationClip, AnimationMixer, NumberKeyframeTrack, Object3D } = await import('three');
  const { Personagem3D } = await import('../src/render/personagem-3d.js');
  const perna = new Object3D();
  const clip = (nome, valores) => new AnimationClip(nome, 1, [new NumberKeyframeTrack('.position[x]', [0, 0.5, 1], valores)]);
  const p = Object.create(Personagem3D.prototype);
  p.canvas = { clientWidth: 10, clientHeight: 10, width: 10 };
  p.renderer = { getPixelRatio: () => 1, render() {} };
  p.mixer = new AnimationMixer(perna);
  p.acoes = {
    parado: p.mixer.clipAction(clip('parado', [0, 0, 0])),
    andando: p.mixer.clipAction(clip('andando', [0, 10, 0])),
    pronto: p.mixer.clipAction(clip('pronto', [3, 3, 3])),
  };
  p.tocar('parado');
  p.desenhar(0.016);
  p.tocar('andando');
  p.setFase(0.5);
  p.desenhar(0.016);
  assert.ok(Math.abs(perna.position.x - 10) < 0.01, `leg at ${perna.position.x}, expected 10`);
  // And it still blends into the launch pose at the bowl.
  p.tocar('pronto');
  for (let i = 0; i < 30; i++) p.desenhar(0.016);
  assert.ok(Math.abs(perna.position.x - 3) < 0.01, `launch pose at ${perna.position.x}, expected 3`);
});
