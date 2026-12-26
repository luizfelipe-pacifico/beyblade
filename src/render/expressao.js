// Move os ossos do rosto (scripts/blender/expressao.py) por cima de qualquer animação.
import { Quaternion, Vector3 } from 'three';
import { rostoEm } from '../content/expressoes.js';

const RAD = Math.PI / 180;
const [X, Z] = [new Vector3(1, 0, 0), new Vector3(0, 0, 1)];

// Repouso de um osso em relação ao modelo: as ordens vêm nos eixos do modelo e são levadas para os do osso.
export function repousoDoOsso(osso, modelo) {
  const doModelo = modelo.getWorldQuaternion(new Quaternion()).invert();
  const giro = doModelo.clone().multiply(osso.getWorldQuaternion(new Quaternion()));
  const pai = doModelo.clone().multiply(osso.parent.getWorldQuaternion(new Quaternion()));
  return { osso, giro, volta: giro.clone().invert(), paiVolta: pai.invert(), lugar: osso.position.clone(), local: osso.quaternion.clone() };
}

export class Expressao {
  // `modelo` precisa estar na pose de repouso.
  constructor(modelo) {
    this.ossos = {};
    modelo.traverse((o) => {
      if (o.isBone && o.name.startsWith('face_')) this.ossos[o.name.slice(5)] = repousoDoOsso(o, modelo);
    });
    const canto = this.ossos.canto_l?.osso.userData.ponta;
    this.W = canto ? Math.hypot(...canto) * 10 : 0; // o osso do canto tem 0,1 de meia largura do rosto
    this.tempo = 0;
  }

  por(nome, move, eixo, graus) {
    const r = this.ossos[nome];
    if (!r) return;
    r.osso.position.copy(r.lugar).add(move.applyQuaternion(r.paiVolta));
    const giro = new Quaternion().setFromAxisAngle(eixo, graus * RAD);
    r.osso.quaternion.copy(r.local).multiply(r.volta.clone().multiply(giro).multiply(r.giro));
  }

  // Vai para a expressão pedida sem pulo; `parada` põe a pose final de uma vez.
  aplicar(nome, segundos, parada = false) {
    if (!this.W) return;
    this.tempo += segundos;
    const alvo = rostoEm(nome, this.tempo, parada);
    const k = parada || !this.agora ? 1 : 1 - Math.exp(-segundos * 16);
    this.agora = alvo.map((v, i) => (this.agora?.[i] ?? v) * (1 - k) + v * k);
    const [abre, fora, sobe, sobr, bravo, palpebra, torto, olhar] = this.agora;
    const { W } = this;
    this.por('mandibula', new Vector3(0, -abre * 0.004 * W, 0), X, abre);
    for (const [l, s] of [['l', 1], ['r', -1]]) {
      this.por(`canto_${l}`, new Vector3(s * fora * W, (sobe + (s > 0 ? torto : -torto * 0.2)) * W, 0), Z, 0);
      this.por(`olhar_${l}`, new Vector3(olhar * 0.05 * W, 0, 0), Z, 0);
      this.por(`sobrancelha_${l}`, new Vector3(0, sobr * W, 0), Z, s * bravo);
      const desce = Math.hypot(...(this.ossos[`palpebra_${l}`]?.osso.userData.ponta ?? [0]));
      this.por(`palpebra_${l}`, new Vector3(0, -desce * palpebra, 0), Z, 0);
    }
  }
}
