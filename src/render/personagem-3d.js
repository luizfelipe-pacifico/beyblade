// Personagem 3D num canvas (D-059): carrega o .glb, dá a ele o sombreado de anime com sombra
// projetada (D-101) e toca as animações. Como o ArenaRenderer, só desenha o que recebe: quem decide
// clipe, fase e virada é a tela (src/content/personagens-3d.js).
import {
  AnimationMixer, BackSide, Color, DataTexture, DirectionalLight, HemisphereLight, LinearFilter, LoopOnce, LoopRepeat,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, MeshToonMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, Scene, ShadowMaterial, SkinnedMesh, SRGBColorSpace, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { anime, rampa } from './anime.js';
import { Balanco } from './balanco.js';
import { EfeitoLancamento } from './efeito-lancamento.js';
import { Expressao } from './expressao.js';
import { guardarBey, semBolsa } from './bey-guardada.js';
import { sujar } from './surrado.js';
import { CLIPES, ENQUADRAMENTO, ENQUADRAMENTOS, luzes } from '../content/personagens-3d.js';

const ESPESSURA = { px: 1.7, max: 0.0045 }; // traço de anime (D-101): em pontos da tela, igual de perto e de longe
const FILETE = { px: 3, max: 0.008 }; // luz do jogador em volta do traço
const RECUO_PELE = 0.008; // m
const SOMBRA = 2048; // lado do mapa de sombra: ~1 mm por ponto no corpo todo
const DPR_MAX = 1.5; // GPU integrada (ARCHITECTURE §8)

// Quanto cada superfície dura espalha a luz; pano, pele e cabelo usam os três tons de anime.js.
const RUGOSIDADE = { lancador: 0.36, lancador_detalhe: 0.4, bey: 0.26, bey_detalhe: 0.32, grafite: 0.58, metal: 0.3, dourado: 0.32 };
// Lançador e bey (D-083): plástico moldado e metal refletem o ambiente mais que pano e pele, e é esse
// reflexo que desenha cada chanfro.
const METAL = { metal: 0.85, dourado: 0.75 };
const REFLEXO = { lancador: 0.55, lancador_detalhe: 0.6, bey: 0.7, bey_detalhe: 0.7, grafite: 0.6, metal: 1.3, dourado: 1.2 };
// Desenhos colados no rosto: não projetam sombra na pele logo atrás.
const COLADOS = new Set(['olho', 'olho_branco', 'iris_escura', 'traco_pele', 'reflexo', 'sobrancelha', 'olho_sombra', 'iris_luz', 'contorno', 'pele_sombra', 'boca', 'marca', 'dentes', 'lingua']);

// Sombra de contato: sem ela o personagem parece flutuar.
function sombraDeContato() {
  const n = 64;
  const px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const d = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 31.5;
    px[i * 4 + 3] = 110 * Math.max(0, 1 - d) ** 1.4;
  }
  const map = new DataTexture(px, n, n);
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  const chao = new Mesh(new PlaneGeometry(1.15, 0.75), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = 0.002;
  chao.renderOrder = -1;
  return chao;
}

// Casca do contorno (inverted hull): mesma malha e esqueleto, só as faces de trás, inflada.
// Com `fundo`, a casca vai para trás de tudo e só aparece em volta da silhueta: é o filete na cor
// do jogador, que separa o traço escuro do fundo escuro sem riscar o desenho por dentro.
export function contorno(mesh, ponto, { cor = null, espessura = ESPESSURA, fundo = false } = {}) {
  // Sem cor pedida, a borda é a própria peça escurecida: preto só onde a peça já é escura.
  const mat = new MeshBasicMaterial({ color: cor ?? mesh.material.color.clone().multiplyScalar(0.16), map: cor ? null : mesh.material.map, side: BackSide });
  // Sem chave própria, o three reusa o programa entre as duas cascas (o texto da função é igual).
  const recuo = !fundo && mesh.material.name === 'pele';
  mat.customProgramCacheKey = () => `contorno-${espessura.px}-${fundo}-${recuo}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPonto = ponto;
    // Depois do esqueleto: antes dele, a normal já girada era girada de novo e a borda sumia nos braços.
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float uPonto;\nvoid main() {').replace(
      '#include <skinning_vertex>',
      `#include <skinning_vertex>
transformed += normalize(objectNormal) * min(${espessura.max.toFixed(4)}, ${espessura.px.toFixed(1)} * uPonto * -(modelViewMatrix * vec4(transformed, 1.0)).z);`,
    );
    // Dobra rasa do rosto (bochecha com a boca aberta) não ganha traço: a casca da pele recua na profundidade
    // e só aparece onde há um vão de verdade atrás, como do queixo para o pescoço.
    if (recuo) shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
vec4 atras = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - ${RECUO_PELE.toFixed(4)}, 1.0);
gl_Position.z = atras.z / atras.w * gl_Position.w;`);
    if (fundo) shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = gl_Position.w * 0.9999;');
  };
  const casca = mesh.isSkinnedMesh ? new SkinnedMesh(mesh.geometry, mat) : mesh.clone();
  if (mesh.isSkinnedMesh) casca.bind(mesh.skeleton, mesh.bindMatrix);
  else casca.material = mat;
  casca.frustumCulled = false;
  return casca;
}

