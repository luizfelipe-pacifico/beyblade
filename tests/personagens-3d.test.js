import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipeDaEtapa, clipeDoAngulo, faseDaCaminhada, viradaDoLado, slugsComModelo, modelo3d, CLIPES, ENQUADRAMENTO, ENQUADRAMENTOS, faixaVisivel, FOLHAS, LUZ, luzes } from '../src/content/personagens-3d.js';
import { WALK_IN, walkInPose } from '../src/game/walk-in.js';
import { fileURLToPath } from 'node:url';

// `npm run art:prova` points this to the dummies, to test the generator on other bodies (D-084).
const PUBLICO = process.env.MODELOS_3D ?? fileURLToPath(new URL('../public', import.meta.url));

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
  // The sheet every new character starts from (D-109).
  const cfg = { base: JSON.parse(await readFile(new URL('../scripts/blender/base-3d.json', import.meta.url))) };
  for (const [slug, p] of Object.entries(cfg)) {
    assert.ok(p.corpo.muscle <= 0.2, `${slug}: muscle`);
    assert.ok(p.corpo.proportions <= 0.6, `${slug}: proportions (1.0 is the athletic ideal)`);
    assert.ok(p.cranio.cabecas >= 5 && p.cranio.cabecas <= 6.6, `${slug}: anime head`);
    // An athlete who trains strength, still a teenager (D-089): shoulders out of the trunk, but not a grown man's.
    assert.ok(p.estilo.tronco_largura <= 0.9 && p.estilo.ombro >= 1 && p.estilo.ombro <= 1.3, `${slug}: torso and shoulders`);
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
  const publico = PUBLICO;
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
  p.efeito = { mostrar() {}, apagar() {} };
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
  const [prop, cfg] = [await ler('proporcoes.json'), { base: await ler('base-3d.json') }];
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
  const publico = PUBLICO;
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

// The cast stays out of git (D-085), so without `npm run art:prova` there may be no model here and these tests pass empty.
// Opens every published character with helpers to pose it and to measure it.
async function modelos() {
  const { readFile } = await import('node:fs/promises');
  const { NodeIO } = await import('@gltf-transform/core');
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
  const { MeshoptDecoder } = await import('meshoptimizer');
  const { Matrix4, Quaternion, Vector3 } = await import('three');
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const publico = PUBLICO;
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
      // The bones of the expressions carry parts of the head: at rest, they are the head.
      const conta = new Set(juntas.flatMap((j, i) => (i === o || (osso === 'head' && j.getName().startsWith('face_')) ? [i] : [])));
      for (const prim of corpo.getMesh().listPrimitives()) {
        if (prim.getMaterial().getName() !== material) continue;
        const [pos, jun, pes] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map((n) => prim.getAttribute(n));
        for (let i = 0; i < pos.getCount(); i++) {
          const w = pes.getElement(i, []);
          if (jun.getElement(i, []).reduce((t, j, k) => t + (conta.has(j) ? w[k] : 0), 0) > peso) saida.push(new Vector3(...pos.getElement(i, [])).applyMatrix4(m));
        }
      }
      return saida;
    };
    // Turn of a bone away from the rest pose, and where it starts at rest.
    const pele = raiz.listNodes().find((n) => n.getSkin()).getSkin();
    const inversa = (nome) => new Matrix4().fromArray(pele.getInverseBindMatrices().getElement(pele.listJoints().indexOf(no(nome)), []));
    const partes = (m) => { const r = [new Vector3(), new Quaternion(), new Vector3()]; m.decompose(...r); return r; };
    const giro = (nome) => partes(new Matrix4().fromArray(no(nome).getWorldMatrix()).multiply(inversa(nome)))[1];
    const repouso = (nome) => partes(inversa(nome).invert())[0];
    return { slug, raiz, no, posar, duracao, onde, dist, vertices, giro, repouso };
  }));
}

test('the bey rides in the pouch on the launcher arm and the other hand docks it before the count (D-068)', async () => {
  for (const { slug, no, posar, duracao, dist, onde } of await modelos()) {
    // Pouch on the arm opposite to the hand that takes the bey, or the hand could never reach it.
    assert.equal(no('estojo_tampa').getParentNode().getName(), 'upperarm_l', `${slug}: pouch on the wrong arm`);
    for (const clipe of ['parado', 'andando', 'comemorando']) {
      for (const t of [0, 0.5, duracao(clipe)]) {
        posar(clipe, t);
        assert.ok(dist('bey', 'estojo_tampa') < 0.09, `${slug}: bey out of the pouch in ${clipe} at ${t} s`);
      }
    }
    // On the way from the pouch to the launcher it is in the pulling hand.
    posar('preparo', 27 / 30);
    assert.ok(dist('bey', 'hand_r') < 0.13 && dist('bey', 'hand_l') > 1.9 * dist('bey', 'hand_r'), `${slug}: bey not in the pulling hand`);
    posar('preparo', 1.6);
    const presa = dist('bey', 'hand_l');
    const fim = duracao('preparo');
    posar('preparo', fim);
    assert.ok(Math.abs(dist('bey', 'hand_l') - presa) < 1e-3, `${slug}: docked bey must not move`);
    assert.ok(presa < 0.16 && dist('bey', 'hand_r') > 0.1, `${slug}: bey at ${presa.toFixed(2)} m from the launcher hand`);
    // The launcher arm is stretched: shoulder to wrist close to the whole length of the arm.
    const reto = dist('upperarm_l', 'hand_l') / (dist('upperarm_l', 'lowerarm_l') + dist('lowerarm_l', 'hand_l'));
    assert.ok(reto > 0.97, `${slug}: launcher arm at ${reto.toFixed(2)} of its length`);
    assert.ok(onde('cordao').distanceTo(onde('hand_r')) < 0.13, `${slug}: hand off the cord loop`);
    // It fits between arriving at the bowl and the battle, so the count starts with the hand on the cord.
    assert.ok(WALK_IN.andar + fim * 60 <= WALK_IN.fim, `${slug}: ${fim} s is too long`);
  }
});

