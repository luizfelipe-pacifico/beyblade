// O mecanismo próprio de cada bey (D-254, docs/jogo/MECANISMOS.md): a ponta escolhida antes da rodada, a que troca sozinha no
// meio da luta, a mola do Engine Gear com a trava de cada base e o ímã. Os dados ficam em src/content/mecanismos.js; bey sem
// mecanismo (a dos testes) joga como sempre. Determinístico, sem DOM.
import { ARENA_RADIUS as R, DT, ESCOLA, PHYSICS as P, TIPS, TYPES, tipClass } from './constants.js';
import { mecanismoDe, opcoesDe } from '../content/mecanismos.js';
import { nextRandom } from './rng.js';

export const MECANISMO = {
  volta: 0.1, // giro acima do limite para as peças que mudam com ele voltarem (senão ficariam piscando)
  tomba: 0.16, // rad de inclinação que põe a Driger na parte plana da ponta
  tombada: 0.4, // s, no mínimo, inclinada
  resposta: 1.2, // s para devolver a pancada que a inclinou
  avisa: 0.05, // de giro antes da troca, para o painel avisar
  petalas: 0.85, // quanto do traçado em pétalas a ponta que recolhe dá (BANK, de 0 a 1)
  disparo: 260, // mm/s, o salto de quando a ponta recolhe
  // Sem empurrão: qualquer um jogava a Dragoon G numa órbita alta pela rodada toda. A mola vira velocidade e pancada por um tempo.
  mola: { corre: 0.1, bate: 0.3, dura: 2.2, janela: 1.6, fraca: 0.4, resto: 0.18, bom: 1.35, cedo: 0.5, meio: [0.65, 0.35] },
  // Com 0,0007, 0,012 e 6 ela usava a mola três vezes mais e vencia 97%: o que é "o tempo todo" pesa a rodada inteira.
  corda: { fio: 0.0002, pancada: 0.003, espera: 3, encurta: 1, absorve: 0.9 }, // a tigela solta da Wolborg 4
  ima: { alcance: 0.42, forca: 900 }, // × raio da arena; mm/s²
  borda: 0.55, // × raio: daqui para fora a borracha das HMS agarra
  ricochete: { dura: 1, espera: 2, corre: 1.15 },
};

const NADA = Object.freeze({});
// Acelerando de verdade ou em pétalas. Com 0,5 e 0,3 a Driger S passava 88% da luta inclinada: era só ataque.
const CORRE = 0.85;
const PETALA = 0.5;

// Ponta do catálogo → comportamento no piso. O metal agarra menos e desliza mais (D-145).
export function pontaFisica(ponta, tipo) {
  const t = TIPS[tipClass(ponta, tipo)];
  return /metal.*flat/.test(ponta ?? '') ? { ...t, mu: t.mu * ESCOLA.metal.mu, slide: t.slide * ESCOLA.metal.slide } : t;
}

const permitido = (id, i) => Math.max(0, Math.min(opcoesDe(id).length - 1, i ?? mecanismoDe(id)?.padrao ?? 0));
export const opcaoPadrao = (id) => permitido(id);

export function mecanismoNovo(def) {
  const m = mecanismoDe(def?.id);
  return m ? { id: def.id, modo: -1, f: NADA, em: 0, t: 0, janela: 0, espera: 0, solta: false } : null;
}

const fichaDe = (b) => (b.mec ? mecanismoDe(b.mec.id) : null);
export const modoAtual = (b) => fichaDe(b)?.modos[b.mec.modo] ?? null;

// Põe a bey num dos modos dela: a ponta que toca o piso e o que ela multiplica.
export function porModo(b, i) {
  const f = fichaDe(b)?.modos[i];
  if (!f || b.mec.modo === i) return false;
  b.mec.modo = i;
  b.mec.f = f;
  b.mec.t = 0;
  if (f.ponta) { b.tip = pontaFisica(f.ponta, b.tipo); b.ponta = tipClass(f.ponta, b.tipo); }
  if (f.traz) b.tip = { ...b.tip, drive: b.tip.drive * f.traz, fwd: b.tip.fwd * f.traz };
  if (f.dir && !(b.desvira > 0)) b.dir = f.dir;
  b.kind = { ...TYPES[b.tipo] ?? TYPES.balance, lad: (TYPES[b.tipo] ?? TYPES.balance).lad * (f.lad ?? 1) };
  return true;
}

