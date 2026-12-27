// Inclinação e contato (D-151, D-155, docs/jogo/POSTURA.md): correr inclina para a frente e abre as costas, cair em cima
// pode virar montaria, a borracha agarra, e quem é do centro fica firme nele. Determinístico, sem DOM.
import { ARENA_RADIUS as R, DT, PHYSICS as P } from './constants.js';
import { desequilibrar } from './desequilibrio.js';
import { inclinar, noChao } from './eixo.js';

export const POSTURA = {
  corre: { enche: 3.2, esvazia: 4.5, vel: 0.45, empurra: 0.12 }, // por segundo; fração de maxSpeed com ela toda inclinada; da tração
  costas: { alinha: 0.55, minimo: 0.3, empurra: 0.7, sobe: 950, giro: 0.012, quica: 0.006, volta: 0.5, espera: 1 },
  borracha: { inclina: 0.45, empurra: 0.3, passa: 0.05 }, // inclinada, a ponta de borracha encosta na outra
  monta: { alcance: 1.75, dura: 1.6, altura: 30, raspa: 0.034, solta: 0.5, mesmoGiro: 0.45, volta: 0.35, larga: 260, derruba: 620, sobe: 900, aberta: 0.6, espera: 5 },
  centro: { raio: 0.2, vel: 520, firme: 0.62, repele: 1.3, poupa: 1.7 },
};

const outra = (state, b) => state.beys[1 - b.slot];
export const deBorracha = (b) => b.ponta === 'grip';

// 0 a 1: quanto a bey está inclinada para a frente. É o corpo dela na tela, e o que o outro lê para bater por trás.
export function inclinarParaCorrer(b, move) {
  const G = POSTURA.corre;
  const v = Math.hypot(b.vx, b.vy);
  const guia = v > 1 ? Math.max(0, (b.vx * move.x + b.vy * move.y) / v) : 0;
  const quer = !noChao(b) || b.guard ? 0 : Math.min(1, v / (P.maxSpeed * G.vel)) * Math.min(1, Math.max(guia, b.turbo, b.bote ? 0.7 : 0));
  b.corre = quer > b.corre ? Math.min(quer, b.corre + G.enche * DT) : Math.max(quer, b.corre - G.esvazia * DT);
}

// Quanto a pancada pegou nas costas de quem corria inclinado. `lado`: 1 bem por trás, -1 de frente.
export function pelasCostas(alvo, lado, forca) {
  const G = POSTURA.costas;
  if (lado < G.alinha || alvo.corre < G.minimo || alvo.tropecou > 0 || alvo.guard || alvo.invuln > 0) return 0;
  return alvo.corre * Math.min(1, (lado - G.alinha) / (0.95 - G.alinha)) * Math.min(1, forca);
}

export function tropecar(state, quem, alvo, k, nx, ny) {
  const G = POSTURA.costas;
  desequilibrar(state, alvo, 0.3 + 0.6 * k, 'costas');
  Object.assign(alvo, { tropecou: G.espera, tropeco: k, corre: 0, vz: Math.max(alvo.vz, G.sobe * Math.sqrt(k)) });
  inclinar(alvo, nx, ny, 0.45 * k);
  state.events.push({ type: 'costas', slot: quem.slot, alvo: alvo.slot, forca: k, x: alvo.x, y: alvo.y });
  return G.giro * k;
}

// Quicou no chão depois do tropeço: cada batida custa giro, e a seguinte é mais fraca.
export function quicar(b) {
  if (!b.tropeco) return;
  b.spin -= POSTURA.costas.quica * b.tropeco; // além da queda, que já pesa a altura
  b.tropeco = b.tropeco > 0.15 ? b.tropeco * 0.5 : 0;
}

// A borracha pegou na outra: anel de borracha sempre, ponta de borracha só com a bey inclinada.
export const pegaBorracha = (b) => (b.anel.borracha ? 1 : deBorracha(b) && b.corre > POSTURA.borracha.inclina ? b.corre : 0);

// Bey de defesa e de resistência donas do centro: devagar no fundo da tigela.
export const donaDoCentro = (b) => ['defense', 'stamina'].includes(b.tipo) && noChao(b) && Math.hypot(b.x, b.y) < POSTURA.centro.raio * R && Math.hypot(b.vx, b.vy) < POSTURA.centro.vel;

