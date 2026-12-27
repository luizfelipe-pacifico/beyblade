// Golpes especiais (D-143): executa na arena o que src/content/golpes.js descreve. Passo de um tick, determinístico.
import { empurraoNaAncora, erguer, firmeza } from './firmeza.js';
import { golpesDaBey, tecnicaDoTipo } from '../content/golpes.js';
import { feraDaBey } from '../content/especiais.js';
import { abrirAmbiente } from './ambiente.js';
import { castigar } from './castigo.js';
import { arsenalDe, usarArsenal } from './arsenal.js';
import { acharGolpe, comandoNovo, lerGesto } from './comandos.js';
import { DT, ESPECIAL, ESTRATEGIA, FERA, PHYSICS as P, TILT } from './constants.js';
import { abrirGuarda, gastarFolego, registrarAcao } from './estrategia.js';
import { nextRandom } from './rng.js';

export const GOLPES = {
  // Pelo comando sai mais forte do que pelo atalho L1 + R1: vale a pena aprender.
  comando: 1.2,
  semFera: 0.7, // força do principal sem a fera (D-182)
  folego: { principal: 0.25, segundo: 0.22, tecnica: 0.16 }, // como toda ação forte (D-142)
  // Combo: acertou, o próximo golpe por comando dentro da janela sai mais forte e cansa menos.
  combo: { janela: 0.9, bonus: 0.15, teto: 0.45, folego: 0.5 },
  // Giro que uma pancada de golpe tira. Um acerto limpo comum tira 0,0085 e a punição, 0,048 (D-142).
  unidade: 0.015,
  choque: { investida: 1.7, garras: 0.55, aura: 0.7, cada: 0.2 }, // além do que o choque comum já tira
  mergulho: { altura: 130, sobe: 0.42, cai: 0.16, alcance: 1.7, dano: 2.4, empurra: 1000, levanta: 900, erro: 0.6 },
  tornado: { dura: 2.6, raio: 340, puxa: 5200, roda: 3200, dreno: 0.9, arremesso: 1100, levanta: 1000, pega: 0.45,
    caca: { raio: 1.35, dura: 1.6, vel: 780, acelera: 1500, gasta: 0.04 } },
  onda: { espera: 0.22, raio: 480, empurra: 1250, dano: 0.8 },
  projetil: { vel: 1700, vive: 0.75, cada: 0.11, raio: 24, dano: 0.9, empurra: 300 },
  campo: { dura: 4, raio: 340, freia: 1.6, dreno: 0.4, balanca: 1.1, pega: 0.45 },
  garras: { cada: 0.34, vel: 0.72 },
};

const vivo = (b) => b.state === 'active';
const SEM = Object.freeze({});
const ACABA = { attack: 'attack', jump: 'jump', defend: 'defend' };

// Antes de um tick novo apagar os eventos: quem acertou no anterior abre a janela do combo.
export function verAcertos(state) {
  state.golpeBateu = state.events.some((e) => e.type === 'hit');
  state.chocou = state.golpeBateu; // este ninguém apaga: os poderes das feras leem depois dos golpes (D-148)
  for (const b of state.beys) {
    const t = b.encaixe > 0 ? b.encaixe - DT : 0;
    const investia = b.investia;
    b.investia = Boolean(b.bote);
    const acertou = state.events.some((e) => e.slot === b.slot && ['golpeAcerta', 'stomp', 'critical', 'punicao'].includes(e.type)) || (state.golpeBateu && investia && !b.bote && b.exposta <= 0);
    b.encaixe = acertou ? GOLPES.combo.janela : Math.max(0, t);
    if (!b.encaixe && !b.golpe) b.combo = 0;
  }
}

export const golpesDe = (state, b) => (b.meusGolpes ??= golpesDaBey(state.defs[b.slot].id, b.tipo));