// Sombra projetada no chão que some com a distância: inteira, cortava o fundo da tela.
function sombraNoChao() {
  const mat = new ShadowMaterial({ opacity: 0.26 });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vChao;\nvoid main() {\nvChao = position.xy;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying vec2 vChao;\nvoid main() {')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.a *= 1.0 - smoothstep(0.25, 1.0, length(vChao));\n#include <tonemapping_fragment>');
  };
  return mat;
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
    // Sem mapa de tons: o neutro tirava do canal mais fraco de cada cor, e o elenco saía mais saturado que o anime.
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_MAX));
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(ENQUADRAMENTO.fov, 1, 0.1, 20);
    this.camera.position.set(0, ENQUADRAMENTO.olhar, ENQUADRAMENTO.distancia);
    const luzCena = luzes(); // de cima à esquerda, como a arte 2D (docs/personagens-3d/ANIMACAO.md)
    // Céu frio e chão quente: o lado da sombra também tem volume, em vez de uma cor só.
    this.scene.add(new HemisphereLight('#dfe8ff', '#a5705a', luzCena.preenchimento));
    const sol = new DirectionalLight('#fff4e6', luzCena.principal);
    sol.position.set(...luzCena.posicao);
    sol.target.position.set(0, 0.8, 0);
    sol.castShadow = true;
    sol.shadow.mapSize.set(SOMBRA, SOMBRA);
    Object.assign(sol.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1, near: 0.1, far: 12 });
    sol.shadow.normalBias = 0.006;
    sol.shadow.bias = -0.0004;
    sol.shadow.radius = 3;
    const recorte = new DirectionalLight('#c4e8ff', luzCena.recorte); // por trás, do lado da sombra
    recorte.position.set(-luzCena.posicao[0], luzCena.posicao[1], -Math.abs(luzCena.posicao[2]));
    this.scene.add(sol, sol.target, recorte);
    const pmrem = new PMREMGenerator(this.renderer);
    this.ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();
    this.scene.environment = this.ambiente.texture; // reflexos do olho, do cabelo e do plástico
    this.scene.environmentIntensity = luzCena.reflexo;
    this.projetada = new Mesh(new PlaneGeometry(4, 4), sombraNoChao());
    this.projetada.rotation.x = -Math.PI / 2;
    this.projetada.receiveShadow = true;
    this.scene.add(this.projetada);
    this.chao = sombraDeContato();
    this.scene.add(this.chao);
    this.rampa = rampa();
    this.ponto = { value: 0.001 }; // metros por ponto da tela, a um metro da câmera
    this.cabeca = { value: new Vector4(0, 0, 0, 0.0001) }; // centro (na câmera) e raio da cabeça
    this.luz = new Color(luz);
    this.efeito = new EfeitoLancamento(this.scene, this.luz);
    this.surrado = { value: 0 }; // 0 limpo, 1 depois de apanhar
    this.vento = 0;
    this.expressao = null;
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
      const novos = antigos.map((m) => this.tecido(m));
      o.material = Array.isArray(o.material) ? novos : novos[0];
      o.castShadow = !COLADOS.has(antigos[0].name);
      o.receiveShadow = true;
      o.frustumCulled = false;
      if (!COLADOS.has(antigos[0].name)) cascas.push(o);
    });
    this.filetes = cascas.map((o) => contorno(o, this.ponto, { cor: this.luz, espessura: FILETE, fundo: true }));
    cascas.forEach((o, i) => o.parent.add(contorno(o, this.ponto), this.filetes[i]));
    this.modelo = modelo;
    this.semBolsa = semBolsa(modelo);
    // Medidos na pose de repouso, antes de qualquer clipe e da virada.
    modelo.updateMatrixWorld(true);
    this.rosto = new Expressao(modelo);
    this.repouso = null; // rosto de descanso do personagem, no lugar do sorriso de lado
    modelo.traverse((o) => { this.repouso ??= o.userData.repouso ?? null; });
    this.medirCabeca(modelo);
    this.balanco = new Balanco(modelo);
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

  // Material do jogo com o detalhe do modelo: textura, relevo do tecido e a oclusão pintada nos vértices.
  tecido(m) {
    for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 4;
    const reflexo = REFLEXO[m.name];
    if (!reflexo) {
      const pano = new MeshToonMaterial({
        name: m.name, color: m.color, map: m.map, normalMap: m.normalMap, normalScale: m.normalScale,
        vertexColors: m.vertexColors, gradientMap: this.rampa,
      });
      return anime(sujar(pano, this.surrado), this.cabeca);
    }
    const material = new MeshStandardMaterial({
      envMap: this.ambiente.texture, envMapIntensity: reflexo,
      name: m.name, color: m.color, map: m.map, normalMap: m.normalMap, normalScale: m.normalScale,
      vertexColors: m.vertexColors, roughness: RUGOSIDADE[m.name] ?? 0.55, metalness: METAL[m.name] ?? 0,
    });
    return sujar(material, this.surrado);
  }

  // Centro da cabeça preso ao osso dela, tirado das sobrancelhas na pose de repouso.
  medirCabeca(modelo) {
    const [l, r, osso] = ['face_sobrancelha_l', 'face_sobrancelha_r', 'head'].map((n) => modelo.getObjectByName(n));
    const { W } = this.rosto;
    if (!l || !r || !osso || !W) return;
    const centro = l.getWorldPosition(new Vector3()).add(r.getWorldPosition(new Vector3())).multiplyScalar(0.5);
    centro.y -= 0.5 * W;
    centro.z -= 1.0 * W;
    this.meioDaCabeca = { osso, local: osso.worldToLocal(centro), raio: 1.75 * W };
  }

  setLuz(cor) {
    this.luz.set(cor);
    for (const f of this.filetes ?? []) f.material.color.copy(this.luz);
  }

  setVirada(radianos) {
    this.virada = radianos;
    if (this.modelo) this.modelo.rotation.y = radianos;
  }

  // Nome de ENQUADRAMENTOS ou um objeto igual ({ ossos, acima, distancia, subir }).
  setEnquadramento(nome) {
    const quadro = typeof nome === 'string' ? ENQUADRAMENTOS[nome] : nome;
    this.quadro = quadro?.ossos ? quadro : null;
  }

  // Rosto por cima do clipe (nome de EXPRESSOES; null volta ao do clipe), vento em m/s² e roupa surrada (null: a do clipe).
  setExtras({ expressao = null, vento = 0, surrado = null } = {}) {
    this.expressao = expressao;
    this.vento = vento;
    this.sujo = surrado;
  }

  // Leva a câmera até o quadro pedido: o corpo inteiro (a distância vem do clipe) ou uma peça de
  // perto, seguindo os ossos dela na animação.
  mover(segundos) {
    const alvo = new Vector3(0, ENQUADRAMENTO.olhar, 0);
    let [distancia, subir] = [this.distancia ?? ENQUADRAMENTO.distancia, 0];
    const ossos = (this.quadro?.ossos ?? []).map((n) => this.modelo?.getObjectByName(n)).filter(Boolean);
    if (ossos.length) {
      const p = new Vector3();
      this.modelo.updateMatrixWorld(true);
      alvo.set(0, 0, 0);
      for (const o of ossos) alvo.add(o.getWorldPosition(p));
      alvo.divideScalar(ossos.length).y += this.quadro.acima;
      ({ distancia, subir } = this.quadro);
    }
    const lugar = new Vector3(alvo.x, alvo.y + subir, alvo.z + Math.sqrt(distancia ** 2 - subir ** 2));
    const k = this.movimentoReduzido ? 1 : Math.min(1, segundos * 6);
    this.mira ??= new Vector3(0, ENQUADRAMENTO.olhar, 0);
    this.mira.lerp(alvo, k);
    this.camera.position.lerp(lugar, k);
    this.camera.lookAt(this.mira);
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
    this.nome = nome;
    this.distancia = CLIPES[nome]?.distancia ?? ENQUADRAMENTO.distancia;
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

  // Foto parada de um quadro do clipe (30 por segundo), para as folhas de conferência (FOLHAS).
  fotografar([clipe, quadro, graus, enquadramento, expressao = null]) {
    this.clipe = clipe;
    this.atual = null;
    for (const acao of Object.values(this.acoes)) acao.stop();
    this.trocar(clipe);
    this.atual.paused = true;
    this.setVirada((graus * Math.PI) / 180);
    this.setEnquadramento(enquadramento);
    this.expressao = expressao;
    // As molas chegam ao quadro com o movimento que veio antes dele: a foto sai sempre igual.
    this.modelo.rotation.y = this.virada;
    this.balanco.parar();
    const fim = Math.min(quadro / 30, this.atual.getClip().duration);
    for (let n = this.movimentoReduzido ? 0 : 20; n >= 0; n--) {
      this.atual.time = Math.max(0, fim - n / 30);
      this.mixer.update(0);
      this.balanco.mover(n ? 1 / 30 : 0);
    }
    this.foto = true;
    // A luz do jogador é do jogo, não do personagem: na foto ela virava um contorno que o anime não tem.
    for (const f of this.filetes ?? []) f.visible = false;
    this.desenhar(1);
    for (const f of this.filetes ?? []) f.visible = true;
    this.foto = false;
    this.expressao = null;
    return this.canvas;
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
      if (this.semBolsa) guardarBey(this.modelo);
    }
    if (this.modelo) {
      this.modelo.rotation.y = this.virada;
      const { expressao, surrado = 0 } = CLIPES[this.nome] ?? {};
      const parada = this.foto || this.movimentoReduzido;
      this.rosto.aplicar(this.expressao ?? (expressao && expressao !== 'neutro' ? expressao : this.repouso ?? expressao), segundos, parada);
      this.balanco.mover(parada ? 0 : segundos, this.vento);
      const sujo = this.sujo ?? surrado;
      this.surrado.value = parada ? sujo : this.surrado.value + (sujo - this.surrado.value) * Math.min(1, segundos * 4);
    }
    if (this.camera) this.mover(segundos);
    if (this.ponto && this.camera) this.ponto.value = (2 * Math.tan((this.camera.fov * Math.PI) / 360)) / h;
    if (this.meioDaCabeca) {
      const { osso, local, raio } = this.meioDaCabeca;
      this.modelo.updateMatrixWorld(true);
      this.camera.updateMatrixWorld();
      const c = osso.localToWorld(local.clone()).applyMatrix4(this.camera.matrixWorldInverse);
      this.cabeca.value.set(c.x, c.y, c.z, raio);
    }
    this.brilhar();
    this.renderer.render(this.scene, this.camera);
  }

  // Efeitos do lançamento (D-080), presos ao tempo do clipe: a partir do instante em que a bey sai.
  brilhar() {
    const [nome, acao] = Object.entries(this.acoes ?? {}).find(([, a]) => a === this.atual) ?? [];
    const { largada, chao } = CLIPES[nome] ?? {};
    const t = largada == null || this.movimentoReduzido ? -1 : acao.time - largada;
    const bey = this.modelo?.getObjectByName('bey');
    if (!bey || t < 0) {
      this.saida = null;
      return this.efeito.apagar();
    }
    this.modelo.updateMatrixWorld(true);
    const onde = bey.getWorldPosition(new Vector3());
    this.saida ??= onde.clone();
    this.efeito.mostrar(t, chao - largada, this.saida, onde);
    // Tranco curto da câmera, só no clarão.
    if (t < 0.16) this.camera.position.y += 0.012 * (1 - t / 0.16) * Math.sin(t * 90);
  }

  destruir() {
    this.destruido = true;
    this.efeito.destruir();
    this.mixer?.stopAllAction();
    this.scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) m.dispose();
    });
    this.chao.material.map.dispose();
    this.chao.geometry.dispose();
    this.projetada.geometry.dispose();
    this.ambiente.dispose();
    this.rampa.dispose();
    this.renderer.dispose();
  }
}
