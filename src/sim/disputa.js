// Disputa de força (D-154): num choque de frente e forte, as duas travam por 2 s, e quem toca mais vezes o ataque joga a
// outra longe. Nada na tela manda apertar: só se vê as beys presas. O estado fica em `state.disputa`.
import { DT, PHYSICS as P } from './constants.js';
import { inclinar } from './eixo.js';

export const DISPUTA = { dura: 2, impacto: 0.75, espera: 14, folgaDepois: 0.7, minimo: 3, folga: 1, empurra: 1150, extra: 650, porToque: 8, sobe: 1050, giro: 0.024, empate: 420, anda: 60, gasta: 0.004 };

export const podeDisputar = (state, impacto) => !state.treino && state.phase === 'battle' && !state.disputa && !(state.disputaEspera > 0)
  && impacto > P.strongImpact * DISPUTA.impacto && state.beys.every((b) => b.state === 'active' && b.alto <= 0 && b.invuln <= 0 && !b.guard && !b.golpe && !b.voo && !b.monta && b.exposta <= 0);

export function comecarDisputa(state, nx, ny) {
  const [a, b] = state.beys;
  state.disputa = { t: 0, toques: [0, 0], antes: [true, true], nx, ny, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  state.disputaEspera = DISPUTA.espera;
  state.events.push({ type: 'disputaComeca', x: state.disputa.x, y: state.disputa.y });
}

// Segura as duas, conta os toques e decide. Enquanto dura, nenhum outro comando vale.
export function passoDaDisputa(state, inputs) {
  state.disputaEspera = Math.max(0, (state.disputaEspera ?? 0) - DT);
  state.disputaFolga = Math.max(0, (state.disputaFolga ?? 0) - DT);
  const d = state.disputa;
  if (!d) return false;
  if (state.beys.some((b) => b.state !== 'active')) { state.disputa = null; return false; }
  d.t += DT;
  const [a, b] = state.beys;
  [a, b].forEach((x, i) => {
    const aperta = Boolean(inputs[i]?.held?.attack);
    if (aperta && !d.antes[i]) { d.toques[i]++; state.events.push({ type: 'disputaToque', slot: i }); }
    d.antes[i] = aperta;
    // Solta os botões: o que foi apertado aqui não vira investida depois.
    Object.assign(x, { attackCharge: 0, guard: false, bote: null, turbo: 0, corre: 0, vx: 0, vy: 0 });
    Object.assign(x.btn, { attack: false, defend: false, jump: false, dodge: false });
    x.spin -= DISPUTA.gasta * DT;
  });
  // Quem está na frente empurra a outra aos poucos: é a única pista de quem ganha.
  const frente = Math.max(-1, Math.min(1, (d.toques[0] - d.toques[1]) / 6));
  d.x += d.nx * frente * DISPUTA.anda * DT;
  d.y += d.ny * frente * DISPUTA.anda * DT;
  const meio = (a.r + b.r) / 2;
  Object.assign(a, { x: d.x - d.nx * meio, y: d.y - d.ny * meio });
  Object.assign(b, { x: d.x + d.nx * meio, y: d.y + d.ny * meio });
  if (d.t < DISPUTA.dura) return true;
  state.disputa = null;
  state.disputaFolga = DISPUTA.folgaDepois;
  const dif = d.toques[0] - d.toques[1];
  const venceu = Math.abs(dif) >= DISPUTA.folga && Math.max(...d.toques) >= DISPUTA.minimo ? (dif > 0 ? 0 : 1) : null;
  [a, b].forEach((x, i) => {
    const s = i ? 1 : -1;
    const perdeu = venceu !== null && venceu !== i;
    const v = venceu === null ? DISPUTA.empate : perdeu ? DISPUTA.empurra + DISPUTA.extra * Math.min(1, Math.abs(dif) / DISPUTA.porToque) : 120;
    x.vx = d.nx * s * v;
    x.vy = d.ny * s * v;
    if (!perdeu) return;
    x.vz = DISPUTA.sobe;
    x.spin -= DISPUTA.giro;
    inclinar(x, d.nx * s, d.ny * s, 0.5);
  });
  state.events.push({ type: 'disputaFim', slot: venceu, toques: [...d.toques], x: d.x, y: d.y });
  return true;
}
