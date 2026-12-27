// O golpe principal muda a arena (D-198): por alguns segundos o lugar é da fera de quem o soltou. Fortalece o dono e
// atrapalha o outro com a física do elemento, e sempre há um jeito de responder. Determinístico, sem DOM.
import { ARENA_RADIUS as R, DT, FERA, PHYSICS as P } from './constants.js';
import { desequilibrar } from './desequilibrio.js';
import { noChao } from './eixo.js';
import { erguer, firmeza } from './firmeza.js';

// dono e outro: multiplicadores de `mods`. puxa: para o centro (mm/s²); roda: em volta, no sentido do dono; vira: quanto do
// direcional do outro ainda vale; firme: quanto resta da firmeza dele; dreno: giro por segundo; parado: o dreno só pega quem
// está devagar; pulso: de tempos em tempos; rouba: o dreno vai para o dono; contra: quem bate no dono é lançado.
export const AMBIENTE = {
  dura: 9,
  draciel: { nome: 'Mar revolto', faz: 'Draciel presa no centro; o outro fica lento e é puxado para ela', sai: 'Correr em volta e não bater nela de frente', dono: { dmgIn: 0.66, mass: 1.25 }, outro: { speed: 0.7 }, ancora: true, puxa: 1500, vira: 0.8, contra: 1300 },
  dragoon: { nome: 'Olho do tornado', faz: 'Dragoon corre no vento; o outro perde peso e é levado em volta', sai: 'Ficar baixo e de guarda, ou girar a favor do vento', dono: { speed: 1.2, dmgOut: 1.45, dmgIn: 0.72 }, outro: { dmgIn: 1.15 }, dreno: 0.009, roda: 1500, puxa: 500, firme: 0.6, vira: 0.75 },
  dranzer: { nome: 'Chão em brasa', faz: 'Dranzer bate mais forte; quem para queima', sai: 'Não parar de correr', dono: { dmgOut: 1.15, speed: 1.08 }, outro: { dmgIn: 1.1 }, dreno: 0.005, parado: 0.35 },
  driger: { nome: 'Tempestade', faz: 'Driger acelera; raios caem em quem anda devagar', sai: 'Mudar de lugar antes do trovão', dono: { speed: 1.25, dmgOut: 1.18 }, outro: {}, pulso: { cada: 1.5, giro: 0.011, bambo: 0.6, foge: 0.55 } },
  wolborg: { nome: 'Era do gelo', faz: 'Wolborg agarra; o outro escorrega e quase não vira', sai: 'Ir reto e usar a parede para voltar', dono: { speed: 1.1, dmgIn: 0.85 }, outro: { knockIn: 1.35 }, vira: 0.4 },
  falborg: { nome: 'Vento cortante', faz: 'Falborg fica leve e rápida; correr contra o vento custa giro', sai: 'Correr no sentido do vento', dono: { speed: 1.16, knockIn: 0.9 }, outro: { speed: 0.88 }, roda: 900, dreno: 0.0045, contraVento: true },
  'gaia-dragoon': { nome: 'Terremoto', faz: 'Gaia Dragoon pesa mais; o chão levanta quem está nele', sai: 'Pular no tremor', dono: { mass: 1.1, dmgOut: 0.96 }, outro: {}, pulso: { cada: 1.6, giro: 0.003, bambo: 0.45, sobe: 900 } },
  galeon: { nome: 'Céu negro', faz: 'Galeon arma o contra-ataque; raios negros prendem quem chega', sai: 'Esperar longe', dono: { dmgIn: 0.8, dmgOut: 1.05, speed: 1.1 }, outro: { speed: 0.85 }, pulso: { cada: 1.8, giro: 0.008, bambo: 0.5, foge: 0.5 }, contra: 800 },
  griffolyon: { nome: 'Ninho de plumas', faz: 'Griffolyon plana; o ar levanta o outro', sai: 'Levantar a guarda no sopro', dono: { speed: 1.2, dmgIn: 0.8 }, outro: { knockIn: 1.15 }, firme: 0.65, roda: 700, pulso: { cada: 2.1, giro: 0.004, sobe: 700 } },
  'black-dranzer': { nome: 'Chama negra', faz: 'O fogo negro passa o giro do outro para ela', sai: 'Manter velocidade', dono: { dmgOut: 1.35, dmgIn: 0.76, knockIn: 0.6, mass: 1.15, speed: 1.12 }, outro: {}, dreno: 0.007, parado: 0.45, rouba: true },
  zeus: { nome: 'Escuridão', faz: 'Zeus fica quase intocável; o outro perde fôlego e é sugado', sai: 'Aguentar na borda e respirar', dono: { dmgIn: 0.95, knockIn: 0.75 }, outro: { speed: 0.93 }, puxa: 750, folego: 0.025 },
};