test('the ripcord is stiff: it slides out whole, stays in the pulling hand, and the bey drops and spins (D-080)', async () => {
  // Regression: a line stretched from the launcher to the ring, like a string.
  const { Quaternion } = await import('three');
  for (const { slug, no, posar, duracao, dist, onde } of await modelos()) {
    posar('lancar', 0);
    const [presa, mao] = [dist('bey', 'hand_l'), dist('cordao', 'hand_r')];
    for (let q = 0; q <= duracao('lancar') * 30; q++) {
      posar('lancar', q / 30);
      assert.ok(Math.abs(dist('cordao', 'hand_r') - mao) < 0.03, `${slug}: ripcord out of the pulling hand at frame ${q}`);
      assert.deepEqual(no('cordao').getScale().map((x) => Math.round(x * 100)), [100, 100, 100], `${slug}: the ripcord stretches`);
      if (q <= 10) assert.ok(Math.abs(dist('bey', 'hand_l') - presa) < 1e-3, `${slug}: bey left before the pull`);
      if (q >= 11) assert.ok(dist('cordao', 'hand_l') > 0.3, `${slug}: ripcord still in the launcher at frame ${q}`);
      if (q === 17) assert.ok(dist('bey', 'hand_l') > presa + 0.1, `${slug}: bey still in the launcher`);
      if (q === 40) break; // from here on the hands come together to watch
    }
    posar('lancar', duracao('lancar'));
    assert.ok(onde('bey').y < 0.1, `${slug}: bey at ${onde('bey').y.toFixed(2)} m from the floor`);
    // Regression: the bey spun below the edge of the canvas.
    const b = onde('bey');
    for (const lado of [0, 35, 90, -35, -90]) {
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
    for (const [clipe, t, maos] of [['parado', 0, 'l'], ['andando', 0.5, 'l'], ['pronto', 0, 'rl'], ['lancar', 10 / 30, 'rl']]) {
      posar(clipe, t);
      for (const m of maos) {
        for (const d of ['index', 'middle', 'ring', 'pinky']) assert.ok(aberto(d, m) < (m === 'l' ? 0.93 : 0.72), // around the grip the fingers close less than in a bare fist
           `${slug}: ${d}_${m} open in ${clipe}`);
        if (m === 'r') assert.ok(polegar(m) < 0.03, `${slug}: thumb_${m} away from the fingers in ${clipe}`);
      }
      if (maos.includes('r')) {
        const dedo = onde('index_01_r').lerp(onde('index_02_r'), 0.62);
        assert.ok(onde('cordao').distanceTo(dedo) < 0.01, `${slug}: the ring is not around the index in ${clipe}`);
      }
    }
  }
});

test('the little finger is about four fifths of the ring finger on both hands (D-069)', async () => {
  // Regression: 70% of it, and on the grip of the launcher the tip disappeared.
  for (const { slug, posar, onde, vertices } of await modelos()) {
    posar('parado', 0);
    for (const l of 'lr') {
      const comprimento = (d) => {
        const [a, b, c] = [1, 2, 3].map((i) => onde(`${d}_0${i}_${l}`));
        return a.distanceTo(b) + b.distanceTo(c) + Math.max(...vertices('pele', `${d}_03_${l}`, 0.5).map((p) => p.distanceTo(c)));
      };
      const parte = comprimento('pinky') / comprimento('ring');
      assert.ok(parte > 0.77 && parte < 0.88, `${slug}: little finger_${l} at ${(parte * 100).toFixed(0)}% of the ring finger`);
    }
  }
});

test('the fingers lie on the grip of the launcher, never inside it (D-082)', async () => {
  // Regression: a plain closed fist went through the grip and the little finger disappeared in it.
  const { Line3, Vector3 } = await import('three');
  for (const { slug, posar, onde, vertices } of await modelos()) {
    for (const clipe of ['parado', 'pronto']) {
      posar(clipe, 0);
      // Axis of the grip: from the front of the bar to the cap at its back end.
      const barra = vertices('grafite', 'hand_l');
      const recuo = (p) => p.distanceTo(onde('cordao'));
      const longe = Math.max(...barra.map(recuo));
      const tampa = barra.filter((p) => recuo(p) > longe - 0.012);
      const fim = tampa.reduce((v, p) => v.add(p), new Vector3()).divideScalar(tampa.length);
      const eixo = new Line3(fim, onde('cordao'));
      // The thumb closes from the other side.
      const doPolegar = onde('thumb_03_l').distanceTo(eixo.closestPointToPoint(onde('thumb_03_l'), false, new Vector3()));
      assert.ok(doPolegar > 0.015 && doPolegar < 0.045, `${slug}: thumb ${(doPolegar * 1000).toFixed(0)} mm from the axis of the grip in ${clipe}`);
      for (const d of ['index', 'middle', 'ring', 'pinky']) {
        const [b, c] = [onde(`${d}_02_l`), onde(`${d}_03_l`)];
        for (const p of [b.clone().lerp(c, 0.5), c]) {
          const r = p.distanceTo(eixo.closestPointToPoint(p, false, new Vector3()));
          assert.ok(r > 0.015 && r < 0.034, `${slug}: ${d} ${(r * 1000).toFixed(0)} mm from the axis of the grip in ${clipe}`);
        }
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
    // D-089: a finer face than the first pilot (it was over 0.66), still with a corner.
    // The dummies of the proof may have a wide jaw on purpose.
    assert.ok(canto > 0.54 && (slug !== 'prova-base' || canto < 0.66), `${slug}: jaw corner ${canto.toFixed(2)} of the face width`);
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
    // Depth of the ridge at a height below the eyes, ahead of the iris. The simplified mesh may have no
    // vertex at that height: the surface there is the straight line between the ridge above and below.
    const iris = Math.max(...vertices('olho', 'head').map((p) => p.z));
    const crista = pele.filter((p) => Math.abs(p.x) < 0.01 * h && p.z > 0);
    const dorso = (k) => {
      const y = olho - k * h;
      const perto = crista.filter((p) => Math.abs(p.y - y) < 0.03 * h);
      if (perto.length) return (Math.max(...perto.map((p) => p.z)) - iris) / h;
      const acima = crista.filter((p) => p.y > y).sort((a, b) => a.y - b.y)[0];
      const abaixo = crista.filter((p) => p.y < y).sort((a, b) => b.y - a.y)[0];
      return (abaixo.z + (acima.z - abaixo.z) * (y - abaixo.y) / (acima.y - abaixo.y) - iris) / h;
    };
    const [alto, medio, ponta] = [dorso(0), dorso(0.06), dorso(0.13)];
    assert.ok(alto > 0.03, `${slug}: no bridge between the eyes (${alto.toFixed(3)})`);
    assert.ok(alto <= medio && medio <= ponta, `${slug}: the bridge does not rise to the tip`);
    assert.ok(Math.abs(medio - (alto + ponta) / 2) < 0.012, `${slug}: the bridge is not straight`);
  }
});

test('from the side the lower face goes back from the brow to the chin (D-098)', async () => {
  // Regression: the chin was as far forward as the brow, and in profile the jaw looked pushed out.
  for (const { slug, vertices } of await modelos()) {
    if (slug !== 'prova-base') continue;
    const meio = vertices('pele', 'head', 0.6).filter((p) => Math.abs(p.x) < 0.012);
    const chao = Math.min(...meio.filter((p) => p.z > 0.04).map((p) => p.y));
    const frente = (de, ate) => Math.max(...meio.filter((p) => p.y > chao + de && p.y < chao + ate).map((p) => p.z)) * 1000;
    const [queixo, testa] = [frente(0.004, 0.024), frente(0.125, 0.145)];
    assert.ok(testa - queixo > 11 && testa - queixo < 24, `${slug}: brow ${testa.toFixed(0)} mm, chin ${queixo.toFixed(0)} mm`);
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
    // At each height, the line through the points of the back: the simplified mesh has few vertices there, and
    // the lowest one of a slice read a step where the surface is smooth.
    const costas = [0.6, 0.55, 0.5, 0.45, 0.4, 0.35].map((k) => {
      const y = queixo + k * h;
      const fatia = (de, ate) => meio.filter((p) => p.y - y >= de * h && p.y - y < ate * h).sort((a, b) => a.z - b.z)[0];
      const [baixo, cima] = [fatia(-0.045, 0), fatia(0, 0.045)];
      return (baixo.z + (cima.z - baixo.z) * (y - baixo.y) / (cima.y - baixo.y || 1)) / h;
    });
    const passos = costas.slice(1).map((z, i) => z - costas[i]);
    assert.ok(passos.every((d) => d > 0), `${slug}: ring around the back of the head`);
    assert.ok(passos.slice(1).every((d, i) => Math.abs(d - passos[i]) < 0.024), `${slug}: the nape turns at an angle`);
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
    const [sobrancelha, maca, bochecha] = [Math.max(frente('raspado', 0.42), frente('sobrancelha', 0.42)), frente('pele', -0.38), frente('pele', -0.82)];
    // The limit is of the drawn brow: a sheet with `sobrancelha: false` has none to measure.
    if (Number.isFinite(sobrancelha)) assert.ok(sobrancelha - z > 0.28 * W, `${slug}: the eye is level with the brow`);
    assert.ok(maca - bochecha > 0.04 * W, `${slug}: flat cheek`);
  }
});

test('the launch uses the whole body: hips and chest turn, the pulling arm ends back and up (D-074)', async () => {
  // Regression: only the forearm moved; the chest turned 7 degrees and the hand stopped beside the launcher.
  for (const { slug, posar, duracao, onde } of await modelos()) {
    const giro = (a, b) => Math.atan2(onde(a).z - onde(b).z, onde(a).x - onde(b).x) * 180 / Math.PI;
    posar('lancar', 0);
    const [peito, quadril, lancador] = [giro('upperarm_r', 'upperarm_l'), giro('thigh_r', 'thigh_l'), onde('hand_l').y];
    const pes = { foot_r: onde('foot_r'), foot_l: onde('foot_l') };
    posar('lancar', 20 / 30);
    const [ombro, mao] = [onde('upperarm_r'), onde('hand_r')];
    assert.ok(Math.abs(giro('upperarm_r', 'upperarm_l') - peito) > 30, `${slug}: the chest does not turn with the pull`);
    assert.ok(Math.abs(giro('thigh_r', 'thigh_l') - quadril) > 10, `${slug}: the hips do not turn with the pull`);
    assert.ok(ombro.z - mao.z > 0.15 && mao.y - ombro.y > 0.03, `${slug}: the pulling hand does not end back and up`);
    assert.ok(lancador - onde('hand_l').y > 0.02, `${slug}: the launcher does not go down as the other hand goes up`);
    // Planted while the pose is held; then only the back foot steps in.
    for (let q = 0; q <= duracao('lancar') * 30; q++) {
      posar('lancar', q / 30);
      const firmes = q <= 34 ? ['foot_l', 'foot_r'] : ['foot_l'];
      for (const p of firmes) assert.ok(onde(p).distanceTo(pes[p]) < 0.01, `${slug}: ${p} slides at frame ${q}`);
    }
  }
});

test('the launch stance is a lunge with the back knee on the floor and the launcher in the left hand (D-082)', async () => {
  // Regression: a wide crouch with the back leg bent sideways, as if broken, and the launcher in the right hand.
  for (const { slug, no, posar, onde, giro, vertices } of await modelos()) {
    assert.equal(no('cordao').getParentNode().getName(), 'hand_l', `${slug}: launcher in the wrong hand`);
    assert.equal(no('bey').getParentNode().getName(), 'hand_l', `${slug}: bey docks in the wrong hand`);
    posar('parado', 0);
    const chao = Math.min(...vertices('sola', 'foot_l').map((p) => p.y));
    for (const [clipe, t] of [['pronto', 0], ['pronto_inclinado', 0], ['lancar', 6 / 30], ['lancar', 20 / 30]]) {
      posar(clipe, t);
      const nivel = (a, b) => Math.asin((onde(b).y - onde(a).y) / onde(a).distanceTo(onde(b))) * 180 / Math.PI;
      // Front leg: shin up, thigh level. Back leg: shin along the floor, knee on it and under the hip.
      assert.ok(nivel('foot_l', 'calf_l') > 75, `${slug}: front shin at ${nivel('foot_l', 'calf_l').toFixed(0)} degrees in ${clipe}`);
      assert.ok(Math.abs(nivel('thigh_l', 'calf_l')) < 18, `${slug}: front thigh at ${nivel('thigh_l', 'calf_l').toFixed(0)} degrees in ${clipe}`);
      assert.ok(Math.abs(nivel('calf_r', 'foot_r')) < 21, `${slug}: back shin at ${nivel('calf_r', 'foot_r').toFixed(0)} degrees in ${clipe}`);
      assert.ok(nivel('calf_r', 'thigh_r') > 55, `${slug}: back thigh at ${nivel('calf_r', 'thigh_r').toFixed(0)} degrees in ${clipe}`);
      const joelho = Math.min(...['calf_r', 'thigh_r'].flatMap((o) => [...vertices('legging', o, 0.5), ...vertices('calca', o, 0.5), ...vertices('pele', o, 0.5)]).map((p) => p.y)) - chao;
      assert.ok(joelho > -0.02 && joelho < 0.015, `${slug}: back knee ${(joelho * 100).toFixed(1)} cm from the floor in ${clipe}`);
      // The shoe bends with the foot: sole to the back, toes on the floor.
      const { Vector3 } = await import('three');
      assert.ok(new Vector3(0, -1, 0).applyQuaternion(giro('foot_r')).z < -0.9, `${slug}: back sole does not face back in ${clipe}`);
      assert.ok(new Vector3(0, -1, 0).applyQuaternion(giro('ball_r')).y < -0.9, `${slug}: the sneaker does not bend at the toes in ${clipe}`);
      const ponta = Math.min(...vertices('sola', 'ball_r').map((p) => p.y)) - chao;
      assert.ok(Math.abs(ponta) < 0.015, `${slug}: back toes ${(ponta * 100).toFixed(1)} cm from the floor in ${clipe}`);
    }
  }
});

test('the launcher arm stretches after the docking and stays straight from the count to the end of the launch, and the pulling arm ends straight (D-082)', async () => {
  // Regression: the elbow of the launcher arm was bent 74 degrees while waiting.
  for (const { slug, posar, dist } of await modelos()) {
    const reto = (l) => dist(`upperarm_${l}`, `hand_${l}`) / (dist(`upperarm_${l}`, `lowerarm_${l}`) + dist(`lowerarm_${l}`, `hand_${l}`));
    // It docks the bey with the arm bent, close to the body, and only then stretches it.
    posar('preparo', 44 / 30);
    assert.ok(reto('l') < 0.85, `${slug}: launcher arm already stretched at the docking`);
    for (const sufixo of ['', '_inclinado']) {
      posar(`pronto${sufixo}`, 0.5);
      assert.ok(reto('l') > 0.97, `${slug}: launcher arm at ${reto('l').toFixed(2)} in the count`);
      for (let q = 0; q <= 34; q++) {
        posar(`lancar${sufixo}`, q / 30);
        assert.ok(reto('l') > 0.97, `${slug}: launcher arm at ${reto('l').toFixed(2)} at frame ${q}`);
        if (q >= 13) assert.ok(reto('r') > 0.96, `${slug}: pulling arm at ${reto('r').toFixed(2)} at frame ${q}`);
      }
    }
  }
});

test('every joint stays inside what a body can do (D-082, docs/personagens-3d/ANATOMIA.md)', async () => {
  // Regression: the back knee bent to the side and forward in the launch; the ankle twisted 47 degrees.
  const { Quaternion, Vector3 } = await import('three');
  const graus = 180 / Math.PI;
  const torcao = (q, eixo) => {
    const a = 2 * Math.atan2(new Vector3(q.x, q.y, q.z).dot(eixo), q.w);
    const t = Math.atan2(Math.sin(a), Math.cos(a));
    return [t * graus, q.clone().multiply(new Quaternion().setFromAxisAngle(eixo, -t))];
  };
  const inteiro = (q) => 2 * Math.acos(Math.min(1, Math.abs(q.w))) * graus;
  for (const { slug, raiz, posar, duracao, giro, repouso } of await modelos()) {
    const membro = (a, b, c) => {
      const [u, v] = [repouso(b).sub(repouso(a)), repouso(c).sub(repouso(b))];
      return { eixo: u.clone().cross(v).normalize(), dobra: u.angleTo(v) * graus, longo: v.clone().normalize() };
    };
    for (const clipe of raiz.listAnimations().map((a) => a.getName())) {
      for (let q = 0; q <= Math.round(duracao(clipe) * 30); q++) {
        posar(clipe, q / 30);
        const entre = (a, b) => giro(a).invert().multiply(giro(b));
        for (const l of 'lr') {
          const onde_ = `${l} in ${clipe} at frame ${q}`;
          const perna = membro(`thigh_${l}`, `calf_${l}`, `foot_${l}`);
          const [joelho, lado] = torcao(entre(`thigh_${l}`, `calf_${l}`), perna.eixo);
          assert.ok(perna.dobra + joelho > -3 && perna.dobra + joelho < 145, `${slug}: knee_${onde_} bent ${(perna.dobra + joelho).toFixed(0)} degrees`);
          assert.ok(inteiro(lado) < 8, `${slug}: knee_${onde_} bent ${inteiro(lado).toFixed(0)} degrees to the side`);
          const braco = membro(`upperarm_${l}`, `lowerarm_${l}`, `hand_${l}`);
          const [prona, resto] = torcao(entre(`upperarm_${l}`, `lowerarm_${l}`), braco.longo);
          const [cotovelo, ladoBraco] = torcao(resto, braco.eixo);
          assert.ok(braco.dobra + cotovelo > -3 && braco.dobra + cotovelo < 150, `${slug}: elbow_${onde_} bent ${(braco.dobra + cotovelo).toFixed(0)} degrees`);
          assert.ok(inteiro(ladoBraco) < 10, `${slug}: elbow_${onde_} bent ${inteiro(ladoBraco).toFixed(0)} degrees to the side`);
          const [pulso, flexao] = torcao(entre(`lowerarm_${l}`, `hand_${l}`), braco.longo);
          assert.ok(Math.abs(prona + pulso) < 95, `${slug}: forearm_${onde_} turned ${(prona + pulso).toFixed(0)} degrees`);
          assert.ok(inteiro(flexao) < 75, `${slug}: wrist_${onde_} bent ${inteiro(flexao).toFixed(0)} degrees`);
          assert.ok(inteiro(entre(`calf_${l}`, `foot_${l}`)) < 50, `${slug}: ankle_${onde_} turned ${inteiro(entre(`calf_${l}`, `foot_${l}`)).toFixed(0)} degrees`);
        }
      }
    }
  }
});

test('the feet stand on the floor at rest and when watching', async () => {
  // Regression: the front foot of the launch stance floated 6 cm.
  for (const { slug, posar, onde } of await modelos()) {
    for (const clipe of ['parado', 'assistindo', 'comemorando']) {
      posar(clipe, 0);
      const dif = Math.abs(onde('foot_l').y - onde('foot_r').y);
      assert.ok(dif < 0.012, `${slug}: feet ${(dif * 100).toFixed(1)} cm apart in height in ${clipe}`);
    }
  }
});

test('the tilted launch turns only the launcher, 15 to 20 degrees nose down (D-080)', async () => {
  // Regression: the launcher rolled to the side and the trunk leaned with it.
  const { Vector3 } = await import('three');
  for (const { slug, posar, onde, giro } of await modelos()) {
    const pose = (clipe) => { posar(clipe, 0); return { mao: giro('hand_l'), corpo: ['head', 'spine_03', 'pelvis', 'thigh_l', 'calf_r'].map((o) => onde(o)) }; };
    const [reto, inclinado] = [pose('pronto'), pose('pronto_inclinado')];
    reto.corpo.forEach((p, i) => assert.ok(p.distanceTo(inclinado.corpo[i]) < 0.005, `${slug}: the body moves with the angle`));
    const q = inclinado.mao.multiply(reto.mao.invert());
    const [eixo, ang] = [new Vector3(q.x, q.y, q.z).normalize(), 2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180 / Math.PI];
    assert.ok(ang >= 15 && ang <= 20, `${slug}: launcher tilted ${ang.toFixed(0)} degrees`);
    assert.ok(eixo.x * Math.sign(q.w) > 0.97, `${slug}: launcher does not tilt nose down`);
  }
});

test('who watches keeps the fists closed in front of the chest (D-080)', async () => {
  for (const { slug, posar, onde, dist } of await modelos()) {
    for (const t of [0, 0.6, 1.2]) {
      posar('assistindo', t);
      for (const l of 'lr') {
        const [mao, ombro, bacia] = [onde(`hand_${l}`), onde(`upperarm_${l}`), onde('pelvis')];
        const braco = dist(`upperarm_${l}`, `lowerarm_${l}`) + dist(`lowerarm_${l}`, `hand_${l}`);
        assert.ok(mao.y < ombro.y + 0.05 && mao.y > bacia.y + 0.1 * braco && mao.z > ombro.z + 0.25 * braco, `${slug}: fist_${l} not at the chest at ${t} s`);
      }
    }
  }
});

test('the clothes swing with the launch and rest when the body rests (D-080)', async () => {
  for (const { slug, raiz, posar, onde } of await modelos()) {
    const panos = raiz.listNodes().map((n) => n.getName()).filter((n) => n.startsWith('pano_'));
    assert.equal(panos.length, slug.startsWith('prova-casaco') ? 20 : 14, slug); // a long coat has a second row of springs
    const local = (n) => { const no = raiz.listNodes().find((x) => x.getName() === n); return no.getTranslation(); };
    const passeio = (clipe, de, ate) => Math.max(...panos.map((n) => {
      const v = [];
      for (let q = de; q <= ate; q++) { posar(clipe, q / 30); v.push(local(n)); }
      return Math.max(...v.map((a) => Math.hypot(...a.map((x, i) => x - v[0][i]))));
    }));
    assert.ok(passeio('lancar', 10, 20) > 0.025, `${slug}: clothes stiff in the launch`);
    assert.ok(passeio('parado', 0, 30) < 0.012, `${slug}: clothes move with nobody moving`);
    assert.ok(Number.isFinite(onde(panos[0]).y));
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
      const [mao, dedo, indicador, mindinho] = ['hand_l', 'middle_01_l', 'index_01_l', 'pinky_01_l'].map((o) => onde(o));
      const palma = dedo.clone().sub(mao).cross(indicador.clone().sub(mindinho)).normalize();
      const barra = onde('cordao').sub(dedo.lerp(mao, 0.25)).normalize();
      assert.ok(palma.y < -0.9, `${slug}: palm not down in ${clipe}`);
      assert.ok(barra.x < -0.95 && Math.abs(barra.z) < 0.2, `${slug}: launcher not across the body in ${clipe}: ${barra.toArray()}`);
    }
  }
});

test('the released bey never rises over the launcher that is still going down', async () => {
  // Regression: it left while the hand was still dropping, and showed above the launcher for 3 frames.
  for (const { slug, posar, onde } of await modelos()) {
    for (let q = 8; q <= 21; q += 0.5) {
      posar('lancar', q / 30);
      const [bey, mao] = [onde('bey').y, onde('index_01_l').y];
      assert.ok(bey < mao + 0.005, `${slug}: bey ${((bey - mao) * 100).toFixed(1)} cm above the hand at frame ${q}`);
    }
  }
});

test('the sneakers have the shape of a real one: low round toe, collar that dips (D-077)', async () => {
  // Regression: rings stacked up to the ankle made a pyramid, half as wide as long at the toe.
  for (const { slug, vertices } of await modelos()) {
    const pe = ['tenis', 'sola'].flatMap((m) => [...vertices(m, 'foot_l', 0.5), ...vertices(m, 'ball_l', 0.5)]);
    const [de, ate] = [Math.max(...pe.map((p) => p.z)), Math.min(...pe.map((p) => p.z))];
    const c = de - ate;
    const fatia = (t) => pe.filter((p) => Math.abs((de - p.z) / c - t) < 0.03);
    const chao = Math.min(...pe.map((p) => p.y));
    const alto = (t) => (Math.max(...fatia(t).map((p) => p.y)) - chao) / c;
    const largo = (t) => { const x = fatia(t).map((p) => p.x); return (Math.max(...x) - Math.min(...x)) / c; };
    assert.ok(alto(0.1) < 0.26 && alto(0.2) < 0.26, `${slug}: toe too high`);
    assert.ok(alto(0.78) < alto(0.65) - 0.05 && alto(0.78) < alto(0.91) - 0.02, `${slug}: the collar does not dip at the ankle: ${[0.65, 0.78, 0.91].map((t) => alto(t).toFixed(3))}`);
    assert.ok(largo(0.34) < 0.44 && largo(0.34) > largo(0.65) && largo(0.1) > 0.3, `${slug}: print is not the one of a shoe`);
  }
});

test('the opening of the sneaker is filled up to the leg all around (D-081)', async () => {
  // Regression: seen from above, more than one shin fitted in it: 2 cm free on each side and behind.
  for (const { slug, vertices } of await modelos()) {
    const pe = vertices('sola', 'foot_l');
    const [chao, comp] = [Math.min(...pe.map((p) => p.y)), 0.295];
    const perna = vertices('legging', 'calf_l', 0.3);
    const forro = vertices('sola_linha', 'foot_l').filter((p) => p.y > chao + 0.26 * comp);
    const alto = Math.min(...forro.map((p) => p.y));
    const anel = perna.filter((p) => p.y > alto - 0.01 && p.y < alto + 0.04);
    const meio = (k) => (Math.max(...anel.map((p) => p[k])) + Math.min(...anel.map((p) => p[k]))) / 2;
    const [cx, cz] = [meio('x'), meio('z')];
    const setor = (lista, i, f) => lista.filter((p) => Math.floor(((Math.atan2(p.z - cz, p.x - cx) + Math.PI) / (2 * Math.PI)) * 8) % 8 === i).map((p) => Math.hypot(p.x - cx, p.z - cz)).reduce(f, 9 * (f(0, 1) === 0));
    for (let i = 0; i < 8; i++) {
      const sobra = setor(forro, i, (a, b) => Math.min(a, b)) - setor(anel, i, (a, b) => Math.max(a, b));
      assert.ok(sobra < 0.004, `${slug}: ${(sobra * 1000).toFixed(0)} mm free between the sneaker and the leg (side ${i})`);
    }
  }
});

test('the shirt falls straight: as wide at the waist as at the hem, which hugs the hips outside the shorts (D-073, D-081)', async () => {
  for (const { slug, onde, vertices } of await modelos()) {
    if (slug.startsWith('prova-casaco')) continue; // a long coat flares from the waist on purpose: it has tests of its own
    const pano = (material) => ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', ...Array.from({ length: 6 }, (_, i) => `pano_camisa_${i}`)].flatMap((o) => vertices(material, o, 0.3));
    const camisa = [...pano('jaqueta'), ...pano('painel'), ...pano('camiseta')]; // an open jacket goes around with the shirt inside it
    const barra = Math.min(...camisa.map((p) => p.y));
    const largura = (pontos, de, ate) => { const x = pontos.filter((p) => p.y > barra + de && p.y < barra + ate).map((p) => p.x); return Math.max(...x) - Math.min(...x); };
    const fundo = (pontos, de, ate) => { const z = pontos.filter((p) => p.y > barra + de && p.y < barra + ate).map((p) => p.z); return Math.max(...z) - Math.min(...z); };
    const calca = pano('calca');
    // Heights of the pilot: on a short body they fell on the shoulder instead of the chest.
    const k = Math.min(1, onde('upperarm_l').y / 1.215);
    const [cintura, busto] = [largura(camisa, 0.1 * k, 0.17 * k), largura(camisa, 0.26 * k, 0.29 * k)];
    // Regression: the waist was 20.7 cm wide over a hem of 26.7 cm.
    const bainha = largura(camisa, 0, 0.04);
    // Cut from flat panels (D-094): the side goes in one line from the chest to the hem.
    // Open in front it is no longer a tube, and rests a little on the waist.
    const aberta = slug.startsWith('prova-alta');
    assert.ok(cintura > bainha * (aberta ? 0.82 : 0.95) && cintura < bainha * 1.15, `${slug}: waist ${cintura.toFixed(3)} m, hem ${bainha.toFixed(3)} m`);
    // A straight side (user's rule) may be as wide at the waist as at the chest, never wider.
    assert.ok(busto > cintura * 0.99 && busto < cintura * 1.4, `${slug}: chest ${busto.toFixed(3)} m, waist ${cintura.toFixed(3)} m`);
    // The hem reaches the hips and hugs them, without going into the shorts.
    for (const medida of [largura, fundo]) {
      const folga = medida(camisa, 0, 0.02) - medida(calca, -0.02, 0);
      // Ease of a real shirt: 5 to 15 cm around the body (D-094), up to 45 mm across. The cloth simulation
      // lands some tenths of a millimetre apart from one run to the next: 1 mm for it.
      assert.ok(folga > -0.003 && folga < 0.046, `${slug}: hem ${(folga * 1000).toFixed(0)} mm wider than the shorts`);
    }
    const curta = barra - Math.min(...calca.map((p) => p.y));
    // Long trousers go down to the shoe: the measure only says something about shorts.
    assert.ok(curta < 0.29 || curta > 0.45, `${slug}: shirt too short`);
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
      const nu = Number.isFinite(antebraco(0.2, 0.4)); // under a long sleeve there is no skin to measure
      if (nu) assert.ok(antebraco(0.2, 0.4) > antebraco(0.9, 1) * 1.25, `${slug}: forearm_${m} is a pipe`);
      // Regression (D-089): "the wrists are thin", 15.5 mm of radius under a trained forearm.
      // Measured on the pilot, 1.6 m tall: a shorter body has a smaller wrist.
      if (nu) assert.ok(antebraco(0.9, 1) > 0.019 * Math.min(1, onde('upperarm_l').y / 1.215), `${slug}: thin wrist_${m}, ${(antebraco(0.9, 1) * 1000).toFixed(1)} mm`);
      // The middle of the forearm is never narrower than the wrist, seen from any side (user's rule, D-097).
      const largura = (de, fim) => {
        const [a, b] = [onde(`lowerarm_${m}`), onde(`hand_${m}`)];
        const eixo = b.clone().sub(a);
        const pontos = [...vertices('pele', `lowerarm_${m}`, 0.4), ...vertices('faixa', `lowerarm_${m}`, 0.4), ...vertices('luva', `lowerarm_${m}`, 0.4)]
          .filter((p) => { const t = p.clone().sub(a).dot(eixo) / eixo.lengthSq(); return t > de && t < fim; });
        const xs = pontos.map((p) => p.x), zs = pontos.map((p) => p.z);
        return [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)];
      };
      const [meioX, meioZ] = largura(0.42, 0.54), [pulsoX, pulsoZ] = largura(0.86, 0.98);
      if (nu) assert.ok(meioX >= pulsoX * 0.99 && meioZ >= pulsoZ * 0.99, `${slug}: forearm_${m} ${[meioX, meioZ].map((v) => (v * 1000).toFixed(0))} mm, wrist ${[pulsoX, pulsoZ].map((v) => (v * 1000).toFixed(0))} mm`);
      // Regression (D-089): "no biceps, triceps or shoulder". Middle of the upper arm against the shoulder and the forearm.
      const braco = (de, fim, material = 'jaqueta') => raio(material, `upperarm_${m}`, `lowerarm_${m}`, de, fim);
      if (slug === 'prova-base') {
        const [ombro, meio] = [braco(0.1, 0.3), braco(0.4, 0.5)];
        assert.ok(meio > ombro * 0.8 && meio < ombro * 1.02, `${slug}: biceps_${m} ${(meio * 1000).toFixed(0)} mm, shoulder ${(ombro * 1000).toFixed(0)} mm`);
        // Regression (D-097): a thin elbow between two bulges. Proportions of the reference: elbow as wide as the
        // forearm, biceps only a little wider.
        const cotovelo = (antebraco(-0.06, 0.08) + braco(0.92, 1.06, 'pele')) / 2;
        const biceps = braco(0.66, 0.78, 'pele');
        const largo = antebraco(0.2, 0.4);
        const medidas = `elbow ${(cotovelo * 1000).toFixed(1)}, biceps ${(biceps * 1000).toFixed(1)}, forearm ${(largo * 1000).toFixed(1)} mm`;
        assert.ok(cotovelo > largo * 0.81 && /* the arm the user approved on Tyson (D-119) */ cotovelo < largo * 1.08, `${slug}: elbow_${m}: ${medidas}`);
        assert.ok(biceps > largo * 0.95 && biceps < largo * 1.18, `${slug}: biceps_${m}: ${medidas}`);
      }
      if (Number.isFinite(perna(0.25, 0.4))) assert.ok(perna(0.25, 0.4) > perna(0, 0.08) * 1.15 && perna(0.25, 0.4) > perna(0.75, 0.9) * 1.8, `${slug}: calf_${m} without a muscle`);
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
    assert.ok(faixa((q) => q.r.y - q.ombro.y) > 0.04 && faixa((q) => q.l.y - q.ombro.y) > 0.04, `${slug}: the raised hands do not pump`);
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

test('the clip of the launch follows the angle the player chose (D-080)', () => {
  assert.equal(clipeDoAngulo('lancar', 0), 'lancar');
  assert.equal(clipeDoAngulo('lancar', 1), 'lancar_inclinado');
  assert.equal(clipeDoAngulo('pronto', 0.8), 'pronto_inclinado');
  assert.equal(clipeDoAngulo('assistindo', 1), 'assistindo');
});

test('launch sparks are the same every time, spread around and burn out (D-080)', async () => {
  // Regression: the late sparks fell together, like rain.
  const { EFEITO, faisca } = await import('../src/render/efeito-lancamento.js');
  assert.deepEqual(faisca(3, 0.1), faisca(3, 0.1));
  assert.equal(faisca(3, -0.01), null);
  for (let i = 0; i < 80; i++) {
    assert.equal(faisca(i, EFEITO.faiscas), null);
    assert.ok(faisca(i, 0.02).forca > faisca(i, 0.2).forca);
    for (let t = 0; t < EFEITO.faiscas; t += 0.05) assert.ok(!faisca(i, t) || Math.hypot(...faisca(i, t).pos) < 1.3, `spark ${i} too far`);
  }
  const tarde = Array.from({ length: 80 }, (_, i) => faisca(i, 0.5)).filter(Boolean);
  assert.ok(tarde.some((f) => f.pos[1] > 0) && tarde.some((f) => f.pos[1] < 0), 'every spark falls');
});

test('the launcher and the bey have sharp edges and real depth, unlike the body (D-083)', async () => {
  // Regression: everything was smoothed like skin, and the machined parts looked like soap.
  for (const { slug, raiz } of await modelos()) {
    const corpo = raiz.listNodes().find((n) => n.getSkin());
    const prims = Object.fromEntries(corpo.getMesh().listPrimitives().map((p) => [p.getMaterial().getName(), p]));
    // Share of the triangles lit as flat facets: the three normals agree.
    const facetas = (nome) => {
      const [n, idx] = [prims[nome].getAttribute('NORMAL'), prims[nome].getIndices()];
      let planas = 0;
      for (let i = 0; i < idx.getCount(); i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => n.getElement(idx.getScalar(i + k), []));
        const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
        if (dot(a, b) > 0.99 && dot(b, c) > 0.99) planas++;
      }
      return planas / (idx.getCount() / 3);
    };
    for (const nome of ['lancador', 'lancador_detalhe', 'bey', 'metal', 'grafite']) {
      assert.ok(facetas(nome) > 0.8, `${slug}: ${nome} only ${(facetas(nome) * 100).toFixed(0)}% faceted`);
      assert.ok(prims[nome].getMaterial().getBaseColorTexture() && prims[nome].getMaterial().getNormalTexture(), `${slug}: ${nome} without texture`);
    }
    assert.ok(facetas('pele') < 0.6, `${slug}: skin must stay smooth`);
    const pecas = ['lancador', 'lancador_detalhe', 'bey', 'bey_detalhe', 'metal', 'grafite'].reduce((t, m) => t + prims[m].getIndices().getCount() / 3, 0);
    assert.ok(pecas > 8000, `${slug}: only ${pecas} triangles of machined detail`);
  }
});

test('every contact sheet asks for clips, frames and framings that exist (D-084)', () => {
  for (const [id, { nome, colunas, fotos }] of Object.entries(FOLHAS)) {
    assert.ok(nome && colunas > 0 && fotos.length, id);
    for (const [clipe, quadro, graus, q] of fotos) {
      assert.ok(CLIPES[clipe] && quadro >= 0 && graus >= 0 && graus < 360, `${id}: ${clipe} ${quadro}`);
      assert.ok(typeof q === 'string' ? ENQUADRAMENTOS[q] : q.ossos.length && q.distancia > q.subir, `${id}: framing`);
    }
  }
});

test('the face has the bones of the expressions, with their measures, and the loose parts say what they are', async () => {
  // Regression: the custom properties were lost in the export and every expression looked the same.
  for (const { slug, raiz } of await modelos()) {
    const nos = new Map(raiz.listNodes().map((n) => [n.getName(), n]));
    for (const osso of ['mandibula', 'canto_l', 'canto_r', 'sobrancelha_l', 'sobrancelha_r', 'palpebra_l', 'palpebra_r']) {
      const ponta = nos.get(`face_${osso}`)?.getExtras().ponta;
      assert.ok(ponta && Math.hypot(...ponta) > 0.003, `${slug}: face_${osso} without its measure`);
    }
    const soltos = [...nos].filter(([n]) => n.startsWith('solto_'));
    assert.ok(soltos.length >= 6, `${slug}: hair in one block`);
    for (const [n, no] of soltos) assert.ok(no.getExtras().solto && Math.hypot(...no.getExtras().ponta) > 0.01, `${slug}: ${n} without its kind or tip`);
  }
});

test('to show the bey the arm is straight ahead, the feet wide apart and the top of the bey faces the opponent', async () => {
  const { Vector3 } = await import('three');
  for (const { slug, posar, onde, giro } of await modelos()) {
    posar('mostrando', 0);
    const [ombro, cotovelo, mao] = ['upperarm_r', 'lowerarm_r', 'hand_r'].map(onde);
    const reto = mao.distanceTo(ombro) / (ombro.distanceTo(cotovelo) + cotovelo.distanceTo(mao));
    assert.ok(reto > 0.97, `${slug}: bent arm, ${reto.toFixed(2)}`);
    assert.ok(mao.clone().sub(ombro).normalize().z > 0.9, `${slug}: the arm does not point ahead`);
    assert.ok(onde('foot_l').distanceTo(onde('foot_r')) > 1.2 * onde('upperarm_l').distanceTo(onde('upperarm_r')), `${slug}: feet too close`);
    assert.ok(onde('bey').distanceTo(mao) < 0.13, `${slug}: the bey is not in the hand`);
    posar('assistindo', 0); // spinning on the floor, top side up
    const doTopo = new Vector3(0, 1, 0).applyQuaternion(giro('bey').invert());
    posar('mostrando', 0);
    const topo = doTopo.applyQuaternion(giro('bey'));
    assert.ok(topo.z > 0.8, `${slug}: the top of the bey does not face the opponent (${topo.toArray().map((v) => v.toFixed(2))})`);
  }
});

test('the defeat ends on one knee, with the head down, and looks up again', async () => {
  assert.equal(CLIPES.derrota.depois, 'derrotado');
  for (const { slug, posar, onde } of await modelos()) {
    posar('parado', 0);
    const alto = onde('head').y;
    posar('derrotado', 0);
    const [baixo, joelho] = [onde('head').y, Math.min(onde('calf_l').y, onde('calf_r').y)];
    assert.ok(baixo < alto * 0.78, `${slug}: still standing`);
    assert.ok(joelho < 0.09, `${slug}: knee ${(joelho * 100).toFixed(1)} cm from the floor`);
  }
});

test('the short sleeve ends at the biceps and shows the elbow, with the seams of a sewn shirt (D-096)', async () => {
  // Regression: the sleeve covered the elbow, so neither the biceps nor the triceps could be seen.
  for (const { slug, vertices, onde } of await modelos()) {
    if (slug !== 'prova-base') continue;
    for (const m of 'lr') {
      const [a, b] = [onde(`upperarm_${m}`), onde(`lowerarm_${m}`)];
      const ao_longo = (p) => p.clone().sub(a).dot(b.clone().sub(a)) / b.distanceToSquared(a);
      const pele = vertices('pele', `upperarm_${m}`, 0.5).map(ao_longo);
      assert.ok(pele.length > 20 && Math.min(...pele) < 0.8, `${slug}: sleeve_${m} hides the biceps`);
      // Shoulder seam: over the trapezius, on top of the shoulder.
      const topo = [...vertices('jaqueta_linha', `clavicle_${m}`, 0.3), ...vertices('jaqueta_linha', `upperarm_${m}`, 0.3)].filter((p) => p.y > a.y + 0.02);
      assert.ok(topo.length > 6, `${slug}: no seam over shoulder_${m}`);
      // The seams meet at the armpit: none goes on over the front of the chest below it, as in the drawing of a shirt.
      const lateral = Math.max(...['spine_01', 'spine_02'].flatMap((o) => vertices('jaqueta', o, 0.5)).map((p) => Math.abs(p.x)));
      const solta = ['spine_01', 'spine_02', 'spine_03'].flatMap((o) => vertices('jaqueta_linha', o, 0.4))
        .filter((p) => p.x * a.x > 0 && p.z > a.z + 0.03 && p.y < a.y - 0.13 && Math.abs(p.x) < lateral - 0.02);
      assert.equal(solta.length, 0, `${slug}: armhole_${m} runs over the chest`);
    }
  }
});

test('the shoulder is outside of the chest and the armhole goes straight up from the side of the shirt (D-096)', async () => {
  // Regression: the joint sat inside the trunk and the seam ran 4 cm into the chest at the armpit.
  for (const { slug, vertices, onde } of await modelos()) {
    if (slug !== 'prova-base') continue;
    const camisa = ['spine_01', 'spine_02'].flatMap((o) => vertices('jaqueta', o, 0.5)).map((p) => Math.abs(p.x));
    const lateral = Math.max(...camisa);
    const ombro = Math.abs(onde('upperarm_l').x);
    assert.ok(ombro > lateral * 0.98, `${slug}: shoulder joint at ${(ombro * 100).toFixed(1)} cm, side of the shirt at ${(lateral * 100).toFixed(1)} cm`);
  }
});

test('the shirt is fullest high on the chest and falls straight, in front, behind and at the sides (D-097)', async () => {
  // Regression: from the side the front came out at the height of the liver; from behind the middle was a barrel.
  for (const { slug, vertices, onde } of await modelos()) {
    if (slug !== 'prova-base') continue;
    const camisa = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r'].flatMap((o) => [...vertices('jaqueta', o, 0.3), ...vertices('painel', o, 0.3)]);
    const ombro = onde('upperarm_l').y;
    const barra = Math.min(...camisa.map((p) => p.y));
    const faixa = (de, ate) => camisa.filter((p) => { const t = (p.y - barra) / (ombro - barra); return t > de && t < ate; });
    const frente = (de, ate) => Math.max(...faixa(de, ate).map((p) => p.z));
    const lado = (de, ate) => Math.max(...faixa(de, ate).map((p) => Math.abs(p.x)));
    const mm = (...v) => v.map((x) => (x * 1000).toFixed(0)).join(', ');
    assert.ok(frente(0.7, 0.85) >= frente(0.4, 0.6) - 0.001, `${slug}: front ${mm(frente(0.7, 0.85), frente(0.4, 0.6))} mm`);
    assert.ok(lado(0.4, 0.55) <= Math.max(lado(0.6, 0.7), lado(0.05, 0.2)) + 0.002, `${slug}: sides ${mm(lado(0.6, 0.7), lado(0.4, 0.55), lado(0.05, 0.2))} mm`);
  }
});

test('the chest is one wide flat plate and the side falls in one line from the armpit to the hem (D-097)', async () => {
  // Regression: the chest came forward to a single point and went back right below it, so in three quarters it read as
  // a breast; and the side of the shirt came out under the armpit, went in at the waist and only then fell straight.
  for (const { slug, vertices, onde } of await modelos()) {
    if (slug !== 'prova-base') continue;
    const camisa = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'thigh_l', 'thigh_r', ...Array.from({ length: 6 }, (_, i) => `pano_camisa_${i}`)].flatMap((o) => [...vertices('jaqueta', o, 0.3), ...vertices('painel', o, 0.3)]);
    const ombro = onde('upperarm_l').y;
    const barra = Math.min(...camisa.map((p) => p.y));
    const em = (y) => camisa.filter((p) => Math.abs(p.y - y) < 0.011);
    const frente = (h, x) => Math.max(...em(ombro + h).filter((p) => Math.abs(Math.abs(p.x) - x) < 0.012).map((p) => p.z));
    for (const x of [0, 0.03, 0.06, 0.09]) {
      const placa = [-0.02, -0.04, -0.06, -0.08, -0.1].map((h) => frente(h, x) * 1000);
      assert.ok(Math.max(...placa) - Math.min(...placa) < 5, `${slug}: chest at ${x * 1000} mm from the middle: ${placa.map((v) => v.toFixed(0))} mm`);
    }
    assert.ok(frente(-0.07, 0) - frente(-0.07, 0.09) < 0.006, `${slug}: round chest, ${((frente(-0.07, 0) - frente(-0.07, 0.09)) * 1000).toFixed(0)} mm back at the side`);
    const lado = (y) => Math.max(...em(y).map((p) => Math.abs(p.x))) * 1000;
    const [axila, base] = [ombro - 0.1, barra + 0.03];
    const [de, ate] = [lado(axila), lado(base)];
    assert.ok(de >= ate - 1 && de < ate * 1.08, `${slug}: side ${de.toFixed(0)} mm at the armpit, ${ate.toFixed(0)} mm at the hem`);
    // Close to the hips: 24 mm of ease on each side still jutted out.
    const quadril = Math.max(...['pelvis', 'spine_01', 'thigh_l', 'thigh_r', ...Array.from({ length: 6 }, (_, i) => `pano_camisa_${i}`)].flatMap((o) => vertices('calca', o, 0.3)).filter((p) => p.y < barra + 0.005 && p.y > barra - 0.02).map((p) => Math.abs(p.x))) * 1000;
    assert.ok(ate - quadril < 14, `${slug}: side ${(ate - quadril).toFixed(0)} mm out of the hips`);
    assert.ok(de < onde('upperarm_l').x * 1000 * 0.83, `${slug}: trunk ${de.toFixed(0)} mm at the armpit, shoulder joint at ${(onde('upperarm_l').x * 1000).toFixed(0)} mm`);
    for (const t of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) {
      const [l, reta] = [lado(axila + (base - axila) * t), de + (ate - de) * t];
      assert.ok(Math.abs(l - reta) < 2.5, `${slug}: side ${l.toFixed(1)} mm, the straight line passes at ${reta.toFixed(1)} mm (${t})`);
    }
  }
});
test('below the chest the front of the shirt falls without a step (D-097)', async () => {
  // Regression: under the plate of the chest the cloth went back most of the way to the belly in 5 cm. That step read
  // as a woman's breast at three quarters, on every character with a closed shirt.
  for (const { slug, vertices, onde } of await modelos()) {
    if (!['prova-base', 'prova-baixa'].includes(slug)) continue; // the other one wears an open jacket
    const camisa = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', ...Array.from({ length: 6 }, (_, i) => `pano_camisa_${i}`)].flatMap((o) => [...vertices('jaqueta', o, 0.3), ...vertices('painel', o, 0.3)]);
    const alto = onde('upperarm_l').y - 0.1;
    const baixo = Math.min(...camisa.map((p) => p.y)) + 0.04;
    for (const x of [0, 0.05, 0.09]) {
      const frente = (y) => Math.max(...camisa.filter((p) => Math.abs(p.y - y) < 0.011 && Math.abs(Math.abs(p.x) - x) < 0.014).map((p) => p.z)) * 1000;
      const queda = [];
      for (let y = alto; y - 0.05 >= baixo; y -= 0.025) queda.push(frente(y) - frente(y - 0.05));
      assert.ok(queda.length > 1, `${slug}: shirt too short to measure`);
      assert.ok(Math.max(...queda.slice(0, 2)) < 3.5, `${slug}: at ${x * 1000} mm from the middle the front goes back ${queda.map((q) => q.toFixed(0)).join(', ')} mm every 5 cm`);
    }
  }
});

test('the short sleeve keeps one width down to its hem (D-097)', async () => {
  // Regression: it went in right above the hem, as if tied to the arm.
  for (const { slug, vertices, onde } of await modelos()) {
    if (slug !== 'prova-base') continue;
    for (const m of 'lr') {
      const [a, b] = [onde(`upperarm_${m}`), onde(`lowerarm_${m}`)];
      const eixo = b.clone().sub(a);
      const raio = (de, ate) => {
        const r = vertices('jaqueta', `upperarm_${m}`, 0.5).map((p) => p.clone().sub(a)).filter((p) => { const t = p.dot(eixo) / eixo.lengthSq(); return t > de && t < ate; })
          .map((p) => p.sub(eixo.clone().multiplyScalar(p.dot(eixo) / eixo.lengthSq())).length()).sort((x, y) => x - y);
        return r[Math.floor(r.length * 0.6)];
      };
      const [alto, meio, barra] = [raio(0.25, 0.35), raio(0.36, 0.48), raio(0.5, 0.64)];
      assert.ok(Math.max(meio, barra) / Math.min(meio, barra) < 1.1 && alto / barra < 1.25, `${slug}: sleeve_${m} ${[alto, meio, barra].map((v) => (v * 1000).toFixed(0))} mm`);
    }
  }
});

test('a folded cuff goes around the arm without the skin coming through it', async () => {
  // Regression: the ring was centred on the back of the elbow, and the forearm came out through its front.
  for (const { slug, onde, vertices } of await modelos()) {
    for (const m of 'lr') {
      const ossos = [`upperarm_${m}`, `lowerarm_${m}`];
      const punho = ossos.flatMap((o) => vertices('gola', o, 0.5));
      if (!punho.length) continue; // only who has `punho_vira`
      const a = onde(`lowerarm_${m}`);
      const eixo = onde(`hand_${m}`).sub(a).normalize();
      const polar = (p) => { const v = p.clone().sub(a); const t = v.dot(eixo); return { t, v: v.addScaledVector(eixo, -t) }; };
      const anel = punho.map(polar);
      const [de, ate] = [Math.min(...anel.map((p) => p.t)), Math.max(...anel.map((p) => p.t))];
      const pele = ossos.flatMap((o) => vertices('pele', o, 0.5)).map(polar).filter((p) => p.t > de && p.t < ate);
      assert.ok(pele.length, `${slug}: no arm inside cuff_${m}`);
      for (const p of pele) {
        const lado = p.v.clone().normalize();
        const fora = Math.max(...anel.map((q) => q.v.dot(lado)));
        assert.ok(p.v.length() < fora, `${slug}: skin ${((p.v.length() - fora) * 1000).toFixed(1)} mm out of cuff_${m}`);
      }
    }
  }
});

test('a quilted jacket has its seams on the cloth, evenly apart', async () => {
  // Regression: a seam went from the trunk to the sleeve, and stretched like a string with the arms up.
  // Measured as it is seen, with the arms up: the seam of the armhole does cross from one to the other.
  const { Matrix4, Vector3 } = await import('three');
  for (const { slug, raiz, posar, no, vertices } of await modelos()) {
    posar('festejando', 0);
    const pele = raiz.listNodes().find((n) => n.getSkin()).getSkin();
    const ossos = pele.listJoints().map((j, i) => new Matrix4().fromArray(no(j.getName()).getWorldMatrix())
      .multiply(new Matrix4().fromArray(pele.getInverseBindMatrices().getElement(i, []))));
    let fio = 0;
    for (const prim of raiz.listNodes().find((n) => n.getSkin()).getMesh().listPrimitives().filter((q) => q.getMaterial().getName() === 'jaqueta_linha')) {
      const [pos, jun, pes, ind] = [...['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map((n) => prim.getAttribute(n)), prim.getIndices()];
      const ponto = (i) => {
        const [p, w] = [new Vector3(...pos.getElement(i, [])), pes.getElement(i, [])];
        return jun.getElement(i, []).reduce((s, j, k) => s.addScaledVector(p.clone().applyMatrix4(ossos[j]), w[k]), new Vector3());
      };
      const repouso = (a, b) => new Vector3(...pos.getElement(a, [])).distanceTo(new Vector3(...pos.getElement(b, [])));
      for (let t = 0; t < ind.getCount(); t += 3) {
        const v = [0, 1, 2].map((k) => ind.getScalar(t + k));
        for (let k = 0; k < 3; k++) fio = Math.max(fio, ponto(v[k]).distanceTo(ponto(v[(k + 1) % 3])) - repouso(v[k], v[(k + 1) % 3]));
      }
    }
    assert.ok(fio < 0.06, `${slug}: a seam stretches ${(fio * 100).toFixed(1)} cm between the sleeve and the trunk`);
    const linhas = ['spine_01', 'spine_02', 'spine_03'].flatMap((o) => vertices('jaqueta_linha', o, 0.5)).map((p) => p.y).sort((x, y) => x - y);
    if (!slug.startsWith('prova-baixa')) continue; // the dummy with `gomos`
    assert.ok(linhas.length > 100 && linhas.at(-1) - linhas[0] > 0.15, `${slug}: no quilted seams on the trunk`);
  }
});

test('an open jacket ends by the neck in one even line, not in torn scraps', async () => {
  // Measured on the sides of the neck: further ahead the lapel and the collar have corners of their own
  // (the first one at 42 mm: with the limit right on it, the test failed by chance).
  // Regression: whole faces were taken out around the neck, and the edge they left showed as red scraps over the skin.
  for (const { slug, raiz, repouso } of await modelos()) {
    if (!slug.startsWith('prova-alta')) continue; // the dummy with `abertura`
    const pescoco = repouso('neck_01');
    const corpo = raiz.listNodes().find((n) => n.getSkin());
    const [lados, onde] = [new Map(), new Map()];
    for (const prim of corpo.getMesh().listPrimitives().filter((q) => q.getMaterial().getName() === 'jaqueta')) {
      const [pos, ind] = [prim.getAttribute('POSITION'), prim.getIndices()];
      const chave = (i) => { const p = pos.getElement(i, []); const c = p.map((x) => Math.round(x * 4000)).join(); onde.set(c, p); return c; };
      for (let t = 0; t < ind.getCount(); t += 3) {
        const v = [0, 1, 2].map((k) => chave(ind.getScalar(t + k)));
        for (let k = 0; k < 3; k++) { const e = [v[k], v[(k + 1) % 3]].sort().join('|'); lados.set(e, (lados.get(e) ?? 0) + 1); }
      }
    }
    const vizinhos = new Map();
    for (const [e, n] of lados) if (n === 1) {
      const [a, b] = e.split('|');
      vizinhos.set(a, [...(vizinhos.get(a) ?? []), b]);
      vizinhos.set(b, [...(vizinhos.get(b) ?? []), a]);
    }
    let [total, tortos] = [0, 0];
    for (const [c, vs] of vizinhos) {
      const p = onde.get(c);
      if (vs.length !== 2 || p[1] < pescoco.y - 0.03 || p[2] < pescoco.z || p[2] > pescoco.z + 0.038 || Math.hypot(p[0], p[2] - pescoco.z) > 0.125) continue;
      const [a, b] = vs.map((v) => onde.get(v).map((x, k) => x - p[k]));
      total++;
      if ((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b)) > -0.5) tortos++; // turns more than 60 degrees
    }
    assert.ok(total > 10, `${slug}: edge of the jacket not found (${total})`);
    assert.ok(tortos <= 1, `${slug}: ${tortos} of ${total} points of the edge are torn`);
  }
});

/** Gap in meters, at the middle of the chest, between the ribbed neck of the T-shirt (the highest loose piece) and the cloth under it. */
function vaoDoDecote(raiz) {
  const pai = new Map();
  const raizDe = (k) => { while (pai.get(k) !== k) k = pai.get(k); return k; };
  const onde = new Map();
  const corpo = raiz.listNodes().find((n) => n.getSkin());
  for (const prim of corpo.getMesh().listPrimitives().filter((q) => q.getMaterial().getName() === 'camiseta')) {
    const [pos, ind] = [prim.getAttribute('POSITION'), prim.getIndices()];
    const chave = (i) => { const p = pos.getElement(i, []); const k = p.map((x) => Math.round(x * 4000)).join(); if (!pai.has(k)) { pai.set(k, k); onde.set(k, p); } return k; };
    for (let t = 0; t < ind.getCount(); t += 3) {
      const v = [0, 1, 2].map((k) => raizDe(chave(ind.getScalar(t + k))));
      pai.set(v[1], raizDe(v[0]));
      pai.set(raizDe(v[2]), raizDe(v[0]));
    }
  }
  const pecas = new Map();
  for (const [k, p] of onde) if (Math.abs(p[0]) < 0.03) pecas.set(raizDe(k), [...(pecas.get(raizDe(k)) ?? []), p[1]]);
  const [friso, ...pano] = [...pecas.values()].sort((a, b) => Math.max(...b) - Math.max(...a));
  return friso && pano.length ? Math.min(...friso) - Math.max(...pano.flat()) : null;
}

test('the ribbed neck of the T-shirt lies on the edge of the cloth, however low the neckline is', async () => {
  // Regression: with a deep `abertura.decote` the search for the cloth ended half way, and the rib floated as a strip over the bare chest.
  for (const { slug, raiz } of await modelos()) {
    if (!slug.startsWith('prova-alta')) continue; // the dummy with `abertura`
    const vao = vaoDoDecote(raiz);
    assert.ok(vao !== null, `${slug}: rib or T-shirt not found`);
    assert.ok(vao < 0.012, `${slug}: the rib is ${(vao * 1000).toFixed(0)} mm above the cloth`);
  }
});

test('the seam of the armhole is where the color of the sleeve begins (D-107)', async () => {
  // Regression: the seam ran 3 cm inside the trunk, away from the change of color that shows the right place.
  for (const { slug, raiz, repouso } of await modelos()) {
    if (!['prova-alta', 'prova-baixa'].includes(slug)) continue; // both have `mangas_de_cor`: one with the sleeve set in at the shoulder, the other raglan
    const pontos = (material) => raiz.listNodes().find((n) => n.getSkin()).getMesh().listPrimitives().filter((q) => q.getMaterial().getName() === material)
      .flatMap((q) => { const pos = q.getAttribute('POSITION'); return Array.from({ length: pos.getCount() }, (_, i) => pos.getElement(i, [])); });
    const chave = (p) => p.map((x) => Math.round(x * 4000)).join();
    const manga = new Set(pontos('manga').map(chave));
    // Above the hollow of the armpit, where the seam is left open or it would stretch like a string.
    const divisa = pontos('jaqueta').filter((p) => manga.has(chave(p)) && p[1] > repouso('upperarm_l').y - 0.05);
    const linha = pontos('jaqueta_linha');
    const longe = divisa.map((p) => Math.min(...linha.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))).sort((a, b) => a - b);
    assert.ok(divisa.length > 40, `${slug}: no change of color at the sleeves`);
    const quase = longe[Math.floor(longe.length * 0.9)];
    assert.ok(quase < 0.006, `${slug}: the seam is ${(quase * 1000).toFixed(0)} mm away from the change of color`);
  }
});

test('a V neck comes down in two straight lines to a point, and the back stays round', async () => {
  // Regression: the collar of the anime shirt is a V, and it had come out as a round crew neck.
  for (const { slug, raiz, repouso } of await modelos()) {
    if (!slug.startsWith('prova-baixa')) continue; // the dummy with `gola.v`
    const [px, , pz] = repouso('neck_01');
    const gola = raiz.listNodes().find((n) => n.getSkin()).getMesh().listPrimitives().filter((q) => q.getMaterial().getName() === 'azul')
      .flatMap((q) => { const pos = q.getAttribute('POSITION'); return Array.from({ length: pos.getCount() }, (_, i) => pos.getElement(i, [])); });
    const frente = gola.filter((p) => p[2] > pz + 0.035);
    const bico = Math.min(...frente.map((p) => p[1]));
    assert.ok(Math.abs(frente.find((p) => p[1] === bico)[0] - px) < 0.004, `${slug}: the point is not in the middle`);
    // Half width of the outer edge going up from the point: it doubles in a V, and in a round neck it opens at once.
    const meia = (h) => Math.max(...frente.filter((p) => p[1] < bico + h).map((p) => Math.abs(p[0] - px)));
    const abre = meia(0.02) / meia(0.045);
    assert.ok(abre < 0.6, `${slug}: round neck (${abre.toFixed(2)})`);
    const costas = Math.min(...gola.filter((p) => p[2] < pz - 0.035 && Math.abs(p[0] - px) < 0.06).map((p) => p[1]));
    assert.ok(costas > bico + 0.01, `${slug}: the back is as low as the front`);
  }
});

test('the elbow gets its volume back within the same reach it was smoothed', async () => {
  // Regression: the reach was a fixed 70 mm and the smoothed area followed the height, so a short body (Daichi) got a
  // ledge around the arm. The bare arm is not in the versioned models, so this checks the generator itself.
  const { readFile } = await import('node:fs/promises');
  const fonte = await readFile(new URL('../scripts/blender/detalhe.py', import.meta.url), 'utf8');
  const dobra = fonte.slice(fonte.indexOf('# The fold of the elbow'), fonte.indexOf("print(f'COTOVELO"));
  assert.match(dobra, /\.length < raio /);
  assert.match(dobra, /d\.length \/ raio\)/);
});

test('a hanging round cord carries its frame along and never pinches', async () => {
  // Regression: the frame of each ring came from the vertical alone. A braid that crossed the vertical turned 180
  // degrees from one ring to the next and closed like a twisted sausage. Only the local cast has a braid.
  const { readFile } = await import('node:fs/promises');
  const fonte = await readFile(new URL('../scripts/blender/personagem.py', import.meta.url), 'utf8');
  const tubo = fonte.slice(fonte.indexOf('def tubo('), fonte.indexOf('def medida('));
  assert.match(tubo, /u = antes - d \* antes\.dot\(d\)/);
});

test('the mouth of a new character sits between the nose and the chin, not on the chin (D-117)', async () => {
  // Regression: at 82% of the way from the eyes to the chin the face had no chin, and a shout ate it.
  if (!process.env.MODELOS_3D) return; // the measured faces are the dummies of `npm run art:prova`
  const { cabecaDoModelo, medirRosto } = await import('../scripts/lib/rosto-medidas.js');
  for (const slug of ['prova-base', 'prova-alta', 'prova-baixa']) {
    const { boca, nariz } = medirRosto(await cabecaDoModelo(`${PUBLICO}/3d/personagens/${slug}.glb`));
    assert.ok(boca > 0.54 && boca < 0.72, `${slug}: mouth at ${(boca * 100).toFixed(0)}% of the way to the chin`);
    assert.ok(nariz < boca - 0.12, `${slug}: nose at ${(nariz * 100).toFixed(0)}%, mouth at ${(boca * 100).toFixed(0)}%`);
  }
});

// The bare body (`--corpo`) of the dummies, cut down the middle and seen from behind (D-119).
async function corposDaProva() {
  const { readdir } = await import('node:fs/promises');
  const { lerModelo } = await import('../scripts/lib/rosto-medidas.js');
  const pasta = `${PUBLICO}/3d/corpos`;
  const nomes = (await readdir(pasta)).filter((f) => f.endsWith('.glb'));
  assert.ok(nomes.length >= 4, 'the prova also makes the bare bodies');
  return Promise.all(nomes.map(async (n) => ({ nome: n, ...(await lerModelo(`${pasta}/${n}`)) })));
}
const pontosNaAltura = (tris, y) => tris.flatMap(({ tri }) => tri.map((a, i) => [a, tri[(i + 1) % 3]])
  .filter(([a, b]) => (a.y - y) * (b.y - y) < 0)
  .map(([a, b]) => { const t = (y - a.y) / (b.y - a.y); return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }; }));

