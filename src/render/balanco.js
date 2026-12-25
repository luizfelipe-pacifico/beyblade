// Molas do que balança sozinho: cabelo, rabo, trança, cachecol e as abas da jaqueta aberta. Os ossos vêm de
// scripts/blender/soltos.py com o tipo (`solto`) e a ponta. Cada tipo responde do seu jeito; a camisa fechada não
// entra aqui: a barra dela já vem animada do Blender (pano.py).
import { Quaternion, Vector3 } from 'three';
import { repousoDoOsso } from './expressao.js';

// `volta`: força da mola (1/s²). `freio`: quanto o ar segura (1/s). `peso`: quanto pende quando o corpo inclina.
// `vento`: quanto o vento empurra. `limite`: graus que pode sair do repouso; `dentro`: para dentro do corpo.
// `leve`: quanto o vento ergue. `onda`: força do tremular e `ritmo`, a velocidade dele (rad/s).
export const BALANCO = {
  cabelo: { volta: 170, freio: 10, peso: 0.8, vento: 0.8, limite: 20, dentro: 5, leve: 0.1, onda: 0.35, ritmo: 7 },
  rabo: { volta: 45, freio: 5, peso: 5, vento: 1.4, limite: 60, dentro: 10, leve: 0.35, onda: 0.6, ritmo: 5.5 },
  tranca: { volta: 50, freio: 5.5, peso: 7, vento: 0.9, limite: 45, dentro: 8, leve: 0.15, onda: 0.35, ritmo: 4 }, // pesada: pendula
  cachecol: { volta: 16, freio: 4, peso: 5, vento: 2, limite: 105, dentro: 8, leve: 0.6, onda: 1.1, ritmo: 8.5 }, // pano leve: levanta e tremula
  aba: { volta: 75, freio: 7, peso: 6, vento: 1.5, limite: 32, dentro: 3, leve: 0, onda: 0.3, ritmo: 6 },
};
const CIMA = new Vector3(0, 1, 0);
const PASSO = 1 / 90;
const BAIXO = new Vector3(0, -1, 0);

// Rajadas: o vento nunca é constante. `forca` em m/s².
export function ventoEm(t, forca = 0, direcao = [1, 0, -0.5]) {
  const rajada = 0.55 + 0.3 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.7 + 1);
  return new Vector3(...direcao).normalize().multiplyScalar(forca * rajada);
}

// Força do vento num elo: empurra, ergue o que é leve e faz tremular. A onda desce da raiz (`elo` 0) para a ponta,
// e `fase` põe cada tufo e cada ponta do cachecol no próprio tempo.
export function forcaDoVento(cfg, vento, t, elo = 0, fase = 0) {
  const v = vento.length();
  if (v < 1e-6) return new Vector3();
  const lado = vento.clone().cross(CIMA).normalize();
  const onda = Math.sin(t * cfg.ritmo - elo * 1.3 + fase) * cfg.onda * v * (0.5 + 0.3 * elo);
  return vento.clone().multiplyScalar(cfg.vento).addScaledVector(CIMA, cfg.leve * cfg.vento * v)
    .addScaledVector(lado, onda * 0.6).addScaledVector(CIMA, onda * 0.8);
}

// Prende `direcao` a no máximo `graus` de `repouso`.
export function limitar(direcao, repouso, graus) {
  const max = (graus * Math.PI) / 180;
  const ang = direcao.angleTo(repouso);
  if (ang <= max) return direcao;
  const eixo = repouso.clone().cross(direcao);
  if (eixo.lengthSq() < 1e-12) return direcao.copy(repouso);
  return direcao.copy(repouso).applyAxisAngle(eixo.normalize(), max);
}

export class Balanco {
  // `modelo` precisa estar na pose de repouso.
  constructor(modelo) {
    this.modelo = modelo;
    this.itens = [];
    this.sobra = 0;
    this.tempo = 0;
    modelo.traverse((o) => { // pais antes dos filhos
      const cfg = o.isBone && BALANCO[o.userData.solto];
      if (!cfg || !o.userData.ponta) return;
      const r = repousoDoOsso(o, modelo);
      const ponta = new Vector3(...o.userData.ponta);
      const fora = new Vector3(ponta.x, 0, ponta.z);
      if (o.userData.solto === 'aba') fora.set(0, 0, 1); // a aba é presa na frente do peito
      const n = this.itens.length;
      this.itens.push({
        ...r, cfg, elo: Number(/_(\d+)$/.exec(o.name)?.[1] ?? 0), fase: /_r(_\d+)?$/.test(o.name) ? 2.1 : (o.userData.solto === 'cabelo' ? n * 1.7 : 0), longo: ponta.length(), eixo: ponta.clone().normalize().applyQuaternion(r.volta),
        fora: fora.lengthSq() > 1e-8 ? fora.normalize().applyQuaternion(r.volta) : null, ponta: null, vel: new Vector3(),
      });
    });
  }

  // Depois de um salto (clipe trocado para foto, personagem que mudou de lugar) as pontas voltam ao repouso.
  parar() {
    for (const i of this.itens) i.ponta = null;
  }

  // Chamar depois do mixer: a pose do corpo já é a deste quadro.
  mover(segundos, sopro = 0) {
    this.sobra = Math.min(this.sobra + segundos, 0.1);
    const passos = Math.floor(this.sobra / PASSO + 1e-6);
    this.sobra -= passos * PASSO;
    this.tempo += segundos;
    const vento = ventoEm(this.tempo, sopro);
    for (const i of this.itens) i.osso.quaternion.copy(i.local);
    this.modelo.updateMatrixWorld(true);
    const [q, cabeca] = [new Quaternion(), new Vector3()];
    for (const i of this.itens) {
      i.osso.updateWorldMatrix(false, false);
      i.osso.getWorldQuaternion(q);
      i.osso.getWorldPosition(cabeca);
      const repouso = i.eixo.clone().applyQuaternion(q);
      const alvo = cabeca.clone().addScaledVector(repouso, i.longo);
      if (!i.ponta || i.ponta.distanceTo(alvo) > 0.6) {
        i.ponta = alvo.clone();
        i.vel.set(0, 0, 0);
      }
      const { volta, freio, peso } = i.cfg;
      // O repouso já pende: só pesa o que o corpo inclinou.
      const pende = BAIXO.clone().sub(BAIXO.clone().applyQuaternion(q.clone().multiply(i.volta))).multiplyScalar(peso);
      const forca = pende.add(forcaDoVento(i.cfg, vento, this.tempo, i.elo, i.fase));
      for (let p = 0; p < passos; p++) {
        i.vel.addScaledVector(alvo.clone().sub(i.ponta), volta * PASSO).addScaledVector(forca, PASSO).multiplyScalar(Math.exp(-freio * PASSO));
        i.ponta.addScaledVector(i.vel, PASSO);
      }
      const direcao = i.ponta.clone().sub(cabeca).normalize();
      limitar(direcao, repouso, i.cfg.limite);
      if (i.fora) { // para dentro do corpo quase não vai
        const fora = i.fora.clone().applyQuaternion(q);
        const entra = -direcao.clone().sub(repouso).dot(fora) - Math.sin((i.cfg.dentro * Math.PI) / 180);
        if (entra > 0) direcao.addScaledVector(fora, entra).normalize();
      }
      i.ponta.copy(cabeca).addScaledVector(direcao, i.longo);
      const gira = new Quaternion().setFromUnitVectors(i.eixo, direcao.applyQuaternion(q.clone().invert()));
      i.osso.quaternion.copy(i.local).multiply(gira);
      i.osso.updateMatrixWorld(true);
    }
  }
}
