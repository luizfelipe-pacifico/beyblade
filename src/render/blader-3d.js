// A character inside a 3D arena (D-134): the same anime look of src/render/personagem-3d.js, but in the scene, the light and
// the camera of the place. Walks along the path, puts the bey on the launcher and waits for the count.
import { AnimationMixer, LoopOnce, MeshStandardMaterial, MeshToonMaterial, Vector3, Vector4 } from 'three';
import { anime } from './anime.js';
import { Balanco } from './balanco.js';
import { Expressao } from './expressao.js';
import { guardarBey, semBolsa, tirarBeyDaMao } from './bey-guardada.js';
import { contorno } from './personagem-3d.js';
import { sujar } from './surrado.js';
import { CLIPES } from '../content/personagens-3d.js';
import { medirPassada, pontoNoCaminho } from '../game/entrada-3d.js';

const DURO = { lancador: [0.36, 0], lancador_detalhe: [0.4, 0], bey: [0.26, 0], bey_detalhe: [0.32, 0], grafite: [0.58, 0], metal: [0.3, 0.85], dourado: [0.32, 0.75] };
// Drawings on the face: no shadow and no outline.
const COLADO = /^(olho|iris|traco_pele|reflexo|sobrancelha|contorno$|pele_sombra|boca|marca|dentes|lingua)/;
const QUADROS = 60;
const CLAREIA = 0.16; // the light of the place may come from behind: the face still has to be read