test('the nape goes from the back up to the skull in one line, with no lump behind the neck (D-119)', async () => {
  // Regression: the base of the bare neck stood 2 to 4 cm behind the back and came in again under the hair.
  if (!process.env.MODELOS_3D) return;
  for (const { nome, partes, juntas } of await corposDaProva()) {
    const pele = partes.filter((p) => p.material === 'pele');
    const pe = juntas.neck_01.y;
    const fundo = (y) => Math.min(...pontosNaAltura(pele, y).filter((p) => Math.abs(p.x) < 0.012).map((p) => p.z));
    const [baixo, alto] = [fundo(pe - 0.06), fundo(pe + 0.03)];
    for (let d = -0.05; d < 0.03; d += 0.005) {
      const reta = baixo + ((alto - baixo) * (d + 0.06)) / 0.09;
      assert.ok(fundo(pe + d) > reta - 0.005, `${nome}: at ${(d * 1000).toFixed(0)} mm the nape stands ${((reta - fundo(pe + d)) * 1000).toFixed(0)} mm out`);
    }
  }
});

/** How far the cut rim of the trunk stands out of the neck at the throat, in metres (negative: it is hidden inside). */
function bordaDaGarganta({ partes, juntas }) {
  const pele = partes.filter((p) => p.material === 'pele');
  const chave = (v) => [v.x, v.y, v.z].map((n) => Math.round(n * 1e5)).join();
  const arestas = new Map();
  for (const { tri } of pele) {
    tri.forEach((a, i) => {
      const b = tri[(i + 1) % 3];
      const k = [chave(a), chave(b)].sort().join('|');
      arestas.set(k, [...(arestas.get(k) ?? []), a]);
    });
  }
  const pe = juntas.neck_01.y;
  const borda = [...arestas.values()].filter((l) => l.length === 1).map(([v]) => v)
    .filter((v) => Math.abs(v.x) < 0.02 && v.z > juntas.neck_01.z + 0.02 && v.y > pe - 0.01 && v.y < pe + 0.025);
  // The surface in front of each point of the rim, beside it.
  const sobra = (v) => v.z - Math.max(...pontosNaAltura(pele.filter(({ tri }) => !tri.some((t) => chave(t) === chave(v))), v.y)
    .filter((p) => Math.abs(p.x - v.x) < 0.006).map((p) => p.z));
  return Math.max(...borda.map(sobra));
}

