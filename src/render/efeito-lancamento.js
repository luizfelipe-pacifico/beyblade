// Efeitos do lançamento 3D (D-080): clarão no lançador, anéis de luz em volta da bey, faíscas, raios na
// cor do jogador e o arranhão no chão. Tempos medidos nos lançamentos básicos da 1ª temporada de Burst
// (docs/personagens-3d/ANIMACAO.md). Tudo é função do tempo desde a saída da bey, sem estado: parar ou voltar o clipe
// mostra sempre o mesmo quadro.
import {
  AdditiveBlending, Color, DataTexture, DoubleSide, Group, InstancedMesh, LinearFilter, Mesh, MeshBasicMaterial,
  Object3D, OctahedronGeometry, PointLight, Sprite, SpriteMaterial, TorusGeometry, Vector3,
} from 'three';

export const EFEITO = { clarao: 0.2, aneis: 0.38, faiscas: 0.9, raios: 0.45, chao: 0.55 };
const FAISCAS = 80;
const RAIOS = 3;
const TRECHOS = 9; // de cada raio
const NO_CHAO = 34;
const GRAVIDADE = 1.6; // m/s²: bem menos que a real, para a faísca pairar como no desenho

// Sorteio fixo por índice: as mesmas faíscas em todo lançamento.
const acaso = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Faísca `i` do lançador: posição relativa à saída, direção e força (0–1) no tempo `t`. null = apagada.
export function faisca(i, t) {
  const vida = 0.3 + 0.6 * acaso(i, 0);
  if (t < 0 || t >= vida) return null;
  const a = acaso(i, 1) * Math.PI * 2;
  const v = 0.7 + 2.3 * acaso(i, 2) ** 2;
  const [vx, vy, vz] = [Math.cos(a) * v, -0.5 + 2.2 * acaso(i, 3), Math.sin(a) * v];
  const freio = (1 - Math.exp(-3 * t)) / 3; // o ar segura a faísca
  const cai = Math.exp(-3 * t);
  return {
    pos: [vx * freio, vy * freio - (GRAVIDADE * t * t) / 2, vz * freio],
    dir: [vx * cai, vy * cai - GRAVIDADE * t, vz * cai],
    forca: 1 - t / vida,
  };
}

// Mancha redonda com quatro pontas, para o clarão.
function estrela() {
  const n = 64;
  const px = new Uint8Array(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) {
    const [x, y] = [((i % n) - 31.5) / 31.5, (Math.floor(i / n) - 31.5) / 31.5];
    const d = Math.hypot(x, y);
    const pontas = Math.max(0, 1 - d) * (Math.exp(-Math.abs(x) * 22) + Math.exp(-Math.abs(y) * 22));
    px[i * 4 + 3] = 255 * Math.min(1, Math.max(0, 1 - d * 1.5) ** 1.6 + pontas * 0.8);
  }
  const mapa = new DataTexture(px, n, n);
  mapa.magFilter = LinearFilter;
  mapa.needsUpdate = true;
  return mapa;
}

const luminoso = (cor, extra = {}) => ({ color: cor, transparent: true, depthWrite: false, toneMapped: false, ...extra });
const some = (t, dura) => Math.max(0, 1 - t / dura);

export class EfeitoLancamento {
  constructor(scene, luz) {
    this.luz = luz; // Color do jogador, por referência: muda junto com o filete
    this.grupo = new Group();
    this.grupo.visible = false;
    this.mapa = estrela();
    this.halo = new Sprite(new SpriteMaterial(luminoso('#ffb81f', { map: this.mapa })));
    this.miolo = new Sprite(new SpriteMaterial(luminoso('#fffbe0', { map: this.mapa, blending: AdditiveBlending })));
    // Arcos abertos, cada um num plano: lidos em giro, viram o redemoinho dourado do desenho.
    this.aneis = Array.from({ length: 6 }, (_, i) => {
      const branco = i > 3; // os dois de fora são o ar cortado
      const anel = new Mesh(
        new TorusGeometry(1, branco ? 0.012 : 0.02, 4, 40, Math.PI * (0.9 + 0.7 * acaso(i, 5))),
        new MeshBasicMaterial(luminoso(branco ? '#ffffff' : i % 2 ? '#ffd23f' : '#ff9f1a', { side: DoubleSide })),
      );
      anel.rotation.set(-Math.PI / 2 + (acaso(i, 6) - 0.5) * 0.7, (acaso(i, 7) - 0.5) * 0.7, 0);
      return anel;
    });
    this.riscos = new InstancedMesh(new OctahedronGeometry(1, 0), new MeshBasicMaterial(luminoso('#ffffff')), FAISCAS + RAIOS * TRECHOS + NO_CHAO);
    this.riscos.frustumCulled = false;
    // A luz fica sempre na cena, apagada: ligar uma luz nova recompila todos os materiais e trava o quadro.
    this.lampada = new PointLight('#ffc04a', 0, 3, 1.6);
    this.grupo.add(this.halo, this.miolo, ...this.aneis, this.riscos);
    scene.add(this.grupo, this.lampada);
    this.molde = new Object3D();
    this.cor = new Color();
  }