function trocar(state, b, i, motivo) {
  if (!porModo(b, i)) return;
  const m = b.mec.f;
  state.events.push({ type: 'ponta', slot: b.slot, modo: m.id, nome: m.nome, dica: m.dica, motivo });
}

// Na escolha e na hora em que a bey sai: o modo marcado, ou o que o ângulo do lançamento decide.
export function armarMecanismo(state, b, { opcao = 0, tilt = 0 } = {}) {
  const m = fichaDe(b);
  if (!m) return;
  if (opcoesDe(b.mec.id).length) porModo(b, permitido(b.mec.id, opcao));
  else porModo(b, (m.tipo === 'lancamento' || m.tipo === 'inclina') && tilt ? 1 : 0);
  if (Array.isArray(m.em)) b.mec.em = m.em[0] + (m.em[1] - m.em[0]) * nextRandom(state); // cada base solta num ponto
  else b.mec.em = m.em ?? 0;
}

// A mola que solta sozinha: mais rápida e mais forte por um instante, sem a meia-volta do ✕ + ○ (D-191).
function soltarMola(state, b, m) {
  const forca = m.forca ?? 1;
  b.effects.push({ t: MECANISMO.mola.dura * (m.dura ?? 1), fx: 'engine', speed: 1 + MECANISMO.mola.corre * forca, dmgOut: 1 + MECANISMO.mola.bate * forca });
  b.mec.solta = true;
  state.events.push({ type: 'mola', slot: b.slot });
}

// ✕ + ○. Devolve quanto a mola rende agora (1 = normal), para o Engine Gear.
export function rendimentoDaMola(b) {
  const m = fichaDe(b);
  if (m?.tipo !== 'mola') return 1;
  const naHora = b.mec.janela > 0 || naFase(b, m);
  return (m.forca ?? 1) * (naHora ? MECANISMO.mola.bom : 1);
}
export function usouMola(b) {
  const m = fichaDe(b);
  if (m?.tipo !== 'mola') return;
  b.mec.solta = true;
  b.mec.janela = 0;
  if (m.custa) b.spin = Math.max(0.02, b.spin - m.custa); // a reversa da Dranzer GT gasta giro, mas nunca a derruba
}
// First Clutch rende mais no começo; Middle Clutch, no meio. O Hit Release abre a própria janela na pancada.
const naFase = (b, m) => (m.quando === 'inicio' ? b.spin > MECANISMO.mola.cedo : m.quando === 'meio' && b.spin <= MECANISMO.mola.meio[0] && b.spin >= MECANISMO.mola.meio[1]);
export const molaNaHora = (b) => { const m = fichaDe(b); return m?.tipo === 'mola' && b.egCd <= 0 && (b.mec.janela > 0 || naFase(b, m)); };

// A Dranzer V2 pode antecipar a troca com ✕ + ○. Devolve true se havia o que soltar.
export const podeSoltarPonta = (b) => fichaDe(b)?.tipo === 'clutch' && b.mec.modo === 0;
export function soltarPonta(state, b, motivo = 'mandou') {
  if (!podeSoltarPonta(b)) return false;
  trocar(state, b, 1, motivo);
  b.bank = Math.max(b.bank, MECANISMO.petalas);
  b.assenta = false;
  const v = Math.hypot(b.vx, b.vy);
  const r = Math.hypot(b.x, b.y);
  // Parada no fundo, ela sai para longe do centro; andando, dispara para onde já ia.
  const [ux, uy] = v > 40 ? [b.vx / v, b.vy / v] : r > 1 ? [b.x / r, b.y / r] : [Math.cos(b.angle), Math.sin(b.angle)];
  b.vx += ux * MECANISMO.disparo;
  b.vy += uy * MECANISMO.disparo;
  return true;
}