test('with garganta_lisa the cut rim of the trunk hides inside the neck, not as torn skin at the throat', async () => {
  if (!process.env.MODELOS_3D) return;
  const corpos = await corposDaProva();
  const liso = corpos.find(({ nome }) => nome.startsWith('prova-cabeca'));
  assert.ok(liso, 'the dummy with garganta_lisa');
  const fora = bordaDaGarganta(liso);
  assert.ok(fora < -0.002, `the rim stands ${(fora * 1000).toFixed(1)} mm out of the throat`);
});

test('the back opens from the waist to the armpits and the shoulder has a back (D-119)', async () => {
  // Regression: the trunk was as wide at the armpits as at the waist, and from the side the shoulder was flat behind.
  if (!process.env.MODELOS_3D) return;
  for (const { nome, partes, juntas } of await corposDaProva()) {
    const [ombro, k] = [juntas.upperarm_l, juntas.upperarm_l.y / 1.215];
    const pele = partes.filter((p) => p.material === 'pele');
    const tronco = pele.filter(({ tri }) => tri.every((v) => /^spine/.test(v.osso)));
    const largo = (h) => Math.max(...pontosNaAltura(tronco, ombro.y + h * k).map((p) => Math.abs(p.x)));
    assert.ok(largo(-0.12) > largo(-0.23) * 1.06, `${nome}: ${largo(-0.12)} at the armpits, ${largo(-0.23)} at the waist`);
    // Regression: the arm was a tube, as wide at the elbow as at the biceps.
    const cotovelo = juntas.lowerarm_l;
    const eixo = cotovelo.clone().sub(ombro);
    const grosso = (t) => {
      const ds = pele.flatMap(({ tri }) => tri).filter((v) => v.osso === 'upperarm_l').map((v) => ombro.clone().set(v.x, v.y, v.z).sub(ombro))
        .map((d) => ({ t: d.dot(eixo) / eixo.lengthSq(), d })).filter((q) => Math.abs(q.t - t) < 0.05).map((q) => q.d.addScaledVector(eixo, -q.t).length());
      return ds.reduce((a, b) => a + b, 0) / ds.length;
    };
    assert.ok(grosso(0.55) > grosso(0.93) * 1.06, `${nome}: biceps ${(grosso(0.55) * 1000).toFixed(1)} mm, elbow ${(grosso(0.93) * 1000).toFixed(1)} mm`);
    const braco = pele.filter(({ tri }) => tri.some((v) => v.osso === 'upperarm_l'));
    const tras = Math.min(...braco.flatMap(({ tri }) => tri).filter((v) => Math.abs(v.y - ombro.y) < 0.05 * k && v.x > ombro.x * 0.9).map((v) => v.z));
    assert.ok(ombro.z - tras > 0.044 * k, `${nome}: the back of the deltoid is ${((ombro.z - tras) * 1000).toFixed(0)} mm behind the joint`);
  }
});

