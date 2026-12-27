// The battle in 3D (D-135): the arena and the bladers of src/render/arena-3d.js, the real beys moved by the simulation, the
// camera of src/game/camera-batalha.js and the bit beasts as spirits (D-136). It has no loop: the screen calls draw() each frame
// with the same data of the 2D renderer, and the simulation knows nothing about it.
import { ShaderMaterial, BackSide, SphereGeometry, AdditiveBlending, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Quaternion, Raycaster, SRGBColorSpace, Sprite, SpriteMaterial, TextureLoader, TorusGeometry, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { alturaQueVe } from './por-cima-da-rocha.js';
import { viradaDoTombo } from './castigo-3d.js';
import { cenario } from '../content/cenarios.js';
import { alturaDaRocha, alturaDoPiso, cenario3d, FORMA_ARENA, inclinacaoDoPiso, MM } from '../content/arenas-3d.js';
import { ACABAMENTOS_BEY, arteDoChip, INDICE_CHIPS } from '../content/beys-3d.js';
import { opcoesDe } from '../content/mecanismos.js';
import { troca3d } from '../content/pontas-3d.js';
import { feraDaBey } from '../content/especiais.js';
import { FERAS_3D, pastasDasFeras } from '../content/feras-3d.js';
import { cameraDoFim, FIM, planoDoFim } from '../content/palco-menu.js';
import { CLIPES } from '../content/personagens-3d.js';
import { colors } from '../design/tokens.js';
import { CAMERA, criarCamera, moverCamera, passarPalco, sobreABorda, tapaALente } from '../game/camera-batalha.js';
import { criarDiretor, criarRespiro, humorDaLente, passarDiretor, passarRespiro, pedirPlano, PLANOS, quadroDoPlano } from '../game/planos.js';
import { DT, PHYSICS, TAMANHO_BEY } from '../sim/constants.js';
import { LAUNCH } from '../sim/launch.js';
import { Arena3D } from './arena-3d.js';
import { EfeitosDaBatalha } from './batalha-efeitos.js';
import { FeraViva } from './fera-viva.js';
import { FerasSolidas } from './feras-solidas.js';
import { CeuDoDuelo } from './ceu-do-duelo.js';
import { Extras3D } from './extras-3d.js';
import { Residuos3D } from './residuos-3d.js';
import { Golpes3D } from './golpes-3d.js';
import { Poderes3D } from './poderes-3d.js';
import { bamboleio, girar, vento } from './giro-visual.js';
import { Arsenal3D, DO_ELEMENTO } from './arsenal-3d.js';
import { Entrada3D } from './entrada-3d.js';
import { Mistura3D } from './mistura-3d.js';
import { Monstro3D } from './monstro-3d.js';
import { LADO, Zona3D } from './zona-3d.js';
import { AuraDoBlader, forcaDaAura } from './aura-blader.js';
import { Cicatrizes3D, CICATRIZ } from './cicatriz-3d.js';
import { CenarioQueCai } from './cenario-que-cai.js';
import { fusaoAVista } from '../sim/reacoes.js';
import { decisiva, VIRADA } from '../sim/virada.js';
import { Reacoes3D, VISUAL } from './reacoes-3d.js';
import { LupaDaPonta, LUPA, PontaViva, TELAS_DA_PONTA } from './ponta-3d.js';
import { BeysPorCima, JANELA, lenteDaJanela, passarJanela, tamanhoDaBey } from './beys-por-cima.js';
import { passarMania, semMania } from './gesto-da-fera.js';
import { DURA, GOLPES_DA_FERA, poseDoGolpe } from './golpe-da-fera.js';
import { PODERES } from '../content/poderes.js';

const PULO = 0.11; // m
const ALTURA_DA_FERA = 0.63; // m: 3x a da D-136 (D-147)
const SOBRE_A_BEY = 0.24; // m between the bey and the beast, where the light of the hologram shows
const ENTRE_FERAS = 0.62; // m: the least room between the two beasts
const suave = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
const SUPERSONICO = 0.7; // m/s on the dish from which the shock wave shows
const NO_GOLPE = 2.4; // in the wide shot of its main attack the beast is the size of the attack, not of the bey (O-54)
const CRESCE = 0.25; // how much larger the beast gets in the special attack (D-137)
const DENTRO = FORMA_ARENA.raio - 0.01; // m: how far from the middle the camera goes in the fight; beyond it, the wall of the dish covers the beys
const BEIRADA = FORMA_ARENA.raio + 0.8; // m: from here out the lens may meet a rock or a wall of the place
const BLADER_PERTO = 0.75; // m: a blader this close to the lens would cover the fight
const CIMA = new Vector3(0, 1, 0);
const erguida = (b) => (b.castigo?.prende || b.castigoFolga > 0 ? Math.min(0.6, b.alto * MM) : 0); // m: held high by a move of the other, the lens looks up and opens (D-253)
const QUEDA = CLIPES.lancar.chao - CLIPES.lancar.largada;
const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export class Batalha3D extends Arena3D {
  // personagens: [{ slug, bey: id of the bey, sprite }]; perseguir: the camera follows the player 1.
  constructor(canvas, { personagens, perseguir = false, movimentoReduzido = false }) {
    super(canvas, { bladers: personagens.map((p) => p.slug), beys: false, movimentoReduzido });
    this.controles.enabled = false;
    this.personagens = personagens;
    this.cam = criarCamera({ perseguir });
    this.porCima = new BeysPorCima(this.scene);
    this.janela = 0;
    this.palco = 0;
    this.diretor = criarDiretor();
    this.pes = personagens.map(() => ({ pos: new Vector3(), normal: new Vector3(0, 1, 0), queda: 0, fora: 0, investe: 0, inclina: new Quaternion() }));
    this.corpos = [];
    this.feras = [null, null];
    this.abalo = 0;
    this.zoom = 0;
    this.relogio = 0;
  }

  quadro() {} // no loop of its own

  async carregar(slug) {
    this.neon = !cenario3d(slug);
    this.rocha = cenario(slug)?.regras.rocha ?? null;
    await super.carregar(this.neon ? 'prototipo' : slug);
    if (this.fim) return;
    if (this.neon) this.acender();
    this.efeitos = new EfeitosDaBatalha(this.scene, [colors.p1, colors.p2], this.personagens.map((p) => PODERES[feraDaBey(p.bey)]?.cor ?? '#ffffff'), (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))));
    this.golpes = new Golpes3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))), this.personagens.map((p) => PODERES[feraDaBey(p.bey)]?.cor ?? '#ffffff'), this.personagens.map((p) => feraDaBey(p.bey)));
    this.poderes = new Poderes3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))), this.personagens.map((p) => PODERES[feraDaBey(p.bey)] ?? null));
    this.reacoes = new Reacoes3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))), () => this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    this.arsenal = new Arsenal3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))), FORMA_ARENA.raio, () => this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    this.monstro = new Monstro3D(this.scene, this.altura + this.piso(0));
    this.mistura = new Mistura3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))));
    this.residuos = new Residuos3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))));
    this.solidas = new FerasSolidas(this.scene, this.altura, this.movimentoReduzido, (r) => this.piso(r));
    this.solidas.ceu = new CeuDoDuelo(this.scene); // built with the load: on the first dive its shaders stopped the picture for a second
    await this.montarBeys();
    if (this.fim) return;
    await this.preparada();
    // Nothing big moves: the shadow of the place is drawn once. The beys have their own contact shadow.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.pronta = true;
    this.chamarFeras();
  }

  async montarBeys() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [indice, chips] = await Promise.all([json('/3d/beys/index.json'), json(INDICE_CHIPS)]);
    this.corpos = await Promise.all(this.personagens.map((p) => this.montarBey(loader, p, indice?.beys ?? [], chips)));
    this.porCima.vestir(this.corpos);
  }

  // Match of three beys (D-163): other beys on the same stage, without loading the place again.
  async trocarBeys(personagens) {
    this.pronta = false;
    for (const { corpo, lupa } of this.corpos) {
      lupa?.dispose();
      corpo.removeFromParent();
      corpo.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    }
    for (const e of this.feras) { e?.f.grupo.removeFromParent(); e?.f.dispose(); }
    this.golpes.dispose();
    this.poderes.dispose();
    this.reacoes.dispose();
    this.arsenal.dispose();
    this.monstro.dispose();
    this.zona?.dispose();
    this.cicatrizes?.dispose();
    this.fogos?.forEach((a) => a.dispose());
    this.fogos = null;
    this.mistura.dispose();
    this.soltarEntradas();
    this.corpos = [];
    this.feras = [null, null];
    this.personagens = personagens;
    const chao = (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z)));
    const feras = personagens.map((p) => feraDaBey(p.bey));
    const cores = feras.map((f) => PODERES[f]?.cor ?? '#ffffff');
    this.efeitos.auras.forEach((a, i) => a.u.fera.value.set(cores[i]));
    this.golpes = new Golpes3D(this.scene, chao, cores, feras);
    this.poderes = new Poderes3D(this.scene, chao, feras.map((f) => PODERES[f] ?? null));
    this.reacoes = new Reacoes3D(this.scene, chao, () => this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    this.arsenal = new Arsenal3D(this.scene, chao, FORMA_ARENA.raio, () => this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    this.monstro = new Monstro3D(this.scene, this.altura + this.piso(0));
    this.mistura = new Mistura3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))));
    await this.montarBeys();
    if (this.fim) return;
    await this.preparada();
    this.pronta = true;
    this.chamarFeras();
  }

  async montarBey(loader, p, feitas, chips) {
    const slug = p.bey.split('@')[0];
    const giro = new Group();
    const corpo = new Group();
    giro.scale.setScalar(TAMANHO_BEY * (this.cam.perseguir ? 1 : 1.15)); // the camera of two players stays farther away
    corpo.add(giro);
    corpo.visible = false;
    this.scene.add(corpo);
    const gltf = feitas.includes(slug) ? await loader.loadAsync(`/3d/beys/${slug}.glb`).catch(() => null) : null;
    if (gltf) {
      const arte = arteDoChip(chips, slug);
      const chip = arte ? await new TextureLoader().loadAsync(arte).catch(() => null) : null;
      const receita = ACABAMENTOS_BEY.anime.materiais;
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (receita[m.name]) { const { color, ...resto } = receita[m.name]; if (color) m.color.set(color); Object.assign(m, resto); }
        if (chip && m.name === 'adesivo_chip' && m.map !== chip) {
          for (const k of ['offset', 'repeat', 'center']) chip[k].copy(m.map[k]);
          Object.assign(chip, { flipY: false, colorSpace: SRGBColorSpace, channel: m.map.channel, rotation: m.map.rotation, anisotropy: 8, needsUpdate: true });
          m.map = chip;
        }
      });
      giro.add(gltf.scene);
    } else giro.add(...(await this.beyDeFigura(p))); // no model yet: the drawing of the catalog on a disc
    // The copy of the close picture comes first: the wrapping of the pieces that move is of each one (D-264).
    const lupa = gltf && (troca3d(p.bey) || opcoesDe(p.bey).length) ? new LupaDaPonta(gltf.scene, p.bey, this.scene.environment) : null;
    return { corpo, giro, lupa, ponta: gltf ? new PontaViva(gltf.scene, p.bey) : null, luz: prepararLuz(giro) };
  }

  async beyDeFigura(p) {
    const lateral = new MeshStandardMaterial({ color: '#aab2c4', metalness: 0.8, roughness: 0.3 });
    const topo = new MeshStandardMaterial({ color: '#fff', roughness: 0.45, metalness: 0.2, transparent: true, side: DoubleSide });
    topo.map = await new TextureLoader().loadAsync(p.sprite).catch(() => null);
    if (topo.map) topo.map.colorSpace = SRGBColorSpace;
    const disco = new Mesh(new CylinderGeometry(0.021, 0.019, 0.011, 48), lateral);
    disco.position.y = 0.022;
    const cima = new Mesh(new CylinderGeometry(0.024, 0.024, 0.0004, 48), topo);
    cima.position.y = 0.028;
    const base = new Mesh(new CylinderGeometry(0.012, 0.002, 0.017, 32), lateral);
    base.position.y = 0.0085;
    return [disco, cima, base];
  }

  // The dish without a scenario: dark, with the neon lines of the app.
  acender() {
    this.scene.background = new Color('#060a1c');
    this.hemisferio.intensity = 0.35;
    const cores = { base: '#1a2140', borda: '#e8b52a', linhas: '#2fb4ff', parede: '#141a33', piso: '#131a36', saidas: '#e02c4c' };
    this.arena.traverse((o) => {
      if (!o.isMesh || !cores[o.material.name]) return;
      const m = o.material;
      m.map = null;
      m.color.set(cores[m.name]);
      Object.assign(m, { metalness: 0.35, roughness: 0.4 });
      if (['linhas', 'saidas', 'borda'].includes(m.name)) { m.emissive = new Color(cores[m.name]); m.emissiveIntensity = m.name === 'linhas' ? 1.6 : 0.5; }
      if (m.name !== 'piso') return;
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vP;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vP;
          float hexa(vec2 u){vec2 s=vec2(1.,1.7320508);vec2 a=mod(u,s)-s*.5,b=mod(u-s*.5,s)-s*.5;vec2 g=abs(dot(a,a)<dot(b,b)?a:b);return max(dot(g,normalize(s)),g.x);}
          void main() {`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance+=vec3(.05,.16,.42)*smoothstep(.46,.5,hexa(vP.xz*13.));
          totalEmissiveRadiance+=vec3(.1,.5,1.)*smoothstep(.006,.0,abs(length(vP.xz)-.70))*1.2;`);
      };
      m.needsUpdate = true;
    });
  }

  // The spirits load after the battle is on: nobody can call them in the first seconds.
  async chamarFeras() {
    const [a, b] = await Promise.all(['feras', 'feras-local'].map((p) => json(`/3d/${p}/index.json`).then((d) => d?.[p])));
    const pastas = pastasDasFeras(a, b);
    const dupla = this.personagens;
    const velha = () => this.fim || dupla !== this.personagens; // the beys changed while the beast was loading
    await Promise.all(dupla.map(async (p, i) => {
      const fera = feraDaBey(p.bey);
      if (!fera || velha()) return;
      const aura = PODERES[fera].cor; // the colour of its power (D-148)
      let f = null;
      if (pastas[fera]) {
        f = await new FeraViva(fera, aura, { espirito: true }).carregar(`/3d/${pastas[fera]}/${fera}.glb`).catch(() => null);
        if (velha()) { f?.dispose(); return; }
      }
      f ??= await figuraDaFera(fera);
      if (!f || velha()) { f?.dispose(); return; }
      f.grupo.visible = false;
      f.grupo.scale.setScalar(ALTURA_DA_FERA / f.altura);
      this.scene.add(f.grupo);
      f.grupo.visible = true;
      await this.preparada();
      if (velha()) { f.grupo.removeFromParent(); f.dispose(); return; }
      f.grupo.visible = false;
      this.feras[i] = { f, nasce: 0, some: 0, giro: 0 };
    }));
  }

  resize() {} // measured in draw()

  // Same calls of ArenaRenderer: positions in mm, power in mm/s.
  lugar(x, y, sobe = 0.018) {
    const p = new Vector3(x * MM, 0, y * MM);
    return p.setY(this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(p.x, p.z))) + sobe);
  }

  spawnSparks(x, y, nx, ny, power) {
    if (!this.efeitos) return;
    const forca = Math.min(1, power / PHYSICS.maxImpact);
    const p = this.lugar(x, y);
    const n = Math.hypot(nx, ny) || 1;
    this.efeitos.faiscar(p, new Vector3(-ny / n, 0, nx / n), forca);
    if (forca > 0.12) this.efeitos.impacto(p, forca);
    if (this.movimentoReduzido) return;
    this.abalo = Math.max(this.abalo, forca > 0.4 ? forca : 0);
    this.zoom = Math.max(this.zoom, forca > 0.5 ? forca : 0);
  }

  bateuNoEscudo(slot, nx, ny) { this.efeitos?.auras[slot].bater(new Vector3(nx, 0.25, ny)); }
  flash(slot) { if (this.pronta) this.efeitos.impacto(this.pes[slot].pos.clone().setY(this.pes[slot].pos.y + 0.02), 0.35, '#ffe9a8'); }
  quebrarEscudo(slot) { this.efeitos?.quebrar(this.pes[slot].pos.clone(), 0.023); this.abalo = this.movimentoReduzido ? 0 : 0.7; }
  posicao() { return null; } // the beast is in the scene, not in a layer of the page

  // The hit that spends the speed gathered in laps or petals (D-138).
  pancadaComEmbalo(x, y, slot, forca) {
    if (!this.pronta) return;
    const p = this.lugar(x, y);
    this.efeitos.impacto(p, 1 + 0.5 * forca, '#ffcf4a');
    this.efeitos.onda(p, '#ffffff');
    if (!this.movimentoReduzido) { this.abalo = 1; this.zoom = 1; }
  }

  // The beast rises from the bey.
  invocar(slot) {
    if (!this.pronta) return;
    this.efeitos.lancar(slot, this.pes[slot].pos);
    const des = this.desDe(slot);
    this.entradas ??= [null, null];
    if (this.entradas[slot]?.des !== des) { this.entradas[slot]?.dispose(); this.entradas[slot] = new Entrada3D(this.scene, des); }
    this.entradas[slot].comecar();
  }

  soltarEntradas() {
    for (const e of this.entradas ?? []) e?.dispose();
    this.entradas = [null, null];
  }

  iniciarRodada() {
    this.cam.pronta = false;
    for (const e of this.feras) if (e) e.nasce = 0;
    for (const p of this.pes) Object.assign(p, { queda: 0, fora: 0, investe: 0, vy: 0 });
    this.fimDaRodada = null;
    this.final = null;
    this.vitoria = null;
    this.azFinal = undefined;
    this.canvas.style.filter = '';
    this.tomada = null;
    this.diretor = criarDiretor();
    this.agonizou = [false, false];
    this.reage = [0, 0];
    this.saida = undefined;
    this.bladers.forEach((b) => b.tocar('pronto', 0.3));
  }

  largar() {
    if (!this.pronta) return;
    this.pes.forEach((p, i) => this.efeitos.lancar(i, p.pos));
    this.abalo = this.movimentoReduzido ? 0 : 0.5;
    if (!this.movimentoReduzido) this.saida = 0;
  }

  // The floor under a point at `r` from the middle: the curve of the dish, plus the rock of the place (D-263).
  piso(r) {
    return alturaDoPiso(r) + alturaDaRocha(r, this.rocha);
  }

  // `partida`: this was the last hit of the match (D-219). A held breath in black and white, and then the beast of who won fills the place.
  acabou(vencedor, partida = false) {
    this.fimDaRodada = vencedor;
    this.final = partida && vencedor && !this.movimentoReduzido ? { t: 0, slot: vencedor - 1, estourou: false } : null;
    this.bladers.forEach((b, i) => { if (vencedor) b.tocar(vencedor === i + 1 ? 'comemorando' : 'derrota', 0.25); });
  }

  passarFinal(state) {
    const F = this.final;
    if (!F) return;
    F.t += this.dtReal;
    this.canvas.style.filter = F.t < 0.42 ? 'grayscale(1) invert(1) contrast(1.5)' : ''; // a negative: on a light floor plain black and white was a blank picture
    if (F.t < 0.42 || F.estourou) return;
    F.estourou = true;
    const cor = PODERES[feraDaBey(this.personagens[F.slot].bey)]?.cor ?? '#ffffff';
    const no = this.pes[1 - F.slot].pos.clone();
    if (state.beys[1 - F.slot].state === 'out') no.multiplyScalar(0.8);
    this.efeitos.impacto(no, 1.6, cor);
    this.efeitos.onda(this.pes[F.slot].pos.clone(), cor);
    this.efeitos.brasas(this.pes[F.slot].pos.clone(), 0.12, cor, 40);
    this.abalo = 1;
  }

  // A short shot over the camera of the game (D-140, D-142): each one is in src/game/planos.js. `slot` is who acted. The controls keep
  // following the camera of the game, so nobody loses the direction. Without the shot, only the freeze of the hit stays.
  tomar(tipo, { slot = 0, x = 0, y = 0 }) {
    if (this.movimentoReduzido || !this.pronta) return undefined;
    const plano = PLANOS[tipo];
    if (this.semTomadas || this.solidas?.ativa || !pedirPlano(this.diretor, tipo, { dividida: !this.cam.perseguir })) return { congela: plano.congela };
    this.tomada = { tipo, slot, dura: plano.dura, t: 0, ponto: this.lugar(x, y), lado: Math.random() < 0.5 ? -1 : 1 };
    return plano;
  }

  // What the strategy of the fight shows (D-142). Returns { lento, congela } in ms for the rhythm of the screen, or nothing.
  evento(e, state) {
    if (!this.pronta) return undefined;
    const pos = (i) => this.pes[i].pos;
    const no = (e.x !== undefined) ? this.lugar(e.x, e.y) : null;
    switch (e.type) {
      case 'leitura': {
        const cor = { aparo: '#7dffb0', esquiva: '#bff4ff', pisao: '#ffb14a', interrupcao: '#ffe27a' }[e.tipo];
        this.efeitos.onda(e.tipo === 'aparo' ? no : pos(e.slot), cor);
        if (e.tipo !== 'esquiva') this.efeitos.impacto(no, 0.9, cor);
        this.efeitos.brasas(pos(e.slot), 0.024, cor, 14);
        if (e.tipo === 'pisao' && !this.movimentoReduzido) this.abalo = 1;
        return this.tomar(e.tipo, { slot: e.slot, x: e.x, y: e.y });
      }
      case 'punicao':
        this.efeitos.impacto(no, 1.4, '#fff1c2');
        this.efeitos.onda(no, '#ffffff');
        this.efeitos.faiscar(no, new Vector3(1, 0, 0), 1);
        if (!this.movimentoReduzido) { this.abalo = 1; this.zoom = 1; }
        this.torcer(e.slot);
        return this.tomar('punicao', { slot: e.slot, x: e.x, y: e.y });
      case 'hit': // with a beast out, each hit bursts in its element (D-179)
        state.beys.forEach((b, i) => { if (b.poder) this.arsenal.explodir(DO_ELEMENTO[b.poder.elemento], no.x + (i ? 0.03 : -0.03), no.z, 0.35 + Math.min(1, e.impact / PHYSICS.maxImpact), 0.08); });
        return undefined;
      case 'arsenal':
        this.arsenal.explodir(this.desDe(e.slot), no.x, no.z, 1.2, 0.13);
        return undefined;
      case 'pecaNasce':
        this.arsenal.evento(e);
        if (e.des === 'raio-gigante' && !this.movimentoReduzido) this.abalo = Math.max(this.abalo ?? 0, 0.8);
        return undefined;
      case 'arsenalAcerta': case 'quebrou': case 'sumiu': case 'surgiu':
        this.arsenal.evento({ ...e, dono: this.desDe(e.slot ?? 0) });
        if (e.forca > 0.6 && !this.movimentoReduzido) this.abalo = Math.max(this.abalo ?? 0, e.forca);
        return undefined;
      case 'reacao': { // the two powers meet (D-157)
        const cor = this.reacoes.estourar(e.forma, no.x, no.z);
        if (e.enorme) this.cicatrizes?.abrir(no.x, no.z, cor, CICATRIZ.enorme);
        this.efeitos.onda(no, cor);
        this.efeitos.brasas(no, 0.06, cor, 26);
        if (!this.movimentoReduzido) { this.abalo = 1; this.zoom = Math.max(this.zoom, 0.6); }
        return { congela: 90, lento: 420 };
      }
      case 'mistura': // a small whirl of the two elements at every clash (D-201)
        this.efeitos.brasas(no, 0.02 + 0.02 * e.forca, VISUAL[e.forma]?.clarao ?? '#ffffff', Math.round(6 + 12 * e.forca));
        return undefined;
      case 'raioCai':
        this.reacoes.cair(no.x, no.z);
        this.efeitos.impacto(no, 0.7, '#c9d4ff');
        return undefined;
      case 'reacaoAcerta':
        this.efeitos.onda(no, VISUAL[e.forma]?.clarao ?? '#ffffff');
        this.efeitos.brasas(no, 0.03, VISUAL[e.forma]?.clarao ?? '#ffffff', 14);
        return undefined;
      case 'desequilibrou': // sparks fly around the bey that staggers
        this.efeitos.onda(no, e.fraco ? '#ff7a3a' : '#ffd83a');
        this.efeitos.brasas(no, 0.03, '#ffd83a', Math.round(6 + 16 * Math.min(1, e.forca)));
        return undefined;
      case 'reversao':
        this.efeitos.impacto(no, 1.2, '#ffd83a');
        this.efeitos.brasas(no, 0.03, '#ffd83a', 26);
        return undefined;
      case 'padrao':
        this.efeitos.onda(pos(e.slot), e.feito === 'posse' ? '#7dffb0' : '#ffd83a');
        return undefined;
      case 'recupera':
        this.efeitos.onda(pos(e.slot), '#7dffb0');
        return undefined;
      case 'disputa':
        this.efeitos.impacto(no, 1.1, '#ffffff');
        return this.tomar('disputa', { x: e.x, y: e.y });
      case 'trilhoEntra': // the parts of the stadium (D-259)
        this.efeitos.brasas(this.lugar(e.x, e.y), 0.05, '#ffd9a0', 14);
        return undefined;
      case 'ricochete': // stone dust where it hit the wall (D-262)
        this.efeitos.impacto(this.lugar(e.x, e.y), 1, '#f2d49c');
        this.efeitos.brasas(this.lugar(e.x, e.y), 0.08, '#e8c080', 26);
        if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, 0.45);
        return undefined;
      case 'rochaSobe':
      case 'rochaDesce': // red dust of the rock (D-263)
        this.efeitos.brasas(this.lugar(e.x, e.y), e.type === 'rochaDesce' ? 0.09 : 0.05, '#c4683c', e.type === 'rochaDesce' ? 30 : 12);
        if (e.type === 'rochaDesce' && !this.movimentoReduzido) this.abalo = Math.max(this.abalo, 0.35);
        return undefined;
      case 'trilhoSai':
      case 'ciclone':
        this.efeitos.onda(this.lugar(e.x, e.y), '#cfeeff');
        this.efeitos.brasas(this.lugar(e.x, e.y), 0.06, '#e6f6ff', 16);
        if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, 0.3);
        return undefined;
      case 'zonaTomada':
        this.zona?.tomada(e.slot);
        this.efeitos.impacto(this.lugar(e.x, e.y), 1, '#ffd83a');
        if (e.ringue) { this.abalo = 1; this.efeitos.brasas(this.lugar(e.x, e.y), 0.5, LADO[e.slot], 40); }
        this.torcer(e.slot);
        return undefined;
      case 'esquentou':
      case 'retaFinal':
        this.efeitos.onda(this.lugar(0, 0), e.type === 'retaFinal' ? '#ff5a2a' : '#ffb04a');
        this.torcer(0);
        this.torcer(1);
        return e.type === 'retaFinal' ? this.tomar('reta', {}) : undefined;
      case 'virada':
        if (this.feras[e.slot]) Object.assign(this.feras[e.slot], { marcada: false, levanta: 1.4 }); // the wounded beast gets up at once and roars (D-216)
        if (this.feras[e.slot]?.nasce >= 1) this.tomar('levanta', { slot: e.slot, x: e.x ?? 0, y: e.y ?? 0 });
        else if (this.feras[e.slot]) this.feras[e.slot].prometida = 5; // called right after it, the beast arrives roaring (O-122): its entrance already has the shot
        this.efeitos.impacto(pos(e.slot), 1.3, '#ff3b2f');
        this.efeitos.brasas(pos(e.slot), 0.08, '#ffd83a', 24);
        this.torcer(e.slot);
        return undefined;
      case 'dueloBloqueio': { // the blow dies on the shield (O-110): sparks and a short shake, in the colour of who holds
        const p = this.pes[0].pos.clone().add(this.pes[1].pos).multiplyScalar(0.5).setY(this.altura + 0.45);
        this.efeitos.impacto(p, 0.6, PODERES[feraDaBey(this.personagens[e.slot].bey)]?.cor ?? '#ffffff');
        this.efeitos.brasas(p, 0.05, '#ffe9a8', 14);
        if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, 0.35);
        this.solidas?.socar(0.4);
        return undefined;
      }
      case 'dueloCerca': // up in the sky only the lens feels it
        if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, 1);
        return undefined;
      case 'dueloQueda': { // the two hit the floor (D-255)
        const p = this.pes[0].pos.clone().add(this.pes[1].pos).multiplyScalar(0.5);
        const cor = PODERES[feraDaBey(this.personagens[e.slot].bey)]?.cor ?? '#ffffff';
        this.efeitos.onda(p, cor);
        this.efeitos.brasas(p.clone().setY(p.y + 0.08), 0.22, '#cbbba4', 46);
        this.efeitos.brasas(p.clone().setY(p.y + 0.12), 0.14, cor, 22);
        this.cicatrizes?.abrir(p.x, p.z, cor, e.aparou ? 0.45 : 0.75);
        if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, e.aparou ? 1.1 : 1.5);
        this.torcer(e.slot);
        return undefined;
      }
      case 'dueloPancada':
      case 'dueloFim':
      case 'supremaBate': {
        const p = e.type === 'supremaBate' ? no : this.pes[0].pos.clone().add(this.pes[1].pos).multiplyScalar(0.5).setY(this.altura + 0.45);
        const cor = e.slot === null ? '#ffffff' : PODERES[feraDaBey(this.personagens[e.slot].bey)]?.cor ?? '#ffffff';
        this.efeitos.impacto(p, e.type === 'dueloPancada' ? 1 : 1.3, cor);
        this.efeitos.onda(p, cor);
        this.efeitos.brasas(p, 0.08, cor, 18);
        if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, e.type === 'dueloPancada' ? 0.6 : 0.9);
        if (e.tudo) { this.cicatrizes?.abrir(p.x, p.z, cor, 0.62); this.efeitos.brasas(p, 0.2, '#ffffff', 40); if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, 1.1); }
        // Who loses the duel is thrown so hard that the scenery feels it (D-233).
        if (e.type === 'dueloFim' && e.slot !== null) { const quem = this.bladers.map((x) => x.modelo.position); const cai = () => this.quedas?.derrubar(this.camera, quem, this.semTomadas || this.movimentoReduzido ? null : (p, dir) => this.lenteDaQueda(p, dir)[0]); if (cai()?.nome === 'amb_cristal') { cai(); cai(); } }
        if (e.type === 'dueloPancada') this.solidas?.socar(e.slot !== null || e.fez.includes('ataque') ? 1 : 0.5);
        return undefined;
      }
      case 'supremaSente':
        this.efeitos.impacto(e.patas ? no : pos(e.slot), 0.9, '#ffffff');
        return undefined;
      default:
        return undefined;
    }
  }

  // The first time a spin gets to the end, the lens goes to who is wobbling.
  olharAgonia(state) {
    if (state.phase !== 'battle') return;
    state.beys.forEach((b, i) => {
      if (b.state !== 'active' || b.spin >= 0.12 || (this.agonizou ??= [false, false])[i]) return;
      this.agonizou[i] = true;
      this.tomar('agonia', { slot: i, x: b.x, y: b.y });
    });
  }

  // The turn that takes the X axis to the side of the first blader.
  ladoDoP1() {
    const p = this.bladers[0]?.casa?.p ?? this.bladers[0]?.modelo.position;
    return p ? Math.atan2(-p.z, p.x) : Math.PI;
  }

  // The last chance (O-101): a beam of gold stuck to the bey, that shrinks with the seconds left.
  sinalDaChance(state) {
    this.chances ??= [0, 1].map(() => {
      const m = new Mesh(new CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0), new ShaderMaterial({
        transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { t: { value: 0 }, k: { value: 0 } },
        vertexShader: 'varying vec2 w;void main(){w=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform float t,k;varying vec2 w;void main(){float topo=smoothstep(.06,.0,abs(w.y-.97));float riscos=.35+.65*pow(.5+.5*sin(w.x*50.3+t*4.),3.);float pulsa=.75+.25*sin(t*(18.-10.*k));gl_FragColor=vec4(mix(vec3(1.,.72,.1),vec3(1.,.97,.75),topo+riscos*.4),clamp((pow(max(0.,1.-w.y),1.4)*riscos*.6+topo)*pulsa,0.,.9));\n#include <colorspace_fragment>\n}',
      }));
      m.renderOrder = 9.5;
      m.visible = false;
      this.scene.add(m);
      return m;
    });
    this.chances.forEach((m, i) => {
      const b = state.beys[i];
      const k = state.phase === 'battle' ? (b.virada ?? 0) / VIRADA.dura : 0;
      m.visible = k > 0;
      if (!m.visible) return;
      m.position.copy(this.pes[i].pos);
      m.scale.set(b.r * MM * 1.9, 0.08 + 0.75 * k, b.r * MM * 1.9);
      m.material.uniforms.t.value = this.relogio;
      m.material.uniforms.k.value = k;
    });
  }

  // The place heats up with the fight (D-206): warmer sun, darker sky, embers over the wall. And who has the last chance burns red.
  esquentar(state, dt) {
    const quer = state.phase === 'battle' || state.phase === 'finishing' ? Math.max((state.fase ?? 0) / 2, decisiva(state) ? 0.35 : 0) : decisiva(state) && state.phase !== 'matchOver' ? 0.35 : 0; // the last round begins with the rim on fire and the place in the dark
    const k = this.quente = (this.quente ?? 0) + (quer - (this.quente ?? 0)) * (1 - Math.exp(-1.2 * dt));
    this.luzFria ??= { cor: this.sol.color.clone(), sol: this.sol.intensity, ceu: this.hemisferio.intensity, tom: this.hemisferio.color.clone(), reflexo: this.scene.environmentIntensity };
    const f = this.luzFria;
    // Each phase opens with a beat (O-77): the light falls for half a second and the rim of the dish catches fire, until the end.
    if ((state.fase ?? 0) !== (this.faseVista ?? 0)) { if ((state.fase ?? 0) > (this.faseVista ?? 0)) this.apagao = 0.7; this.faseVista = state.fase ?? 0; }
    this.apagao = Math.max(0, (this.apagao ?? 0) - dt);
    // The deciding round opens with the lights out and only the arena lit (O-102); in the fight, half of it.
    const escuro = !decisiva(state) || state.phase === 'matchOver' ? 0 : state.phase === 'battle' || state.phase === 'finishing' ? 0.3 : 0.62;
    // All or nothing in the duel (D-223): the place goes out until the blow lands, and the light comes back with it.
    const tudo = state.phase === 'battle' && Boolean(state.duelo?.tudo) && !state.duelo.pegou && !state.duelo.travou;
    // The main attack of Zeus puts the arena out (GR ep. 42), whole in the wide shot and half of it while the arena is its own (D-224).
    const A = state.phase === 'battle' ? state.ambiente : null;
    const noite = A && this.desDe(A.slot) === 'raio-gigante' && !state.duelo ? (A.total - A.t < 3.5 ? 0.85 : 0.5) : 0;
    const helice = state.phase === 'battle' && state.fusao?.enorme ? state.fusao.t : 9; // and the double helix shines in a dim place (D-225)
    const suspiro = state.phase === 'battle' && Boolean(state.suspiro); // the two almost stopped: only they are lit, until they meet (D-235)
    const quanto = (tudo || suspiro ? 1 : Math.max(noite, helice > 0.6 && helice < 2.6 ? 0.65 : 0)) * (this.movimentoReduzido ? 0.5 : 1);
    this.foco = (this.foco ?? 0) + (quanto - (this.foco ?? 0)) * (1 - Math.exp(-(tudo ? 6 : quanto > (this.foco ?? 0) ? 4 : noite ? 2 : 12) * dt));
    const preso = state.phase === 'battle' && state.beys.some((b) => b.castigo?.prende) ? 0.34 : 0; // the arena steps back while a move holds a bey (D-253)
    this.noEscuro = (this.noEscuro ?? 0) + (Math.max(escuro, preso) - (this.noEscuro ?? 0)) * (1 - Math.exp(-(preso ? 9 : 3) * dt));
    // The falls add up: without a floor, a phase inside the ring made the sun negative (O-99).
    const luz = Math.max(0.14, 1 - 0.8 * (this.movimentoReduzido ? 0.4 : 1) * Math.sin(Math.PI * Math.min(1, this.apagao / 0.7)) - 0.6 * (this.zona?.sobe ?? 0) - this.noEscuro); // the ring leaves the rest of the place in the dark
    // Sky and signs give their own light, so the lamps do not darken them (O-97): a dark dome between the arena and the place does.
    this.penumbra ??= this.scene.add(new Mesh(new SphereGeometry(3.4, 32, 16), new MeshBasicMaterial({ color: '#05060f', transparent: true, depthWrite: false, side: BackSide, toneMapped: false }))).children.at(-1);
    this.penumbra.renderOrder = 1;
    this.penumbra.position.y = this.altura;
    // The lens always inside, also in the very frame of a cut: from out of it the dome was a black bowl over the arena.
    this.penumbra.onBeforeRender = (_, __, lente) => { this.penumbra.scale.setScalar(Math.max(1, (lente.position.length() + 0.5) / 3.4)); this.penumbra.updateMatrixWorld(); };
    this.penumbra.material.opacity = Math.max(Math.min(0.8, (1 - luz) * 0.9), 0.93 * this.foco); // the sun stays on the dish, like a lamp over a ring
    this.penumbra.visible = luz < 0.98 || this.foco > 0.02;
    this.aroDeFogo ??= this.scene.add(new Mesh(new TorusGeometry(FORMA_ARENA.raio * 1.012, 0.013, 8, 120).rotateX(Math.PI / 2), new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }))).children.at(-1);
    const aro = this.aroDeFogo;
    aro.visible = k > 0.02;
    aro.position.y = this.altura + FORMA_ARENA.profundidade + 0.028; // lower, it crossed the rail and came out as a saw
    aro.material.color.set(k > 0.6 ? '#ff4a1a' : '#ffa030');
    aro.material.opacity = Math.min(1, k * 1.6) * (0.75 + 0.25 * Math.sin(this.relogio * (k > 0.6 ? 9 : 4)));
    aro.scale.set(1, 1 + 2.2 * k, 1);
    this.sol.color.copy(f.cor).lerp(new Color('#ff9a4a'), 0.5 * k);
    this.sol.intensity = f.sol * (1 + 0.2 * k) * luz * (1 - 0.15 * this.foco);
    this.hemisferio.color.copy(f.tom).lerp(new Color('#7a5cff'), 0.3 * k);
    this.hemisferio.intensity = f.ceu * (1 - 0.35 * k) * luz * (1 - 0.72 * this.foco);
    this.scene.environmentIntensity = f.reflexo * luz * (1 - 0.72 * this.foco); // most of the light of the place: without it, the fall was not seen (O-77)
    this.sinalDaChance(state);
    if (this.movimentoReduzido || !dt) return;
    this.brasaDaFase = (this.brasaDaFase ?? 0) - dt;
    if (k > 0.1 && this.brasaDaFase <= 0) {
      this.brasaDaFase = 0.16 - 0.1 * k;
      const a = Math.random() * Math.PI * 2;
      const r = FORMA_ARENA.raio * 1.02;
      this.efeitos.brasas(new Vector3(Math.cos(a) * r, this.altura + FORMA_ARENA.profundidade, Math.sin(a) * r), 0.05, k > 0.6 ? '#ff5a2a' : '#ffb04a', 2);
    }
    state.beys.forEach((b, i) => {
      if (!(b.virada > 0)) return;
      const c = (this.chance ??= [0, 0]);
      c[i] -= dt;
      if (c[i] > 0) return;
      c[i] = 0.42;
      this.efeitos.onda(this.pes[i].pos, '#fff3b0'); // white and gold: red is the ring of the first player (O-79)
      this.efeitos.brasas(this.pes[i].pos, b.r * MM, '#ffd83a', 6);
    });
  }

  // The blader who read the other one right celebrates for a moment.
  torcer(slot) {
    const b = this.bladers[slot];
    if (!b?.acoes.comemorando || this.movimentoReduzido) return;
    b.tocar('comemorando', 0.2);
    (this.reage ??= [0, 0])[slot] = 1.8;
  }

  // Upper: a burst under the bey that goes up. Smash: the floor takes the hit under the bey.
  golpe(tipo, alvo, forca) {
    if (!this.pronta) return;
    const p = this.pes[alvo].pos;
    this.efeitos.onda(p, tipo === 'upper' ? '#bff4ff' : '#ffb14a');
    this.efeitos.brasas(p, 0.03, tipo === 'upper' ? '#bff4ff' : '#ffb14a', Math.round(6 + 14 * forca));
    if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo ?? 0, (tipo === 'upper' ? 0.3 : 0.5) * forca);
  }

  // A move reached the other bey (D-143): claw marks for who strikes in series.
  cortar(slot) {
    const [a, o] = [this.pes[slot].pos, this.pes[1 - slot].pos];
    this.golpes?.cortar(slot, o, Math.atan2(o.z - a.z, o.x - a.x));
  }

  // The power of a beast reached the other bey, or came down on the floor (D-148).
  poder(slot, x, y, acertou) {
    if (!this.pronta) return;
    const def = PODERES[feraDaBey(this.personagens[slot].bey)];
    const p = this.lugar(x, y);
    if (acertou && def.elemento === 'raio') this.cortar(slot);
    if (acertou) this.efeitos.impacto(p, 0.5, def.cor);
    else if (def.elemento !== 'terra') this.efeitos.onda(p, def.cor);
    this.efeitos.brasas(p, 0.03, def.cor, acertou ? 14 : 5);
    if (!this.movimentoReduzido && (acertou || def.elemento === 'terra')) this.abalo = Math.max(this.abalo, 0.35);
  }

  // Locked in a clash of strength (D-154): sparks all the time and the lens comes close. Nothing says what to press.
  travar(state, dt) {
    const d = state.disputa;
    if (!d) return;
    this.faiscaDisputa = (this.faiscaDisputa ?? 0) - dt;
    const p = this.lugar(d.x, d.y, 0.02);
    if (this.faiscaDisputa <= 0) {
      this.faiscaDisputa = 0.06;
      this.efeitos.faiscar(p, new Vector3(-d.ny, 0, d.nx), 0.25 + 0.3 * Math.min(1, d.t / 2));
      if (Math.random() < 0.25) this.efeitos.impacto(p, 0.35);
    }
    if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, 0.25);
    this.zoom = Math.max(this.zoom, 0.9);
  }

  // The beast strikes together with its bey; with the two out, they hit each other (D-153).
  desDe(slot) { return DO_ELEMENTO[PODERES[feraDaBey(this.personagens[slot].bey)]?.elemento] ?? 'vento'; }

  feraBate(state, forca, x, y) {
    const fora = state.beys.map((b, i) => Boolean(this.feras[i]?.nasce >= 1) && b.effects.some((e) => e.fx === 'fera'));
    fora.forEach((sim, i) => { 
      const e = this.feras[i];
      if (!sim || (e.bote && e.bote.t < 0.35)) return; // one blow at a time: hits in a row would freeze it at the start
      if (fora[1 - i]) this.feras[1 - i].apanha = Math.max(this.feras[1 - i].apanha ?? 0, 0.5 + 0.5 * forca);
      const lista = GOLPES_DA_FERA[feraDaBey(this.personagens[i].bey)] ?? ['bote'];
      e.vez = (e.vez ?? i) + 1; // each hit, another blow
      e.bote = { t: 0, tipo: lista[e.vez % lista.length], mao: e.vez % 2 ? 1 : -1, forca: 0.7 + 0.3 * forca, duas: fora[0] && fora[1] };
    });
    if (!fora[0] && !fora[1]) return undefined;
    const cor = (i) => PODERES[feraDaBey(this.personagens[i].bey)]?.cor ?? '#ffffff';
    const p = this.lugar(x, y, fora[0] && fora[1] ? SOBRE_A_BEY + ALTURA_DA_FERA * 0.5 : 0.06);
    this.batida = { p, t: 0.13, cores: fora.flatMap((sim, i) => (sim ? [cor(i)] : [])) };
    // Now and then a strong clash of the two beasts is seen from the side, with both whole (O-53).
    if (!fora[0] || !fora[1] || forca < 0.7 || this.relogio - (this.viuFeras ?? -99) < 11) return undefined;
    const plano = this.tomar('feras', { x, y });
    if (this.tomada?.tipo === 'feras' && !this.tomada.t) this.viuFeras = this.relogio;
    return plano;
  }

  // Mixes the shot in and out. Returns the roll of the lens.
  dirigir(state, dt) {
    const { camera } = this;
    const mistura = (de, olha, w, ate = DENTRO) => {
      const r = Math.hypot(de.x, de.z);
      if (r > ate) { de.x *= ate / r; de.z *= ate / r; }
      if (ate > DENTRO) de.y = Math.max(de.y, this.altura + sobreABorda(Math.hypot(de.x, de.z) / FORMA_ARENA.raio));
      de.y = Math.max(de.y, this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(de.x, de.z))) + 0.035);
      camera.position.lerp(de, w);
      this.olhar.lerp(olha, w);
    };
    const az = Math.atan2(camera.position.x - this.olhar.x, camera.position.z - this.olhar.z);
    // The end of the round: the lens circles who stayed up.
    const vence = this.fimDaRodada;
    if (vence && !this.movimentoReduzido && state.beys[vence - 1].state === 'active') {
      this.girando = (this.girando ?? 0) + dt;
      // First, who lost: it stops and falls on its side, or flies over the edge. Then the winner.
      const perdeu = state.beys[2 - vence];
      if (!this.final && this.girando < 1.25 && perdeu.state === 'stopped') {
        const p = this.corpos[2 - vence].corpo.position.clone();
        const w = suave(this.girando / 0.2) * suave((1.25 - this.girando) / 0.25);
        const a = az + 0.6;
        const d = 0.3 - 0.08 * this.girando;
        mistura(new Vector3(p.x + Math.sin(a) * d, p.y + 0.05, p.z + Math.cos(a) * d), p.clone(), w);
        return 0.05 * w;
      }
      const p = this.pes[vence - 1].pos;
      const a = az + 0.5 + this.girando * 0.55;
      const w = suave((this.girando - 1.2) / 0.7) * 0.9;
      if (this.final && this.feras[vence - 1]) { // the whole beast over its bey, seen from the floor (D-219)
        this.azFinal ??= Math.hypot(p.x, p.z) > 0.25 ? Math.atan2(-p.x, -p.z) + 0.35 : az; // from across the dish: next to the wall there was no room for it
        const g = this.azFinal + this.girando * 0.1;
        mistura(new Vector3(p.x + Math.sin(g) * 1.8, p.y + 0.4, p.z + Math.cos(g) * 1.8), p.clone().setY(p.y + 0.66), suave((this.girando - 0.5) / 0.6), 2.1);
        return 0;
      }
      mistura(new Vector3(p.x + Math.sin(a) * 0.36, p.y + 0.13, p.z + Math.cos(a) * 0.36), p.clone().setY(p.y + 0.1), w); // below the banner of the round
      return 0.07 * w;
    }
    this.girando = 0;
    // Let it rip: from the floor, next to the first bey, up to the camera of the game.
    let rola = 0;
    if (this.saida !== undefined && this.saida < 1.1) {
      this.saida += dt;
      const p = this.pes[0].pos;
      const a = az + 0.7;
      mistura(new Vector3(p.x + Math.sin(a) * 0.3, p.y + 0.07, p.z + Math.cos(a) * 0.3), this.pes[1].pos.clone().lerp(p, 0.6), 1 - suave(this.saida / 1.1));
      rola = 0.1 * (1 - suave(this.saida / 1.1));
    }
    const c = this.tomada;
    if (!c || c.t >= c.dura || state.phase !== 'battle') return rola;
    c.t += dt;
    const w = suave(c.t / 0.16) * suave((c.dura - c.t) / 0.4);
    const { alvo } = PLANOS[c.tipo];
    const q = quadroDoPlano(c.tipo, c.t, c.lado);
    // The angle is held from the start of the shot, or the picture would turn with the camera of the game underneath.
    if (c.tipo === 'feras' && c.az === undefined) { // across the line between the two, from the side the camera already is, or one would hide the other
      const [p, o] = this.pes.map((x) => x.pos);
      const eixo = Math.atan2(o.x - p.x, o.z - p.z) + Math.PI / 2;
      c.az = eixo + (Math.cos(az - eixo) < 0 ? Math.PI : 0) - c.lado * 1.47;
    }
    c.az ??= az;
    const foco = alvo === 'meio' ? this.pes[0].pos.clone().lerp(this.pes[1].pos, 0.5) : this.pes[alvo === 'quem' ? c.slot : 1 - c.slot].pos;
    c.ponto.lerp(foco, c.t <= dt && alvo !== 'outro' ? 1 : 1 - Math.exp(-9 * dt)); // goes after who the shot is about
    // Between the two, it opens until both fit.
    const d = alvo === 'meio' ? Math.max(q.dist, 0.9 * this.pes[0].pos.distanceTo(this.pes[1].pos)) : q.dist;
    const a = c.az + q.gira;
    mistura(new Vector3(c.ponto.x + Math.sin(a) * d, c.ponto.y + q.alto, c.ponto.z + Math.cos(a) * d), c.ponto.clone().setY(c.ponto.y + q.olha), w * (c.tipo === 'fera' ? 1 : 0.94), c.tipo === 'feras' || c.tipo === 'levanta' ? 2.2 : DENTRO); // two whole beasts only fit from over the wall
    return rola + q.rola * w;
  }

  draw(antes, state, alfa, dt, dtReal = dt) {
    if (!this.pronta || this.fim) return;
    const { canvas, camera, renderer } = this;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w && h && (this.w !== w || this.h !== h)) {
      [this.w, this.h] = [w, h];
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }
    const agora = performance.now();
    if (this.ultimoReal) this.aliviar(agora - this.ultimoReal);
    this.ultimoReal = agora;
    this.relogio += dt;
    this.dtReal = dt ? Math.min(dtReal, 0.05) : 0; // the shots run in real time, even with the fight in slow motion
    this.tempo.value += this.movimentoReduzido ? 0 : dt;
    this.ponto.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / (this.h || 1); // width of the ink line of the bladers

    // Launch: the clip ends with the bey on the floor exactly when the simulation lets it go.
    const falta = state.phase === 'launch' && state.countdown !== null ? (LAUNCH.countTicks - state.countdown) * DT : null;
    if (falta !== null && falta <= CLIPES.lancar.chao) this.bladers.forEach((b, i) => b.tocar(state.launch[i].tilt && b.acoes.lancar_inclinado ? 'lancar_inclinado' : 'lancar'));
    const caindo = falta !== null && falta <= QUEDA ? 1 - falta / QUEDA : null;
    const emJogo = state.phase !== 'launch';
    this.beyNaMao(!emJogo && caindo === null);
    state.beys.forEach((b, i) => this.moverBey(b, antes.beys[i], i, alfa, dt, state, caindo, emJogo));
    this.olharAgonia(state);
    this.esquentar(state, dt);
    this.moverFeras(state, dt);
    this.golpes.mover(state, this.pes.map((p) => p.pos), state.beys.map((b) => (b.alto ?? 0) * MM), dt, this.camera);
    this.poderes.mover(state, this.pes.map((p) => p.pos), state.beys.map((b) => (b.alto ?? 0) * MM), dt);
    this.reacoes.mover(state, this.camera, dt);
    this.extras ??= new Extras3D(this.scene, state.extras, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))));
    this.extras.mover(state, dt);
    this.residuos.mover(state, this.pes.map((p) => p.centro ?? p.pos), this.relogio, this.movimentoReduzido ? dt * 0.5 : dt);
    this.mistura.mover(state, this.arsenal.elementos ?? [this.desDe(0), this.desDe(1)], dt, this.ladoDoP1());
    this.arsenal.palco = this.palco;
    this.arsenal.elementos = [this.desDe(0), this.desDe(1)];
    this.arsenal.mover(state, this.pes.map((p) => p.pos), state.beys.map((b) => (b.alto ?? 0) * MM), this.camera, dt);
    this.zona ??= new Zona3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))));
    this.zona.mover(state, dt);
    this.quedas ??= new CenarioQueCai(this.arena);
    for (const p of this.quedas.mover(dt, this.movimentoReduzido)) { // it hits the ground: dust, a shake and the sound of it
      const onde = p.pe.clone().add(p.dir.clone().multiplyScalar(p.alto * 0.55)).setY(p.pe.y + 0.15);
      for (const [f, cor, n] of [[0.35, '#cfc4b0', 40], [0.2, '#8f836c', 30], [0.5, '#fff4dc', 20]]) this.efeitos.brasas(onde, f * p.alto, cor, n);
      this.efeitos.onda(onde, '#e8dcc0');
      if (!this.movimentoReduzido) this.abalo = Math.max(this.abalo, Math.min(0.8, 0.25 * p.alto));
      this.livres = undefined; // the lens may have more room now
      this.aoCair?.(p.alto);
    }
    this.cicatrizes ??= new Cicatrizes3D(this.scene, (x, z) => this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))));
    if (state.phase === 'launch') this.cicatrizes.limpar();
    this.passarFinal(state);
    if (!this.fogos && this.bladers.length === 2) this.fogos = this.bladers.map((_, i) => new AuraDoBlader(this.scene, this.desDe(i)));
    this.bladers.forEach((b, i) => this.fogos?.[i].mover(b, this.movimentoReduzido ? 0 : forcaDaAura(state, i, this.final), dt));
    this.cicatrizes.mover(dt, state.fase ?? 0, this.final?.estourou ? 1 : 0);
    this.monstro.mover(state, this.arsenal.elementos, this.camera, dt, this.movimentoReduzido);
    this.entradas?.forEach((e, i) => e?.mover(this.pes[i].pos, this.camera, dt));
    if (this.monstro.forca > 0.3 && !this.movimentoReduzido) this.abalo = Math.max(this.abalo, 0.45 * this.monstro.forca);
    // The duel is of the beasts: columns, whirls and powers wait outside the picture (O-114).
    const limpo = (this.solidas?.duelo ?? 0) > 0.25 || (this.quedas.caindo[0]?.t < 1.6 && !this.semTomadas); // and while the scenery falls (O-129)
    for (const x of [this.poderes, this.reacoes, this.arsenal, this.mistura, this.golpes]) x.grupo.visible = !limpo;
    if (this.residuos) this.residuos.malha.visible = !limpo;
    if (limpo) for (const x of [this.monstro, this.monstro.assinatura, ...(this.entradas ?? [])]) if (x) x.grupo.visible = false;
    this.bladers.forEach((b, i) => this.monstro.arrastar(b, i, this.movimentoReduzido));
    this.bladers.forEach((b, i) => {
      if (!this.reage?.[i]) return;
      this.reage[i] = Math.max(0, this.reage[i] - dt);
      if (!this.reage[i] && state.phase === 'battle') b.tocar('assistindo', 0.4);
    });
    for (const b of this.bladers) {
      if (b.acoes[b.nome] && CLIPES[b.nome]?.laco === false && b.acoes[b.nome].paused && CLIPES[b.nome].depois) b.tocar(CLIPES[b.nome].depois, 0.15);
      b.mover(dt, camera, this.movimentoReduzido);
      b.modelo.visible = Math.hypot(b.modelo.position.x - camera.position.x, b.modelo.position.z - camera.position.z) > 0.55; // never in front of the lens
    }
    this.travar(state, dt);
    if (this.batida && (this.batida.t -= dt) <= 0) { // the blow of the beast lands a moment after the beys touch
      const { p, cores } = this.batida;
      this.batida = null;
      for (const cor of cores) { this.efeitos.impacto(p, 1, cor); this.efeitos.brasas(p, 0.06, cor, 16); this.efeitos.faiscar(p, new Vector3(1, 0, 0), 0.4, cor); }
    }
    this.efeitos.avancar(this.relogio, dt);
    for (const [mapa, [x, y]] of this.correntes) { mapa.offset.x = (mapa.offset.x + x * dt) % 1; mapa.offset.y = (mapa.offset.y - y * dt) % 1; }
    if (!this.filmarFim(state)) this.filmarLuta(state, dt, falta);
    this.mostrarBeys(state, dt);
    this.quadroPlacar?.andar({ rodada: state.round, giro: state.beys.map((b) => (state.phase === 'launch' ? 1 : Math.round(b.spin * 50) / 50)), restante: Math.ceil(state.partida.segundos - (state.phase === 'battle' ? state.phaseTicks * DT : 0)) });
    this.quadroPlacar?.filmar(renderer, this.scene, camera, this.bladers, dtReal);
    this.mostrarPontas(state, dtReal);
    renderer.render(this.scene, camera);
    if (this.janela > 0.02) this.abrirJanela();
  }

  // The tip changed in the middle of the fight (D-264): sparks and a ring at the floor, where the new one lands.
  trocouPonta(b, p, c) {
    if (c.lupa) c.lupa.t = LUPA.fica;
    if (b.state !== 'active') return;
    const cor = `#${this.efeitos.auras[b.slot].u.fera.value.getHexString()}`;
    this.efeitos.onda(p.pos, cor);
    this.efeitos.brasas(p.pos, b.r * MM * 0.6, '#ffe2a8', 10);
  }

  // Seen from below, in the panel of each player: while choosing, and for a moment when it changes by itself.
  mostrarPontas(state, dt) {
    const escolhendo = state.phase === 'launch' && state.countdown === null;
    this.corpos.forEach(({ lupa }, i) => {
      const tela = TELAS_DA_PONTA[i];
      if (!lupa) return;
      const b = state.beys[i];
      lupa.t = state.phase === 'battle' ? Math.max(0, lupa.t - dt) : 0;
      // In the fight the picture opens with the old tip, and the change goes slower than on the dish: there it is a snap.
      const luta = lupa.t > 0 && !this.movimentoReduzido;
      if (b.mec && !(luta && lupa.t > LUPA.fica - LUPA.mostra)) lupa.ponta.mudar(b.mec.modo, this.movimentoReduzido);
      const abre = Boolean(tela) && (escolhendo || lupa.t > 0);
      if (tela && (tela.dataset.viva === '1') !== abre) tela.dataset.viva = abre ? '1' : '0';
      if (abre) lupa.desenhar(this.renderer, tela, dt, b.dir, this.movimentoReduzido, luta ? LUPA.calma : 1);
      else lupa.ponta.andar(1); // out of sight it arrives at once
    });
  }

  // Never lost under the beasts and the powers (D-244): over everything, with the ring of the player, larger from far and in a window of
  // its own while the picture belongs to the beasts.
  mostrarBeys(state, dt) {
    const luta = state.phase === 'battle';
    const cheio = luta && (this.feras.some((f) => f?.nasce > 0) || state.ambiente || state.fusao || state.beys.some((b) => b.poder || b.golpe));
    const naCarne = (this.solidas?.duelo ?? 0) > 0.2; // in the duel the two in the flesh stand over the beys, which wait
    const tapada = (Boolean(cheio) || state.beys.some((b) => b.castigo)) && !naCarne; // inside the tornado, the fire or the water as well (D-253)
    this.porCima.ligar(tapada);
    this.aroDasBeys = (this.aroDasBeys ?? 0) + (Number(tapada) - (this.aroDasBeys ?? 0)) * (1 - Math.exp(-6 * dt));
    this.porCima.mover(this.camera, state.beys.map((b, i) => ({ pos: this.pes[i].centro ?? this.pes[i].pos, normal: this.pes[i].normal, r: b.r * MM, ativa: b.state === 'active' })), this.aroDasBeys);
    const longe = Math.min(...this.pes.map((p) => this.camera.position.distanceTo(p.pos)));
    this.corpos.forEach((c) => { c.escala ??= c.giro.scale.x; c.maior = (c.maior ?? 1) + ((luta ? tamanhoDaBey(longe) : 1) - (c.maior ?? 1)) * (1 - Math.exp(-7 * dt)); c.giro.scale.setScalar(c.escala * c.maior); });
    this.janela = passarJanela(this.janela, luta && naCarne && !this.movimentoReduzido && state.beys.every((b) => b.state === 'active') ? 9 : 0, dt); // only while the two fight in the flesh: with the spirits the large picture belongs to the beys (D-252)
  }

  // The second picture: only the dish and the two, without the beasts. `aoAbrirJanela` draws the frame around it.
  abrirJanela() {
    const { renderer, w, h } = this;
    const [lw, lh] = [JANELA.largura * w, JANELA.altura * h];
    const [a, b] = this.pes.map((p) => p.pos);
    const az = Math.atan2(this.camera.position.x - this.olhar.x, this.camera.position.z - this.olhar.z); // the same up as in the large one
    const q = lenteDaJanela(a, b, az, lw / lh);
    const lente = this.lente ??= new PerspectiveCamera(JANELA.fov, lw / lh, 0.02, 30);
    lente.aspect = lw / lh;
    lente.position.set(q.de.x, q.de.y + (a.y + b.y) / 2, q.de.z);
    lente.lookAt(q.para.x, (a.y + b.y) / 2, q.para.z);
    lente.updateProjectionMatrix();
    const some = [...this.feras.map((e) => e?.f.grupo), ...this.efeitos.auras.map((x) => x.feixe), this.monstro.grupo, this.monstro.assinatura?.grupo, this.mistura.grupo, this.arsenal.grupo, this.reacoes.grupo, this.poderes.grupo, this.solidas?.marca, ...(this.entradas ?? []).map((e) => e?.grupo), ...this.porCima.aros].filter((o) => o?.visible);
    for (const o of some) o.visible = false;
    renderer.setScissorTest(true);
    const caixa = [w * (1 - JANELA.direita) - lw, h * (1 - JANELA.topo) - lh, lw, lh];
    renderer.setScissor(...caixa);
    renderer.setViewport(...caixa);
    renderer.render(this.scene, lente);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
    for (const o of some) o.visible = true;
  }

  // The clip of the launch brings its own bey: from the moment it leaves the launcher, the real one takes its place.
  beyNaMao(sim) {
    for (const b of this.bladers) b.maoVazia = !sim;
  }

  moverBey(b, a, i, alfa, dt, state, caindo, emJogo) {
    const p = this.pes[i];
    const c = this.corpos[i];
    let x = (a.x + (b.x - a.x) * alfa) * MM;
    let z = (a.y + (b.y - a.y) * alfa) * MM;
    let r = Math.hypot(x, z);
    if (b.state === 'out' && r > FORMA_ARENA.raio) { // it lands beside the dish: at full speed it was a dot 3 m away (O-35)
      const cai = FORMA_ARENA.raio + 0.62 * (1 - Math.exp(-(r - FORMA_ARENA.raio) / 0.62));
      x *= cai / r; z *= cai / r; r = cai;
    }
    const dentro = Math.min(r, FORMA_ARENA.raio);
    const incl = inclinacaoDoPiso(dentro);
    const u = r > 1e-6 ? [x / r, z / r] : [1, 0];
    p.normal.set(-u[0] * Math.sin(incl), Math.cos(incl), -u[1] * Math.sin(incl));
    p.pos.set(x, this.altura + this.piso(dentro), z);
    const visivel = emJogo || caindo !== null;
    c.corpo.visible = visivel;
    const ar = b.air > 0 ? 1 - b.air / PHYSICS.jumpTime : 0;
    let sobe = b.air > 0 ? 4 * ar * (1 - ar) * PULO : 0;
    sobe += (b.alto ?? 0) * MM; // thrown up by an upper attack
    if (caindo !== null) sobe = (1 - caindo ** 2) * 0.85;
    const giro = b.state === 'active' ? Math.max(0, b.spin) : 0;
    const vel = Math.hypot(b.vx, b.vy) * MM;
    p.investe += ((b.dashCd > PHYSICS.dashCooldown - 0.45 || b.effects.some((e) => e.fx === 'especial') ? 1 : 0) - p.investe) * (1 - Math.exp(-12 * dt));

    // Axis: square to the slope, plus its own lean, plus the wobble when the spin ends; stopped, it falls on its side.
    const eixo = p.normal.clone();
    eixo.x += b.tx;
    eixo.z += b.ty;
    const bambo = b.state === 'active' ? bamboleio(giro) : 0;
    const t = this.relogio;
    eixo.x += Math.cos(t * 11) * (0.02 + bambo);
    eixo.z += Math.sin(t * 11) * (0.02 + bambo);
    // The body says what the bey is doing: leans into a dodge, tips forward to land on the other, trembles while it charges, staggers when it is open.
    const o = state.beys[1 - i];
    const pende = { x: 0, z: 0 };
    if (emJogo && b.state === 'active' && !this.movimentoReduzido) {
      const v = Math.hypot(b.vx, b.vy) || 1;
      const m = Math.hypot(o.x - b.x, o.y - b.y) || 1;
      const inclinar = (x, y, k) => { pende.x += x * k; pende.z += y * k; };
      if (b.dodgeCd > PHYSICS.dodgeCooldown - 0.35) inclinar(b.vx / v, b.vy / v, 0.55);
      if (b.dashCd > PHYSICS.dashCooldown - 0.3) inclinar(b.vx / v, b.vy / v, 0.4);
      if (b.air > 0 && b.bote) inclinar((o.x - b.x) / m, (o.y - b.y) / m, 0.5);
      if (b.guard) inclinar((o.x - b.x) / m, (o.y - b.y) / m, 0.14);
      if (b.attackCharge > 0.15) { // pulls back like a spring, and trembles more as it fills
        inclinar((b.x - o.x) / m, (b.y - o.y) / m, 0.26 * b.attackCharge);
        inclinar(Math.sin(t * 83), Math.cos(t * 71), 0.05 * b.attackCharge);
      }
      if (b.exposta > 0) inclinar(Math.cos(t * 15), Math.sin(t * 15), 0.34 * Math.min(1, b.exposta * 1.6));
      if (b.cansada) inclinar(Math.cos(t * 6), Math.sin(t * 6), 0.07);
    }
    // Runs leaning forward (D-151): it is by this that the other sees the back open.
    if (emJogo && b.corre > 0.02 && b.state === 'active') {
      const v = Math.hypot(b.vx, b.vy) || 1;
      pende.x += (b.vx / v) * 0.5 * b.corre;
      pende.z += (b.vy / v) * 0.5 * b.corre;
    }
    if (state.disputa && !this.movimentoReduzido) { // locked: the two push and shake
      const s = i ? -1 : 1;
      pende.x += state.disputa.nx * s * 0.38 + 0.08 * Math.sin(t * 61 + i);
      pende.z += state.disputa.ny * s * 0.38 + 0.08 * Math.cos(t * 53 + i);
    }
    p.pende ??= { x: 0, z: 0 };
    for (const k of ['x', 'z']) { p.pende[k] += (pende[k] - p.pende[k]) * (1 - Math.exp(-18 * dt)); eixo[k] += p.pende[k]; }
    if (emJogo && b.exposta > 0) { // open: yellow rings and sparks call for the hit
      p.alerta = (p.alerta ?? 0) - dt;
      if (p.alerta <= 0) { p.alerta = 0.3; this.efeitos.onda(p.pos, '#ffd83a'); this.efeitos.brasas(p.pos, b.r * MM, '#ffd83a', 4); }
    } else p.alerta = 0;
    c.tomba ??= new Vector3(1, 0, 0);
    if (b.state === 'stopped') {
      p.queda = Math.min(1, p.queda + dt * 2.6);
      eixo.lerp(c.tomba.clone().addScaledVector(p.normal, 0.34), p.queda ** 2);
    } else if (vel > 0.05) c.tomba.set(b.vx, 0, b.vy).normalize();
    if (b.state === 'out') { // over the edge: flies and falls outside
      p.fora += dt;
      sobe += Math.max(0.9 * p.fora - 1.7 * p.fora ** 2, 0.03 - this.altura - this.piso(dentro)); // over the wall and down to the floor, where it stays
      eixo.applyAxisAngle(c.tomba, Math.min(p.fora * 9, 5.1));
    }
    c.corpo.position.copy(p.pos).addScaledVector(CIMA, sobe + 0.019 * p.queda);
    c.corpo.quaternion.setFromUnitVectors(CIMA, eixo.normalize());
    // Upside down in the sky; in the dive it comes tip first, leaning (D-174).
    const vira = !b.voo?.invertido ? 0 : b.voo.fase === 'cai' ? 0.7 : Math.PI * (b.voo.fase === 'sobe' ? Math.min(1, b.voo.t / 0.7) ** 2 : 1);
    p.vira = b.voo?.invertido ? (p.vira ?? 0) + (vira - (p.vira ?? 0)) * (1 - Math.exp(-16 * dt)) : 0;
    if (p.vira) c.corpo.rotateX(p.vira);
    if (emJogo && b.castigo?.tipo === 'tombo') c.corpo.rotateX(viradaDoTombo(b.castigo));
    // Right spin is clockwise from above.
    const volta = b.dir * girar(caindo !== null ? 1 : giro) * dt;
    c.giro.rotation.y -= volta;
    if (c.ponta) {
      if (b.mec && c.ponta.mudar(b.mec.modo, !emJogo || this.movimentoReduzido) && emJogo && c.ponta.troca) this.trocouPonta(b, p, c);
      c.ponta.andar(dt, -volta);
    }
    // Engine Gear: every part shines with its own colour, stronger at the start (D-137).
    const engine = emJogo && b.effects.find((e) => e.fx === 'engine');
    const noBreu = emJogo && ['tombo', 'trevas'].includes(b.castigo?.tipo) ? 0.32 : 0; // dark on dark, the victim vanished inside the black flame
    const quer = Math.max(noBreu, engine ? 0.55 + 0.45 * Math.min(1, engine.t / 2) : 0);
    c.brilho = (c.brilho ?? 0) + (quer - (c.brilho ?? 0)) * (1 - Math.exp(-9 * dt));
    if (c.brilho > 0.005 || c.aceso) for (const m of c.luz.materiais) m.emissiveIntensity = m.userData.luz + c.brilho * (1.15 + 0.25 * Math.sin(this.relogio * 24));
    c.aceso = c.brilho > 0.005;
    if (c.luz.cor) this.efeitos.auras[i].u.corBey.value.copy(c.luz.cor);
    if (emJogo && b.effects.some((e) => e.fx === 'furia')) {
      const { r: raio } = b;
      this.efeitos.brasas(p.pos, raio * MM, `#${this.efeitos.auras[i].u.fera.value.getHexString()}`, 3);
      c.pulso = (c.pulso ?? 0) - dt;
      if (c.pulso <= 0) { c.pulso = 0.45; this.efeitos.onda(p.pos, `#${this.efeitos.auras[i].u.fera.value.getHexString()}`); }
    }
    // The beast is out: the bey runs like a supersonic plane, with the cone of the shock wave and a boom at each burst (D-147).
    const solta = emJogo && b.state === 'active' && b.effects.some((e) => e.fx === 'fera');
    const quanto = solta ? Math.min(1, Math.max(0, (vel - SUPERSONICO) / SUPERSONICO)) : 0;
    p.sonico = (p.sonico ?? 0) + (quanto - (p.sonico ?? 0)) * (1 - Math.exp(-(quanto > (p.sonico ?? 0) ? 14 : 5) * dt));
    p.estouro = Math.max(0, (p.estouro ?? 0) - dt);
    if (quanto > 0.25 && !p.estouro) {
      p.estouro = 0.9;
      const cor = `#${this.efeitos.auras[i].u.fera.value.getHexString()}`;
      this.efeitos.onda(p.pos, '#ffffff');
      this.efeitos.brasas(p.pos, b.r * MM, cor, 12);
      this.aoEstourar?.(i);
    }
    // Engine Gear in reverse (D-191): the tip grinds the floor and throws sparks until the gear runs out.
    if (emJogo && b.desvira > 0 && b.effects.some((e) => e.fx === 'engine') && b.state === 'active') {
      p.engrena = (p.engrena ?? 0) - dt;
      if (p.engrena <= 0) { p.engrena = 0.03; const g = this.relogio * 23; this.efeitos.faiscar(p.pos, new Vector3(Math.cos(g), 0.3, Math.sin(g)), 0.2); }
    }
    // Accelerating (D-149): sparks fly from the tip and the trail burns.
    if (emJogo && b.turbo > 0.25 && b.state === 'active') {
      p.brasa = (p.brasa ?? 0) - dt;
      if (p.brasa <= 0) { p.brasa = 0.07; this.efeitos.faiscar(p.pos, new Vector3(-b.vx, 0, -b.vy).normalize(), 0.05 + 0.1 * b.turbo); }
    }
    this.efeitos.auras[i].disco.renderOrder = state.beys.some((x) => x.poder) || state.fusao || state.ambiente ? 9 : 3; // over the fog and the columns of the powers (O-98)
    this.efeitos.auras[i].mover(this.relogio, dt, p.pos, p.normal, {
      sonico: this.movimentoReduzido ? 0 : Math.max(p.sonico, 0.65 * (emJogo && !b.voo ? b.turbo ?? 0 : 0)), vx: b.vx, vz: b.vy,
      r: b.r * MM, spin: vento(giro), sentido: b.dir, carga: b.attackCharge, escudo: b.shield, guarda: b.guard, fera: b.effects.some((e) => e.fx === 'fera'), furia: Number(emJogo && b.effects.some((e) => e.fx === 'furia')), brilho: c.brilho ?? 0, vel, investe: Math.max(p.investe, p.sonico, b.turbo ?? 0, 0.8 * Math.min(1, b.embalo?.valor ?? 0)), altura: sobe,
      visivel: emJogo && b.state !== 'out',
    });
    c.corpo.getWorldPosition(p.centro ??= new Vector3());
  }

  moverFeras(state, dt) {
    this.solidas ??= new FerasSolidas(this.scene, this.altura, this.movimentoReduzido, (r) => this.piso(r));
    // Who took a main attack with its beast out carries the mark until the round ends or the fight turns (D-216).
    const A = state.phase === 'battle' ? state.ambiente : null;
    if (A && A !== this.ambienteVisto && A.total - A.t > 1.2) {
      this.ambienteVisto = A;
      const alvo = this.feras[1 - A.slot];
      if (alvo?.nasce >= 1) { alvo.marcada = true; if (this.feras[A.slot]) this.feras[A.slot].marcada = false; } // only who took the last one: with both marked it said nothing (O-117)
      const { pos } = this.pes[1 - A.slot];
      const perto = Math.min(1, 0.72 / Math.max(0.01, Math.hypot(pos.x, pos.z)));
      this.cicatrizes?.abrir(pos.x * perto, pos.z * perto, PODERES[feraDaBey(this.personagens[A.slot].bey)]?.cor ?? '#ffffff');
    }
    for (const e of this.feras) {
      if (!e) continue;
      if (state.phase === 'launch') e.marcada = false;
      e.levanta = Math.max(0, (e.levanta ?? 0) - dt);
      if (e.prometida > 0) { e.prometida -= dt; if (e.nasce >= 1) Object.assign(e, { prometida: 0, levanta: 1.8 }); }
      e.ferida = (e.ferida ?? 0) + (Number(Boolean(e.marcada)) - (e.ferida ?? 0)) * (1 - Math.exp(-(e.marcada ? 2.5 : 9) * dt));
    }
    this.solidas.livre = (az) => this.livreAte(az, 3, 0);
    this.solidas.donos = this.feras.map((e) => e?.f);
    this.solidas.passar(state, dt);
    state.beys.forEach((b, i) => {
      const e = this.feras[i];
      if (!e) return;
      const triunfa = this.final?.estourou && this.final.slot === i;
      if (triunfa) e.levanta = Math.max(e.levanta, this.final.t < 2.4 ? 0.7 : 0);
      const fora = triunfa || state.phase === 'battle' && b.effects.some((x) => x.fx === 'fera'); // the round is over: it goes back into the bit chip
      e.nasce = fora ? Math.min(1.12, e.nasce + dt / 0.9) : Math.max(0, e.nasce - dt / 0.5);
      const { f } = e;
      f.grupo.visible = e.nasce > 0;
      const feixe = this.efeitos.auras[i].feixe;
      feixe.visible = e.nasce > 0;
      if (!e.nasce) { e.furia = 0; return; }
      const solto = this.solidas.mover(state, i, e, dt);
      if (solto) { // in the flesh, away from its bey (D-204, D-205)
        feixe.visible = false;
        e.bote = null;
        e.giro = f.grupo.rotation.y;
        // Choosing the blow of the duel, face to face, each one provokes the other.
        passarMania(e.mania ??= semMania(i), !solto.golpe && solto.passo < 0.1 && solto.rugido < 0.1 && solto.guarda < 0.5 && solto.apanha < 0.2, dt);
        f.atuar({ t: this.relogio, nasce: 2, visivel: 1, ...solto, corpo: 0, ferida: 0.6 * e.ferida, mania: e.mania });
        return;
      }
      const p = this.pes[i].centro;
      const especial = b.effects.some((x) => x.fx === 'especial');
      e.golpe = (e.golpe ?? 0) + (Number(especial) - (e.golpe ?? 0)) * (1 - Math.exp(-9 * dt));
      // Floats over the bey and always looks at the other one.
      const o = state.beys[1 - i];
      const alvo = Math.atan2((o.x - b.x) * MM, (o.y - b.y) * MM);
      e.giro += Math.atan2(Math.sin(alvo - e.giro), Math.cos(alvo - e.giro)) * (1 - Math.exp(-6 * dt));
      f.grupo.position.set(p.x, p.y + SOBRE_A_BEY * (0.5 + 0.5 * this.palco) * (1 - 2.2 * Math.min(1, (b.voo ? b.alto * MM : 0) / 0.5)) + (this.movimentoReduzido ? 0 : 0.006 * Math.sin(this.relogio * 2.4)) + (this.movimentoReduzido ? 0 : this.entradas?.[i]?.deslocamento ?? 0), p.z);
      // Two large bodies over two beys that touch were one blur of two colours (O-55): each one gives way to its side.
      const dx = (b.x - o.x) * MM;
      const dz = (b.y - o.y) * MM;
      const entre = Math.hypot(dx, dz);
      e.cede = (e.cede ?? 0) + ((this.feras[1 - i]?.nasce ? Math.max(0, ENTRE_FERAS - entre) / 2 : 0) - (e.cede ?? 0)) * (1 - Math.exp(-7 * dt));
      if (entre > 0.01) { f.grupo.position.x += (dx / entre) * e.cede; f.grupo.position.z += (dz / entre) * e.cede; }
      f.grupo.rotation.order = 'YXZ';
      f.grupo.rotation.y = e.giro;
      // The strike: pulls back, lunges over the other and returns.
      let pose = poseDoGolpe('soco', 0);
      if (e.bote) {
        e.bote.t += dt;
        const k = e.bote.t / DURA[e.bote.tipo];
        if (k >= 1) e.bote = null;
        else {
          pose = poseDoGolpe(e.bote.tipo, k);
          const calma = this.movimentoReduzido ? 0.3 : 1;
          const d = pose.avanca * e.bote.forca * calma * Math.min(e.bote.duas ? 0.16 : 0.24, Math.hypot(o.x - b.x, o.y - b.y) * MM * 0.5 + 0.1);
          f.grupo.position.x += Math.sin(e.giro) * d;
          f.grupo.position.z += Math.cos(e.giro) * d;
          f.grupo.position.y += pose.sobe * calma - (e.bote.duas ? 0.02 : 0.07) * Math.max(0, pose.avanca) * calma;
          f.grupo.rotation.y += pose.gira * calma * e.bote.mao;
        }
      }
      f.grupo.rotation.x = pose.inclina;
      // The body answers what the bey does (D-203): runs with it, closes on guard, feels the hits, turns the head before the body.
      const corre = this.movimentoReduzido ? 0 : Math.min(1, Math.max(0, Math.hypot(b.vx, b.vy) - 120) / 1000);
      e.corre = (e.corre ?? 0) + (corre - (e.corre ?? 0)) * (1 - Math.exp(-5 * dt));
      // Walks with the bey, and only gallops on a dash or at full momentum: running all the time meant nothing (O-59).
      e.galopa = (e.galopa ?? 0) + (Number(Boolean(b.bote) || b.turbo > 0.3 || b.embalo?.valor > 0.9) * Math.sign(corre) - (e.galopa ?? 0)) * (1 - Math.exp(-7 * dt));
      e.fase = (e.fase ?? 0) + dt * (4 + 2 * e.corre + 6 * e.galopa);
      e.guarda = (e.guarda ?? 0) + (Number(b.guard) - (e.guarda ?? 0)) * (1 - Math.exp(-10 * dt));
      e.apanha = Math.max(0, (e.apanha ?? 0) - dt * 2.6);
      e.olha = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(alvo - e.giro), Math.cos(alvo - e.giro))));
      const furia = b.effects.some((x) => x.fx === 'furia');
      e.furia = (e.furia ?? 0) + (Number(furia) - (e.furia ?? 0)) * (1 - Math.exp(-(furia ? 7 : 3) * dt));
      const chega = this.entradas?.[i]?.ativa && !this.movimentoReduzido ? this.entradas[i].cena : 0; // it comes in larger than it stays (D-196)
      const aberta = state.ambiente?.slot === i && !this.semTomadas && !this.movimentoReduzido ? Math.max(this.monstro.cena, this.mistura.cena, Number(Boolean(this.segura))) : 0; // as long as the shot is wide
      e.aberta = (e.aberta ?? 0) + (aberta - (e.aberta ?? 0)) * (1 - Math.exp(-9 * dt));
      const alto = ALTURA_DA_FERA * (1 + CRESCE * Math.max(e.furia, chega) + (triunfa ? 0.9 * suave((this.final.t - 0.6) / 1.1) : 0) + (state.ambiente?.slot === i && !this.movimentoReduzido ? NO_GOLPE * e.aberta : 0));
      f.grupo.scale.setScalar(alto / f.altura);
      // From the bit chip to the shoulders of the beast.
      const luz = Math.min(1, e.nasce);
      feixe.position.set(p.x, p.y + 0.026, p.z);
      feixe.scale.set(0.2 * (1 + CRESCE * e.furia), SOBRE_A_BEY + alto * 0.7, 0.2 * (1 + CRESCE * e.furia));
      feixe.material.uniforms.abre.value = luz;
      // Too close to the lens it fades, or a beast this large would cover the fight.
      const longe = Math.hypot(this.camera.position.x - p.x, this.camera.position.y - (f.grupo.position.y + alto / 2), this.camera.position.z - p.z);
      const some = 0.15 + 0.85 * suave(Math.min(1, Math.max(0, (longe - 0.45) / 0.6)));
      feixe.material.uniforms.forca.value = (0.16 + 0.44 * this.palco) * some; // in the close, the light over the bey would hide it (D-181)
      passarMania(e.mania ??= semMania(i), !e.bote && !furia && e.guarda < 0.2 && e.apanha < 0.2 && e.golpe < 0.2 && e.galopa < 0.4, dt, state.phase !== 'battle' || Boolean(chega));
      f.atuar({ t: this.relogio, nasce: e.nasce >= 1.12 ? 2 : e.nasce, visivel: 0.92 * some, corpo: e.aberta, ferida: e.ferida, rugido: Math.max(e.golpe, 0.6 * pose.avanca, Math.min(1, e.levanta * 1.6), 0), golpe: e.bote?.tipo ?? null, k: e.bote ? e.bote.t / DURA[e.bote.tipo] : 0, mao: e.bote?.mao ?? 1, voa: Math.max(pose.abre, 0.35 * e.corre, e.galopa), guarda: e.guarda, apanha: e.apanha, corre: e.galopa, passo: 0.75 * e.corre, fase: e.fase, olha: e.olha, mania: e.mania });
    });
  }

  // Half the height of the beast over this bey: the camera frames the two together.
  meiaFera(i) {
    const e = this.feras[i];
    return e?.nasce ? (0.14 + 0.86 * this.palco) * Math.min(1, e.nasce) * 0.45 * (SOBRE_A_BEY + ALTURA_DA_FERA * (1 + CRESCE * (e.furia ?? 0))) : 0;
  }

  filmarLuta(state, dt, falta) {
    const { camera } = this;
    this.zoom = Math.max(0, this.zoom - dt * 1.8);
    const palco = this.palco = passarPalco(this.palco, state.phase === 'battle' && state.beys.some((x) => x.effects.some((e) => e.fx === 'furia')), dt);
    const emCampo = Math.min(1, Math.max(...this.feras.map((f) => f?.nasce ?? 0)));
    passarDiretor(this.diretor, dt ? this.dtReal : 0);
    // With two players the lens answers to neither: only half of what both are doing.
    const humores = state.phase === 'battle' && !this.movimentoReduzido ? state.beys.map(humorDaLente) : [humorDaLente(null), humorDaLente(null)];
    this.humor ??= { perto: 0, baixa: 0, fov: 0, treme: 0 };
    for (const k of Object.keys(this.humor)) this.humor[k] += ((this.cam.perseguir ? humores[0][k] : 0.25 * (humores[0][k] + humores[1][k])) - this.humor[k]) * (1 - Math.exp(-5 * dt));
    this.abalo = Math.max(0, this.abalo - dt * 3);
    const [a, b] = this.pes.map(({ pos }) => ({ x: pos.x, z: pos.z }));
    let q;
    if (state.phase === 'launch' && (falta === null || falta > QUEDA * 0.8)) { // the two on their marks; in the count the camera comes down and closer
      this.conta = falta === null ? 0 : Math.min(1, (this.conta ?? 0) + dt / 2.4);
      const g = this.movimentoReduzido ? 0 : Math.sin(this.relogio * 0.25) * 0.3 * (1 - this.conta);
      q = { de: { x: Math.sin(g) * 3.35, y: (this.bladers.length ? 1.75 : 1.3) - 0.45 * this.conta, z: Math.cos(g) * (3.35 - 0.5 * this.conta) }, para: { x: 0, z: 0 }, y: this.bladers.length ? 0.42 : 0.05, fov: 46 };
    } else {
      const fora = state.beys.findIndex((x) => x.state === 'out'); // stays with who is on the dish
      q = moverCamera(this.cam, fora === 0 ? b : a, fora === 1 ? a : b, dt, { perto: Math.max(-0.4, Math.min(1.4, this.zoom + this.humor.perto)), aspecto: camera.aspect, calma: this.solidas?.suprema ?? 0, baixa: Math.max(-1.2, Math.min(1.4, this.pes[0].investe + this.humor.baixa + 0.8 * emCampo * (1 - palco))), fera: Math.max(...this.feras.map((f) => (f?.nasce ? palco * suave(f.nasce) * (1 + CRESCE * (f.furia ?? 0)) : 0))) });
      q.y = this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(q.para.x, q.para.z))) + 0.02;
      q.fov = CAMERA.fov + 6 * Math.max(...this.pes.map((p) => Math.max(p.investe, p.sonico ?? 0))) + this.humor.fov + 48 * Math.max(...state.beys.map(erguida));
    }
    const de = new Vector3(q.de.x, q.de.y + this.altura + (q.y ?? 0), q.de.z);
    let r = Math.hypot(de.x, de.z);
    // With a large beast out the camera needs the room: it may go over the wall, looking from higher.
    const ate = DENTRO + 1.2 * palco * Math.min(1, Math.max(...this.feras.map((f) => f?.nasce ?? 0)));
    if (state.phase !== 'launch' && r > ate) {
      de.y += (r - ate) * 0.35;
      de.x *= ate / r;
      de.z *= ate / r;
      r = ate;
    }
    de.y = Math.max(de.y, this.altura + (r < FORMA_ARENA.raio + 0.25 ? this.piso(Math.min(r, FORMA_ARENA.raio)) + 0.09 : 0.32)); // over the wall, never inside it
    camera.position.copy(de);
    (this.olhar ??= new Vector3()).set(q.para.x, this.altura + q.y, q.para.z);
    const naLuta = state.phase !== 'launch' && state.beys.every((x) => x.state !== 'out');
    if (naLuta) { // half way between the two as the lens sees them: near the wall, the middle of the floor left the closest one out
      const meio = this.pes.reduce((m, p, i) => m.add(p.pos.clone().setY(p.pos.y + 0.01 + this.meiaFera(i) + 1.6 * erguida(state.beys[i])).sub(de).normalize()), new Vector3());
      const Z = this.focoDaZona(state, dt);
      if (Z) meio.add(Z.clone().sub(de).normalize().multiplyScalar(this.vejaZona)); // the circle in dispute is a third thing to watch (D-209)
      if (!this.cam.perseguir) meio.x = 0; // two players: up is the same for both, all the time
      if (meio.lengthSq() > 0.05) this.olhar.copy(de).addScaledVector(meio.normalize(), 1);
    }
    const juntas = naLuta && state.phase === 'battle' && !this.movimentoReduzido && this.feras.every((f) => f?.nasce >= 1);
    const sossego = !this.solidas?.ativa && !this.monstro.cena && !this.mistura.cena && !(this.tomada && this.tomada.t < this.tomada.dura) && state.beys.every((x) => !(x.attackCharge > 0.15) && !x.golpe);
    const respira = passarRespiro(this.respiro ??= criarRespiro(), juntas, sossego, dt ? this.dtReal : 0);
    if (respira > 0) { // straight back, never around: the stick keeps meaning the same (O-106)
      const [p, o] = this.pes.map((x) => x.pos);
      const m = p.clone().lerp(o, 0.5);
      const la = new Vector3(de.x - m.x, 0, de.z - m.z).normalize().multiplyScalar(1 + 0.5 * p.distanceTo(o)).add(m).setY(0);
      if (la.length() > 1.6) la.setLength(1.6); // farther than this the beys were two dots (D-244), and the rim and the grass took half of the picture
      camera.position.lerp(la.setY(this.altura + 0.8), respira);
      this.olhar.lerp(new Vector3(m.x, this.altura + 0.4, m.z), respira);
      q.fov += (54 - q.fov) * respira;
    }
    // The enormous fusion comes right after the main attack: the wide shot waits for it, and one that nobody expected does not open the
    // shot again (O-119). Before, there were four jumps in five seconds.
    if (state.phase === 'battle') {
      if (this.monstro.filme > 0.6 && this.monstro.filme < 4.6 && (this.segura || this.monstro.cena > 0.5) && (fusaoAVista(state) || (state.fusao?.enorme && state.fusao.t < 0.5))) this.segura = true;
      else this.segura = false;
      this.desdeAberta = this.monstro.cena > 0.1 || this.segura ? 0 : (this.desdeAberta ?? 9) + this.dtReal;
      if (this.mistura.filme < 0.1 && this.desdeAberta > 0 && this.desdeAberta < 1.5) this.mistura.filme = 99;
    }
    const cena = state.phase === 'battle' && !this.semTomadas && !this.movimentoReduzido ? Math.max(this.monstro.cena, this.mistura.cena, Number(Boolean(this.segura))) : 0;
    if (cena > 0) { // the monster seen whole: from the side, low, with a blader on each hand (D-188)
      const [p, o] = this.bladers.length === 2 ? this.bladers.map((x) => x.casa?.p ?? x.modelo.position) : [{ x: -1, z: 0 }, { x: 1, z: 0 }];
      const eixo = Math.atan2(o.x - p.x, o.z - p.z) + Math.PI / 2;
      // Player 1 on the left, as in the panel. From the other side the way there would cross the dish: then it is a cut.
      if (this.azCena === undefined || cena < 0.05) { this.azCena = this.ladoLivre(eixo + Math.PI, 1.5); this.corta = Math.cos(Math.atan2(de.x, de.z) - this.azCena) < 0; }
      const w = this.corta ? Number(cena > 0.12) : cena;
      const az = this.azCena + 0.05 * Math.min(6, this.monstro.filme);
      const longe = this.livreAte(az, 5.4); // from higher: the rim hid the beys with the fight going on (O-85)
      camera.position.lerp(new Vector3(Math.sin(az) * longe, this.altura + 1.6, Math.cos(az) * longe), w);
      this.olhar.lerp(new Vector3(0, this.altura + 1.15, 0), w);
      q.fov += (58 - q.fov) * w;
    }
    const vem = state.phase === 'battle' && !this.semTomadas && !this.movimentoReduzido ? (this.entradas ?? []).findIndex((e) => e?.ativa) : -1;
    if (vem >= 0 && !cena) { // the arrival of the beast, from the floor to the sky (D-196)
      const e = this.entradas[vem];
      const { pos } = this.pes[vem];
      if (this.azEntra === undefined || e.cena < 0.05) this.azEntra = this.ladoLivre(Math.atan2(de.x - pos.x, de.z - pos.z)); // next to a rock the lens came too close and cut the head
      const az = this.azEntra + 0.12 * e.t;
      const la = new Vector3(pos.x + Math.sin(az) * this.livreAte(az, 3.3), this.altura + 0.72, pos.z + Math.cos(az) * this.livreAte(az, 3.3));
      if (e.cena < 0.05 || this.altoEntra === undefined) this.altoEntra = this.alturaLivre(la, pos);
      la.y += this.altoEntra;
      camera.position.lerp(la, e.cena);
      this.olhar.lerp(new Vector3(pos.x, this.altura + 1.15, pos.z), e.cena);
      q.fov += (62 - q.fov) * e.cena;
    }
    if (this.solidas?.ativa) this.tomada = null; // a shot that was going on would stay over the duel
    const solta = this.solidas?.filmar(camera, this.olhar, q, state) ?? 0;
    this.nevoa(this.solidas?.cena?.lugar === 'ceu');
    if (this.solidas?.cena) { // the end of the duel has its own lens, in the sky and on the floor (D-255)
      this.solidas.lente(camera, this.olhar);
      const s = this.semTremor ? 0 : this.abalo ** 2 * (this.solidas.cena.lugar === 'ceu' ? 0.07 : 0.022);
      camera.position.x += Math.sin(this.relogio * 91) * s;
      camera.position.y += Math.sin(this.relogio * 77) * s;
      camera.lookAt(this.olhar);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      for (const b of this.bladers) b.modelo.visible = !tapaALente(b.modelo.position, camera.position, this.olhar, { largo: 0.95, perto: BLADER_PERTO, feras: true });
      return;
    }
    const t = this.relogio;
    // Over the dish, to the piece that falls (D-233): the two beys stay in front of it.
    const cai = state.phase === 'battle' && !this.semTomadas && !this.movimentoReduzido && !state.duelo && (state.suprema?.etapa ?? 'desce') === 'desce' ? this.quedas?.caindo[0] : null;
    if (cai) {
      const w = suave(cai.t / 0.3) * suave((1.75 - cai.t) / 0.35);
      const [onde, alvo] = this.lenteDaQueda(cai.p, cai.p.dir);
      camera.position.lerp(onde, w);
      this.olhar.lerp(alvo, w);
      q.fov += (56 - q.fov) * w;
    }
    const s = this.semTremor ? 0 : this.abalo ** 2 * 0.012 + 0.004 * this.humor.treme;
    camera.position.x += Math.sin(t * 91) * s;
    camera.position.y += Math.sin(t * 77) * s;
    const virar = this.dirigir(state, this.dtReal);
    // Over the edge (O-35): cut to outside the dish, beside where it lands. Before, the shot began after it had fallen.
    const caiu = state.phase === 'finishing' || state.phase === 'roundOver' ? state.beys.findIndex((x) => x.state === 'out') : -1;
    this.caindo = caiu < 0 ? 0 : (this.caindo ?? 0) + this.dtReal;
    if (caiu >= 0 && this.caindo < 1.5 && !this.movimentoReduzido) {
      const p = this.corpos[caiu].corpo.position;
      const a = Math.atan2(p.x, p.z) + 0.62;
      const longe = FORMA_ARENA.raio + 1.05;
      camera.position.set(Math.sin(a) * longe, this.altura + 0.42, Math.cos(a) * longe);
      this.olhar.copy(p);
      camera.fov = q.fov = 44 - 26 * suave(this.caindo / 0.5); // closes on the bey as it falls
      camera.lookAt(p);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      for (const b of this.bladers) b.modelo.visible = Math.hypot(b.modelo.position.x - camera.position.x, b.modelo.position.z - camera.position.z) > 0.7;
      return;
    }
    // The lens leans into the curve of the first bey, as a chase camera does.
    const b0 = state.beys[0];
    const lateral = this.cam.perseguir && naLuta && !this.movimentoReduzido ? (b0.vx * Math.cos(this.cam.azimute) + b0.vy * Math.sin(this.cam.azimute)) * MM : 0;
    this.rola = (this.rola ?? 0) + (Math.max(-0.05, Math.min(0.05, lateral * 0.03)) - (this.rola ?? 0)) * (1 - Math.exp(-4 * dt));
    // Far from the dish the lens may be inside a rock or a tower: it stops before it (O-76, O-81).
    const fora = Math.hypot(camera.position.x, camera.position.z);
    const ateOnde = fora > BEIRADA ? this.livreAte(Math.atan2(camera.position.x, camera.position.z), fora) : fora;
    if (ateOnde < fora) { camera.position.x *= ateOnde / fora; camera.position.z *= ateOnde / fora; }
    if (this.rocha) { // over the rock, never through it (D-263)
      const vistas = naLuta ? this.pes.map((p) => p.pos) : [];
      const quer = alturaQueVe(camera.position, vistas, (r) => this.altura + this.piso(r), { raio: this.rocha.r * FORMA_ARENA.raio }) - camera.position.y;
      this.espia = (this.espia ?? 0) + (quer - (this.espia ?? 0)) * (1 - Math.exp(-(quer > (this.espia ?? 0) ? 7 : 2) * dt));
      camera.position.y += this.espia;
    }
    camera.lookAt(this.olhar);
    camera.rotateZ(virar + this.rola);
    camera.updateMatrixWorld();
    const tapa = (this.solidas?.suprema ?? 0) > 0.5 || respira > 0.3 ? 1.9 : BLADER_PERTO; // from far, a blader with the back to the lens would cover the beast
    for (const b of this.bladers) b.modelo.visible = state.phase === 'launch' || !tapaALente(b.modelo.position, camera.position, this.olhar, { largo: (this.solidas?.duelo ?? 0) > 0.3 ? 0.95 : 0.5, perto: tapa, feras: Boolean(this.solidas?.ativa) || this.tomada?.tipo === 'feras' });
    // Held by the rails, the camera may be too close: the lens opens until the two beys are in the picture.
    let abre = 1;
    if (state.phase !== 'launch') {
      const meia = Math.tan((q.fov * Math.PI) / 360);
      state.beys.forEach((x, i) => {
        if (x.state === 'out') return;
        const v = this.pes[i].pos.clone().applyMatrix4(camera.matrixWorldInverse);
        const fundo = Math.max(0.08, -v.z);
        abre = Math.max(abre, Math.abs(v.x) / (fundo * meia * camera.aspect * 0.86), Math.abs(v.y) / (fundo * meia * (0.74 + 0.24 * Math.max(cena, solta))));
      });
      const z = this.vejaZona > 0 && !cena && !solta && this.lugarZona?.clone().applyMatrix4(camera.matrixWorldInverse);
      if (z && z.z < -0.1) abre += (Math.max(abre, Math.abs(z.x) / (-z.z * meia * camera.aspect * 0.8), Math.abs(z.y) / (-z.z * meia * 0.74)) - abre) * this.vejaZona;
      q.fov = Math.min(74, (Math.atan(meia * abre) * 360) / Math.PI);
    }
    camera.fov += (q.fov - camera.fov) * (1 - Math.exp(-(q.fov > camera.fov ? 12 : 3) * dt));
    camera.updateProjectionMatrix();
  }

  // Up there the air is clean, whatever the place below.
  nevoa(limpa) {
    const n = this.scene.fog;
    if (!n) return;
    this.nevoaDaqui ??= [n.near, n.far];
    [n.near, n.far] = limpa ? [900, 1000] : this.nevoaDaqui;
  }

  // Where the lens stands and looks to film a piece of the scenery falling to `dir` (D-233).
  lenteDaQueda(p, dir) {
    const centro = p.centro.clone().addScaledVector(dir, 0.35 * p.alto); // room for the fall
    const az = Math.atan2(-centro.x, -centro.z);
    const longe = this.livreAte(az, BEIRADA + 0.2);
    return [new Vector3(Math.sin(az) * longe, this.altura + 1.25, Math.cos(az) * longe), new Vector3(centro.x * 0.55, this.altura + 0.1 + 0.18 * p.alto, centro.z * 0.55)];
  }

  // How far the lens can go from the middle in this direction before it enters a rock or a tower (O-81). One ray for each slice, kept.
  livreAte(az, quer, menor = BEIRADA) {
    const fatia = Math.round((az / (Math.PI * 2)) * 48);
    this.livres ??= new Map();
    if (!this.livres.has(fatia)) {
      const a = (fatia / 48) * Math.PI * 2;
      const raio = new Raycaster(new Vector3(0, 0, 0), new Vector3(Math.sin(a), 0, Math.cos(a)), 0, 8); // from the middle: started further out it began inside the rock. The rail of the dish does not count
      let livre = 8;
      for (const alto of [0.5, 1, 1.6]) { raio.ray.origin.y = this.altura + alto; const bate = raio.intersectObject(this.arena, true).find((x) => x.distance > FORMA_ARENA.raio + 0.3 && x.object.visible); if (bate) livre = Math.min(livre, bate.distance - 0.35); }
      this.livres.set(fatia, livre);
    }
    return Math.min(quer, Math.max(menor, this.livres.get(fatia)));
  }

  // How much the lens has to rise to see the bey over the wall of the arena (O-95): the rail of the BEGA filled the picture.
  alturaLivre(de, pos) {
    const alvo = pos.clone().setY(pos.y + 0.12);
    for (const sobe of [0, 0.35, 0.7, 1.1]) {
      const o = de.clone().setY(de.y + sobe);
      const raio = new Raycaster(o, alvo.clone().sub(o).normalize(), 0.05, o.distanceTo(alvo) - 0.08);
      if (!raio.intersectObject(this.arena, true).some((x) => x.object.visible)) return sobe;
    }
    return 1.1;
  }

  // The clear side closest to the one wanted, for a shot that sees the whole arena.
  // `custo`: how much worse the other side is, when the side means something.
  ladoLivre(az, custo = 0) {
    const nota = (x) => Math.min(...[-0.39, -0.26, -0.13, 0, 0.13, 0.26, 0.42, 0.55].map((d) => this.livreAte(x + d, 5.4))); // room on both sides, or a rock covers part of the picture
    let melhor = [-Infinity, az];
    for (let i = -5; i <= 5; i++) {
      for (const [x, c] of [[az + i * 0.13, 0], [az + Math.PI + i * 0.13, custo]]) { // only turning towards a blader costs
        const n = nota(x) - Math.abs(i) * 0.25 - c;
        if (n > melhor[0]) melhor = [n, x];
      }
    }
    return melhor[1];
  }

  // Where the clash zone is, and how much the lens cares about it (0 to 1, eased).
  focoDaZona(state, dt) {
    const Z = state.zona;
    this.vejaZona = Math.max(0, Math.min(1, (this.vejaZona ?? 0) + (Z ? dt / 0.6 : -dt / 0.6)));
    if (Z) {
      const [x, z] = [Z.x * MM, Z.y * MM];
      (this.lugarZona ??= new Vector3()).set(x, this.altura + this.piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z))), z);
    }
    return this.vejaZona > 0 ? this.lugarZona : null;
  }

  // The match is over (D-165): who lost, then who won, each one acting from the start, and the panel on the left when it opens.
  filmarFim(state) {
    if (state.phase !== 'matchOver' || this.bladers.length !== 2) return false;
    const { camera } = this;
    const v = (this.vitoria ??= { t: 0, painel: 0 }); // its own object: `final` is the last hit, and sharing it gave a NaN camera
    v.t += this.dtReal;
    const plano = planoDoFim(v.t, this.movimentoReduzido);
    const b = this.bladers[plano === 'perdedor' ? 2 - state.winner : state.winner - 1];
    if (v.plano !== plano) {
      v.plano = plano;
      v.desde = v.t;
      b.nome = null; // plays again: the lens was on the dish the first time
      b.tocar(plano === 'perdedor' ? 'derrota' : 'comemorando');
      b.clarear(FIM.luz);
      b.modelo.position.fromArray(b.caminho.at(-1));
    }
    if (this.painelAberto) v.painel = this.movimentoReduzido ? 1 : Math.min(1, v.painel + this.dtReal / FIM.abre);
    const { de, para } = cameraDoFim(b.modelo.position, b.altura, plano);
    const vai = this.movimentoReduzido ? 0 : 0.1 - 0.05 * Math.min(4, v.t - v.desde);
    camera.position.set(de[0], de[1], de[2] + vai);
    camera.fov = FIM.fov;
    camera.lookAt(...para);
    if (this.w && this.h) camera.setViewOffset(this.w, this.h, -this.w * FIM.desvio * suave(v.painel), 0, this.w, this.h);
    camera.updateMatrixWorld();
    for (const x of this.bladers) x.modelo.visible = true;
    return true;
  }

  abrirPainel() {
    this.painelAberto = true;
  }

  dispose() {
    for (const e of this.feras) e?.f.dispose();
    this.poderes?.dispose();
    this.reacoes?.dispose();
    this.arsenal?.dispose();
    this.monstro?.dispose();
    this.mistura?.dispose();
    this.solidas?.dispose();
    this.residuos?.dispose();
    this.extras?.dispose();
    this.porCima?.dispose();
    this.corpos.forEach((c) => c.lupa?.dispose());
    this.soltarEntradas();
    super.dispose();
  }
}