  apagar() {
    this.grupo.visible = false;
    this.lampada.intensity = 0;
  }

  // Risco de luz de `a` com o comprimento e a direção dados.
  risco(n, pos, dir, comprimento, grossura, cor) {
    const m = this.molde;
    m.position.copy(pos);
    m.scale.set(grossura, grossura, comprimento);
    if (comprimento) m.lookAt(pos.x + dir.x, pos.y + dir.y, pos.z + dir.z);
    m.updateMatrix();
    this.riscos.setMatrixAt(n, m.matrix);
    this.riscos.setColorAt(n, cor);
  }

  // t: segundos desde a saída; tChao: quando a bey toca o chão; saida e bey: pontos no mundo.
  mostrar(t, tChao, saida, bey) {
    if (t > tChao + EFEITO.chao && t > EFEITO.faiscas) return this.apagar();
    this.grupo.visible = true;
    const clarao = some(t, EFEITO.clarao);
    for (const [s, tam] of [[this.halo, 1.15], [this.miolo, 0.6]]) {
      s.visible = clarao > 0;
      s.position.copy(saida);
      s.scale.setScalar(tam * (0.55 + 0.45 * Math.sqrt(clarao)));
      s.material.opacity = clarao;
      s.material.rotation = 0.4;
    }
    this.lampada.position.copy(saida);
    this.lampada.position.z += 0.12;
    this.lampada.intensity = 5 * some(t, 0.32) ** 2;
    const k = some(t, EFEITO.aneis);
    this.aneis.forEach((anel, i) => {
      anel.visible = k > 0;
      anel.position.copy(saida);
      anel.rotation.z = -(t * (26 + 5 * i) + i * 2.1);
      anel.scale.setScalar((i > 3 ? 0.3 : 0.12 + 0.03 * i) + (0.2 + 0.05 * i) * (1 - k * k));
      anel.material.opacity = 0.95 * Math.min(1, k * 1.6);
    });
    const [p, d] = [new Vector3(), new Vector3()];
    const nada = () => p.set(0, -9, 0);
    let n = 0;
    for (let i = 0; i < FAISCAS; i++, n++) {
      const f = faisca(i, t);
      if (!f) {
        this.risco(n, nada(), d, 0, 0, this.cor);
        continue;
      }
      p.set(...f.pos).add(saida);
      p.y = Math.max(0.004, p.y);
      this.risco(n, p, d.set(...f.dir), 0.012 + 0.018 * d.length(), 0.0035 * (0.4 + 0.6 * f.forca), this.cor.set(acaso(i, 4) > 0.4 ? '#ff8a14' : '#ffd23f'));
    }
    // Raios: quebrados, trocam de forma 14 vezes por segundo.
    const passo = Math.floor(t * 14);
    const b = new Vector3();
    for (let r = 0; r < RAIOS; r++) {
      const giro = acaso(r, 8 + passo) * Math.PI * 2;
      const vivo = t < EFEITO.raios && acaso(r, 40 + passo) > 0.2;
      const a = saida.clone();
      for (let j = 0; j < TRECHOS; j++, n++) {
        if (!vivo) {
          this.risco(n, nada(), d, 0, 0, this.cor);
          continue;
        }
        const raio = 0.075 * (j + 1);
        const torto = (e) => (acaso(r * 20 + j, e + passo) - 0.5) * 0.12;
        b.set(Math.cos(giro) * raio + torto(9), Math.sin(giro * 1.7) * raio * 0.6 + torto(10), Math.sin(giro) * raio * 0.7 + torto(11)).add(saida);
        d.copy(b).sub(a);
        this.risco(n, p.copy(a).add(b).multiplyScalar(0.5), d, d.length() * 0.55, 0.005 * (1 - (0.6 * j) / TRECHOS), this.cor.copy(this.luz).lerp(new Color('#ffffff'), 0.25));
        a.copy(b);
      }
    }
    // A ponta raspa o chão: faíscas rasteiras a partir do toque.
    const tc = t - tChao;
    for (let i = 0; i < NO_CHAO; i++, n++) {
      const nasce = acaso(i, 12) * 0.22;
      const vida = 0.14 + 0.18 * acaso(i, 13);
      const x = tc - nasce;
      if (x < 0 || x > vida) {
        this.risco(n, nada(), d, 0, 0, this.cor);
        continue;
      }
      const g = acaso(i, 14) * Math.PI * 2;
      d.set(Math.cos(g), 0.35 + 0.5 * acaso(i, 15) - x * 3, Math.sin(g));
      p.set(Math.cos(g), 0, Math.sin(g)).multiplyScalar(0.03 + x * (0.7 + acaso(i, 16)));
      p.add(bey);
      p.y = Math.max(0.004, x * (0.5 - x * 2) + 0.01);
      this.risco(n, p, d, 0.018, 0.0028 * (1 - x / vida) + 0.0008, this.cor.set('#ff9f1a'));
    }
    this.riscos.instanceMatrix.needsUpdate = true;
    this.riscos.instanceColor.needsUpdate = true;
  }

  destruir() {
    this.mapa.dispose();
    this.riscos.dispose();
    this.riscos.geometry.dispose();
    for (const a of this.aneis) a.geometry.dispose();
  }
}
