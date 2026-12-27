// Ímã suave (D-199): quem aponta MAIS OU MENOS para a outra recebe uma pequena correção de rumo, para as beys se acharem no
// analógico. Só corrige a direção que o jogador já escolheu: soltar o direcional, dar a volta ou fugir não puxa nada, e a
// esquiva, o pulo e a guarda de quem foge continuam valendo. Vale igual para os dois lados.
import { ARENA_RADIUS as R } from './constants.js';

export const IMA = {
  cone: 0.8, // rad de cada lado: fora disso o jogador quer outra coisa
  corrige: 0.55, // parte do erro de mira que some
  maximo: 0.24, // rad (uns 14 graus)
  perto: 0.25, // até aqui (× raio da arena), força cheia
  longe: 1.1, // a partir daqui, nada
  preve: 0.3, // s: mira onde ela vai estar
};

// Onde a outra vai estar daqui a `t` s. Na tigela toda bey corre em curva: prevendo em linha reta, a investida passava ao lado
// (de cada quatro a 200 mm, três erravam, D-212). Quem vai reto ou está perto do meio continua em linha reta.
export function ondeVai(o, t) {
  const r = Math.hypot(o.x, o.y);
  if (r < 0.2 * R) return { x: o.x + o.vx * t, y: o.y + o.vy * t };
  const w = (o.x * o.vy - o.y * o.vx) / (r * r);
  const sai = (o.x * o.vx + o.y * o.vy) / r;
  const novo = Math.min(0.95 * R, Math.max(0.1 * R, r + sai * Math.min(t, 0.3)));
  const a = Math.atan2(o.y, o.x) + w * t;
  return { x: Math.cos(a) * novo, y: Math.sin(a) * novo };
}

// O primeiro ponto do caminho dela que dá para alcançar com esta velocidade (a tigela come uns 15% dela); sem nenhum, o mais perto disso.
export function pontoDeEncontro(b, o, rapidez) {
  let melhor = [Infinity, o];
  for (let t = 0; t <= 0.5; t += 0.025) {
    const p = ondeVai(o, t);
    const falta = Math.hypot(p.x - b.x, p.y - b.y) - b.r - o.r - rapidez * 0.85 * t;
    if (falta <= 0) return p;
    if (falta < melhor[0]) melhor = [falta, p];
  }
  return melhor[1];
}

export function comIma(b, o, move) {
  const m = Math.hypot(move.x, move.y);
  if (m < 0.3 || b.guard || o.state !== 'active' || o.invuln > 0 || o.air > 0 || o.alto > 40) return move;
  const d = Math.hypot(o.x - b.x, o.y - b.y);
  if (d < 1 || d > IMA.longe * R) return move;
  const t = Math.min(IMA.preve, d / Math.max(400, Math.hypot(b.vx, b.vy)));
  const p = ondeVai(o, t);
  let erro = Math.atan2(p.y - b.y, p.x - b.x) - Math.atan2(move.y, move.x);
  erro = Math.atan2(Math.sin(erro), Math.cos(erro));
  const fora = Math.abs(erro) / IMA.cone;
  if (fora >= 1) return move;
  const forca = Math.min(1, (IMA.longe * R - d) / ((IMA.longe - IMA.perto) * R)) * (1 - fora * fora); // some aos poucos na beira do cone, sem tranco
  const a = Math.max(-IMA.maximo, Math.min(IMA.maximo, erro * IMA.corrige * forca));
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  return { x: move.x * cos - move.y * sin, y: move.x * sin + move.y * cos };
}
