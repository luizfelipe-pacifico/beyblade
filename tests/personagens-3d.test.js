import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipeDaEtapa, faseDaCaminhada, viradaDoLado, slugsComModelo, modelo3d, CLIPES, faixaVisivel, LUZ, luzes } from '../src/content/personagens-3d.js';
import { WALK_IN, walkInPose } from '../src/game/walk-in.js';

test('selection idles while choosing and takes the anime launch pose when locked', () => {
  assert.equal(clipeDaEtapa('character'), 'parado');
  assert.equal(clipeDaEtapa('bey'), 'parado');
  assert.equal(clipeDaEtapa('ready'), 'preparo');
  assert.equal(clipeDaEtapa('qualquer'), 'parado');
  for (const nome of ['parado', 'andando', 'preparo', 'pronto', 'comemorando']) assert.ok(CLIPES[nome]);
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
  assert.deepEqual(r, { clipe: 'preparo', fase: null });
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
  // The first pilot was rejected twice: an athletic MPFB body and clothes that followed every muscle.
  const { readFile } = await import('node:fs/promises');
  const cfg = JSON.parse(await readFile(new URL('../scripts/blender/personagens-3d.json', import.meta.url)));
  for (const [slug, p] of Object.entries(cfg)) {
    assert.ok(p.corpo.muscle <= 0.2, `${slug}: muscle`);
    assert.ok(p.corpo.proportions <= 0.6, `${slug}: proportions (1.0 is the athletic ideal)`);
assert.ok(p.cranio.cabecas >= 5 && p.cranio.cabecas <= 6.2, `${slug}: anime head`);
    // "The torso is too wide": a high school runner, not a grown man.
    assert.ok(p.estilo.tronco_largura <= 0.8 && p.estilo.ombro <= 0.85, `${slug}: narrow torso and shoulders`);
    for (const peca of ['jaqueta', 'calca']) assert.ok((p.roupa.folga?.[peca] ?? 0) >= 0.5, `${slug}: loose ${peca}`);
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

test('skull presets stay inside the documented ranges and every character uses one (D-064)', async () => {
  const { readFile } = await import('node:fs/promises');
  const ler = async (f) => JSON.parse(await readFile(new URL(`../scripts/blender/${f}`, import.meta.url)));
  const [prop, cfg] = [await ler('proporcoes.json'), await ler('personagens-3d.json')];
  for (const tabela of ['indice_cefalico', 'indice_facial']) {
    for (const [nome, { faixa, valor }] of Object.entries(prop[tabela])) assert.ok(valor >= faixa[0] && valor <= faixa[1], nome);
  }
  // The measured average boy falls in the type used as the default.
  const indice = (prop.cm.largura_cranio / prop.cm.comprimento_cranio) * 100;
  const [min, max] = prop.indice_cefalico.mesocefalo.faixa;
  assert.ok(indice >= min && indice <= max);
  for (const [slug, { cranio }] of Object.entries(cfg)) {
    assert.ok(prop.indice_cefalico[cranio.cefalico] && prop.indice_facial[cranio.facial], slug);
    // Regression: "the character has no neck".
    assert.ok(cranio.pescoco >= 0.12, `${slug}: neck`);
  }
});

test('three point light: key 30 to 45 degrees aside and above, fill up to half of it (D-063)', () => {
  assert.ok(Math.abs(LUZ.lado) >= 30 && Math.abs(LUZ.lado) <= 45);
  assert.ok(LUZ.altura >= 30 && LUZ.altura <= 45);
  const { principal, preenchimento, posicao } = luzes();
  assert.ok(preenchimento <= principal / 2);
  assert.ok(Math.abs(principal + preenchimento - Math.PI) < 1e-9); // colors neither burn nor fade
  assert.ok(posicao[0] < 0 && posicao[1] > 0 && posicao[2] > 0); // from the top left, in front
});

test('the celebration pulls the arm back before the punch (anticipation, D-063)', async () => {
  const { readFile } = await import('node:fs/promises');
  const { NodeIO } = await import('@gltf-transform/core');
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
  const { MeshoptDecoder } = await import('meshoptimizer');
  const { Quaternion } = await import('three');
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const publico = new URL('../public', import.meta.url).pathname;
  for (const slug of slugsComModelo(JSON.parse(await readFile(`${publico}/3d/personagens/index.json`)))) {
    const clipe = (await io.read(publico + modelo3d(slug))).getRoot().listAnimations().find((a) => a.getName() === 'comemorando');
    const canal = clipe.listChannels().find((c) => c.getTargetNode().getName() === 'upperarm_r' && c.getTargetPath() === 'rotation');
    const saida = canal.getSampler().getOutput();
    const q = (i) => new Quaternion(...saida.getElement(i, []));
    const inicio = q(0).invert();
    const giro = (i) => { const d = inicio.clone().multiply(q(i)); return d.w < 0 ? [-d.x, -d.y, -d.z] : [d.x, d.y, d.z]; };
    const fim = giro(saida.getCount() - 1);
    const lados = Array.from({ length: saida.getCount() }, (_, i) => giro(i).reduce((s, v, k) => s + v * fim[k], 0));
    assert.ok(Math.min(...lados) < -0.05, `${slug}: no anticipation`);
  }
});

test('the bey starts in the other hand and gets docked under the launcher before the count (D-065)', async () => {
  const { readFile } = await import('node:fs/promises');
  const { NodeIO } = await import('@gltf-transform/core');
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
  const { MeshoptDecoder } = await import('meshoptimizer');
  const { Vector3 } = await import('three');
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const publico = new URL('../public', import.meta.url).pathname;
  for (const slug of slugsComModelo(JSON.parse(await readFile(`${publico}/3d/personagens/index.json`)))) {
    const raiz = (await io.read(publico + modelo3d(slug))).getRoot();
    const no = (nome) => raiz.listNodes().find((n) => n.getName() === nome);
    const posar = (nome, segundos) => {
      const clipe = raiz.listAnimations().find((a) => a.getName() === nome);
      for (const c of clipe.listChannels()) {
        const [t, v] = [c.getSampler().getInput(), c.getSampler().getOutput()];
        let i = 0;
        while (i < t.getCount() - 1 && t.getScalar(i) < segundos - 1e-3) i++;
        const alvo = { rotation: 'setRotation', translation: 'setTranslation', scale: 'setScale' }[c.getTargetPath()];
        c.getTargetNode()[alvo](v.getElement(i, []));
      }
      return clipe.listChannels().reduce((m, c) => Math.max(m, c.getSampler().getInput().getScalar(c.getSampler().getInput().getCount() - 1)), 0);
    };
    const dist = (a, b) => new Vector3(...no(a).getWorldTranslation()).distanceTo(new Vector3(...no(b).getWorldTranslation()));
    for (const clipe of ['parado', 'andando']) {
      posar(clipe, 0);
      assert.ok(dist('bey', 'hand_l') < 0.13 && dist('bey', 'hand_r') > 0.25, `${slug}: bey out of the left hand in ${clipe}`);
    }
    posar('preparo', 1.5);
    const presa = dist('bey', 'hand_r');
    const duracao = posar('preparo', 99);
    assert.ok(Math.abs(dist('bey', 'hand_r') - presa) < 1e-3, `${slug}: docked bey must not move`);
    assert.ok(presa < 0.16 && dist('bey', 'hand_l') > 0.1, `${slug}: bey at ${presa.toFixed(2)} m from the launcher hand`);
    // The launcher arm is stretched: shoulder to wrist close to the whole length of the arm.
    const reto = dist('upperarm_r', 'hand_r') / (dist('upperarm_r', 'lowerarm_r') + dist('lowerarm_r', 'hand_r'));
    assert.ok(reto > 0.8, `${slug}: launcher arm at ${reto.toFixed(2)} of its length`);
    // It fits between arriving at the bowl and the battle, so the count starts with the hand on the cord.
    assert.ok(WALK_IN.andar + duracao * 60 <= WALK_IN.fim, `${slug}: ${duracao} s is too long`);
  }
});

test('a clip that leads to another is not restarted by the screen asking for it every frame', async () => {
  const { AnimationClip, AnimationMixer, NumberKeyframeTrack, Object3D } = await import('three');
  const { Personagem3D } = await import('../src/render/personagem-3d.js');
  const p = Object.create(Personagem3D.prototype);
  p.mixer = new AnimationMixer(new Object3D());
  const acao = (nome) => p.mixer.clipAction(new AnimationClip(nome, 1, [new NumberKeyframeTrack('.position[x]', [0, 1], [0, 1])]));
  p.acoes = { preparo: acao('preparo'), pronto: acao('pronto') };
  p.tocar('preparo');
  assert.equal(p.atual, p.acoes.preparo);
  p.trocar(CLIPES.preparo.depois);
  p.tocar('preparo');
  assert.equal(p.atual, p.acoes.pronto);
});