const PASSO = {
  clutch: (state, b) => { if (b.mec.modo === 0 && b.spin <= b.mec.em) soltarPonta(state, b, 'giro'); },
  giro: (state, b, m, e) => {
    if (b.mec.modo === 0 && b.spin < e.em) trocar(state, b, 1, 'giro');
    else if (b.mec.modo === 1 && b.spin > e.em + MECANISMO.volta) trocar(state, b, 0, 'giro');
  },
  inclina: (state, b, m, e, apanhou) => {
    const tomba = Math.hypot(b.tx, b.ty) > MECANISMO.tomba;
    if (tomba || b.corre > CORRE || b.bank > PETALA) {
      if (e.modo === 0 && apanhou) b.effects.push({ t: MECANISMO.resposta, fx: 'resposta', dmgOut: m.resposta });
      if (e.modo === 0) trocar(state, b, 1, apanhou ? 'apanhou' : 'inclinou');
      e.t = 0;
    } else if (e.modo === 1 && e.t > MECANISMO.tombada) trocar(state, b, 0, 'aprumou');
  },
  mola: (state, b, m, e, apanhou, sentidos) => {
    const M = MECANISMO.mola;
    e.janela = Math.max(0, e.janela - DT);
    if (m.quando === 'inicio' && !e.solta) soltarMola(state, b, m);
    if (m.quando === 'impacto' && b.egCd <= 0) { // recarregada, a trava volta a abrir
      if (apanhou) e.janela = M.janela;
      else if (b.spin < M.fraca) e.janela = Math.max(e.janela, DT * 2);
    }
    if (m.quando !== 'sempre' && !e.solta && b.spin < M.resto) soltarMola(state, b, m); // ninguém usou: a trava abre no fim
    if (m.quando === 'sempre') {
      const C = MECANISMO.corda;
      b.spin = Math.min(1, b.spin + C.fio * DT);
      e.espera = Math.max(0, e.espera - DT);
      if (sentidos === 1 && e.espera <= 0) {
        e.espera = C.espera;
        b.spin = Math.min(1, b.spin + C.pancada);
        b.egCd = Math.max(0, b.egCd - C.encurta);
        state.events.push({ type: 'corda', slot: b.slot });
      }
    }
  },
  ricochete: (state, b, m, e) => {
    e.espera = Math.max(0, e.espera - DT);
    if (e.espera > 0 || !state.batidasNaParede?.includes(b.slot)) return;
    e.espera = MECANISMO.ricochete.espera;
    b.effects.push({ t: MECANISMO.ricochete.dura, fx: 'ricochete', speed: MECANISMO.ricochete.corre });
  },
};

// Um tick de luta, antes da física. `choques`: os eventos do tick anterior (pancada e parede), que é quando elas aconteceram.
export function passoDosMecanismos(state, choques = []) {
  state.batidasNaParede = choques.filter((e) => e.type === 'wall').map((e) => e.slot);
  const forte = choques.some((e) => e.type === 'hit' && e.impact > P.strongImpact * 0.6);
  const bateu = choques.some((e) => e.type === 'hit');
  for (const b of state.beys) {
    if (!b.mec || b.state !== 'active') continue;
    const m = fichaDe(b);
    b.mec.t += DT;
    const outra = state.beys[1 - b.slot];
    PASSO[m.tipo]?.(state, b, m, b.mec, forte, bateu ? outra.dir : 0);
  }
  puxarImas(state);
}

const poloDe = (b) => { const m = fichaDe(b); return m?.tipo === 'ima' ? { polo: b.mec.f.polo ?? m.polo, forca: m.forca ?? 1 } : null; };

// Polos diferentes se puxam, iguais se afastam; bey sem ímã não sente nada, como no brinquedo.
function puxarImas(state) {
  const [a, b] = state.beys;
  const [pa, pb] = [poloDe(a), poloDe(b)];
  if (!pa || !pb || a.state !== 'active' || b.state !== 'active' || a.air > 0 || b.air > 0) return;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d = Math.hypot(dx, dy);
  const ate = MECANISMO.ima.alcance * R;
  if (d < 1 || d > ate) return;
  const f = -pa.polo * pb.polo * MECANISMO.ima.forca * pa.forca * pb.forca * (1 - d / ate) * DT;
  a.vx += (dx / d) * f;
  a.vy += (dy / d) * f;
  b.vx -= (dx / d) * f;
  b.vy -= (dy / d) * f;
}