// Modo técnica: devolve os botões que ainda valem como comando normal. Segurando L2 nenhum vale, e o que estava
// apertado ao soltar só volta a valer depois de solto (senão o fim da sequência viraria uma investida).
export function modoTecnica(state, b, inp, outro) {
  const c = (b.comando ??= comandoNovo());
  const h = inp.held;
  if (Number.isInteger(inp.arsenal)) usarArsenal(state, b, outro, inp.arsenal);
  if (Number.isInteger(inp.golpe)) usarGolpe(state, b, outro, inp.golpe, true, inp.move); // a CPU pede direto
  if (h.tecnica) {
    if (!c.ativo) {
      Object.assign(c, { ativo: true, fila: [], atual: null, antes: { ...h } });
      Object.assign(b.btn, { attack: false, defend: false, jump: false, dodge: false, comboLR: false, comboAD: false });
      b.attackCharge = 0;
    }
    lerGesto(c, inp.gesto, state.tick);
    for (const botao of Object.keys(ACABA)) {
      if (h[botao] && !c.antes[botao] && c.fila.length) {
        const i = acharGolpe(c, golpesDe(state, b), botao);
        // Uma direção só, os poderes do elemento (D-177), com ou sem a fera (D-182). A sequência mais longa sempre ganha.
        const j = i < 0 ? acharGolpe(c, arsenalDe(state, b), botao) : -1;
        c.fila = [];
        if (j >= 0) { usarArsenal(state, b, outro, j); continue; }
        if (i >= 0) usarGolpe(state, b, outro, i, true, inp.move);
        else state.events.push({ type: 'golpeErrado', slot: b.slot });
      }
    }
    c.antes = { ...h };
    return SEM;
  }
  if (c.ativo) Object.assign(c, { ativo: false, fila: [], presos: ['attack', 'defend', 'jump', 'dodge'].filter((k) => h[k]) });
  if (!c.presos.length) return h;
  c.presos = c.presos.filter((k) => h[k]);
  return c.presos.length ? { ...h, ...Object.fromEntries(c.presos.map((k) => [k, false])) } : h;
}

export const ENTRE_VIDEOS = 8; // s de luta
export const feraEmCampo = (b) => b.effects.some((e) => e.fx === 'fera');

// Por que o golpe não sai agora (null = sai): sem a fera, já usado, sem barra ou outro golpe no meio.
export function impedimento(b, g) {
  if (!vivo(b) || b.golpe) return 'ocupada';
  if (b.exposta > 0) return 'exposta';
  // O principal também sai sem a fera, com a barra cheia e mais fraco (D-182).
  if (g.papel === 'principal') return feraEmCampo(b) ? (b.superUsed ? 'usado' : null) : b.special >= 1 ? null : 'barra';
  return b.special >= g.custo ? null : 'barra';
}

export function usarGolpe(state, b, o, i, comando = false, move = null) {
  const g = golpesDe(state, b)[i];
  if (!g) return false;
  const motivo = g.papel === 'principal' && (state.suprema || (state.faseEspera > 0 && feraEmCampo(b))) ? 'ocupada' : impedimento(b, g);
  if (motivo) {
    state.events.push({ type: 'golpeNegado', slot: b.slot, motivo, nome: g.nome });
    return false;
  }
  // Cansada ou repetindo o mesmo golpe, ele sai fraco.
  const emCombo = comando && b.encaixe > 0;
  if (emCombo) {
    b.combo = (b.combo || 1) + 1;
    b.encaixe = 0;
    state.events.push({ type: 'combo', slot: b.slot, n: b.combo });
  }
  const K = GOLPES.combo;
  const inteiro = gastarFolego(state, b, GOLPES.folego[g.papel] * (emCombo ? K.folego : 1));
  const forca = registrarAcao(state, b, `golpe:${g.nome}`) * (inteiro ? 1 : ESTRATEGIA.fraca);
  const poder = (g.papel === 'principal' && !feraEmCampo(b) ? GOLPES.semFera : 1) * (g.poder ?? 1) * (comando ? GOLPES.comando : 1) * forca * (emCombo ? 1 + Math.min(K.teto, K.bonus * (b.combo - 1)) : 1);
  if (g.papel === 'principal') {
    const comFera = feraEmCampo(b);
    if (comFera) {
      b.superUsed = true;
      o.superUsed = true;
      o.superVolta = Math.max(o.superVolta ?? 0, ENTRE_VIDEOS); // luta de verdade entre dois vídeos (O-73)
      b.superVolta = FERA.principal; // a fera fica 90 s: o golpe principal carrega de novo (D-201)
      const fera = b.effects.find((e) => e.fx === 'fera');
      fera.t = Math.max(fera.t, ESPECIAL.seconds + 2); // a fera fica até o golpe gigante acabar (D-194)
    }
    else b.special = 0;
    b.effects.push({ t: ESPECIAL.seconds, fx: 'furia', speed: ESPECIAL.speed, dmgOut: ESPECIAL.damage });
    state.events.push({ type: 'special', slot: b.slot, nome: g.nome, tipo: b.tipo, forma: g.forma, comando, fera: comFera });
    if (comFera) abrirAmbiente(state, b, o, feraDaBey(state.defs[b.slot].id)); // a arena vira da fera (D-198)
  } else {
    b.special = Math.max(0, b.special - g.custo);
    state.events.push({ type: 'golpe', slot: b.slot, nome: g.nome, forma: g.forma, papel: g.papel, comando });
  }
  let faz = g;
  if (g.forma === 'sorteio') faz = tecnicaDoTipo(['attack', 'defense', 'stamina'][Math.floor(nextRandom(state) * 3)]);
  comecar(state, b, o, { ...faz, poder: poder * (faz === g ? 1 : (faz.poder ?? 1)) }, move);
  return true;
}