// The materials of the bey ready to shine with their own colour, and the strongest of those colours.
function prepararLuz(giro) {
  const materiais = new Set();
  giro.traverse((o) => { if (o.isMesh && o.material.emissive) materiais.add(o.material); });
  let cor = null;
  let forte = 0.25;
  const hsl = {};
  for (const m of materiais) {
    m.userData.luz = m.emissiveIntensity * (m.emissive.getHex() ? 1 : 0);
    if (!m.emissive.getHex()) {
      m.color.getHSL(hsl);
      m.emissive.setHSL(hsl.h, Math.min(1, hsl.s * 1.35), Math.min(0.55, hsl.l));
      m.emissiveMap = m.map;
      if (hsl.s * Math.min(hsl.l, 1 - hsl.l) * 2 > forte) { forte = hsl.s * Math.min(hsl.l, 1 - hsl.l) * 2; cor = m.emissive.clone(); }
    }
    m.emissiveIntensity = m.userData.luz;
    m.needsUpdate = true;
  }
  return { materiais: [...materiais], cor };
}

// Without the 3D beast on this PC: the art of the project, standing up over the bey.
async function figuraDaFera(fera) {
  const img = new Image();
  img.src = `/art/feras/${fera}/invocacao.svg`;
  if (!(await img.decode().then(() => true, () => false))) return null;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  c.getContext('2d').drawImage(img, 0, 0, 512, 512);
  const mapa = new CanvasTexture(c);
  mapa.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map: mapa, transparent: true, depthWrite: false }));
  s.center.set(0.5, 0);
  const grupo = new Group();
  grupo.add(s);
  return { grupo, altura: 1, atuar: ({ nasce, visivel }) => { s.material.opacity = Math.min(1, nasce) * visivel * 0.8; }, dispose: () => { mapa.dispose(); s.material.dispose(); } };
}
