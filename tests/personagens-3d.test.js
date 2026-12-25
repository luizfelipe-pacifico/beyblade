import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipeDaEtapa, faseDaCaminhada, viradaDoLado, slugsComModelo, modelo3d, CLIPES, ENQUADRAMENTO, ENQUADRAMENTOS, faixaVisivel, LUZ, luzes } from '../src/content/personagens-3d.js';
import { WALK_IN, walkInPose } from '../src/game/walk-in.js';

test('selection idles while choosing and takes the anime launch pose when locked', () => {
  assert.equal(clipeDaEtapa('character'), 'parado');
  assert.equal(clipeDaEtapa('bey'), 'parado');
  assert.equal(clipeDaEtapa('ready'), 'preparo');
  assert.equal(clipeDaEtapa('qualquer'), 'parado');
  for (const nome of ['parado', 'andando', 'preparo', 'pronto', 'lancar', 'assistindo', 'comemorando']) assert.ok(CLIPES[nome]);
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
    assert.ok(p.cranio.cabecas >= 5 && p.cranio.cabecas <= 6.6, `${slug}: anime head`);
    // "The torso is too wide": a high school runner, not a grown man.
    assert.ok(p.estilo.tronco_largura <= 0.8 && p.estilo.ombro <= 0.85, `${slug}: narrow torso and shoulders`);
    assert.ok((p.roupa.folga?.jaqueta ?? 0) >= 0.5, `${slug}: loose shirt`);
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

test('close-up framings aim at bones of the model and follow them, and the body framing comes back (D-078)', async () => {
  const { Object3D, PerspectiveCamera, Vector3 } = await import('three');
  const { Personagem3D } = await import('../src/render/personagem-3d.js');
  for (const { slug, no } of await modelos()) {
    for (const [id, q] of Object.entries(ENQUADRAMENTOS)) for (const o of q.ossos ?? []) assert.ok(no(o), `${slug}: ${id} aims at ${o}, which does not exist`);
  }
  const p = Object.create(Personagem3D.prototype);
  p.camera = new PerspectiveCamera(ENQUADRAMENTO.fov, 1, 0.1, 20);
  p.camera.position.set(0, ENQUADRAMENTO.olhar, ENQUADRAMENTO.distancia);
  p.modelo = new Object3D();
  const pe = new Object3D();
  pe.name = 'foot_l';
  p.modelo.add(pe);
  const parar = () => { for (let i = 0; i < 200; i++) p.mover(0.016); p.camera.updateMatrixWorld(); };
  p.setEnquadramento('tenis');
  for (const x of [0.2, -0.3]) {
    pe.position.set(x, 0.06, 0.1);
    parar();
    const alvo = pe.getWorldPosition(new Vector3());
    assert.ok(Math.abs(p.camera.position.distanceTo(alvo) - ENQUADRAMENTOS.tenis.distancia) < 0.02, 'wrong distance');
    const tela = alvo.project(p.camera);
    assert.ok(Math.hypot(tela.x, tela.y) < 0.08, `shoe off the center: ${tela.x.toFixed(2)}, ${tela.y.toFixed(2)}`);
  }
  p.setEnquadramento('corpo');
  parar();
  assert.ok(p.camera.position.distanceTo(new Vector3(0, ENQUADRAMENTO.olhar, ENQUADRAMENTO.distancia)) < 0.01, 'the body framing did not come back');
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

test('the celebration pulls the arms back before raising them (anticipation, D-063)', async () => {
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

// Opens every published character with helpers to pose it and to measure it.
async function modelos() {
  const { readFile } = await import('node:fs/promises');
  const { NodeIO } = await import('@gltf-transform/core');
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
  const { MeshoptDecoder } = await import('meshoptimizer');
  const { Matrix4, Vector3 } = await import('three');
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const publico = new URL('../public', import.meta.url).pathname;
  const slugs = [...slugsComModelo(JSON.parse(await readFile(`${publico}/3d/personagens/index.json`)))];
  return Promise.all(slugs.map(async (slug) => {
    const raiz = (await io.read(publico + modelo3d(slug))).getRoot();
    const no = (nome) => raiz.listNodes().find((n) => n.getName() === nome);
    const canais = (nome) => raiz.listAnimations().find((a) => a.getName() === nome).listChannels();
    const posar = (nome, segundos) => {
      for (const c of canais(nome)) {
        const [t, v] = [c.getSampler().getInput(), c.getSampler().getOutput()];
        let i = 0;
        while (i < t.getCount() - 1 && t.getScalar(i) < segundos - 1e-3) i++;
        const alvo = { rotation: 'setRotation', translation: 'setTranslation', scale: 'setScale' }[c.getTargetPath()];
        c.getTargetNode()[alvo](v.getElement(i, []));
      }
    };
    const duracao = (nome) => Math.max(...canais(nome).map((c) => c.getSampler().getInput().getMax([])[0]));
    const onde = (nome) => new Vector3(...no(nome).getWorldTranslation());
    const dist = (a, b) => onde(a).distanceTo(onde(b));
    // Rest position of the vertices of one material that follow one bone.
    const vertices = (material, osso, peso = 0.95) => {
      const corpo = raiz.listNodes().find((n) => n.getSkin());
      const juntas = corpo.getSkin().listJoints();
      const o = juntas.indexOf(no(osso));
      const m = new Matrix4().fromArray(juntas[o].getWorldMatrix())
        .multiply(new Matrix4().fromArray(corpo.getSkin().getInverseBindMatrices().getElement(o, [])));
      const saida = [];
      for (const prim of corpo.getMesh().listPrimitives()) {
        if (prim.getMaterial().getName() !== material) continue;
        const [pos, jun, pes] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map((n) => prim.getAttribute(n));
        for (let i = 0; i < pos.getCount(); i++) {
          if (jun.getElement(i, [])[0] === o && pes.getElement(i, [])[0] > peso) saida.push(new Vector3(...pos.getElement(i, [])).applyMatrix4(m));
        }
      }
      return saida;
    };
    return { slug, raiz, no, posar, duracao, onde, dist, vertices };
  }));
}

test('the bey rides in the pouch on the launcher arm and the other hand docks it before the count (D-068)', async () => {
  for (const { slug, no, posar, duracao, dist, onde } of await modelos()) {
    // Pouch on the arm opposite to the hand that takes the bey, or the hand could never reach it.
    assert.equal(no('estojo_tampa').getParentNode().getName(), 'upperarm_r', `${slug}: pouch on the wrong arm`);
    for (const clipe of ['parado', 'andando', 'comemorando']) {
      for (const t of [0, 0.5, duracao(clipe)]) {
        posar(clipe, t);
        assert.ok(dist('bey', 'estojo_tampa') < 0.09, `${slug}: bey out of the pouch in ${clipe} at ${t} s`);
      }
    }
    // On the way from the pouch to the launcher it is in the left hand.
    posar('preparo', 27 / 30);
    assert.ok(dist('bey', 'hand_l') < 0.13 && dist('bey', 'hand_r') > 0.16, `${slug}: bey not in the left hand`);
    posar('preparo', 1.6);
    const presa = dist('bey', 'hand_r');
    const fim = duracao('preparo');
    posar('preparo', fim);
    assert.ok(Math.abs(dist('bey', 'hand_r') - presa) < 1e-3, `${slug}: docked bey must not move`);
    assert.ok(presa < 0.16 && dist('bey', 'hand_l') > 0.1, `${slug}: bey at ${presa.toFixed(2)} m from the launcher hand`);
    // The launcher arm is stretched: shoulder to wrist close to the whole length of the arm.
    const reto = dist('upperarm_r', 'hand_r') / (dist('upperarm_r', 'lowerarm_r') + dist('lowerarm_r', 'hand_r'));
    assert.ok(reto > 0.78, `${slug}: launcher arm at ${reto.toFixed(2)} of its length`);
    assert.ok(onde('cordao').distanceTo(onde('hand_l')) < 0.13, `${slug}: hand off the cord loop`);
    // It fits between arriving at the bowl and the battle, so the count starts with the hand on the cord.
    assert.ok(WALK_IN.andar + fim * 60 <= WALK_IN.fim, `${slug}: ${fim} s is too long`);
  }
});

test('pulling the cord stretches it with the hand, and only then the bey drops and spins (D-068)', async () => {
  const { Quaternion } = await import('three');
  for (const { slug, no, posar, duracao, dist, onde } of await modelos()) {
    posar('lancar', 0);
    const [cordao, presa] = [dist('cordao', 'hand_r'), dist('bey', 'hand_r')];
    const mao = dist('cordao', 'hand_l');
    posar('lancar', 9 / 30);
    assert.ok(Math.abs(dist('bey', 'hand_r') - presa) < 1e-3, `${slug}: bey left before the pull`);
    posar('lancar', 11 / 30);
    assert.ok(dist('cordao', 'hand_r') > cordao + 0.12, `${slug}: the cord did not stretch`);
    assert.ok(Math.abs(dist('cordao', 'hand_l') - mao) < 0.03, `${slug}: loop out of the pulling hand`);
    posar('lancar', 17 / 30);
    assert.ok(dist('bey', 'hand_r') > presa + 0.1, `${slug}: bey still in the launcher`);
    posar('lancar', duracao('lancar'));
    assert.ok(Math.abs(dist('cordao', 'hand_r') - cordao) < 0.01, `${slug}: the cord did not wind back`);
    assert.ok(onde('bey').y < 0.1, `${slug}: bey at ${onde('bey').y.toFixed(2)} m from the floor`);
    // Regression: the bey spun below the edge of the canvas.
    const b = onde('bey');
    for (const lado of [0, 35, 90]) {
      const a = (lado * Math.PI) / 180;
      const perto = b.z * Math.cos(a) - b.x * Math.sin(a);
      const { fov, olhar } = ENQUADRAMENTO;
      const { base } = faixaVisivel({ fov, olhar, distancia: CLIPES.assistindo.distancia - perto });
      assert.ok(b.y - 0.03 > base, `${slug}: bey out of the frame at ${lado} degrees`);
    }
    // It keeps turning while the character watches.
    const giro = (t) => { posar('assistindo', t); return new Quaternion(...no('bey').getWorldRotation()); };
    assert.ok(giro(0).angleTo(giro(2 / 30)) > 0.8, `${slug}: bey not spinning`);
  }
  assert.equal(CLIPES.lancar.depois, 'assistindo');
});

test('the hands hold the launcher and the ring in closed fists', async () => {
  // Regression: half open fingers around the grip, the thumb sticking up and the ring only touching the fingers.
  for (const { slug, posar, dist, onde } of await modelos()) {
    // 1 = straight finger; the tip of a closed one comes back near its own knuckle.
    const aberto = (d, m) => dist(`${d}_01_${m}`, `${d}_03_${m}`) / (dist(`${d}_01_${m}`, `${d}_02_${m}`) + dist(`${d}_02_${m}`, `${d}_03_${m}`));
    const polegar = (m) => onde(`thumb_03_${m}`).distanceTo(onde(`index_02_${m}`).lerp(onde(`index_03_${m}`), 0.5));
    for (const [clipe, t, maos] of [['parado', 0, 'r'], ['andando', 0.5, 'r'], ['pronto', 0, 'rl'], ['lancar', 10 / 30, 'rl']]) {
      posar(clipe, t);
      for (const m of maos) {
        for (const d of ['index', 'middle', 'ring', 'pinky']) assert.ok(aberto(d, m) < 0.72, `${slug}: ${d}_${m} open in ${clipe}`);
        assert.ok(polegar(m) < 0.03, `${slug}: thumb_${m} away from the fingers in ${clipe}`);
      }
      if (maos.includes('l')) {
        const dedo = onde('index_01_l').lerp(onde('index_02_l'), 0.62);
        assert.ok(onde('cordao').distanceTo(dedo) < 0.01, `${slug}: the ring is not around the index in ${clipe}`);
      }
    }
  }
});

test('the jaw keeps its corner over a wide neck', async () => {
  // Regressions: a jaw that closed like a funnel from the ear to the chin (or turned too high, at the
  // cheek, instead of low, at the masseter), and a thin neck.
  for (const { slug, vertices } of await modelos()) {
    const pele = vertices('pele', 'head');
    const [queixo, topo] = [Math.min(...pele.map((p) => p.y)), Math.max(...pele.map((p) => p.y))];
    const h = topo - queixo;
    const faixa = (lista, y) => lista.filter((p) => Math.abs(p.y - y) < 0.025 * h);
    const meia = (k) => Math.max(...faixa(pele, queixo + k * h).map((p) => p.x));
    const canto = meia(0.15) / meia(0.45);
    const pescoco = vertices('pele', 'neck_01', 0.6);
    assert.ok(canto > 0.66, `${slug}: jaw corner only ${canto.toFixed(2)} of the face width`);
    // The shaved hair follows the nape down over the neck, instead of a straight cut on the skull.
    const raspado = vertices('raspado', 'neck_01', 0.6);
    const largo = Math.max(...faixa(pescoco, queixo).map((p) => p.x)) / meia(0.45);
    assert.ok(raspado.length && Math.min(...raspado.map((p) => p.y)) < queixo + 0.2 * h, `${slug}: hair stops above the nape`);
    assert.ok(largo > 0.52, `${slug}: thin neck, ${largo.toFixed(2)} of the head`);
    // Flesh over bone: the chin closes round. Its lowest slice is a point of the curve, not a flat edge.
    const base = Math.max(...pele.filter((p) => p.y < queixo + 0.004 * h).map((p) => p.x)) / meia(0.45);
    assert.ok(base < 0.1, `${slug}: flat chin, ${base.toFixed(2)} of the face width`);
  }
});

test('the bridge of the nose starts between the eyes and runs straight to the tip', async () => {
  // Regression: the nose only started below the eyes, over a hollow, and looked like a lump.
  for (const { slug, vertices } of await modelos()) {
    const pele = vertices('pele', 'head');
    const olhos = vertices('olho', 'head').map((p) => p.y);
    const olho = (Math.min(...olhos) + Math.max(...olhos)) / 2;
    const h = Math.max(...pele.map((p) => p.y)) - Math.min(...pele.map((p) => p.y));
    // Depth of the ridge at a height below the eyes, ahead of the iris.
    const iris = Math.max(...vertices('olho', 'head').map((p) => p.z));
    const dorso = (k) => (Math.max(...pele.filter((p) => Math.abs(p.x) < 0.01 * h && p.z > 0 && Math.abs(p.y - olho + k * h) < 0.03 * h).map((p) => p.z)) - iris) / h;
    const [alto, medio, ponta] = [dorso(0), dorso(0.06), dorso(0.13)];
    assert.ok(alto > 0.03, `${slug}: no bridge between the eyes (${alto.toFixed(3)})`);
    assert.ok(alto <= medio && medio <= ponta, `${slug}: the bridge does not rise to the tip`);
    assert.ok(Math.abs(medio - (alto + ponta) / 2) < 0.012, `${slug}: the bridge is not straight`);
  }
});

test('the skull is round behind and is over above the jaw', async () => {
  // Regressions: a nape that went straight down to the jaw line, with a ring at eye height (a box
  // from the side), and before that a step between the skull and the neck.
  for (const { slug, vertices } of await modelos()) {
    const pele = vertices('pele', 'head');
    const queixo = Math.min(...pele.map((p) => p.y));
    const h = Math.max(...pele.map((p) => p.y)) - queixo;
    const meio = [...pele, ...['pele', 'raspado'].flatMap((m) => vertices(m, 'neck_01')), ...vertices('raspado', 'head')].filter((p) => Math.abs(p.x) < 0.12 * h);
    // Back of the head from the crown down to the neck, in shares of the height of the head.
    const costas = [0.6, 0.55, 0.5, 0.45, 0.4, 0.35].map((k) => Math.min(...meio.filter((p) => Math.abs(p.y - queixo - k * h) < 0.025 * h).map((p) => p.z)) / h);
    const passos = costas.slice(1).map((z, i) => z - costas[i]);
    assert.ok(passos.every((d) => d > 0), `${slug}: ring around the back of the head`);
    assert.ok(passos.slice(1).every((d, i) => Math.abs(d - passos[i]) < 0.02), `${slug}: the nape turns at an angle`);
    assert.ok(costas.at(-1) - costas[0] > 0.06, `${slug}: the back of the head goes straight down`);
  }
});

test('the face has planes: sunken eyes and cheeks, brow and cheekbones that stand out', async () => {
  // Regression: eyes, brow, forehead and cheeks all in one plane.
  for (const { slug, vertices } of await modelos()) {
    const olhos = vertices('olho', 'head').filter((p) => p.x > 0);
    const media = (eixo) => (Math.min(...olhos.map((p) => p[eixo])) + Math.max(...olhos.map((p) => p[eixo]))) / 2;
    const [x, y, z] = ['x', 'y', 'z'].map(media);
    const W = x / 0.51; // half the width of the face
    const frente = (mat, dy) => Math.max(...vertices(mat, 'head').filter((p) => p.z > 0 && Math.abs(p.x - x * 1.15) < 0.13 * W && Math.abs(p.y - y - dy * W) < 0.08 * W).map((p) => p.z));
    const [sobrancelha, maca, bochecha] = [frente('raspado', 0.42), frente('pele', -0.38), frente('pele', -0.82)];
    assert.ok(sobrancelha - z > 0.28 * W, `${slug}: the eye is level with the brow`);
    assert.ok(maca - bochecha > 0.04 * W, `${slug}: flat cheek`);
  }
});

test('the launch uses the whole body: hips and chest turn, the pulling arm ends back and up (D-074)', async () => {
  // Regression: only the forearm moved; the chest turned 7 degrees and the hand stopped beside the launcher.
  for (const { slug, posar, duracao, onde } of await modelos()) {
    const giro = (a, b) => Math.atan2(onde(a).z - onde(b).z, onde(a).x - onde(b).x) * 180 / Math.PI;
    posar('lancar', 0);
    const [peito, quadril, lancador] = [giro('upperarm_l', 'upperarm_r'), giro('thigh_l', 'thigh_r'), onde('hand_r').y];
    const pes = ['foot_l', 'foot_r'].map((p) => onde(p));
    posar('lancar', 20 / 30);
    const [ombro, mao] = [onde('upperarm_l'), onde('hand_l')];
    assert.ok(Math.abs(giro('upperarm_l', 'upperarm_r') - peito) > 30, `${slug}: the chest does not turn with the pull`);
    assert.ok(Math.abs(giro('thigh_l', 'thigh_r') - quadril) > 10, `${slug}: the hips do not turn with the pull`);
    assert.ok(ombro.z - mao.z > 0.15 && mao.y - ombro.y > 0.1, `${slug}: the pulling hand does not end back and up`);
    assert.ok(lancador - onde('hand_r').y > 0.15, `${slug}: the launcher does not go down as the other hand goes up`);
    for (let q = 0; q <= duracao('lancar') * 30; q++) {
      posar('lancar', q / 30);
      ['foot_l', 'foot_r'].forEach((p, i) => assert.ok(onde(p).distanceTo(pes[i]) < 0.01, `${slug}: ${p} slides at frame ${q}`));
    }
  }
});

test('both feet stand on the floor in the launch stance and at rest', async () => {
  // Regression: the front foot of the launch stance floated 6 cm.
  for (const { slug, posar, onde } of await modelos()) {
    for (const clipe of ['parado', 'pronto', 'lancar', 'assistindo', 'comemorando']) {
      posar(clipe, 0);
      const dif = Math.abs(onde('foot_l').y - onde('foot_r').y);
      assert.ok(dif < 0.012, `${slug}: feet ${(dif * 100).toFixed(1)} cm apart in height in ${clipe}`);
    }
  }
});

test('arms at rest hang with the elbow out and the hand beside the hip (D-075)', async () => {
  // Regression: elbow glued to the ribs and the forearm pointing away from the body.
  for (const { slug, posar, onde } of await modelos()) {
    for (const t of [0, 1]) {
      posar('parado', t);
      const peito = onde('spine_03').x;
      for (const l of ['l', 'r']) {
        const [cotovelo, mao] = [onde(`lowerarm_${l}`), onde(`hand_${l}`)];
        assert.ok(Math.abs(mao.x - peito) <= Math.abs(cotovelo.x - peito), `${slug}: forearm_${l} points away from the body`);
        assert.ok(mao.z > cotovelo.z + 0.03, `${slug}: forearm_${l} does not come forward`);
      }
    }
  }
});

test('the launcher is a straight bar across the body, held palm down (D-076)', async () => {
  // Regression: a pistol grip at 90 degrees to the body, with the palm to the side.
  for (const { slug, posar, onde } of await modelos()) {
    for (const [clipe, t] of [['pronto', 0], ['lancar', 6 / 30]]) {
      posar(clipe, t);
      const [mao, dedo, indicador, mindinho] = ['hand_r', 'middle_01_r', 'index_01_r', 'pinky_01_r'].map((o) => onde(o));
      const palma = indicador.clone().sub(mindinho).cross(dedo.clone().sub(mao)).normalize();
      const barra = onde('cordao').sub(dedo.lerp(mao, 0.25)).normalize();
      assert.ok(palma.y < -0.9, `${slug}: palm not down in ${clipe}`);
      assert.ok(barra.x > 0.95 && Math.abs(barra.z) < 0.2, `${slug}: launcher not across the body in ${clipe}: ${barra.toArray()}`);
    }
  }
});

test('the released bey never rises over the launcher that is still going down', async () => {
  // Regression: it left while the hand was still dropping, and showed above the launcher for 3 frames.
  for (const { slug, posar, onde } of await modelos()) {
    for (let q = 8; q <= 21; q += 0.5) {
      posar('lancar', q / 30);
      const [bey, mao] = [onde('bey').y, onde('index_01_r').y];
      assert.ok(bey < mao + 0.005, `${slug}: bey ${((bey - mao) * 100).toFixed(1)} cm above the hand at frame ${q}`);
    }
  }
});

test('the sneakers have the shape of a real one: low round toe, collar that dips (D-077)', async () => {
  // Regression: rings stacked up to the ankle made a pyramid, half as wide as long at the toe.
  for (const { slug, vertices } of await modelos()) {
    const pe = ['tenis', 'sola'].flatMap((m) => vertices(m, 'foot_l'));
    const [de, ate] = [Math.max(...pe.map((p) => p.z)), Math.min(...pe.map((p) => p.z))];
    const c = de - ate;
    const fatia = (t) => pe.filter((p) => Math.abs((de - p.z) / c - t) < 0.03);
    const chao = Math.min(...pe.map((p) => p.y));
    const alto = (t) => (Math.max(...fatia(t).map((p) => p.y)) - chao) / c;
    const largo = (t) => { const x = fatia(t).map((p) => p.x); return (Math.max(...x) - Math.min(...x)) / c; };
    assert.ok(alto(0.1) < 0.26 && alto(0.2) < 0.26, `${slug}: toe too high`);
    assert.ok(alto(0.78) < alto(0.65) - 0.05 && alto(0.78) < alto(0.96) - 0.03, `${slug}: the collar does not dip at the ankle`);
    assert.ok(largo(0.34) < 0.44 && largo(0.34) > largo(0.65) && largo(0.1) > 0.3, `${slug}: print is not the one of a shoe`);
  }
});

test('the shirt is loose at the chest, closer at the waist, and its hem hugs the hips outside the shorts (D-073)', async () => {
  for (const { slug, vertices } of await modelos()) {
    const pano = (material) => ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r'].flatMap((o) => vertices(material, o, 0.3));
    const camisa = [...pano('jaqueta'), ...pano('painel')];
    const barra = Math.min(...camisa.map((p) => p.y));
    const largura = (pontos, de, ate) => { const x = pontos.filter((p) => p.y > barra + de && p.y < barra + ate).map((p) => p.x); return Math.max(...x) - Math.min(...x); };
    const fundo = (pontos, de, ate) => { const z = pontos.filter((p) => p.y > barra + de && p.y < barra + ate).map((p) => p.z); return Math.max(...z) - Math.min(...z); };
    const calca = pano('calca');
    const [cintura, busto] = [largura(camisa, 0.1, 0.17), largura(camisa, 0.26, 0.29)];
    assert.ok(busto > cintura * 1.15 && busto < cintura * 1.6, `${slug}: chest ${busto.toFixed(3)} m, waist ${cintura.toFixed(3)} m`);
    // The hem reaches the hips and hugs them, without going into the shorts.
    for (const medida of [largura, fundo]) {
      const folga = medida(camisa, 0, 0.02) - medida(calca, -0.02, 0);
      assert.ok(folga > 0 && folga < 0.025, `${slug}: hem ${(folga * 1000).toFixed(0)} mm wider than the shorts`);
    }
    assert.ok(barra - Math.min(...calca.map((p) => p.y)) < 0.29, `${slug}: shirt too short`);
  }
});

test('limbs swell at the muscle and narrow at the joints', async () => {
  // Regression: forearms like pipes and calves like cones. The forearm is widest just below the elbow.
  for (const { slug, onde, vertices } of await modelos()) {
    const raio = (material, osso, ate, de, fim) => {
      const [a, b] = [onde(osso), onde(ate)];
      const eixo = b.clone().sub(a);
      const comp = eixo.length();
      eixo.normalize();
      const pontos = vertices(material, osso, 0.5).map((p) => p.clone().sub(a)).filter((p) => p.dot(eixo) / comp > de && p.dot(eixo) / comp < fim);
      return pontos.reduce((s, p) => s + p.sub(eixo.clone().multiplyScalar(p.dot(eixo))).length(), 0) / pontos.length;
    };
    for (const m of 'lr') {
      const antebraco = (de, fim) => raio('pele', `lowerarm_${m}`, `hand_${m}`, de, fim);
      const perna = (de, fim) => raio('legging', `calf_${m}`, `foot_${m}`, de, fim);
      assert.ok(antebraco(0.2, 0.4) > antebraco(0.9, 1) * 1.6, `${slug}: forearm_${m} is a pipe`);
      assert.ok(perna(0.25, 0.4) > perna(0, 0.08) * 1.15 && perna(0.25, 0.4) > perna(0.75, 0.9) * 1.8, `${slug}: calf_${m} without a muscle`);
    }
  }
});

test('the celebration opens the arms in a V, pumps the hands and hops', async () => {
  // Regression: one arm straight up, glued to the head, in a frozen final pose.
  assert.equal(CLIPES.comemorando.depois, 'festejando');
  assert.ok(CLIPES.festejando.laco);
  const topo = faixaVisivel({ ...ENQUADRAMENTO, distancia: CLIPES.festejando.distancia }).topo;
  for (const { slug, posar, duracao, onde } of await modelos()) {
    posar('festejando', 0);
    const chao = Math.min(onde('foot_l').y, onde('foot_r').y);
    const quadros = Array.from({ length: Math.round(duracao('festejando') * 30) + 1 }, (_, i) => {
      posar('festejando', i / 30);
      return { r: onde('hand_r'), l: onde('hand_l'), ombro: onde('upperarm_r'), cabeca: onde('head'), pe: Math.min(onde('foot_l').y, onde('foot_r').y) - chao };
    });
    const faixa = (f) => { const v = quadros.map(f); return Math.max(...v) - Math.min(...v); };
    // Far from the head and above the shoulders, on both sides.
    for (const q of quadros) {
      for (const mao of [q.r, q.l]) assert.ok(Math.abs(mao.x - q.cabeca.x) > 0.28 && mao.y - q.ombro.y > 0.12, `${slug}: arms not open in a V`);
      assert.ok(Math.max(q.r.y, q.l.y) + 0.16 < topo, `${slug}: hand out of the frame`);
    }
    assert.ok(faixa((q) => q.r.y - q.ombro.y) > 0.07 && faixa((q) => q.l.y - q.ombro.y) > 0.04, `${slug}: the raised hands do not pump`);
    const pulo = Math.max(...quadros.map((q) => q.pe));
    assert.ok(pulo > 0.03 && pulo < 0.12, `${slug}: hop of ${pulo.toFixed(2)} m, not a low and light one`);
    posar('comemorando', duracao('comemorando'));
    assert.ok(onde('hand_r').distanceTo(quadros[0].r) < 0.01, `${slug}: jump between raising the arms and the loop`);
  }
});

test('characters carry the detail layers: weave relief and vertex shading (D-067)', async () => {
  // Regression: flat, smooth surfaces.
  for (const { slug, raiz } of await modelos()) {
    for (const nome of ['jaqueta', 'calca', 'legging', 'cabelo', 'tenis']) {
      const m = raiz.listMaterials().find((x) => x.getName() === nome);
      assert.ok(m.getNormalTexture() && m.getBaseColorTexture(), `${slug}: ${nome} without texture`);
    }
    const prims = raiz.listMeshes().flatMap((m) => m.listPrimitives());
    assert.ok(prims.every((p) => p.getAttribute('COLOR_0')), `${slug}: no vertex shading`);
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