const rumoAo = (b, o, move) => {
  const t = Math.min(0.3, Math.hypot(o.x - b.x, o.y - b.y) / P.specialRush);
  let a = Math.atan2(o.y + o.vy * t - b.y, o.x + o.vx * t - b.x);
  if (move && Math.hypot(move.x, move.y) > 0.3) { // o comando de andar corrige um pouco a mira
    const d = Math.atan2(move.y, move.x) - a;
    a += Math.max(-0.35, Math.min(0.35, Math.atan2(Math.sin(d), Math.cos(d))));
  }
  return a;
};
const correr = (b, a, v) => { b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; };
const efeito = (b, t, m) => b.effects.push({ t, fx: 'especial', ...m });

function comecar(state, b, o, g, move) {
  const k = g.poder;
  const e = (b.golpe = { ...g, t: 0, feitos: 0 });
  if (g.gasta) b.spin = Math.max(0.02, b.spin - g.gasta);
  switch (g.forma) {
    case 'investida':
      e.dura = (g.dura ?? 1.2) + (g.espera ?? 0);
      e.move = move;
      if (!g.espera) disparar(b, o, e);
      break;
    case 'garras':
      e.n = g.n ?? 4;
      e.dura = e.n * GOLPES.garras.cada;
      efeito(b, e.dura + 0.2, { dmgOut: 1.35 * k, dmgIn: 0.7 });
      break;
    case 'mergulho':
      e.sobe = g.sobe ?? GOLPES.mergulho.sobe;
      e.altura = g.altura ?? GOLPES.mergulho.altura;
      e.dura = e.sobe + GOLPES.mergulho.cai;
      efeito(b, e.dura, {});
      break;
    case 'tornado':
      e.dura = g.dura ?? GOLPES.tornado.dura;
      e.raio = g.raio ?? GOLPES.tornado.raio;
      if (g.papel === 'principal' && feraEmCampo(b)) { // com a fera, o furacão se solta dela e caça a outra (D-197)
        Object.assign(e, { caca: { x: b.x, y: b.y, vx: 0, vy: 0 }, raio: e.raio * GOLPES.tornado.caca.raio, dura: e.dura + GOLPES.tornado.caca.dura });
        b.spin = Math.max(0.03, b.spin - GOLPES.tornado.caca.gasta);
      }
      efeito(b, e.dura, { speed: e.caca ? 0.8 : 0.35, dmgIn: 0.6, knockIn: 0.5 });
      break;
    case 'projetil':
      e.n = g.n ?? 3;
      e.raio = g.raio ?? GOLPES.projetil.raio;
      e.tiros = [];
      e.dura = e.n * GOLPES.projetil.cada + GOLPES.projetil.vive;
      break;
    case 'aura':
      e.dura = g.dura ?? 3;
      efeito(b, e.dura, { dmgOut: 1.5 * k, knockOut: 1.5 * k, dmgIn: 0.75, steal: g.rouba ?? 0 });
      break;
    case 'onda':
      e.dura = 0.7;
      e.raio = g.raio ?? GOLPES.onda.raio;
      break;
    case 'campo':
      e.dura = g.dura ?? GOLPES.campo.dura;
      e.raio = g.raio ?? GOLPES.campo.raio;
      break;
    case 'muralha':
      e.dura = g.dura ?? 4;
      efeito(b, e.dura, { mass: 1 + 2.6 * k, dmgIn: 0.4 / k, knockIn: 0.3, knockOut: g.devolve ?? 1.2 });
      break;
    case 'centro':
      e.dura = 2.8;
      efeito(b, e.dura, { mass: 1.7, dmgIn: 0.65, knockIn: 0.6 });
      break;
    case 'respiro':
      e.dura = g.dura ?? 3;
      b.spin = Math.min(1, b.spin + (g.ja ?? 0));
      efeito(b, e.dura, { giro: 0.02 * k, dmgIn: 0.9 });
      break;
    default:
      b.golpe = null;
  }
}

