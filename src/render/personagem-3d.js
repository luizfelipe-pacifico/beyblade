// Personagem 3D num canvas (D-059): carrega o .glb, troca o material por sombreamento em
// faixas (estilo anime, D-022) com contorno escuro e toca as animações. Como o ArenaRenderer,
// só desenha o que recebe: quem decide clipe, fase e virada é a tela (src/content/personagens-3d.js).
import {
  AmbientLight, AnimationMixer, BackSide, Color, DataTexture, DirectionalLight, LoopOnce, LoopRepeat,
  MeshBasicMaterial, MeshToonMaterial, NearestFilter, PerspectiveCamera, RedFormat, Scene, SkinnedMesh,
  SRGBColorSpace, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CLIPES, ENQUADRAMENTO, luzes } from '../content/personagens-3d.js';

const CONTORNO = '#0d1226'; // mesmo traço da arte 2D (ART.md)
const ESPESSURA = 0.006; // metros, empurrando a casca do contorno pela normal
const DPR_MAX = 1.5; // GPU integrada (ARCHITECTURE §8)

// Dois tons, base e sombra, com a divisa um pouco para dentro da luz: o cel shading do anime.
function faixas() {
  const tons = Uint8Array.from({ length: 32 }, (_, i) => (i < 18 ? 40 : 255));
  const tex = new DataTexture(tons, tons.length, 1, RedFormat);
  tex.minFilter = NearestFilter;
  tex.magFilter = NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

// Casca do contorno (inverted hull): mesma malha e esqueleto, só as faces de trás, inflada.
// Com `fundo`, a casca vai para trás de tudo e só aparece em volta da silhueta: é o filete na cor
// do jogador, que separa o traço escuro do fundo escuro sem riscar o desenho por dentro.
function contorno(mesh, { cor = CONTORNO, espessura = ESPESSURA, fundo = false } = {}) {
  const mat = new MeshBasicMaterial({ color: cor, side: BackSide });
  // Sem chave própria, o three reusa o programa entre as duas cascas (o texto da função é igual).
  mat.customProgramCacheKey = () => `contorno-${espessura}-${fundo}`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\ntransformed += normalize(objectNormal) * ${espessura.toFixed(4)};`,
    );
    if (fundo) shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = gl_Position.w * 0.9999;');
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
    const luzCena = luzes(); // de cima à esquerda, como a arte 2D (docs/ANIMACAO.md)
    this.scene.add(new AmbientLight('#e6ebff', luzCena.preenchimento));
    const sol = new DirectionalLight('#ffffff', luzCena.principal);
    sol.position.set(...luzCena.posicao);
    this.scene.add(sol);
    this.luz = new Color(luz);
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
      const toon = antigos.map((m) => new MeshToonMaterial({ color: m.color, map: m.map, gradientMap: this.gradiente }));
      o.material = Array.isArray(o.material) ? toon : toon[0];
      o.frustumCulled = false;
      cascas.push(o);
    });
    this.filetes = cascas.map((o) => contorno(o, { cor: this.luz, espessura: ESPESSURA * 1.8, fundo: true }));
    cascas.forEach((o, i) => o.parent.add(contorno(o), this.filetes[i]));
    this.modelo = modelo;
    this.scene.add(modelo);
    this.mixer = new AnimationMixer(modelo);
    this.acoes = Object.fromEntries(gltf.animations.map((a) => [a.name, this.mixer.clipAction(a)]));
    this.mixer.addEventListener('finished', () => {
      const depois = CLIPES[this.clipe]?.depois;
      if (depois) this.trocar(depois);
    });
    const pedido = this.clipe ?? 'parado';
    this.clipe = null;
    this.tocar(pedido);
    return true;
  }

  setLuz(cor) {
    this.luz.set(cor);
    for (const f of this.filetes ?? []) f.material.color.copy(this.luz);
  }

  setVirada(radianos) {
    this.virada = radianos;
    if (this.modelo) this.modelo.rotation.y = radianos;
  }

  // A tela pede o mesmo clipe a cada quadro: só um pedido novo troca a animação, para o clipe que
  // emenda em outro (`depois`) não recomeçar. Com movimento reduzido, vai direto para a pose final.
  tocar(nome) {
    if (this.clipe === nome) return;
    this.clipe = nome;
    this.trocar((this.movimentoReduzido && CLIPES[nome]?.depois) || nome);
  }

  // Transição curta; clipe sem laço fica parado no último quadro.
  trocar(nome) {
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