test('the hair covers the brow, never the other way round (D-122)', async () => {
  // Regression: the brow stood 1 cm out of the skin and came through the locks, whose roots lie closer to it.
  if (!process.env.MODELOS_3D) return;
  const { sobrancelhaSobreCabelo } = await import('../scripts/lib/rosto-medidas.js');
  for (const { nome, partes } of await corposDaProva()) {
    const sobre = sobrancelhaSobreCabelo(partes);
    assert.ok(sobre < 0.03, `${nome}: ${(sobre * 100).toFixed(0)}% of the brow is drawn over the hair`);
  }
});

test('a sheet with `rosto.sobrancelha: false` draws no brow', async () => {
  // Regression: Robert has none in the anime, and even at no width a thin line was left over the eye.
  if (!process.env.MODELOS_3D) return;
  for (const { nome, partes } of await corposDaProva()) {
    const tem = partes.some(({ tri }) => tri.some((v) => v.osso.startsWith('face_sobrancelha')));
    assert.equal(tem, !nome.includes('prova-alta'), nome);
  }
});

test('only the front of the cut rim sinks into the throat: at the sides it left a flap by the neck', async () => {
  if (!process.env.MODELOS_3D) return;
  const { partes, juntas } = (await corposDaProva()).find(({ nome }) => nome.startsWith('prova-cabeca'));
  const chave = (v) => [v.x, v.y, v.z].map((n) => Math.round(n * 1e5)).join();
  const [arestas, pe] = [new Map(), juntas.neck_01];
  for (const { tri } of partes.filter((p) => p.material === 'pele')) {
    tri.forEach((a, i) => {
      const k = [chave(a), chave(tri[(i + 1) % 3])].sort().join('|');
      arestas.set(k, [...(arestas.get(k) ?? []), a]);
    });
  }
  const raio = (v) => Math.hypot(v.x, v.z - pe.z);
  const borda = [...arestas.values()].filter((l) => l.length === 1).map(([v]) => v).filter((v) => Math.abs(v.y - pe.y) < 0.05 && raio(v) < 0.12);
  const medio = (de, ate) => { // 0 degrees is the front, 90 the side
    const vs = borda.filter((v) => { const g = (Math.atan2(Math.abs(v.x), v.z - pe.z) * 180) / Math.PI; return g >= de && g < ate; });
    assert.ok(vs.length > 4, 'rim of the trunk not found');
    return vs.reduce((s, v) => s + raio(v), 0) / vs.length;
  };
  const parte = medio(50, 70) / medio(70, 110);
  assert.ok(parte > 0.88, `at 60 degrees the rim has ${(parte * 100).toFixed(0)}% of the radius of the side`);
});

