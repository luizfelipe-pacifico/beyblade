// The big screen of the 3D arenas (D-132, D-251): the two bladers live, the rounds each one won, the clock and the spin, drawn on a canvas that becomes the
// texture of the `placar` mesh. `desenharPlacar` is pure drawing, so the tests can check what it writes.
import { CanvasTexture, Color, Frustum, HalfFloatType, Matrix4, MeshBasicMaterial, PerspectiveCamera, SRGBColorSpace, WebGLRenderTarget } from 'three';
import { colors as COR } from '../design/tokens.js';
import { ROUNDS_TO_WIN } from '../sim/constants.js';

export const TAMANHO = { w: 1408, h: 640 }; // 2.2 to 1, like the mesh

// Where the live picture of each blader goes, in pixels of the canvas (D-251). The canvas leaves a hole there.
export const JANELAS = [{ x: 16, y: 16, w: 500, h: 470 }, { x: TAMANHO.w - 516, y: 16, w: 500, h: 470 }];
const relogio = (s) => (s == null ? '--' : String(Math.max(0, Math.ceil(s)))); // the same seconds of the panel

// bladers: [{ nome, retrato? (image) }], in the order of the places; wins: `state.wins` of the simulation; total: rounds to win;
// restante: seconds left; giro: 0 to 1 of each bey; rodada; aoVivo: the 3D bladers are on the screen.
export function desenharPlacar(g, { bladers, wins = [0, 0], total = ROUNDS_TO_WIN, fontes = {}, restante = null, giro = [1, 1], rodada = 1, aoVivo = false }) {
  const { w, h } = TAMANHO;
  const { titulo = 'sans-serif', texto = 'sans-serif' } = fontes;
  g.fillStyle = COR.tinta;
  g.fillRect(0, 0, w, h);
  bladers.forEach(({ nome, retrato: imagem }, i) => {
    const retrato = typeof imagem === 'string' ? null : imagem; // still loading
    const cor = i ? COR.p2 : COR.p1;
    const j = JANELAS[i];
    const meio = j.x + j.w / 2;
    if (aoVivo) g.clearRect(j.x, j.y, j.w, j.h);
    else {
      g.fillStyle = COR.tinta2;
      g.fillRect(j.x, j.y, j.w, j.h);
      if (retrato) {
        const k = Math.max(j.w / retrato.width, j.h / retrato.height);
        g.save();
        g.beginPath();
        g.rect(j.x, j.y, j.w, j.h);
        g.clip();
        g.drawImage(retrato, meio - (retrato.width * k) / 2, j.y, retrato.width * k, retrato.height * k);
        g.restore();
      }
    }
    g.fillStyle = cor;
    g.fillRect(j.x, j.y + j.h, j.w, 84);
    g.fillStyle = COR.tinta;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `400 60px ${titulo}`;
    g.fillText(nome.toUpperCase(), meio, j.y + j.h + 45, j.w - 40);
    // The spin that is left, emptying to the outer side like the bars of the panel.
    const v = Math.max(0, Math.min(1, giro[i]));
    g.fillStyle = COR.tinta3;
    g.fillRect(j.x, j.y + j.h + 94, j.w, 34);
    g.fillStyle = COR.papel;
    g.fillRect(i ? j.x + j.w * (1 - v) : j.x, j.y + j.h + 94, j.w * v, 34);
    // The points on the side of who has them, and one mark for each round to win.
    const cx = w / 2 + (i ? 98 : -98);
    g.fillStyle = COR.papel;
    g.font = `400 138px ${titulo}`;
    g.fillText(String(wins[i]), cx, 400, 120);
    for (let k = 0; k < total; k++) {
      const x = cx + (k - (total - 1) / 2) * Math.min(56, 150 / total);
      g.beginPath();
      g.arc(x, 540, 20, 0, Math.PI * 2);
      g.lineWidth = 6;
      g.strokeStyle = cor;
      g.stroke();
      if (k < wins[i]) { g.fillStyle = cor; g.beginPath(); g.arc(x, 540, 12, 0, Math.PI * 2); g.fill(); }
    }
  });
  g.fillStyle = COR.texto2;
  g.font = `800 38px ${texto}`;
  g.fillText(`RODADA ${rodada}`, w / 2, 52);
  g.fillStyle = COR.chamada;
  g.fillRect(w / 2 - 164, 88, 328, 170);
  g.fillStyle = COR.tinta;
  g.font = `400 130px ${titulo}`;
  g.fillText(relogio(restante), w / 2, 180, 300);
  g.fillStyle = COR.texto2;
  g.font = `800 34px ${texto}`;
  g.fillText('VS', w / 2, 400);
}

const LADO = 384; // px of each live picture
const CAMADA = 5; // only the bladers and the lights are on it
const TROCA = 1 / 12; // s between two pictures; one blader at a time

