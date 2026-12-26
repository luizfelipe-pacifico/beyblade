// The scoreboard of the 3D arenas (D-132): the two bladers and the rounds each one won, drawn on a canvas that becomes the
// texture of the `placar` mesh. `desenharPlacar` is pure drawing, so the tests can check what it writes.
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three';
import { colors as COR } from '../design/tokens.js';
import { ROUNDS_TO_WIN } from '../sim/constants.js';

export const TAMANHO = { w: 1408, h: 640 }; // 2.2 to 1, like the mesh

// bladers: [{ nome, retrato? (image) }], in the order of the places; wins: `state.wins` of the simulation; total: rounds to win.
export function desenharPlacar(g, { bladers, wins = [0, 0], total = ROUNDS_TO_WIN, fontes = {} }) {
  const { w, h } = TAMANHO;
  const { titulo = 'sans-serif', texto = 'sans-serif' } = fontes;
  g.fillStyle = COR.tinta;
  g.fillRect(0, 0, w, h);
  bladers.forEach(({ nome, retrato: imagem }, i) => {
    const retrato = typeof imagem === 'string' ? null : imagem; // still loading
    const cor = i ? COR.p2 : COR.p1;
    const x = i ? w / 2 : 0;
    const meio = x + w / 4;
    g.fillStyle = COR.tinta2;
    g.fillRect(x + 16, 16, w / 2 - 24, h - 32);
    if (retrato) { // on the outer side, cut by the card
      const lado = 330;
      g.save();
      g.beginPath();
      g.rect(x + 16, 130, w / 2 - 24, 366);
      g.clip();
      const alto = (lado * retrato.height) / retrato.width;
      g.drawImage(retrato, i ? w - 24 - lado : 24, 140, lado, alto);
      g.restore();
    }
    g.fillStyle = cor;
    g.fillRect(x + 16, 16, w / 2 - 24, 114);
    g.fillStyle = COR.tinta;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `400 72px ${titulo}`;
    g.fillText(nome.toUpperCase(), meio, 76, w / 2 - 70);
    g.fillStyle = COR.papel;
    g.font = `400 300px ${titulo}`;
    g.fillText(String(wins[i]), retrato ? meio + (i ? -165 : 165) : meio, 318);
    // One mark for each round to win: full when won, so the colour is not the only sign.
    for (let k = 0; k < total; k++) {
      const cx = meio + (k - (total - 1) / 2) * 110;
      g.beginPath();
      g.arc(cx, 556, 34, 0, Math.PI * 2);
      g.lineWidth = 8;
      g.strokeStyle = cor;
      g.stroke();
      if (k < wins[i]) { g.fillStyle = cor; g.beginPath(); g.arc(cx, 556, 22, 0, Math.PI * 2); g.fill(); }
    }
  });
  g.fillStyle = COR.chamada;
  g.beginPath();
  g.arc(w / 2, 318, 62, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = COR.tinta;
  g.font = `800 64px ${texto}`;
  g.fillText('VS', w / 2, 322);
}

export class Placar3D {
  constructor(mesh) {
    this.canvas = Object.assign(document.createElement('canvas'), { width: TAMANHO.w, height: TAMANHO.h });
    this.textura = new CanvasTexture(this.canvas);
    Object.assign(this.textura, { flipY: false, colorSpace: SRGBColorSpace, anisotropy: 8 });
    mesh.material.map?.dispose();
    mesh.material.dispose();
    mesh.material = new MeshBasicMaterial({ name: 'tela_placar', map: this.textura, fog: false, toneMapped: false });
    mesh.castShadow = false;
    this.pedido = 0;
    this.estado = { bladers: [{ nome: 'P1' }, { nome: 'P2' }] };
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
    const bladers = await Promise.all(this.estado.bladers.map(async (b) => {
      if (typeof b.retrato !== 'string') return b;
      const img = Object.assign(new Image(), { src: b.retrato });
      return { ...b, retrato: await img.decode().then(() => img, () => null) };
    }));
    if (pedido !== this.pedido) return; // a newer score is already on its way
    this.estado = { ...this.estado, bladers, fontes };
    this.desenhar();
  }

  desenhar() {
    desenharPlacar(this.canvas.getContext('2d'), this.estado);
    this.textura.needsUpdate = true;
  }
}