function disparar(b, o, e) {
  e.foi = true;
  correr(b, rumoAo(b, o, e.move), P.specialRush * (e.vel ?? 1));
  // Vale como investida cheia: guarda na hora apara, esquiva na hora deixa no vazio.
  b.bote = { tipo: 'cheia', t: e.dura - (e.espera ?? 0), forca: 1 };
  efeito(b, e.dura - (e.espera ?? 0), { dmgOut: 1.8 * e.poder, knockOut: 1.45 * Math.sqrt(e.poder), dmgIn: 0.6 });
}

// Machuca e empurra sem choque de corpos. A guarda segura o dano e metade do empurrão; no ar ou na esquiva não pega.
function acertar(state, b, o, { dano = 0, empurra = 0, sobe = 0, dir, fura = false }) {
  if (!vivo(o) || o.air > 0 || o.invuln > 0) return false;
  const segura = o.guard && !fura;
  const firme = o.effects.reduce((m, e) => m * (e.knockIn ?? 1), 1) * (segura ? 0.5 : 1);
  const recebe = o.effects.reduce((m, e) => m * (e.dmgIn ?? 1), 1);
  if (segura) o.shield = Math.max(0, o.shield - 0.35 * Math.min(1.5, dano + 0.4));
  else o.spin -= dano * GOLPES.unidade * recebe;
  const massa = Math.min(1.3, (b.mass * b.kind.mass) / (o.mass * o.kind.mass));
  const v = empurra * firme * empurraoNaAncora(o) * Math.max(0.6, massa);
  o.vx += Math.cos(dir) * v;
  o.vy += Math.sin(dir) * v;
  o.tx = Math.max(-TILT.max, Math.min(TILT.max, o.tx + Math.cos(dir) * 0.35 * firme * (empurra > 0 ? 1 : 0)));
  o.ty = Math.max(-TILT.max, Math.min(TILT.max, o.ty + Math.sin(dir) * 0.35 * firme * (empurra > 0 ? 1 : 0)));
  if (sobe && !segura) erguer(o, sobe * firme);
  return true;
}
// Quem acerta também castiga: cada golpe do anime faz uma coisa com a vítima (D-253).
const avisar = (state, b, o, forma, forca, dir) => {
  state.events.push({ type: 'golpeAcerta', slot: b.slot, alvo: o.slot, forma, forca, x: o.x, y: o.y });
  if (b.golpe) castigar(state, b, o, b.golpe, dir);
};

// Investida, garras e aura acertam pelo choque dos corpos: a guarda e a esquiva valem como sempre.
function feriuNoChoque(state, b, o, e) {
  const C = GOLPES.choque;
  if (!state.golpeBateu || !vivo(o) || o.guard || o.invuln > 0 || e.t < (e.proximo ?? 0)) return;
  e.proximo = e.t + C.cada;
  o.spin -= C[e.forma] * e.poder * GOLPES.unidade * o.effects.reduce((m, x) => m * (x.dmgIn ?? 1), 1);
  avisar(state, b, o, e.forma, Math.min(1, C[e.forma] * e.poder));
}