export class Placar3D {
  constructor(mesh) {
    this.canvas = Object.assign(document.createElement('canvas'), { width: TAMANHO.w, height: TAMANHO.h });
    this.textura = new CanvasTexture(this.canvas);
    Object.assign(this.textura, { flipY: false, colorSpace: SRGBColorSpace, anisotropy: 8 });
    mesh.material.map?.dispose();
    mesh.material.dispose();
    this.mesh = mesh;
    this.aoVivo = JANELAS.map(() => new WebGLRenderTarget(LADO, LADO, { type: HalfFloatType }));
    mesh.material = new MeshBasicMaterial({ name: 'tela_placar', map: this.textura, fog: false, toneMapped: false });
    mesh.material.onBeforeCompile = (s) => {
      this.aoVivo.forEach((t, i) => { s.uniforms[`vivo${i}`] = { value: t.texture }; });
      const janela = ({ x, y, w, h }, i) => `{vec2 j=(vMapUv*vec2(${TAMANHO.w}.,${TAMANHO.h}.)-vec2(${x}.,${y}.))/vec2(${w}.,${h}.);if(j.x>0.&&j.x<1.&&j.y>0.&&j.y<1.)atras=texture2D(vivo${i},vec2(j.x,1.-j.y)).rgb;}`;
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D vivo0,vivo1;\nvoid main() {')
        .replace('#include <map_fragment>', `vec4 texto=texture2D(map,vMapUv);vec3 atras=vec3(0.);${JANELAS.map(janela).join('')}
          diffuseColor.rgb=mix(atras,texto.rgb,texto.a);`);
    };
    mesh.castShadow = false;
    this.lente = new PerspectiveCamera(24, JANELAS[0].w / JANELAS[0].h, 0.05, 12);
    this.lente.layers.set(CAMADA);
    this.vez = 0;
    this.falta = 0;
    this.pedido = 0;
    this.estado = { bladers: [{ nome: 'P1' }, { nome: 'P2' }] };
  }

  // Films the face of one blader at a time, for the big screen (D-251). Skipped with the screen out of the picture.
  filmar(renderer, cena, camera, bladers, dt) {
    if (bladers.length !== 2) return;
    if (!this.estado.aoVivo) { this.mostrar({ aoVivo: true }); for (const b of bladers) b.modelo.traverse((o) => o.layers.enable(CAMADA)); cena.traverse((o) => { if (o.isLight) o.layers.enable(CAMADA); }); this.falta = 0; this.inicio = 2; }
    if ((this.falta -= dt) > 0 && !this.inicio) return;
    this.falta = TROCA;
    if (!this.inicio && !VE.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsObject(this.mesh)) return;
    if (this.inicio) this.inicio--;
    const i = (this.vez = 1 - this.vez);
    const b = bladers[i];
    const cabeca = b.meioDaCabeca;
    if (!cabeca) return;
    const alvo = cabeca.osso.localToWorld(cabeca.local.clone());
    const giro = b.modelo.rotation.y + (i ? -0.42 : 0.42);
    this.lente.position.set(alvo.x + Math.sin(giro) * 1.45, alvo.y + 0.02, alvo.z + Math.cos(giro) * 1.45);
    this.lente.lookAt(alvo.x, alvo.y - 0.05, alvo.z);
    this.lente.updateMatrixWorld();
    const antes = { visivel: b.modelo.visible, cabeca: b.cabeca.value.clone(), fundo: cena.background, nevoa: cena.fog, sombra: renderer.shadowMap.autoUpdate, alvo: renderer.getRenderTarget(), cor: renderer.getClearColor(new Color()), alfa: renderer.getClearAlpha() };
    const outro = bladers[1 - i].modelo;
    const outroVisivel = outro.visible;
    b.modelo.visible = true;
    outro.visible = false;
    const c = alvo.clone().applyMatrix4(this.lente.matrixWorldInverse);
    b.cabeca.value.set(c.x, c.y, c.z, cabeca.raio); // the shadow of the hair on the face is measured from the lens
    cena.background = null;
    cena.fog = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(i ? '#12306b' : '#6b1a16', 1);
    renderer.setRenderTarget(this.aoVivo[i]);
    renderer.clear();
    renderer.render(cena, this.lente);
    renderer.setRenderTarget(antes.alvo);
    renderer.setClearColor(antes.cor, antes.alfa);
    renderer.shadowMap.autoUpdate = antes.sombra;
    Object.assign(cena, { background: antes.fundo, fog: antes.nevoa });
    b.cabeca.value.copy(antes.cabeca);
    b.modelo.visible = antes.visivel;
    outro.visible = outroVisivel;
  }

  // Accepts part of the state: only { wins } when a round ends.
  async mostrar(novo) {
    const pedido = ++this.pedido;
    this.estado = { ...this.estado, ...novo };
    this.desenhar();
    const raiz = getComputedStyle(document.documentElement);
    const familia = (v) => raiz.getPropertyValue(v).trim() || 'sans-serif';
    const fontes = { titulo: familia('--font-display'), texto: familia('--font-ui') };
    await Promise.all([document.fonts.load(`400 72px ${fontes.titulo}`), document.fonts.load(`800 64px ${fontes.texto}`)]).catch(() => {});
    const abrir = async (url) => { const img = Object.assign(new Image(), { src: url }); return img.decode().then(() => img, () => null); };
    const bladers = await Promise.all(this.estado.bladers.map(async (b) => (typeof b.retrato === 'string' ? { ...b, retrato: (b.card && await abrir(b.card)) || await abrir(b.retrato) } : b)));
    if (pedido !== this.pedido) return; // a newer score is already on its way
    this.estado = { ...this.estado, bladers, fontes };
    this.desenhar();
  }

  // The clock and the spin, once a second: with the fonts and the pictures already here.
  andar(novo) {
    if (Object.entries(novo).every(([k, v]) => String(this.estado[k]) === String(v))) return;
    Object.assign(this.estado, novo);
    this.desenhar();
  }

  desenhar() {
    desenharPlacar(this.canvas.getContext('2d'), this.estado);
    this.textura.needsUpdate = true;
  }

  dispose() {
    for (const t of this.aoVivo) t.dispose();
  }
}
const VE = new Frustum();
const M = new Matrix4();