const feraEmCampo = (b) => b.effects.some((e) => e.fx === 'fera');

export function abrirAmbiente(state, b, o, id) {
  const G = AMBIENTE[id];
  if (!G) return;
  // O novo engole o velho: usar por cima do ambiente do outro é uma resposta.
  for (const x of state.beys) x.effects = x.effects.filter((e) => e.fx !== 'ambiente');
  const t = AMBIENTE.dura;
  state.ambiente = { slot: b.slot, id, t, total: t, pulso: G.pulso?.cada ?? 0 };
  b.effects.push({ t, fx: 'ambiente', ...G.dono });
  o.effects.push({ t, fx: 'ambiente', ...G.outro });
  const fera = b.effects.find((e) => e.fx === 'fera');
  if (fera) fera.t = Math.max(fera.t, t + 0.5); // a fera segura o ambiente até o fim
  state.events.push({ type: 'ambiente', slot: b.slot, nome: G.nome, faz: G.faz });
}

export function passoDoAmbiente(state) {
  const A = state.ambiente;
  for (const b of state.beys) {
    b.terreno = null;
    if (feraEmCampo(b)) b.special = Math.min(b.special, FERA.barra); // senão uma fera emendava na outra (D-201)
    if (b.superVolta > 0 && (b.superVolta -= DT) <= 0) b.superUsed = false;
  }
  if (!A) return;
  const [b, o] = [state.beys[A.slot], state.beys[1 - A.slot]];
  if (!A.avisou && A.total - A.t > 0.9) { // depois do vídeo do golpe, quando dá para ler (O-44)
    A.avisou = true;
    state.events.push({ type: 'ambienteAviso', slot: A.slot, nome: AMBIENTE[A.id].nome, sai: AMBIENTE[A.id].sai });
  }
  if ((A.t -= DT) <= 0 || b.state !== 'active') {
    state.ambiente = null;
    for (const x of state.beys) x.effects = x.effects.filter((e) => e.fx !== 'ambiente');
    state.events.push({ type: 'ambienteFim', slot: A.slot });
    return;
  }
  const G = AMBIENTE[A.id];
  if (G.ancora && noChao(b) && Math.hypot(b.x, b.y) < 0.4 * R) b.ancora = 1;
  if (o.state !== 'active') return;
  o.terreno = { vira: G.vira ?? 1, firme: G.firme ?? 1 };
  if (!noChao(o) || o.invuln > 0) return;
  const guarda = o.guard ? 0.5 : 1;
  const r = Math.hypot(o.x, o.y) || 1;
  const v = Math.hypot(o.vx, o.vy) / P.maxSpeed;
  const f = (guarda * DT) / Math.max(0.8, firmeza(o));
  if (G.puxa && r > 60) { o.vx -= (o.x / r) * G.puxa * f; o.vy -= (o.y / r) * G.puxa * f; }
  const contra = (o.x * o.vy - o.y * o.vx) * b.dir < 0;
  if (G.roda) { o.vx += (-o.y / r) * b.dir * G.roda * f; o.vy += (o.x / r) * b.dir * G.roda * f; }
  if (G.dreno && (!G.parado || v < G.parado) && (!G.contraVento || contra)) {
    const tira = G.dreno * guarda * DT;
    o.spin -= tira;
    if (G.rouba) b.spin = Math.min(1, b.spin + 0.6 * tira);
  }
  if (G.folego) o.folego = Math.max(0, o.folego - G.folego * guarda * DT);
  if (!G.pulso || (A.pulso -= DT) > 0) return;
  A.pulso = G.pulso.cada;
  const pega = !(G.pulso.foge && v > G.pulso.foge);
  state.events.push({ type: 'ambientePulso', slot: A.slot, id: A.id, pegou: pega, x: o.x, y: o.y });
  if (!pega || o.guard) return;
  o.spin -= G.pulso.giro;
  if (G.pulso.sobe) erguer(o, G.pulso.sobe);
  if (G.pulso.bambo) desequilibrar(state, o, G.pulso.bambo, null);
}

// Bater no dono do ambiente que contra-ataca: a pancada volta, e quem bateu é lançado para longe do centro.
export function contraAtacar(state, dono, quem, ux, uy, impacto) {
  const A = state.ambiente;
  const G = A && AMBIENTE[A.id];
  if (!G?.contra || A.slot !== dono.slot || quem.state !== 'active' || quem.guard || impacto < 0.18 * P.maxSpeed) return;
  if (G.ancora && !(dono.ancora > 0.5)) return;
  const v = G.contra * Math.min(1, 0.4 + impacto / P.maxSpeed);
  quem.vx += ux * v;
  quem.vy += uy * v;
  erguer(quem, 0.45 * v);
  state.events.push({ type: 'contraAmbiente', slot: dono.slot, alvo: quem.slot, x: quem.x, y: quem.y });
}