const PASSO = {
  aura: feriuNoChoque,
  investida(state, b, o, e) {
    if (!e.foi) {
      b.vx *= 0.9;
      b.vy *= 0.9;
      if (e.t >= e.espera) disparar(b, o, e);
    } else if (e.guia && !e.bateu) {
      const v = Math.hypot(b.vx, b.vy);
      const a = Math.atan2(b.vy, b.vx);
      const d = Math.atan2(Math.sin(rumoAo(b, o) - a), Math.cos(rumoAo(b, o) - a));
      correr(b, a + Math.max(-e.guia * DT, Math.min(e.guia * DT, d)), Math.max(v, P.specialRush * 0.75));
    }
    if (state.golpeBateu && e.foi && !e.bateu) {
      e.bateu = true;
      feriuNoChoque(state, b, o, e);
      if (e.levanta && !o.guard && !o.castigo) erguer(o, 1100 * Math.sqrt(e.poder));
    }
  },
  garras(state, b, o, e) {
    feriuNoChoque(state, b, o, e);
    if (e.feitos >= e.n || e.t < e.feitos * GOLPES.garras.cada) return;
    e.feitos++;
    correr(b, rumoAo(b, o), P.specialRush * GOLPES.garras.vel);
    b.bote = { tipo: 'rapida', t: GOLPES.garras.cada, forca: 1 };
    state.events.push({ type: 'golpePasso', slot: b.slot, forma: 'garras', n: e.feitos });
  },
  mergulho(state, b, o, e) {
    const G = GOLPES.mergulho;
    if (e.t < e.sobe) {
      const u = e.t / e.sobe;
      b.alto = Math.max(1, e.altura * (1 - (1 - u) ** 2));
      b.vz = 0;
      b.vx *= 0.93;
      b.vy *= 0.93;
      return;
    }
    const falta = e.dura - e.t;
    if (falta > DT / 2) {
      b.alto = Math.max(1, e.altura * (falta / G.cai) ** 0.7);
      b.vz = 0;
      const v = Math.min(3200, Math.hypot(o.x - b.x, o.y - b.y) / Math.max(DT, falta));
      correr(b, Math.atan2(o.y - b.y, o.x - b.x), v);
      return;
    }
    b.alto = 0;
    b.vz = 0;
    const dir = Math.atan2(o.y - b.y, o.x - b.x);
    const perto = Math.hypot(o.x - b.x, o.y - b.y) < (b.r + o.r) * G.alcance;
    b.vx *= 0.15;
    b.vy *= 0.15;
    state.events.push({ type: 'land', slot: b.slot, queda: 1500 });
    if (perto && acertar(state, b, o, { dano: G.dano * e.poder, empurra: G.empurra * e.poder, sobe: G.levanta, dir, fura: e.fura })) avisar(state, b, o, 'mergulho', 1);
    else {
      // Caiu no chão vazio: quica torta e perde giro.
      b.tx += Math.cos(dir) * G.erro;
      b.ty += Math.sin(dir) * G.erro;
      b.spin -= GOLPES.unidade;
      abrirGuarda(state, b, ESTRATEGIA.abre.errou);
    }
  },
  tornado(state, b, o, e) {
    const G = GOLPES.tornado;
    const c = e.caca ?? b;
    if (e.caca) { // pesado: acelera devagar atrás da outra, e quem corre em volta e troca de lado escapa
      const m = Math.hypot(o.x - c.x, o.y - c.y) || 1;
      const A = G.caca;
      c.vx += ((o.x - c.x) / m) * A.acelera * DT;
      c.vy += ((o.y - c.y) / m) * A.acelera * DT;
      const v = Math.hypot(c.vx, c.vy);
      if (v > A.vel) { c.vx *= A.vel / v; c.vy *= A.vel / v; }
      c.x += c.vx * DT;
      c.y += c.vy * DT;
    }
    if (!vivo(o) || o.air > 0 || o.castigo) return; // presa na parede dele, quem a leva é o castigo
    const dx = c.x - o.x;
    const dy = c.y - o.y;
    const d = Math.hypot(dx, dy) || 1;
    const fora = e.dura - e.t <= DT;
    if (d > e.raio) return;
    if (d < GOLPES.tornado.pega * e.raio && castigar(state, b, o, e)) return;
    const forte = ((o.guard ? 0.45 : 1) / Math.max(1, firmeza(o))) * Math.min(1.3, 1 / Math.sqrt(o.kind.mass)) * e.poder;
    if (fora) {
      if (acertar(state, b, o, { dano: 1, empurra: G.arremesso * e.poder, sobe: G.levanta, dir: Math.atan2(-dy, -dx) })) avisar(state, b, o, 'tornado', 1);
      return;
    }
    const f = forte * (1.2 - d / e.raio) * DT;
    o.vx += (dx / d) * G.puxa * f - (dy / d) * b.dir * G.roda * f;
    o.vy += (dy / d) * G.puxa * f + (dx / d) * b.dir * G.roda * f;
    if (!o.guard) o.spin -= G.dreno * GOLPES.unidade * e.poder * DT;
  },
  projetil(state, b, o, e) {
    const G = GOLPES.projetil;
    if (e.feitos < e.n && e.t >= e.feitos * G.cada) {
      const abre = e.n > 1 ? (e.feitos / (e.n - 1) - 0.5) * 2 * (e.abre ?? 0.35) : 0;
      const a = rumoAo(b, o) + abre;
      e.tiros.push({ x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, a, vive: G.vive });
      e.feitos++;
      state.events.push({ type: 'golpePasso', slot: b.slot, forma: 'projetil', n: e.feitos });
    }
    for (const q of e.tiros) {
      if (q.vive <= 0) continue;
      q.vive -= DT;
      q.x += Math.cos(q.a) * G.vel * DT;
      q.y += Math.sin(q.a) * G.vel * DT;
      if (Math.hypot(o.x - q.x, o.y - q.y) > o.r + e.raio || o.alto > 40) continue;
      if (!acertar(state, b, o, { dano: G.dano * e.poder, empurra: G.empurra * e.poder, dir: q.a })) continue;
      q.vive = 0;
      avisar(state, b, o, 'projetil', Math.min(1, 0.4 * e.poder), q.a);
    }
  },
  onda(state, b, o, e) {
    const G = GOLPES.onda;
    if (e.foi || e.t < G.espera) return;
    e.foi = true;
    state.events.push({ type: 'golpePasso', slot: b.slot, forma: 'onda', raio: e.raio });
    const d = Math.hypot(o.x - b.x, o.y - b.y);
    if (d > e.raio) return;
    const k = 1 - 0.6 * (d / e.raio);
    if (acertar(state, b, o, { dano: G.dano * e.poder, empurra: G.empurra * e.poder * k, dir: Math.atan2(o.y - b.y, o.x - b.x) })) avisar(state, b, o, 'onda', k);
  },
  campo(state, b, o, e) {
    const G = GOLPES.campo;
    if (!vivo(o) || o.air > 0) return;
    if (e.alvo !== 'arena' && e.alvo !== 'oponente' && Math.hypot(o.x - b.x, o.y - b.y) > e.raio) return;
    if (e.t > G.pega) castigar(state, b, o, e); // o campo avisa antes: dá tempo de defender ou pular
    if (o.castigo?.prende) return;
    const forte = e.poder * (o.guard ? 0.5 : 1) * (e.alvo === 'arena' ? 0.75 : 1);
    const f = Math.exp(-(e.freia ?? G.freia) * forte * DT);
    o.vx *= f;
    o.vy *= f;
    o.spin -= G.dreno * (e.dreno ?? 1) * forte * GOLPES.unidade * DT;
    o.tx += Math.cos(e.t * 9) * G.balanca * forte * DT;
    o.ty += Math.sin(e.t * 9) * G.balanca * forte * DT;
  },
  centro(state, b) {
    const f = Math.exp(-3 * DT);
    b.vx = b.vx * f - b.x * 14 * DT;
    b.vy = b.vy * f - b.y * 14 * DT;
  },
  respiro(state, b, o, e) {
    if (state.golpeBateu) {
      e.t = e.dura;
      b.effects = b.effects.filter((x) => !x.giro || x.fx === 'fera');
    }
  },
};

// Depois dos comandos e antes da física. `bateu`: houve um choque no tick anterior.
export function passoDosGolpes(state) {
  const [a, b] = state.beys;
  for (const [x, o] of [[a, b], [b, a]]) {
    const e = x.golpe;
    if (!e) continue;
    if (!vivo(x)) { x.golpe = null; continue; }
    if (x.exposta > 0 && ['investida', 'garras'].includes(e.forma)) { x.golpe = null; continue; } // levou um aparo no meio
    e.t += DT;
    PASSO[e.forma]?.(state, x, o, e);
    if (x.golpe !== e || e.t < e.dura) continue;
    x.golpe = null;
    if (e.depois && vivo(o)) comecar(state, x, o, { forma: e.depois, poder: e.poder * 0.85, nome: e.nome, papel: e.papel }, null);
  }
  state.golpeBateu = false;
}
