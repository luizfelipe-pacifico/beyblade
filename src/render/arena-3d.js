// A 3D arena on a canvas (D-127), with two real beys for scale. It only draws; the screen decides (app/design-system/arenas-3d).
import {
  DirectionalLight, DoubleSide, HemisphereLight, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Plane, PMREMGenerator, Scene, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { alturaDoPiso, inclinacaoDoPiso, VISTAS_ARENA } from '../content/arenas-3d.js';

const DPR_MAX = 1.5;
// Bey of the player and the opponent: position on the plan, in meters.
const BEYS = [{ slug: 'dragoon-g', x: 0.03, z: 0.42 }, { slug: 'dranzer-g', x: -0.06, z: -0.12 }];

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
    this.camera = new PerspectiveCamera(37, 1, 0.02, 20);
    this.controles = new OrbitControls(this.camera, canvas);
    Object.assign(this.controles, { enableDamping: true, minDistance: 0.15, maxDistance: 7 });
    const sol = new DirectionalLight('#fff', 2.2);
    sol.position.set(-1.6, 2.2, 1.1);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.5, far: 6 });
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.004;
    this.scene.add(sol, new HemisphereLight('#fff', '#77797d', 0.5));
    const pmrem = new PMREMGenerator(r);
    this.ambiente = pmrem.fromScene(new RoomEnvironment(), 0.03);
    pmrem.dispose();
    this.scene.environment = this.ambiente.texture;
    this.scene.environmentIntensity = 0.45;
    this.plano = new Plane(new Vector3(0, 0, -1), 0); // hides the half near the camera
    this.beys = [];
    this.quadro = this.quadro.bind(this);
  }

  async carregar(slug) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [arena, ...beys] = await Promise.all([
      loader.loadAsync(`/3d/arenas/${slug}.glb`),
      ...BEYS.map((b) => loader.loadAsync(`/3d/beys/${b.slug}.glb`).catch(() => null)),
    ]);
    if (this.fim) return;
    this.arena = arena.scene;
    this.triangulos = 0;
    this.arena.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.material.side = DoubleSide;
      this.triangulos += o.geometry.index.count / 3;
    });
    this.scene.add(this.arena);
    beys.forEach((b, i) => {
      if (!b) return;
      const { x, z } = BEYS[i];
      const d = Math.hypot(x, z);
      b.scene.position.set(x, alturaDoPiso(d), z);
      b.scene.quaternion.setFromAxisAngle(new Vector3(-z / d, 0, x / d), inclinacaoDoPiso(d)); // stands square to the slope
      b.scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      this.beys.push(b.scene);
      this.scene.add(b.scene);
    });
    this.quadro();
  }

  mostrarBeys(sim) {
    for (const b of this.beys) b.visible = sim;
  }

  vista(nome) {
    const { de, para, corte } = VISTAS_ARENA[nome];
    this.camera.position.set(...de);
    this.controles.target.set(...para);
    this.renderer.clippingPlanes = corte ? [this.plano] : [];
    this.controles.update();
  }

  quadro() {
    if (this.fim) return;
    this.id = requestAnimationFrame(this.quadro);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w && h && (this.w !== w || this.h !== h)) {
      [this.w, this.h] = [w, h];
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    this.controles.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.fim = true;
    cancelAnimationFrame(this.id);
    this.controles.dispose();
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) { for (const v of Object.values(o.material)) v?.isTexture && v.dispose(); o.material.dispose(); }
    });
    this.ambiente.dispose();
    this.renderer.dispose();
  }
}