// O que o modo multiplica nas contas do choque e do giro (mods, em match.js).
export function forcaDoMecanismo(b, m) {
  const f = b.mec?.f;
  if (!f || f === NADA) return;
  const noChao = b.air <= 0 && b.alto <= 0;
  m.dmgIn *= f.recebe ?? 1;
  m.dmgOut *= f.bate ?? 1;
  m.knockIn *= noChao || f.firme > 1 ? f.firme ?? 1 : 1; // no ar, borracha e peso não seguram nada
  m.knockOut *= f.joga ?? 1;
  m.speed *= f.corre ?? 1;
  m.sta /= f.gasta ?? 1;
}
// Pancada de quem gira ao contrário escorrega na tigela solta da Wolborg 4.
export const tigelaSolta = (b, o) => (fichaDe(b)?.quando === 'sempre' && b.dir !== o.dir ? MECANISMO.corda.absorve : 1);
export const lemeDoMecanismo = (b) => b.mec?.f.leme ?? 1;
export function aprumoDoMecanismo(b) {
  const tomba = fichaDe(b)?.tomba;
  return (b.mec?.f.apruma ?? 1) * (tomba && b.spin < tomba ? 0.7 : 1);
}
// A borracha das HMS agarra na parte alta da arena.
export const tracaoNaBorda = (b, r) => (r > MECANISMO.borda * R ? fichaDe(b)?.borda ?? 1 : 1);

// O que o painel mostra: o modo de agora e, na que troca sozinha, o que falta (D-254).
export function mecanismoNaTela(b) {
  const m = fichaDe(b);
  const f = modoAtual(b);
  if (!m || !f) return null;
  if (m.tipo === 'mola') return b.egCd <= 0 && molaNaHora(b) ? { texto: 'Trava aberta: a mola rende mais', forte: true } : null;
  if (m.modos.length < 2) return null;
  const solta = podeSoltarPonta(b);
  if (solta && b.spin < b.mec.em + MECANISMO.avisa) return { texto: 'A ponta vai recolher', forte: true, solta }; // os dois jogadores veem chegar
  const nome = /^(Giro|Polo|Esferas)/.test(f.nome) ? f.nome : `Ponta: ${f.nome}`; // "Ataque" sozinho parece o tipo da bey
  return { texto: solta ? `${nome}. Troca sozinha` : nome, forte: false, solta };
}

// A CPU: contra ataque se planta, contra resistência corre atrás, contra o resto fica no meio-termo. No nível 1 usa o padrão.
const RESPONDE = { attack: 'resistencia', stamina: 'ataque', defense: 'ataque', balance: 'equilibrio' };
export function cpuOpcao(eu, ele, nivel = 3) {
  const id = eu.mec?.id;
  const modos = opcoesDe(id);
  if (modos.length < 2) return 0;
  const padrao = opcaoPadrao(id);
  if (nivel < 2) return padrao;
  const m = mecanismoDe(id);
  if (m.tipo === 'ima') {
    const outro = poloDe(ele);
    // Escolhe o polo: quem ataca quer a outra colada, quem defende quer distância.
    if (outro && modos[0].polo) return modos.findIndex((x) => x.polo === (eu.tipo === 'attack' ? -outro.polo : outro.polo));
  }
  if (modos.some((x) => x.id === 'direita')) return nivel >= 3 && ele.dir > 0 ? modos.findIndex((x) => x.dir < 0) : padrao; // giro oposto aproveita o da outra
  if (modos.some((x) => x.id === 'fora')) return ele.tipo === 'attack' ? 1 : 0;
  const i = modos.findIndex((x) => x.id === RESPONDE[ele.tipo]);
  return i >= 0 ? i : padrao;
}
// Beys em que o lançamento decide a ponta: inclina para atacar. Sem resposta própria, vale a do tipo.
export function cpuInclina(eu, ele, nivel = 3) {
  const tipo = fichaDe(eu)?.tipo;
  if (nivel < 2 || (tipo !== 'lancamento' && tipo !== 'inclina')) return null;
  return RESPONDE[ele.tipo] !== 'resistencia';
}
