// Personagem 3D num canvas (D-059): carrega o .glb, troca o material por sombreamento em
// faixas (estilo anime, D-022) com contorno escuro e toca as animações. Como o ArenaRenderer,
// só desenha o que recebe: quem decide clipe, fase e virada é a tela (src/content/personagens-3d.js).
import {
  AnimationMixer, BackSide, Color, DataTexture, DirectionalLight, HemisphereLight, LoopOnce, LoopRepeat,
  MeshBasicMaterial, MeshToonMaterial, NearestFilter, PerspectiveCamera, RedFormat, Scene, SkinnedMesh,
  SRGBColorSpace, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CLIPES, ENQUADRAMENTO } from '../content/personagens-3d.js';

const CONTORNO = '#0d1226'; // mesmo traço da arte 2D (ART.md)
const ESPESSURA = 0.006; // metros, empurrando a casca do contorno pela normal
const DPR_MAX = 1.5; // GPU integrada (ARCHITECTURE §8)

// Três faixas de luz, como o cel shading dos retratos: sombra, base e brilho.
function faixas() {
  const tex = new DataTexture(new Uint8Array([90, 175, 255]), 3, 1, RedFormat);
  tex.minFilter = NearestFilter;
  tex.magFilter = NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

// Casca do contorno (inverted hull): mesma malha e esqueleto, só as faces de trás, inflada.
function contorno(mesh) {
  const mat = new MeshBasicMaterial({ color: CONTORNO, side: BackSide });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\ntransformed += normalize(objectNormal) * ${ESPESSURA.toFixed(4)};`,
    );
  };
  const casca = mesh.isSkinnedMesh ? new SkinnedMesh(mesh.geometry, mat) : mesh.clone();
  if (mesh.isSkinnedMesh) casca.bind(mesh.skeleton, mesh.bindMatrix);
  else casca.material = mat;
  casca.frustumCulled = false;
  return casca;
}

const carregados = new Map(); // url → Promise<gltf>, um download por modelo

function carregar(url) {
  if (!carregados.has(url)) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    carregados.set(url, loader.loadAsync(url).catch((erro) => {
      carregados.delete(url);
      throw erro;
    }));
  }
  return carregados.get(url);
}

export class Personagem3D {
  constructor(canvas, { luz = '#ffd23f', movimentoReduzido = false } = {}) {
    this.canvas = canvas;
    this.movimentoReduzido = movimentoReduzido;
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_MAX));
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(ENQUADRAMENTO.fov, 1, 0.1, 20);
    this.camera.position.set(0, ENQUADRAMENTO.olhar, ENQUADRAMENTO.distancia);
    this.scene.add(new HemisphereLight('#ffffff', '#8a93b5', 1.3));
    // Céu + sol = π: na faixa clara a cor sai igual à do modelo, sem estourar.
    const sol = new DirectionalLight('#ffffff', Math.PI - 1.3);
    sol.position.set(-2, 3, 2.5); // de cima à esquerda, como a arte 2D
    this.scene.add(sol);
    this.recorte = new DirectionalLight(new Color(luz), 2.6); // luz de recorte na cor do jogador
    this.recorte.position.set(1.5, 1.5, -3);
    this.scene.add(this.recorte);
    this.gradiente = faixas();
    this.clipe = null;
    this.relogio = 0;
    this.virada = 0;
  }

  async carregar(url) {
    const gltf = await carregar(url);
    if (this.destruido) return false;
    // Cada canvas tem a própria cópia (o esqueleto anima separado), com o material trocado.
    const { clone } = await import('three/examples/jsm/utils/SkeletonUtils.js');
    const modelo = clone(gltf.scene);
    const cascas = [];
    modelo.traverse((o) => {
      if (!o.isMesh) return;
      const antigos = Array.isArray(o.material) ? o.material : [o.material];
      const toon = antigos.map((m) => new MeshToonMaterial({ color: m.color, gradientMap: this.gradiente }));
      o.material = Array.isArray(o.material) ? toon : toon[0];
      o.frustumCulled = false;
      cascas.push(o);
    });
    for (const o of cascas) o.parent.add(contorno(o));
    this.modelo = modelo;
    this.scene.add(modelo);
    this.mixer = new AnimationMixer(modelo);
    this.acoes = Object.fromEntries(gltf.animations.map((a) => [a.name, this.mixer.clipAction(a)]));
    this.tocar(this.clipe ?? 'parado');
    return true;
  }

  setLuz(cor) {
    this.recorte.color.set(cor);
  }

  setVirada(radianos) {
    this.virada = radianos;
    if (this.modelo) this.modelo.rotation.y = radianos;
  }

  // Troca de animação com transição curta; a comemoração fica parada no último quadro.
  tocar(nome) {
    this.clipe = nome;
    const acao = this.acoes?.[nome];
    if (!acao) return;
    if (this.atual === acao) return;
    acao.reset();
    acao.setLoop(CLIPES[nome]?.laco === false ? LoopOnce : LoopRepeat, Infinity);
    acao.clampWhenFinished = true;
    acao.play();
    if (this.atual) this.atual.crossFadeTo(acao, 0.2, false);
    this.atual = acao;
  }

  // Fase 0–1 dentro do clipe (a caminhada segue a distância andada, não o relógio).
  setFase(fase) {
    if (!this.atual || fase == null) return;
    // Com o relógio parado a transição nunca andaria: a animação da fase entra inteira, já.
    if (!this.atual.paused) {
      for (const acao of Object.values(this.acoes)) if (acao !== this.atual) acao.stop();
      this.atual.stopFading();
    }
    this.atual.paused = true;
    this.atual.time = fase * this.atual.getClip().duration;
    this.atual.weight = 1;
  }

  desenhar(segundos) {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    if (this.canvas.width !== Math.round(w * this.renderer.getPixelRatio())) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    if (this.mixer) {
      if (this.atual && !this.atual.paused && !this.movimentoReduzido) this.mixer.update(segundos);
      else this.mixer.update(0);
    }
    if (this.modelo) this.modelo.rotation.y = this.virada;
    this.renderer.render(this.scene, this.camera);
  }

  destruir() {
    this.destruido = true;
    this.mixer?.stopAllAction();
    this.scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) m.dispose();
    });
    this.gradiente.dispose();
    this.renderer.dispose();
  }
}
