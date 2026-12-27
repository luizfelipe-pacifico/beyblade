// A 3D arena with its scenario on a canvas (D-127, D-129), two real beys and the two bladers on their marks.
// It only draws; the screen decides (app/design-system/arenas-3d).
import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Fog, FrontSide, HemisphereLight, MeshBasicMaterial, MOUSE, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, Plane, PMREMGenerator, Points, PointsMaterial, Scene, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { alturaDoPiso, ARENAS_3D, inclinacaoDoPiso, LUZ_BASE, vistaDa } from '../content/arenas-3d.js';
import { cardBlader, retrato, roster } from '../content/roster.js';
import { indice3d, modelo3d, PASTAS_3D } from '../content/personagens-3d.js';
import { chegadaDe, andarAte, ENTRADA, percursoDe, planoDaEntrada } from '../game/entrada-3d.js';
import { rampa } from './anime.js';
import { Blader3D } from './blader-3d.js';
import { Placar3D } from './placar-3d.js';

const DPR_MAX = 1.5;
const LENTO = 21; // ms: slower than this for a while, the picture loses resolution instead of frames
// Bey of the player and the opponent: position on the plan, in meters.
const BEYS = [{ slug: 'dragoon-g', x: 0.03, z: 0.42 }, { slug: 'dranzer-g', x: -0.06, z: -0.12 }];
const BLADERS = ['tyson-granger', 'kai-hiwatari'];
const FLOCOS = 700;
// What moves in the places, by the name of the material: meters of texture per second (D-134).
const CORRENTE = { agua: [0.012, 0.02], mar: [0.006, 0.018], queda: [0, 0.55] };
const PASSO = 2.4; // m/s of the camera with the keys
const TECLAS = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };

// The crowd bobs by row, sinking a little behind the step in front. In world space: the mesh is quantized.
function torcer(m, tempo) {
  m.customProgramCacheKey = () => 'torcida';
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTempo = tempo;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float uTempo;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
vec4 naArena = modelMatrix * vec4(transformed, 1.0);
naArena.y += 0.07 * (sin(uTempo * 5.0 + 9.0 * atan(naArena.x, naArena.z) + 2.1 * length(naArena.xz)) - 1.0);
mvPosition = viewMatrix * naArena;
gl_Position = projectionMatrix * mvPosition;`);
  };
}

// The bars between the lens and the fight are not drawn (O-22): only the far half of the cage stays.
function abrirGrade(m) {
  m.customProgramCacheKey = () => 'grade';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vGrade;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvGrade = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vGrade;\nvoid main() {\nif (dot(vGrade.xz, cameraPosition.xz) > 0.12 * length(cameraPosition.xz)) discard;');
  };
}

export class Arena3D {
  // `bladers`: slugs of who battles; `beys`: the two beys spinning place on the dish; `movimentoReduzido`: nothing moves by itself.
  constructor(canvas, { bladers = BLADERS, modelos = null, beys = true, movimentoReduzido = false } = {}) {
    this.canvas = canvas;
    this.quem = bladers;
    this.modelos = modelos; // Map slug → file, when the screen already knows
    this.comBeys = beys;
    this.movimentoReduzido = movimentoReduzido;
    this.tempo = { value: 0 };
    this.correntes = [];
    this.rampa = rampa();
    this.ponto = { value: 0.001 };
    const r = new WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true, powerPreference: 'low-power' });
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
    this.entrada = null;
    this.altura = 0;
    this.teclas = new Set();
    this.quadro = this.quadro.bind(this);
    this.tecla = (e) => {
      const t = e.key.toLowerCase();
      if (!Object.hasOwn(TECLAS, t) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.type === 'keydown') { this.teclas.add(t); e.preventDefault(); } else this.teclas.delete(t);
    };
    this.soltar = () => this.teclas.clear();
    this.controles.addEventListener('start', () => { if (this.entrada) this.entrada.livre = true; }); // who drags takes the camera
    canvas.addEventListener('keydown', this.tecla);
    canvas.addEventListener('keyup', this.tecla);
    canvas.addEventListener('blur', this.soltar);
  }

  iluminar(slug) {
    const { sol, cor, forca, ambiente, reflexo, nevoa, fundo, neve, alcance: longe = 9 } = ARENAS_3D[slug].luz ?? LUZ_BASE;
    const alcance = slug === 'prototipo' ? 1.2 : longe;
    this.sol.position.set(...sol);
    this.sol.color.set(cor);
    this.sol.intensity = forca;
    Object.assign(this.sol.shadow.camera, { left: -alcance, right: alcance, top: alcance, bottom: -alcance, near: 0.3, far: slug === 'prototipo' ? 6 : 34 * (longe / 9) });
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
      this.neve.material.onBeforeCompile = (m) => { // next to the lens a flake was a white square (O-112): round, and it fades as it comes
        m.vertexShader = `varying float vPerto;\n${m.vertexShader}`.replace('#include <fog_vertex>', '#include <fog_vertex>\nvPerto = smoothstep(0.35, 1.3, -mvPosition.z);\ngl_PointSize = min(gl_PointSize, 16.0);');
        m.fragmentShader = `varying float vPerto;\n${m.fragmentShader}`.replace('#include <map_particle_fragment>', 'diffuseColor.a *= vPerto * smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5));');
      };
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
    if (m.map && CORRENTE[m.name]) this.correntes.push([m.map, CORRENTE[m.name]]);
    if (m.name.startsWith('grade')) abrirGrade(m);
    if (m.name.startsWith('recorte_gente')) torcer(m, this.tempo);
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
    const personagens = slug === 'prototipo' ? [] : this.buscarBladers(loader); // together with the place
    const [arena, ...beys] = await Promise.all([
      loader.loadAsync(`/3d/arenas/${slug}.glb`),
      ...(this.comBeys ? BEYS : []).map((b) => loader.loadAsync(`/3d/beys/${b.slug}.glb`).catch(() => null)),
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
    this.placar({ bladers: this.quem.map((b) => ({ nome: roster.find((r) => r.slug === b)?.nome ?? '', retrato: retrato(b), card: cardBlader(b) })) });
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
    this.aoAbrir?.();
    await this.preparada();
    if (this.fim) return;
    this.ultimo = performance.now();
    this.quadro();
    this.chamarBladers(await personagens);
    await this.preparada();
  }

  // The characters exist only on the PC of the user (D-085): without them the marks stay empty.
  async buscarBladers(loader) {
    const pasta = PASTAS_3D[1];
    const tem = this.modelos ? [...this.modelos.keys()] : await fetch(indice3d(pasta)).then((r) => (r.ok ? r.json() : null)).then((d) => d?.[pasta] ?? []).catch(() => []);
    return Promise.all(this.quem.map((slug) => (tem.includes(slug) ? loader.loadAsync(this.modelos?.get(slug) ?? modelo3d(slug, pasta)).catch(() => null) : null)));
  }

  chamarBladers(modelos) {
    if (this.fim) return;
    const bladers = modelos.map((g, i) => {
      const caminho = this.caminhoDe(i + 1);
      if (!g || !caminho) return null;
      const b = new Blader3D(g, { caminho, virada: i ? -Math.PI / 2 : Math.PI / 2, rampa: this.rampa, ponto: this.ponto }); // face to face
      b.modelo.visible = this.comBladers ?? true;
      this.scene.add(b.modelo);
      return b;
    });
    this.bladers = bladers.filter(Boolean); // always in the order of the players
    this.canvas.dataset.bladers = this.bladers.length; // for the automatic pictures
  }

  // Marks of the model, from the way in to the place of the blader `k` (1 or 2).
  caminhoDe(k) {
    const nomes = [`entrada_${k}`];
    while (this.arena.getObjectByName(`caminho_${k}_${nomes.length}`)) nomes.push(`caminho_${k}_${nomes.length}`);
    const marcas = [...nomes, `blader_${k}`].map((n) => this.arena.getObjectByName(n));
    return marcas.every(Boolean) ? marcas.map((m) => m.getWorldPosition(new Vector3()).toArray()) : null;
  }

  // The two walk to the stadium and get ready (D-134). `aoAndar(seconds after arriving)` runs at each frame; `congelar` stops
  // at an instant, for the pictures. With reduced motion they are already there.
  entrar({ aoAndar = null, congelar = null } = {}) {
    if (!this.bladers.length) return false;
    const percurso = Math.min(...this.bladers.map((b) => percursoDe(b.caminho)));
    this.tomada = null;
    this.entrada = { t: this.movimentoReduzido ? chegadaDe(percurso, 1) + ENTRADA.preparo : 0, percurso, aoAndar, congelar, livre: this.movimentoReduzido };
    if (this.movimentoReduzido) this.vista('lugar');
    for (let t = 0; t < congelar; t += 1 / 30) { this.andarEntrada(1 / 30); for (const b of this.bladers) b.mover(1 / 30, this.camera); }
    return true;
  }

  andarEntrada(dt) {
    const e = this.entrada;
    if (!e) return;
    e.t = Math.min(e.congelar ?? Infinity, e.t + dt);
    const chegada = chegadaDe(e.percurso, 1);
    this.bladers.forEach((b, i) => {
      const { andou, andando, chegou } = andarAte(e.t, e.percurso, i);
      if (andando) b.caminhar(andou, e.percurso);
      else b.preparar(this.movimentoReduzido ? Infinity : chegou);
    });
    if (!e.livre) this.filmar(planoDaEntrada(e.t, e.percurso), e.t / chegada);
    e.aoAndar?.(e.t - chegada);
    if (e.t > chegada + ENTRADA.fim && e.congelar == null) {
      this.entrada = null;
    }
  }

  // The camera goes back in front of each blader, inside the free way of the scenario, and then shows the whole place.
  filmar(plano, parte) {
    const b = this.bladers[plano === 'blader2' ? 1 : 0];
    if (plano === 'lugar' || !b) {
      this.tomada = 'lugar';
      this.vista('lugar');
      const perto = Math.min(1, Math.max(0, (parte - ENTRADA.virada[1]) / 0.9)); // moves in slowly while they get ready
      this.camera.position.lerp(this.controles.target, 0.16 * perto * (2 - perto));
      return;
    }
    this.tomada = plano;
    const p = b.modelo.position;
    const frente = Math.sign(-p.x) || 1;
    this.camera.fov = 42;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(p.x + frente * b.altura * (1.6 - 0.3 * parte), p.y + b.altura * 0.56, p.z + 0.32);
    this.controles.target.set(p.x, p.y + b.altura * 0.55, p.z);
    this.camera.lookAt(this.controles.target);
  }

  // Builds the materials before they are on the screen: on the first frame they stopped it for almost a second.
  async preparada() {
    if (!this.fim) await this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
  }

  // Integrated GPU: when the frames get slow, draws fewer pixels.
  aliviar(ms) {
    this.media = (this.media ?? 16) * 0.95 + Math.min(ms, 100) * 0.05;
    this.contados = (this.contados ?? 0) + 1;
    const agora = this.renderer.getPixelRatio();
    if (this.contados < 40 || this.media < LENTO || agora <= 0.75) return;
    this.renderer.setPixelRatio(Math.max(0.75, agora * 0.8));
    this.contados = 0;
    this.media = 16;
  }

  mostrar({ beys, bladers }) {
    this.comBladers = bladers;
    for (const b of this.beys) b.visible = beys;
    for (const b of this.bladers) b.modelo.visible = bladers;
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
    const dt = Math.min(0.1, Math.max(0, (agora - this.ultimo) / 1000));
    if (dt) this.aliviar(dt * 1000);
    this.ultimo = agora;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w && h && (this.w !== w || this.h !== h)) {
      [this.w, this.h] = [w, h];
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    this.andar(dt);
    this.andarEntrada(dt);
    const filmando = this.entrada && !this.entrada.livre;
    this.controles.target.clamp(new Vector3(-11, -0.2, -11), new Vector3(11, 7, 11)); // never loses the place
    this.camera.updateMatrixWorld();
    this.ponto.value = (2 * Math.tan((this.camera.fov * Math.PI) / 360)) / (this.h || 1);
    for (const b of this.bladers) b.mover(this.entrada?.congelar == null ? dt : 0, this.camera, this.movimentoReduzido);
    const vivo = this.movimentoReduzido ? 0 : dt;
    this.tempo.value += vivo;
    for (const [mapa, [x, y]] of this.correntes) { mapa.offset.x = (mapa.offset.x + x * vivo) % 1; mapa.offset.y = (mapa.offset.y - y * vivo) % 1; }
    if (this.neve && vivo) {
      const p = this.neve.geometry.attributes.position;
      for (let i = 0; i < FLOCOS; i++) {
        p.setY(i, (p.getY(i) + 6 - dt * (0.5 + (i % 5) * 0.09)) % 6);
        p.setX(i, ((p.getX(i) + 6 + dt * 0.35) % 12) - 6);
      }
      p.needsUpdate = true;
    }
    if (!filmando) this.controles.update();
    if (!this.semTelao) this.quadroPlacar?.filmar(this.renderer, this.scene, this.camera, this.bladers, dt);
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
    this.quadroPlacar?.dispose();
    this.rampa.dispose();
    this.ambiente.dispose();
    this.renderer.dispose();
  }
}
