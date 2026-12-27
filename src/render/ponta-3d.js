// The tip that changes on the model (D-264): the pieces cut apart in Blender ('<part>_<piece>') go from one mode to the other, and a
// close picture from below shows it, because on the dish the tip is under the bey. What moves is in src/content/pontas-3d.js.
import { Color, DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';
import { troca3d, vistaDaPonta } from '../content/pontas-3d.js';

const MM = 0.001; // the model is in meters
const RAD = Math.PI / 180;
const EIXOS = ['x', 'y', 'z', 'gx', 'gy', 'gz'];

const macio = (k) => k * k * (3 - 2 * k);
// Goes a little past the end and comes back, like a part that clicks into place.
const estalo = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;

const posesDe = (troca, i) => troca.modos[i] ?? troca.modos[0];
const pecasDe = (troca) => [...new Set([...troca.modos, troca.passa ?? {}].flatMap((m) => Object.keys(m).filter((n) => typeof m[n] === 'object')))];

/** Where everything is with the change `k` (0 to 1) done, from the pose `de` to the mode `i`. No scene: the tests use it. */
export function poseDaTroca(troca, de, i, k) {
  const alvo = posesDe(troca, i);
  const anda = troca.salta ? estalo(k) : macio(k);
  const meio = Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
  const pose = { desce: 0, livre: 0, pecas: {} };
  for (const n of ['desce', 'livre']) pose[n] = (de?.[n] ?? 0) + ((alvo[n] ?? 0) - (de?.[n] ?? 0)) * macio(k);
  for (const n of pecasDe(troca)) {
    pose.pecas[n] = Object.fromEntries(EIXOS.map((e) => {
      const a = de?.pecas[n]?.[e] ?? 0;
      return [e, a + ((alvo[n]?.[e] ?? 0) - a) * anda + (troca.passa?.[n]?.[e] ?? 0) * meio];
    }));
  }
  return pose;
}

export class PontaViva {
  /** cena: the scene of the .glb. Without a change to show, or a model from before D-264, it stays as it is. */
  constructor(cena, bey, escala = 1) {
    this.cena = cena;
    this.escala = escala; // of the units of the scene, for how far the body goes down
    this.troca = troca3d(bey);
    this.modo = -1;
    this.k = 1;
    this.eixo = 0;
    this.pecas = {};
    if (!this.troca) return;
    for (const n of pecasDe(this.troca)) {
      const o = cena.getObjectByName(n);
      if (!o) continue;
      const pivo = new Vector3(...(this.troca.pivo?.[n] ?? [0, 0, 0])).multiplyScalar(MM);
      const [fora, dentro] = [new Group(), new Group()];
      o.parent.add(fora);
      fora.add(dentro);
      dentro.position.copy(pivo).negate();
      dentro.add(o); // keeps its own transform: the compression of the model is in it
      this.pecas[n] = { fora, pivo };
    }
    this.solto = cena.getObjectByName('nucleo_eixo'); // Driger F: shaft on its own bearing
    this.chegar(0);
  }

  get mudando() { return this.k < 1; }
  /** How far the change is from its two ends: 1 in the middle. */
  get meio() { return this.troca && this.k < 1 ? Math.sin(Math.PI * this.k) : 0; }

  chegar(i) { this.modo = i; this.k = 1; this.de = null; if (this.troca) this.aplicar(poseDaTroca(this.troca, null, i, 1)); }

  /** ja: without the movement (bey not on screen, reduced motion). */
  mudar(i, ja = false) {
    if (i === this.modo || i < 0) return false;
    if (ja || !this.troca) { this.chegar(i); return true; }
    this.de = this.pose;
    this.modo = i;
    this.k = 0;
    return true;
  }

  /** giro: how much the body turned in this frame (rad), for the shaft that does not go with it. */
  andar(dt, giro = 0) {
    if (!this.troca) return;
    if (this.k < 1) {
      this.k = Math.min(1, this.k + dt / this.troca.dura);
      this.aplicar(poseDaTroca(this.troca, this.de, this.modo, this.k));
    }
    if (this.solto && this.troca.modos.some((m) => m.livre)) {
      this.eixo = (this.eixo - giro * 0.94 * (this.pose?.livre ?? 0)) % (2 * Math.PI);
      this.solto.rotation.y = this.eixo;
    }
  }

  aplicar(pose) {
    this.pose = pose;
    this.cena.position.y = -pose.desce * MM * this.escala;
    for (const [n, { fora, pivo }] of Object.entries(this.pecas)) {
      const q = pose.pecas[n];
      fora.position.set(q.x, q.y, q.z).multiplyScalar(MM).add(pivo);
      fora.rotation.set(q.gx * RAD, q.gy * RAD, q.gz * RAD);
    }
  }
}

// ---- The close picture ----

/** Canvases of the panel, one per player: the component puts itself here and the battle draws on it. */
export const TELAS_DA_PONTA = [null, null];
export const LUPA = { largura: 400, altura: 260, fov: 24, volta: 0.7, fica: 2.8, mostra: 0.35, calma: 0.4 };

export class LupaDaPonta {
  /** Its own copies of the materials: with the lights of another scene the ones of the battle would be compiled again at each frame. */
  constructor(cena, bey, ambiente) {
    this.cena = new Scene();
    this.cena.background = new Color('#141c38');
    this.cena.environment = ambiente;
    this.cena.environmentIntensity = 0.55;
    const luz = new DirectionalLight('#fff4e6', 3);
    luz.position.set(-3, -2.6, 4);
    const recorte = new DirectionalLight('#9fc4ff', 2);
    recorte.position.set(4, 1.5, -3);
    this.cena.add(luz, recorte, new HemisphereLight('#dfe8ff', '#b4bcd8', 1.3));
    this.prato = new Group();
    const copia = cena.clone(true);
    copia.position.set(0, 0, 0);
    this.materiais = new Map();
    copia.traverse((o) => {
      if (!o.isMesh) return;
      if (!this.materiais.has(o.material)) this.materiais.set(o.material, o.material.clone());
      o.material = this.materiais.get(o.material);
      o.castShadow = o.receiveShadow = false;
    });
    this.prato.add(copia);
    this.cena.add(this.prato);
    this.ponta = new PontaViva(copia, bey);
    this.lente = new PerspectiveCamera(LUPA.fov, LUPA.largura / LUPA.altura, 0.01, 2);
    this.vista = vistaDaPonta(bey);
    this.t = 0;
  }

  /** Draws in a corner of the large canvas, copies it to the panel, and the battle is drawn over it right after. */
  desenhar(renderer, tela, dt, dir, parada, ritmo = 1) {
    const giro = parada ? 0 : -dir * LUPA.volta * dt;
    this.prato.rotation.y += giro;
    this.ponta.andar(dt * ritmo, giro);
    const { el, perto, olha } = this.vista;
    const [recua, sobe] = [this.ponta.troca?.longe ?? 0, this.ponta.troca?.sobe ?? 0].map((x) => x * this.ponta.meio);
    const d = perto * (1 + recua);
    const y = (olha + sobe) * MM;
    this.lente.position.set(0, y + Math.sin(el * RAD) * d, Math.cos(el * RAD) * d);
    this.lente.lookAt(0, y, 0);
    const grande = renderer.domElement;
    const [lw, lh] = [Math.min(LUPA.largura, grande.width), Math.min(LUPA.altura, grande.height)];
    if (tela.width !== lw || tela.height !== lh) { tela.width = lw; tela.height = lh; }
    const pr = renderer.getPixelRatio();
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, lw / pr, lh / pr);
    renderer.setViewport(0, 0, lw / pr, lh / pr);
    renderer.render(this.cena, this.lente);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, grande.width / pr, grande.height / pr);
    tela.getContext('2d').drawImage(grande, 0, grande.height - lh, lw, lh, 0, 0, lw, lh);
  }

  dispose() { for (const m of this.materiais.values()) m.dispose(); } // geometry and textures belong to the bey of the battle
}
