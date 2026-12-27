// Stage to check how the bit beasts move (D-203): one gesture playing, or a sheet with each gesture frame by frame.
import { AmbientLight, Color, DirectionalLight, GridHelper, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { FeraViva } from './fera-viva.js';
import { MANIA } from './gesto-da-fera.js';
import { DURA, poseDoGolpe } from './golpe-da-fera.js';

const golpe = (tipo) => ({ nome: tipo, dura: DURA[tipo] * 1.6, em: (k) => ({ golpe: tipo, k, passo: 0, voa: tipo === 'rasante' ? 1 : 0 }) });
const sino = (k) => Math.sin(Math.PI * k);
export const GESTOS = {
  parada: { nome: 'Parada', dura: 4, em: () => ({}) },
  // The habits (D-213), one by one: `tempo` takes the line to the moment of each.
  ...Object.fromEntries([0, 1, 2].map((i) => [`mania${i + 1}`, { nome: `Mania ${i + 1}`, dura: MANIA.dura, tempo: (k) => (i + 1) * MANIA.cada - MANIA.dura * (1 - k), em: () => ({}) }])),
  anda: { nome: 'Anda', dura: 1.2, em: (k) => ({ passo: 0.7, fase: k * Math.PI * 2 }) },
  corre: { nome: 'Corre', dura: 0.7, em: (k) => ({ passo: 1, corre: 1, voa: 0.6, fase: k * Math.PI * 2 }) },
  ruge: { nome: 'Ruge', dura: 3, em: (k) => ({ folego: k < 0.3 ? sino(k / 0.6) : Math.max(0, 1 - (k - 0.3) / 0.06), rugido: k < 0.3 ? 0 : Math.min(1, (k - 0.3) / 0.08) * Math.min(1, (1 - k) / 0.2) }) },
  soco: golpe('soco'), patada: golpe('patada'), bote: golpe('bote'), chute: golpe('chute'), cauda: golpe('cauda'), rasante: golpe('rasante'),
  ferida: { nome: 'Ferida', dura: 4, em: () => ({ ferida: 1 }) },
  guarda: { nome: 'Guarda', dura: 2, em: (k) => ({ guarda: Math.min(1, sino(k) * 1.6) }) },
  apanha: { nome: 'Apanha', dura: 0.9, em: (k) => ({ apanha: k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85 }) },
};

export class PalcoGestos {
  constructor(canvas, fera, aura) {
    this.canvas = canvas;
    this.viva = new FeraViva(fera, aura);
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(1);
    this.scene = new Scene();
    this.scene.background = new Color('#6d7683');
    const sol = new DirectionalLight('#ffffff', 2.6);
    sol.position.set(2, 4, 3);
    this.scene.add(sol, new HemisphereLight('#dfe9ff', '#5a5348', 1.6), new AmbientLight('#ffffff', 0.4), new GridHelper(4, 16, '#444c58', '#5b6470'));
    this.camera = new PerspectiveCamera(30, 1, 0.1, 50);
  }

  async carregar(url) {
    await this.viva.carregar(url);
    this.viva.grupo.traverse((o) => { if (o.isInstancedMesh) o.visible = false; }); // the fur only slows the sheet down
    this.scene.add(this.viva.grupo);
    return this;
  }

  pousar(id, k, volta = 0) {
    const g = GESTOS[id];
    const e = g.em(k);
    const p = e.golpe ? poseDoGolpe(e.golpe, k) : null;
    const { grupo } = this.viva;
    grupo.position.set(0, (p?.sobe ?? 0) * 2, (p?.avanca ?? 0) * 0.35);
    grupo.rotation.set(p?.inclina ?? 0, p?.gira ?? 0, 0, 'YXZ');
    this.viva.atuar({ golpe: null, passo: 0, corre: 0, voa: 0, folego: 0, rugido: 0, guarda: 0, apanha: 0, ...e, t: g.tempo ? g.tempo(k) : (volta + k) * g.dura });
  }

  olhar(az, aspecto) {
    const a = (az * Math.PI) / 180;
    this.camera.aspect = aspecto;
    this.camera.position.set(Math.sin(a) * 5.8, 1.5, Math.cos(a) * 5.8);
    this.camera.lookAt(0, 1.02, 0);
    this.camera.updateProjectionMatrix();
  }

  // Each line a gesture, each column an instant of it.
  folha(gestos, colunas, az) {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.renderer.setSize(w, h, false);
    this.renderer.setScissorTest(true);
    const [cw, ch] = [w / colunas, h / gestos.length];
    this.olhar(az, cw / ch);
    gestos.forEach((g, l) => {
      for (let c = 0; c < colunas; c++) {
        this.pousar(g, (c + 0.5) / colunas);
        this.renderer.setViewport(c * cw, h - (l + 1) * ch, cw - 1, ch - 1);
        this.renderer.setScissor(c * cw, h - (l + 1) * ch, cw - 1, ch - 1);
        this.renderer.render(this.scene, this.camera);
      }
    });
  }

  tocar(gesto, az) {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.renderer.setSize(w, h, false);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
    this.olhar(az, w / h);
    const inicio = performance.now();
    const quadro = () => {
      this.vez = requestAnimationFrame(quadro);
      const t = (performance.now() - inicio) / 1000 / GESTOS[gesto].dura;
      this.pousar(gesto, t % 1, Math.floor(t));
      this.renderer.render(this.scene, this.camera);
    };
    quadro();
  }

  parar() { cancelAnimationFrame(this.vez); }

  dispose() {
    this.parar();
    this.viva.dispose();
    this.renderer.dispose();
  }
}
