// A real bey on a canvas (D-088): parts apart or assembled, toy or anime finish, spinning with effects.
// It only draws what it is told; the screen decides (app/design-system/beys-3d).
import {
  CircleGeometry, DirectionalLight, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap,
  PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, Box3, Group,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ACABAMENTOS_BEY, PECAS_BEY, VENTO_BEY, VISTAS_BEY } from '../content/beys-3d.js';
import { PontaViva } from './ponta-3d.js';
import { EfeitoGiro } from './efeito-giro.js';

const ESCALA = 100; // meters → centimeters
const GIRO = 34; // rad/s on screen at full speed: faster only flickers at 60 fps
const DPR_MAX = 1.5;

export class Bey3D {
  constructor(canvas) {
    this.canvas = canvas;
    const r = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer = r;
    r.toneMapping = NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_MAX));
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(26, 1, 0.5, 200);
    this.controles = new OrbitControls(this.camera, canvas);
    Object.assign(this.controles, { enableDamping: true, enablePan: false, minDistance: 5, maxDistance: 40 });
    const sol = new DirectionalLight('#fff6ea', 1.2);
    sol.position.set(-6, 12, 7);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.02;
    sol.shadow.radius = 4;
    const recorte = new DirectionalLight('#cfe0ff', 1.2);
    recorte.position.set(7, 4, -8);
    const debaixo = new DirectionalLight('#fff', 0.7); // the base is seen from below
    debaixo.position.set(3, -8, 5);
    this.sol = sol;
    this.scene.add(sol, recorte, debaixo, new HemisphereLight('#eef4ff', '#6f6c6a', 0.35));
    const pmrem = new PMREMGenerator(r);
    this.ambiente = pmrem.fromScene(new RoomEnvironment(), 0.03);
    pmrem.dispose();
    this.scene.environment = this.ambiente.texture;
    this.scene.environmentIntensity = 0.5;
    this.chao = new Mesh(new CircleGeometry(11, 96), new MeshStandardMaterial({ color: '#2b3140', roughness: 0.55, metalness: 0.2, transparent: true }));
    this.chao.material.onBeforeCompile = (s) => { // the floor fades out instead of ending in a line
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vC;\nvoid main() {\nvC = position.xy;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vC;\nvoid main() {').replace('#include <opaque_fragment>', 'diffuseColor.a *= 1.0 - smoothstep(4.0, 11.0, length(vC));\n#include <opaque_fragment>');
    };
    this.chao.rotation.x = -Math.PI / 2;
    this.chao.receiveShadow = true;
    this.scene.add(this.chao);
    this.bey = new Group();
    this.inclina = new Group();
    this.inclina.add(this.bey);
    this.scene.add(this.inclina);
    this.efeito = new EfeitoGiro(VENTO_BEY);
    this.scene.add(this.efeito.grupo);
    this.estado = { modo: 'montada', girando: false, acabamento: 'brinquedo' };
    this.pecas = {};
    this.originais = new Map();
    this.forca = 0;
    this.sentido = 1;
    this.tempo = 0;
    this.quadro = this.quadro.bind(this);
  }

  // `arte`: original sticker of the chip, when this PC has it (D-092). Without it the model's own drawing stays.
  async carregar(url, arte = null, sentido = 1, bey = null) {
    this.sentido = sentido;
    this.efeito.grupo.scale.x = sentido; // the wind and the sparks are made for the left spin
    const [gltf, chip] = await Promise.all([
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url),
      arte ? new TextureLoader().loadAsync(arte).catch(() => null) : null,
    ]);
    if (this.fim) { chip?.dispose(); return; }
    if (chip) this.trocarChip(gltf.scene, chip);
    for (const nome of Object.keys(PECAS_BEY)) {
      const o = gltf.scene.getObjectByName(nome);
      if (!o) continue;
      const g = new Group();
      g.add(o, ...gltf.scene.children.filter((x) => x.name.startsWith(`${nome}_`))); // the pieces that move go with their part (D-264)
      g.scale.setScalar(ESCALA);
      this.pecas[nome] = g;
      this.bey.add(g);
      g.traverse((m) => {
        if (!m.isMesh) return;
        m.castShadow = m.receiveShadow = true;
        const q = m.material;
        if (!this.originais.has(q)) this.originais.set(q, { color: q.color.clone(), metalness: q.metalness, roughness: q.roughness, envMapIntensity: q.metalness > 0.5 ? 1.7 : 1 });
      });
    }
    this.ponta = new PontaViva(this.bey, bey, ESCALA);
    this.mudar(this.estado);
    for (const [n, g] of Object.entries(this.pecas)) g.position.y = this.alvoDe(n);
    this.vista('tresquartos', true);
    this.ultimo = performance.now();
    this.quadro();
  }

  trocarChip(cena, textura) {
    cena.traverse(({ material: m }) => {
      if (m?.name !== 'adesivo_chip' || m.map === textura) return;
      const { map } = m;
      // The model's UV may come packed in a transform (meshopt quantization): keep it.
      if (map) for (const k of ['offset', 'repeat', 'center']) textura[k].copy(map[k]);
      Object.assign(textura, { flipY: false, colorSpace: SRGBColorSpace, channel: map?.channel ?? 0, rotation: map?.rotation ?? 0, anisotropy: 8, needsUpdate: true });
      m.map = textura;
      m.needsUpdate = true;
      map?.dispose();
    });
  }

  mudar(novo) {
    const antes = this.estado.modo;
    this.estado = { ...this.estado, ...novo };
    Object.assign(this.efeito.quem, novo.efeitos);
    if (this.estado.ponta !== undefined) this.ponta?.mudar(this.estado.ponta);
    const receita = ACABAMENTOS_BEY[this.estado.acabamento].materiais;
    for (const [m, o] of this.originais) {
      const r = { ...o, ...receita[m.name] };
      m.color.set(r.color);
      Object.assign(m, { metalness: r.metalness, roughness: r.roughness, envMapIntensity: r.envMapIntensity });
    }
    const { modo } = this.estado;
    for (const [n, g] of Object.entries(this.pecas)) g.visible = !(modo in PECAS_BEY) || modo === n;
    this.chao.visible = modo === 'montada' && this.estado.chao !== false;
    if (antes !== modo) this.vista(this.nomeVista);
  }

  alvoDe(n) {
    return this.estado.modo === 'explodida' ? PECAS_BEY[n].sobe : 0;
  }

  vista(nome = 'tresquartos', ja = false) {
    this.nomeVista = nome;
    const { el, az } = VISTAS_BEY[nome];
    const { modo } = this.estado;
    const caixa = new Box3();
    if (modo in this.pecas) caixa.setFromObject(this.pecas[modo]);
    const y = modo === 'explodida' ? 2.6 : modo in this.pecas ? (caixa.min.y + caixa.max.y) / 2 : 1.5;
    const d = modo === 'explodida' ? 25 : modo in this.pecas ? 12.5 : this.estado.girando ? 21 : 13.5;
    const [e, a] = [MathUtils.degToRad(el), MathUtils.degToRad(az)];
    this.olhar = new Vector3(0, y, 0);
    this.destino = new Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)).multiplyScalar(d).add(this.olhar);
    if (ja) {
      this.camera.position.copy(this.destino);
      this.controles.target.copy(this.olhar);
      this.destino = null;
    }
  }

  redimensionar() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h || (this.w === w && this.h === h)) return;
    [this.w, this.h] = [w, h];
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  quadro(agora = performance.now()) {
    if (this.fim) return;
    this.id = requestAnimationFrame(this.quadro);
    this.avancar(Math.min(0.05, Math.max(0, (agora - this.ultimo) / 1000)));
    this.ultimo = agora;
  }

  avancar(dt) {
    this.redimensionar();
    const k = 1 - Math.exp(-7 * dt);
    const gira = this.estado.girando && this.estado.modo === 'montada';
    this.forca += ((gira ? 1 : 0) - this.forca) * (1 - Math.exp(-(gira ? 2.2 : 3.5) * dt));
    this.tempo += dt;
    // Left spin (sentido 1): counterclockwise from above. Right spin: -1. Fast, it leans and walks around its own axis.
    const volta = this.forca * GIRO * this.sentido * dt;
    this.bey.rotation.y = (this.bey.rotation.y + volta) % (Math.PI * 2);
    this.ponta?.andar(dt, volta);
    if (!gira && this.forca < 0.03) this.bey.rotation.y *= 1 - k;
    this.inclina.rotation.set(Math.cos(this.tempo * 5) * 0.055 * this.forca, 0, Math.sin(this.tempo * 5) * 0.055 * this.forca);
    for (const [n, g] of Object.entries(this.pecas)) g.position.y += (this.alvoDe(n) - g.position.y) * k;
    if (this.destino) {
      this.camera.position.lerp(this.destino, k);
      this.controles.target.lerp(this.olhar, k);
      if (this.camera.position.distanceTo(this.destino) < 0.02) this.destino = null;
    }
    this.controles.update();
    this.efeito.desenhar(this.tempo, this.forca);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.fim = true;
    cancelAnimationFrame(this.id);
    this.controles.dispose();
    this.efeito.dispose();
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) { for (const v of Object.values(o.material)) v?.isTexture && v.dispose(); o.material.dispose(); }
    });
    this.ambiente.dispose();
    this.renderer.dispose();
  }
}