export class Blader3D {
  constructor(gltf, { caminho, virada, rampa, ponto }) {
    this.caminho = caminho; // [[x, y, z], …], from the way in to the mark
    this.cabeca = { value: new Vector4(0, 0, 0, 0.0001) };
    this.surrado = { value: 0 }; // 1 after losing: dust and tears on the clothes
    this.modelo = gltf.scene;
    const cascas = [];
    this.modelo.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      const base = { name: m.name, color: m.color, map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, vertexColors: m.vertexColors };
      if (m.map) m.map.anisotropy = 4;
      const duro = DURO[m.name];
      o.material = duro ? new MeshStandardMaterial({ ...base, roughness: duro[0], metalness: duro[1] }) : anime(sujar(new MeshToonMaterial({ ...base, gradientMap: rampa, emissive: m.color, emissiveMap: m.map, emissiveIntensity: CLAREIA }), this.surrado), this.cabeca);
      m.dispose();
      o.castShadow = !COLADO.test(m.name);
      o.receiveShadow = true;
      o.frustumCulled = false;
      if (o.castShadow) cascas.push(o);
    });
    for (const o of cascas) o.parent.add(contorno(o, ponto));
    this.modelo.updateMatrixWorld(true);
    this.altura = (this.modelo.getObjectByName('head')?.getWorldPosition(new Vector3()).y ?? 1.35) + 0.32; // with the hair
    this.semBolsa = semBolsa(this.modelo);
    this.rosto = new Expressao(this.modelo);
    this.medirCabeca();
    this.mixer = new AnimationMixer(this.modelo);
    this.acoes = Object.fromEntries(gltf.animations.map((a) => [a.name, this.mixer.clipAction(a)]));
    this.passada = this.medir();
    this.balanco = new Balanco(this.modelo); // measured in the pose of rest, before turning
    this.modelo.rotation.y = virada;
    this.posicionar(0);
    this.tocar('pronto');
  }

  medirCabeca() {
    const [l, r, osso] = ['face_sobrancelha_l', 'face_sobrancelha_r', 'head'].map((n) => this.modelo.getObjectByName(n));
    const { W } = this.rosto;
    if (!l || !r || !osso || !W) return;
    const centro = l.getWorldPosition(new Vector3()).add(r.getWorldPosition(new Vector3())).multiplyScalar(0.5);
    centro.y -= 0.5 * W;
    centro.z -= W;
    this.meioDaCabeca = { osso, local: osso.worldToLocal(centro), raio: 1.75 * W };
  }

  // Soles of the model along its own walking clip, before it goes to the place.
  medir() {
    const pes = ['l', 'r'].map((s) => ['foot', 'ball'].map((n) => this.modelo.getObjectByName(`${n}_${s}`)));
    const acao = this.acoes.andando;
    if (!acao || pes.flat().some((o) => !o)) return null;
    const p = new Vector3();
    const sola = ([pe, ponta]) => {
      const z = pe.getWorldPosition(p).z;
      return [z, Math.min(p.y - this.tornozelo, ponta.getWorldPosition(p).y - this.pontaDoPe)];
    };
    this.tornozelo = pes[0][0].getWorldPosition(p).y;
    this.pontaDoPe = pes[0][1].getWorldPosition(p).y;
    acao.play();
    const amostras = Array.from({ length: QUADROS }, (_, i) => {
      acao.time = (i / QUADROS) * acao.getClip().duration;
      this.mixer.update(0);
      this.modelo.updateMatrixWorld(true);
      return pes.map(sola);
    });
    acao.stop();
    return medirPassada(amostras);
  }

  posicionar(falta, subir = 0) {
    this.modelo.position.fromArray(pontoNoCaminho(this.caminho, falta));
    this.modelo.position.y += subir;
  }

  tocar(nome, transicao = 0) {
    const acao = this.acoes[nome];
    if (!acao || this.nome === nome) return;
    acao.reset().play();
    if (CLIPES[nome].laco === false) { acao.setLoop(LoopOnce); acao.clampWhenFinished = true; }
    if (transicao && this.atual) this.atual.crossFadeTo(acao, transicao, false);
    else for (const a of Object.values(this.acoes)) if (a !== acao) a.stop();
    this.atual = acao;
    this.nome = nome;
  }

  // Still walking: the leg follows the distance, not the clock, and the foot does not slide.
  caminhar(andou, percurso) {
    this.tocar('andando');
    const fase = this.passada ? this.passada.fase(andou) : (andou / 1.3) % 1;
    this.acoes.andando.paused = true;
    this.acoes.andando.time = fase * this.acoes.andando.getClip().duration;
    this.posicionar(percurso - andou, this.passada?.altura(fase));
  }

  // On the mark: the bey goes on the launcher and the blader waits for the count.
  preparar(chegou) {
    this.posicionar(0);
    const fim = this.acoes.preparo?.getClip().duration ?? 0;
    if (chegou < fim) this.tocar('preparo', this.nome === 'andando' ? 0.3 : 0);
    else this.tocar('pronto', this.nome === 'preparo' ? 0.2 : 0);
  }

  // More light of its own, for the shots where the face is the subject.
  clarear(forca) {
    this.modelo.traverse((o) => { if (o.material?.isMeshToonMaterial) o.material.emissiveIntensity = forca; });
  }

  mover(dt, camera, parado, vento = 0) {
    this.surrado.value += ((CLIPES[this.nome]?.surrado ?? 0) - this.surrado.value) * (parado ? 1 : 1 - Math.exp(-4 * dt));
    this.mixer.update(parado ? 0 : dt);
    if (this.semBolsa) guardarBey(this.modelo);
    else if (this.maoVazia === false) this.modelo.getObjectByName('bey')?.scale.setScalar(1);
    if (this.maoVazia) tirarBeyDaMao(this.modelo);
    this.rosto.aplicar(CLIPES[this.nome]?.expressao, dt, parado);
    this.balanco.mover(parado ? 0 : dt, vento);
    if (!this.meioDaCabeca) return;
    const { osso, local, raio } = this.meioDaCabeca;
    this.modelo.updateMatrixWorld(true);
    const c = osso.localToWorld(local.clone()).applyMatrix4(camera.matrixWorldInverse);
    this.cabeca.value.set(c.x, c.y, c.z, raio);
  }
}
