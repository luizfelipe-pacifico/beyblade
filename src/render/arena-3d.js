// A 3D arena with its scenario on a canvas (D-127, D-129), two real beys and the two bladers on their marks.
// It only draws; the screen decides (app/design-system/arenas-3d).
import {
  AnimationMixer, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Fog, FrontSide, HemisphereLight, MeshBasicMaterial, MOUSE, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, Plane, PMREMGenerator, Points, PointsMaterial, Scene, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { alturaDoPiso, ARENAS_3D, inclinacaoDoPiso, LUZ_BASE, vistaDa } from '../content/arenas-3d.js';
import { retrato, roster } from '../content/roster.js';
import { indice3d, modelo3d, PASTAS_3D } from '../content/personagens-3d.js';
import { Placar3D } from './placar-3d.js';

const DPR_MAX = 1.5;
// Bey of the player and the opponent: position on the plan, in meters.
const BEYS = [{ slug: 'dragoon-g', x: 0.03, z: 0.42 }, { slug: 'dranzer-g', x: -0.06, z: -0.12 }];
const BLADERS = ['tyson-granger', 'kai-hiwatari'];
const FLOCOS = 700;
const PASSO = 2.4; // m/s of the camera with the keys
const TECLAS = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };

export class Arena3D {
  constructor(canvas) {
    this.canvas = canvas;
    const r = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer = r;
    r.toneMapping = NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_MAX));
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(37, 1, 0.03, 160);
    // Mouse: left turns, right (or Shift + left) moves, wheel zooms. Touchpad: drag turns, two fingers or the pinch zoom,
    // and the "move" mode of the screen makes the same drag move the camera.
    this.controles = new OrbitControls(this.camera, canvas);
    Object.assign(this.controles, { enableDamping: true, minDistance: 0.15, maxDistance: 14, maxPolarAngle: Math.PI * 0.56, screenSpacePanning: true, zoomToCursor: true });
    this.sol = new DirectionalLight('#fff', 1);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.hemisferio = new HemisphereLight('#fff', '#777', 1);
    this.scene.add(this.sol, this.sol.target, this.hemisferio);
    const pmrem = new PMREMGenerator(r);
    this.ambiente = pmrem.fromScene(new RoomEnvironment(), 0.03);
    pmrem.dispose();
    this.scene.environment = this.ambiente.texture;
    this.plano = new Plane(new Vector3(0, 0, -1), 0); // hides the half near the camera
    this.beys = [];
    this.bladers = [];
    this.mixers = [];
    this.altura = 0;
    this.teclas = new Set();
    this.quadro = this.quadro.bind(this);
    this.tecla = (e) => {
      const t = e.key.toLowerCase();
      if (!Object.hasOwn(TECLAS, t) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.type === 'keydown') { this.teclas.add(t); e.preventDefault(); } else this.teclas.delete(t);
    };
    this.soltar = () => this.teclas.clear();
    canvas.addEventListener('keydown', this.tecla);
    canvas.addEventListener('keyup', this.tecla);
    canvas.addEventListener('blur', this.soltar);
  }

  iluminar(slug) {
    const { sol, cor, forca, ambiente, reflexo, nevoa, fundo, neve } = ARENAS_3D[slug].luz ?? LUZ_BASE;
    const alcance = slug === 'prototipo' ? 1.2 : 9;
    this.sol.position.set(...sol);
    this.sol.color.set(cor);
    this.sol.intensity = forca;
    Object.assign(this.sol.shadow.camera, { left: -alcance, right: alcance, top: alcance, bottom: -alcance, near: 0.3, far: slug === 'prototipo' ? 6 : 34 });
    this.sol.shadow.bias = slug === 'prototipo' ? -0.0005 : -0.0012;
    this.sol.shadow.normalBias = slug === 'prototipo' ? 0.004 : 0.035;
    this.hemisferio.color.set(ambiente[0]);
    this.hemisferio.groundColor.set(ambiente[1]);
    this.hemisferio.intensity = ambiente[2];
    this.scene.environmentIntensity = reflexo;
    this.scene.fog = nevoa ? new Fog(...nevoa) : null;
    this.scene.background = fundo ? new Color(fundo) : null;
    if (neve) {
      const p = Float32Array.from({ length: FLOCOS * 3 }, (_, i) => (i % 3 === 1 ? Math.random() * 6 : (Math.random() - 0.5) * 12));
      this.neve = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(p, 3)), new PointsMaterial({ color: '#fff', size: 0.035, transparent: true, opacity: 0.85 }));
      this.scene.add(this.neve);
    }
  }

  // The names of the materials come from scripts/blender/arenas/kit.py.
  preparar(o, base) {
    if (o.name === 'placar') { this.quadroPlacar = new Placar3D(o); return; }
    const m = o.material;
    if (/^(ceu|tela)/.test(m.name)) {
      o.material = new MeshBasicMaterial({ name: m.name, map: m.map, color: m.name === 'ceu' ? '#fff' : m.color, side: DoubleSide, fog: false, toneMapped: m.name !== 'ceu' });
      m.dispose();
      return;
    }
    if (m.map) m.map.anisotropy = 8;
    if (m.name.startsWith('recorte')) Object.assign(m, { transparent: false, alphaTest: 0.45, depthWrite: true });
    else if (m.opacity < 1) { m.depthWrite = false; o.renderOrder = 1; }
    if (base) m.side = DoubleSide;
    // Roof, glass and walls seen from the inside must not shut the light out.
    const fechado = m.side === FrontSide || m.opacity < 1 || /^(teto|aco|costela|estrela|luz|parede)$/.test(m.name);
    o.castShadow = !fechado && !m.name.startsWith('recorte_gente');
    o.receiveShadow = m.opacity === 1;
  }

  async carregar(slug) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.slug = slug;
    this.iluminar(slug);
    const [arena, ...beys] = await Promise.all([
      loader.loadAsync(`/3d/arenas/${slug}.glb`),
      ...BEYS.map((b) => loader.loadAsync(`/3d/beys/${b.slug}.glb`).catch(() => null)),
    ]);
    if (this.fim) return;
    this.arena = arena.scene;
    this.triangulos = 0;
    this.arena.traverse((o) => {
      if (!o.isMesh) return;
      this.triangulos += o.geometry.index.count / 3;
      this.preparar(o, slug === 'prototipo');
    });
    this.scene.add(this.arena);
    this.placar({ bladers: BLADERS.map((b) => ({ nome: roster.find((r) => r.slug === b).nome, retrato: retrato(b) })) });
    this.arena.updateMatrixWorld(true);
    this.altura = this.arena.getObjectByName('arena')?.getWorldPosition(new Vector3()).y ?? 0;
    beys.forEach((b, i) => {
      if (!b) return;
      const { x, z } = BEYS[i];
      const d = Math.hypot(x, z);
      b.scene.position.set(x, this.altura + alturaDoPiso(d), z);
      b.scene.quaternion.setFromAxisAngle(new Vector3(-z / d, 0, x / d), inclinacaoDoPiso(d)); // stands square to the slope
      b.scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      this.beys.push(b.scene);
      this.scene.add(b.scene);
    });
    this.ultimo = performance.now();
    this.aoAbrir?.();
    this.quadro();
    if (slug !== 'prototipo') await this.chamarBladers(loader);
  }

  // The characters exist only on the PC of the user (D-085): without them the marks stay empty.
  async chamarBladers(loader) {
    const pasta = PASTAS_3D[1];
    const tem = await fetch(indice3d(pasta)).then((r) => (r.ok ? r.json() : null)).then((d) => d?.[pasta] ?? []).catch(() => []);
    await Promise.all(BLADERS.map(async (slug, i) => {
      const marca = this.arena.getObjectByName(`blader_${i + 1}`);
      const g = marca && tem.includes(slug) ? await loader.loadAsync(modelo3d(slug, pasta)).catch(() => null) : null;
      if (!g || this.fim) return;
      marca.getWorldPosition(g.scene.position);
      g.scene.rotation.y = i ? -Math.PI / 2 : Math.PI / 2; // face to face
      g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
      const clipe = g.animations.find((a) => a.name === 'pronto') ?? g.animations.find((a) => a.name === 'parado');
      if (clipe) {
        const mixer = new AnimationMixer(g.scene);
        mixer.clipAction(clipe).play();
        this.mixers.push(mixer);
      }
      g.scene.visible = this.comBladers ?? true;
      this.bladers.push(g.scene);
      this.canvas.dataset.bladers = this.bladers.length; // for the automatic pictures
      this.scene.add(g.scene);
    }));
  }

  mostrar({ beys, bladers }) {
    this.comBladers = bladers;
    for (const b of this.beys) b.visible = beys;
    for (const b of this.bladers) b.visible = bladers;
  }

  // The scoreboard of the place (D-132): { bladers: [{ nome, retrato }], wins } or only what changed.
  placar(estado) {
    this.quadroPlacar?.mostrar(estado);
  }

  // What dragging does: 'girar' or 'mover'. The other one is always on the right button and on Shift.
  arrastar(modo) {
    const [a, b] = modo === 'mover' ? [MOUSE.PAN, MOUSE.ROTATE] : [MOUSE.ROTATE, MOUSE.PAN];
    this.controles.mouseButtons = { LEFT: a, MIDDLE: MOUSE.DOLLY, RIGHT: b };
  }

  vista(nome) {
    const { de, para, corte, fov = 37 } = vistaDa(this.slug, nome);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(de[0], de[1] + this.altura, de[2]);
    this.controles.target.set(para[0], para[1] + this.altura, para[2]);
    this.renderer.clippingPlanes = corte ? [this.plano] : [];
    this.controles.update();
  }

  andar(dt) {
    if (!this.teclas.size) return;
    const frente = this.camera.getWorldDirection(new Vector3()).setY(0).normalize();
    const lado = new Vector3(-frente.z, 0, frente.x);
    const v = new Vector3();
    for (const t of this.teclas) v.addScaledVector(lado, TECLAS[t][0]).addScaledVector(frente, TECLAS[t][1]);
    v.multiplyScalar(PASSO * dt);
    this.camera.position.add(v);
    this.controles.target.add(v);
  }

  quadro(agora = performance.now()) {
    if (this.fim) return;
    this.id = requestAnimationFrame(this.quadro);
    const dt = Math.min(0.05, Math.max(0, (agora - this.ultimo) / 1000));
    this.ultimo = agora;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w && h && (this.w !== w || this.h !== h)) {
      [this.w, this.h] = [w, h];
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    this.andar(dt);
    this.controles.target.clamp(new Vector3(-10, -0.2, -10), new Vector3(10, 7, 10)); // never loses the place
    for (const m of this.mixers) m.update(dt);
    if (this.neve) {
      const p = this.neve.geometry.attributes.position;
      for (let i = 0; i < FLOCOS; i++) {
        p.setY(i, (p.getY(i) + 6 - dt * (0.5 + (i % 5) * 0.09)) % 6);
        p.setX(i, ((p.getX(i) + 6 + dt * 0.35) % 12) - 6);
      }
      p.needsUpdate = true;
    }
    this.controles.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.fim = true;
    cancelAnimationFrame(this.id);
    this.canvas.removeEventListener('keydown', this.tecla);
    this.canvas.removeEventListener('keyup', this.tecla);
    this.canvas.removeEventListener('blur', this.soltar);
    this.controles.dispose();
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material ?? []].flat()) { for (const v of Object.values(m)) v?.isTexture && v.dispose(); m.dispose(); }
    });
    this.ambiente.dispose();
    this.renderer.dispose();
  }
}