test('narrow trousers never thin the leg: the cloth stays over the approved body (D-128)', async () => {
  // Regression: a width under 1 pulled the thigh in with the cloth, and the dressed leg was thinner than the bare one.
  if (!process.env.MODELOS_3D) return;
  const { lerModelo } = await import('../scripts/lib/rosto-medidas.js');
  const nu = (await corposDaProva()).find(({ nome }) => nome.startsWith('prova-alta'));
  const vestido = await lerModelo(`${PUBLICO}/3d/personagens/prova-alta.glb`);
  const { thigh_l: a, calf_l: b } = nu.juntas;
  for (const t of [0.4, 0.6, 0.8]) {
    const [y, cx] = [a.y + (b.y - a.y) * t, a.x + (b.x - a.x) * t];
    const largura = ({ partes }) => {
      const xs = pontosNaAltura(partes, y).filter((p) => p.x > 0.004 && Math.abs(p.x - cx) < 0.16).map((p) => p.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    const [n, v] = [largura(nu), largura(vestido)];
    // The bare model wears the shorts of the preview, whose hem hangs some millimeters off the thigh.
    assert.ok(v > n - (t < 0.7 ? 0.008 : 0.004), `at ${t * 100}% of the thigh: ${(n * 1000).toFixed(0)} mm bare, ${(v * 1000).toFixed(0)} mm dressed`);
  }
});

test('a strap on the thigh follows the leg, not the hem of the shirt', async () => {
  // Regression: the straps of Tala have a color of the shirt, so they swung with its hem and sank in the trousers.
  if (!process.env.MODELOS_3D) return;
  const { lerModelo } = await import('../scripts/lib/rosto-medidas.js');
  const { partes, juntas } = await lerModelo(`${PUBLICO}/3d/personagens/prova-alta.glb`);
  const [alto, baixo] = [juntas.thigh_l.y, juntas.calf_l.y];
  const tira = partes.filter((p) => p.material === 'azul').flatMap((p) => p.tri).filter((v) => v.y < alto - 0.4 * (alto - baixo) && v.y > baixo);
  assert.ok(tira.length > 100, 'strap not found');
  const soltos = tira.filter((v) => !v.osso.startsWith('thigh_')).length;
  assert.equal(soltos, 0, `${soltos} of ${tira.length} points follow another bone`);
});

test('the drawn shine is a thin V, open at the top (D-131)', async () => {
  // Regression: cut without its normal, the concave shape came out as a filled triangle.
  if (!process.env.MODELOS_3D) return;
  const { partes } = (await corposDaProva()).find(({ nome }) => nome.startsWith('prova-cabeca'));
  const v = partes.filter((p) => p.material === 'reflexo');
  assert.ok(v.length > 50, 'shine not found');
  const area = v.reduce((s, { tri: [a, b, c] }) => s + Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2, 0);
  const pts = v.flatMap(({ tri }) => tri);
  const [xs, ys] = [pts.map((p) => p.x), pts.map((p) => p.y)];
  const caixa = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  assert.ok(area < 0.45 * caixa, `the V fills ${((area / caixa) * 100).toFixed(0)}% of its box`);
});

test('the drawn hairline keeps its point in the middle, with skin at both sides (D-131)', async () => {
  // Regression: whole squares of the grid were left out, so the teeth came out blunt and with crumbs of hair.
  if (!process.env.MODELOS_3D) return;
  const { partes } = (await corposDaProva()).find(({ nome }) => nome.startsWith('prova-cabeca'));
  const casca = partes.filter((p) => p.material === 'raspado' && p.tri.every((v) => v.osso === 'head')).flatMap(({ tri }) => tri);
  const frente = Math.max(...casca.map((v) => v.z));
  const [meia] = [Math.max(...casca.map((v) => Math.abs(v.x)))];
  const baixo = (x) => Math.min(...casca.filter((v) => v.z > frente * 0.35 && Math.abs(v.x - x * meia) < 0.03 * meia).map((v) => v.y));
  for (const s of [-1, 1]) assert.ok(baixo(s * 0.4) - baixo(0) > 0.15 * meia, `side ${s}: the point is ${((baixo(s * 0.4) - baixo(0)) * 1000).toFixed(0)} mm deep`);
});

test('the back of a long coat hangs whole: it was pulled in between the legs and tore (D-131)', async () => {
  if (!process.env.MODELOS_3D) return;
  const { lerModelo } = await import('../scripts/lib/rosto-medidas.js');
  const { partes, juntas } = await lerModelo(`${PUBLICO}/3d/personagens/prova-casaco.glb`);
  const pano = partes.filter((p) => p.material === 'jaqueta');
  for (const d of [0.08, 0.13, 0.18]) {
    const corte = pontosNaAltura(pano, juntas.thigh_l.y - d);
    const tras = (x) => Math.min(...corte.filter((p) => Math.abs(p.x - x) < 0.012).map((p) => p.z));
    const [meio, lado] = [tras(0), (tras(-0.05) + tras(0.05)) / 2];
    assert.ok(meio < lado + 0.012, `${d * 100} cm under the hip the middle is ${((meio - lado) * 1000).toFixed(0)} mm in`);
  }
});

test('a long coat has one layer of cloth: its halves crossed in the middle and opened in a slit (D-131)', async () => {
  // Regression: `musculos` pushed the hem out from each thigh, and the two sides went through each other.
  if (!process.env.MODELOS_3D) return;
  const { lerModelo } = await import('../scripts/lib/rosto-medidas.js');
  const { partes, juntas } = await lerModelo(`${PUBLICO}/3d/personagens/prova-casaco.glb`);
  const pano = partes.filter((p) => ['jaqueta', 'manga', 'contorno'].includes(p.material));
  for (const d of [0.08, 0.12, 0.16, 0.2]) {
    const y = juntas.thigh_l.y - d;
    const cortes = pano.map(({ tri }) => tri.flatMap((a, i) => {
      const b = tri[(i + 1) % 3];
      const t = (y - a.y) / (b.y - a.y);
      return (a.y - y) * (b.y - y) < 0 ? [{ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }] : [];
    })).filter((q) => q.length === 2 && q[0].z < -0.02);
    for (const x of [-0.0201, -0.0101, 0.0001, 0.0101, 0.0201]) {
      const camadas = cortes.filter(([a, b]) => (a.x - x) * (b.x - x) < 0).length;
      assert.ok(camadas <= 1, `${d * 100} cm under the hip, x ${x}: ${camadas} layers of cloth`);
    }
  }
});

test('the band around the armhole is one closed ring of even width (D-131)', async () => {
  // Regression: drawn along the cloth it turned with the folds and stopped at the armpit, in torn pieces of white.
  if (!process.env.MODELOS_3D) return;
  const { lerModelo } = await import('../scripts/lib/rosto-medidas.js');
  const { partes, juntas } = await lerModelo(`${PUBLICO}/3d/personagens/prova-casaco.glb`);
  for (const [l, s] of [['l', 1], ['r', -1]]) {
    const o = juntas[`upperarm_${l}`];
    const centro = { x: o.x + s * 0.024, y: o.y - 0.012 };
    const faixa = partes.filter((p) => p.material === 'manga' && p.tri.every((v) => Math.hypot(v.x - centro.x, v.y - centro.y, v.z - o.z) < 0.16)).flatMap(({ tri }) => tri);
    assert.ok(faixa.length, `${l}: no band`);
    const setores = new Set(faixa.map((v) => Math.floor(((Math.atan2(v.z - o.z, v.y - centro.y) + Math.PI) / (2 * Math.PI)) * 11.999)));
    assert.equal(setores.size, 12, `${l}: the band covers ${setores.size} of 12 parts of the round`);
    const larguras = faixa.map((v) => s * (v.x - centro.x) + 0.12 * (v.y - centro.y));
    assert.ok(Math.max(...larguras) - Math.min(...larguras) < 0.036, `${l}: the band is ${((Math.max(...larguras) - Math.min(...larguras)) * 1000).toFixed(0)} mm wide`);
  }
});