// Caiu em cima segurando o direcional para a outra: fica montada.
export function montar(state, b, o, dist, move) {
  const G = POSTURA.monta;
  const m = Math.hypot(o.x - b.x, o.y - b.y) || 1;
  if (b.montaEspera > 0 || dist > (b.r + o.r) * G.alcance || o.state !== 'active' || o.guard) return false;
  if ((move.x * (o.x - b.x) + move.y * (o.y - b.y)) / m < 0.4 && !(Math.hypot(move.x, move.y) > 0.5 && dist < b.r)) return false;
  b.monta = { t: 0, a: Math.atan2(b.y - o.y, b.x - o.x) };
  b.montaEspera = G.espera;
  state.events.push({ type: 'montou', slot: b.slot, alvo: o.slot, x: o.x, y: o.y });
  return true;
}

function largar(state, b, o, tipo) {
  const G = POSTURA.monta;
  const { a } = b.monta;
  b.monta = null;
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  const caiu = tipo === 'derrubou';
  const v = caiu ? G.derruba : G.larga;
  b.x = o.x + ux * (b.r + o.r + 1);
  b.y = o.y + uy * (b.r + o.r + 1);
  b.vx = o.vx * 0.5 + ux * v;
  b.vy = o.vy * 0.5 + uy * v;
  b.vz = caiu ? G.sobe : 250;
  if (caiu) b.exposta = Math.max(b.exposta, G.aberta);
  else { o.vx -= ux * v; o.vy -= uy * v; }
  state.events.push({ type: tipo, slot: caiu ? o.slot : b.slot, alvo: caiu ? b.slot : o.slot, x: b.x, y: b.y });
}

// Um tick da postura das duas. inputs: para saber para onde cada uma corre e se a de cima quer ficar.
export function passoDaPostura(state, inputs) {
  const G = POSTURA.monta;
  for (const b of state.beys) {
    b.tropecou = Math.max(0, b.tropecou - DT);
    b.montaEspera = Math.max(0, b.montaEspera - DT);
    if (b.congelada > 0) { b.congelada = Math.max(0, b.congelada - DT); b.vx *= 1 - 4 * DT; b.vy *= 1 - 4 * DT; }
    const move = inputs[b.slot]?.move ?? { x: 0, y: 0 };
    inclinarParaCorrer(b, move);
    const m = b.monta;
    if (!m) continue;
    const o = outra(state, b);
    if (b.state !== 'active' || o.state !== 'active') { b.monta = null; continue; }
    if (o.air > 0 || o.invuln > 0 || o.bote || o.alto > 0) { largar(state, b, o, 'derrubou'); continue; }
    m.t += DT;
    if (m.t > G.dura || (m.t > 0.25 && Math.hypot(move.x, move.y) < 0.3) || b.air > 0) { b.air = 0; largar(state, b, o, 'desceu'); continue; }
    // Em cima, girando em volta do eixo da outra. A que gira mais ganha a esfregada; giro oposto e borracha agarram mais.
    m.a += b.dir * 5 * DT;
    Object.assign(b, { x: o.x + Math.cos(m.a) * 6, y: o.y + Math.sin(m.a) * 6, vx: o.vx, vy: o.vy, alto: G.altura, vz: 0, bote: null });
    const oposto = b.dir !== o.dir;
    const taxa = G.raspa * (deBorracha(b) ? 1 : G.solta) * (oposto ? 1 : G.mesmoGiro) * DT;
    const [forte, fraca] = b.spin >= o.spin ? [b, o] : [o, b];
    fraca.spin -= taxa;
    forte.spin = oposto ? Math.min(1, forte.spin + taxa * G.volta) : forte.spin - taxa * G.volta;
    inclinar(o, Math.cos(m.a), Math.sin(m.a), 0.5 * DT);
    if (Math.floor(m.t * 8) !== Math.floor((m.t - DT) * 8)) state.events.push({ type: 'raspa', slot: forte.slot, alvo: fraca.slot, x: o.x, y: o.y });
  }
}
