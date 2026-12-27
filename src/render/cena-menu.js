// The stage of the title, the menu and the rules (D-165): the stadium of the battle, its crowd, two beys spinning, the bit beast
// breathing and its blader. Same scene, light and shading of the battle (src/render/arena-3d.js), so the menu is the same game.
import { Fog, Vector3 } from 'three';
import { Arena3D } from './arena-3d.js';
import { FeraViva } from './fera-viva.js';
import { FERAS_3D, pastasDasFeras } from '../content/feras-3d.js';
import { colors as COR } from '../design/tokens.js';
import { TAMANHO } from './placar-3d.js';
import { PALCO, RUGIDO, rugidoEm, telaDoPalco } from '../content/palco-menu.js';

const GIRO = 26; // rad/s of the beys on the dish: fast, but the drawing can still be read
const SOMBRA = 3; // frames between two drawings of the shadows: on integrated GPU they cost a quarter of the frame
const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export class CenaMenu extends Arena3D {
  constructor(canvas, { tela = 'menu', movimentoReduzido = false } = {}) {
    super(canvas, { bladers: [PALCO.blader.slug], movimentoReduzido });
    this.controles.enabled = false;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.shadowMap.autoUpdate = false;
    this.quadros = 0;
    this.relogio = 0;
    this.rugiu = Infinity;
    this.mostrarTela(tela, true);
  }

  mostrarTela(nome, naHora = false) {
    this.alvo = telaDoPalco(nome);
    this.placar();
    if (naHora || this.movimentoReduzido) {
      const { de, para, fov, desvio } = this.alvo;
      this.agora = { de: new Vector3(...de), para: new Vector3(...para), fov, desvio };
    }
  }

  iluminar(slug) {
    super.iluminar(slug);
    Object.assign(this.sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); // only the stage: sharper shadows
    this.scene.fog = new Fog('#1b2f66', 7, 32); // the crowd goes back, and the two in front stand out
  }

  // Nobody is playing yet: the big screen of the stadium shows the name of the game.
  placar() {
    const p = this.quadroPlacar;
    this.semTelao = true;
    if (!p) return;
    const familia = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
    const pintar = () => {
      if (this.fim) return;
      desenharMarca(p.canvas.getContext('2d'), familia, this.alvo.telao);
      p.textura.needsUpdate = true;
    };
    pintar();
    document.fonts.load(`400 72px ${familia}`).then(pintar, () => {});
  }

  rugir() {
    if (!this.movimentoReduzido) this.rugiu = 0;
  }

  // Resolves with everything on the stage. Without the model of the beast it fails, and the screen keeps its drawing.
  async carregar() {
    const indices = await Promise.all(['feras', 'feras-local'].map((p) => json(`/3d/${p}/index.json`).then((d) => d?.[p])));
    const { slug, altura, lugar, virada } = PALCO.fera;
    const pasta = pastasDasFeras(...indices)[slug];
    if (!pasta) throw new Error('fera sem modelo');
    const [fera] = await Promise.all([new FeraViva(slug, FERAS_3D[slug].aura).carregar(`/3d/${pasta}/${slug}.glb`), super.carregar(PALCO.arena)]);
    if (this.fim) { fera.dispose(); return; }
    this.fera = fera;
    fera.grupo.scale.setScalar(altura / fera.altura);
    fera.grupo.position.set(lugar[0], this.altura, lugar[1]);
    fera.grupo.rotation.y = virada;
    this.scene.add(fera.grupo);
    const b = this.bladers[0];
    if (b) {
      b.tocar('pronto');
      b.clarear(PALCO.blader.luz);
      b.modelo.position.x = PALCO.blader.lugar[0];
      b.modelo.position.z = PALCO.blader.lugar[1];
      b.modelo.rotation.y = PALCO.blader.virada;
    }
    await this.preparada();
  }

  quadro(agora = performance.now()) {
    if (this.fim) return;
    const dt = Math.min(0.1, Math.max(0, (agora - this.ultimo) / 1000));
    const vivo = this.movimentoReduzido ? 0 : dt;
    this.relogio += vivo;
    this.rugiu += vivo;
    for (const [i, b] of this.beys.entries()) b.rotateY((i ? -GIRO : GIRO) * vivo);
    this.fera?.atuar({ t: this.relogio, mexe: this.movimentoReduzido ? 0 : 1, ...rugidoEm(this.rugiu) });
    this.enquadrar(dt);
    if (this.quadros++ % SOMBRA === 0) this.renderer.shadowMap.needsUpdate = true;
    super.quadro(agora);
  }

  enquadrar(dt) {
    const { agora: c, alvo } = this;
    const k = 1 - Math.exp(-3.2 * dt);
    c.de.lerp(new Vector3(...alvo.de), k);
    c.para.lerp(new Vector3(...alvo.para), k);
    c.fov += (alvo.fov - c.fov) * k;
    c.desvio += (alvo.desvio - c.desvio) * k;
    const vai = this.movimentoReduzido ? 0 : Math.sin(this.relogio * 0.22) * 0.22;
    const treme = this.rugiu < RUGIDO.fim ? rugidoEm(this.rugiu).rugido * 0.012 : 0;
    const { camera } = this;
    camera.fov = c.fov;
    camera.position.set(c.de.x + vai + Math.sin(this.relogio * 83) * treme, c.de.y + this.altura + Math.sin(this.relogio * 71) * treme, c.de.z);
    this.controles.target.set(c.para.x, c.para.y + this.altura, c.para.z);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w && h) camera.setViewOffset(w, h, -w * c.desvio, 0, w, h);
  }

  dispose() {
    this.fera?.dispose();
    super.dispose();
  }
}

export function desenharMarca(g, familia, [cima, baixo] = ['BEYBLADE', 'ARENA']) {
  const { w, h } = TAMANHO;
  g.fillStyle = COR.tinta;
  g.fillRect(0, 0, w, h);
  g.fillStyle = COR.p2;
  for (let x = -h; x < w; x += 120) { // speed lines, leaning like the plates of the screens
    g.beginPath();
    g.moveTo(x, h); g.lineTo(x + 60, h); g.lineTo(x + 60 + h * 0.35, 0); g.lineTo(x + h * 0.35, 0);
    g.globalAlpha = 0.22;
    g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = COR.papel; // light on dark: a white plate here fought with the title of the panel
  g.globalAlpha = 0.82;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `400 190px ${familia}`;
  g.fillText(cima, w / 2, 232, w - 300);
  g.fillText(baixo, w / 2, 418, w - 300);
  g.globalAlpha = 1;
}
