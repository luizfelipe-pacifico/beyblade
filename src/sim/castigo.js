// O castigo (D-253): o que o golpe do anime faz com a bey que ele pega. Cada um leva a vítima por um caminho próprio, em vez do
// mesmo empurrão para todos. Determinístico; distâncias em unidades da arena. A guarda e a esquiva impedem que ele comece.
import { feraDaBey } from '../content/especiais.js';
import { ARENA_RADIUS as R, DT, PHYSICS as P, TILT } from './constants.js';
import { desequilibrar } from './desequilibrio.js';
import { erguer, seguraNoChao } from './firmeza.js';
import { situacao } from './habitos.js';

export const CASTIGO = {
  unidade: 0.015, // giro de uma unidade de dano, a mesma dos golpes (D-143)
  folga: 3.5, // s sem poder ser presa de novo: um castigo não emenda no outro
  luta: 0.7, // quem segura o direcional para longe sai mais cedo e voa menos
  firme: 0.6, // a bey plantada fica presa por menos tempo
  beira: 0.86,
  aviso: 0.4, // s de golpe antes de prender quem está firme: 180 de 372 pegavam em menos de 0,35 s, sem dar tempo de reagir
  firmada: 0.6, // quem não estava aberta, sem fôlego nem acabou de apanhar aguenta: o golpe inteiro é de quem leu antes (D-261)
  // dura: s presa. dano: unidades no total. Os que não têm `solta` deixam a bey com o comando na mão.
  orbita: { dura: 1.7, dano: 1.3, alto: 205, raio: [80, 180], gira: 8.5, joga: 1150 },
  cobras: { dura: 1.9, dano: 1.6, alto: 190, lado: 120, vezes: 3, joga: 550, sobe: 800 },
  queima: { dura: 2.4, dano: 1.2, folego: 0.12, joga: 620, sobe: 1100 },
  penas: { dura: 2.4, dano: 0.7, raio: 85, sobe: 1950 },
  tombo: { dura: 0.85, dano: 0.6, alto: 185, joga: 380, barra: 0.2 },
  cerco: { lado: 620, sobe: 260, ceu: 1950, fora: 450 },
  prensa: { dura: 2.1, dano: 1.5, bambo: 0.75, surfa: 0.9 },
  coluna: { dura: 1.1, dano: 0.7, alto: 170, leva: 520, joga: 800 },
  cristal: { dura: 1.9, nevoa: 0.4, alto: 22, dano: 1.4, joga: 850, sobe: 450, bambo: 0.7 },
  erupcao: { dura: 0.95, dano: 0.8, segundo: 0.4, saltos: [75, 200], escudo: 0.35, joga: 380 },
  arrasta: { dura: 0.7, dano: 0.8, vel: 1050, sai: 650 },
  espiral: { dura: 1.25, dano: 0.9, alto: 170, raio: 190, gira: 9, joga: 700, bambo: 1 },
  ergue: { dura: 1.5, dano: 0.6, alto: 230, cai: 1300 },
  trevas: { dura: 2.2, dano: 1.8, raio: 170, gira: 5, bate: [0.45, 0.85, 1.25, 1.65], joga: 1150, bambo: 0.9 },
};
const LIVRES = ['queima', 'penas'];
const NO_CHAO = ['prensa', 'cristal', 'arrasta', 'queima', 'penas', 'cerco'];

const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const ligar = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
const vivo = (b) => b.state === 'active';
const serra = (x) => 1 - 4 * Math.abs((((x + 0.25) % 1) + 1) % 1 - 0.5); // zigue-zague de quina viva, de -1 a 1
/** Guarda aberta, sem fôlego ou apanhando agora: é quando o golpe pega inteiro (D-261). */
export const indefesa = (state, o) => o.exposta > 0 || o.cansada || situacao(state, o) === 'apanhou';
export const presa = (b) => Boolean(b.castigo?.prende);

const tirar = (o, c, unidades) => { o.spin -= unidades * CASTIGO.unidade * c.forca; };
const tombar = (o, a, k) => { o.tx = Math.cos(a) * k * TILT.max; o.ty = Math.sin(a) * k * TILT.max; };
function por(o, x, y, alto) {
  const d = Math.hypot(x, y);
  const k = d > CASTIGO.beira * R ? (CASTIGO.beira * R) / d : 1;
  Object.assign(o, { x: x * k, y: y * k, vx: 0, vy: 0, vz: 0, alto: Math.max(0, alto) });
}
const jogar = (o, a, v, vz = 0) => Object.assign(o, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.max(o.vz, vz), alto: vz > 0 ? Math.max(1, o.alto) : o.alto });

/** O golpe `e` de `b` pegou em `o`. `dir`: para onde ele ia. Devolve se o castigo começou. */
export function castigar(state, b, o, e, dir = Math.atan2(o.y - b.y, o.x - b.x)) {
  const tipo = e.castigo;
  if (!tipo || !vivo(o) || o.guard || o.invuln > 0 || o.air > 0 || o.voo || o.levada || o.castigo || state.suprema) return false;
  const forca = Math.min(1.3, (e.poder ?? 1) * (indefesa(state, o) ? 1 : CASTIGO.firmada));
  if (!indefesa(state, o) && e.t < CASTIGO.aviso) return false; // firme, ela precisa de tempo para responder
  if (tipo === 'cerco') return cercar(state, b, o, e, dir, forca);
  if (e.castigou || o.castigoFolga > 0) return false;
  e.castigou = true;
  const G = CASTIGO[tipo];
  const segura = seguraNoChao(o) && !NO_CHAO.includes(tipo);
  o.castigo = {
    tipo, de: b.slot, t: 0, dura: G.dura * Math.min(1.1, 0.35 + 0.65 * forca) * (segura ? CASTIGO.firme : 1), forca, dir, prende: !LIVRES.includes(tipo), tick: state.tick,
    x: o.x, y: o.y, alto: o.alto, a: Math.atan2(o.y - b.y, o.x - b.x), d: Math.hypot(o.x - b.x, o.y - b.y), gira: b.dir, angulo: o.angle, bateu: 0, lutou: 0,
  };
  if (o.castigo.prende) Object.assign(o, { golpe: null, bote: null, guard: false, attackCharge: 0, monta: null });
  state.events.push({ type: 'castigo', slot: b.slot, alvo: o.slot, tipo, x: o.x, y: o.y });
  COMECO[tipo]?.(state, b, o, o.castigo, G);
  return true;
}

// Garras: cada uma vem de um lado, e a última manda para o céu (GR ep. 7). Não prende: entre uma e outra dá para defender.
function cercar(state, b, o, e, dir, forca) {
  const G = CASTIGO.cerco;
  const ultima = e.forma !== 'garras' ? e.forma !== 'aura' : e.feitos >= e.n;
  e.lado = -(e.lado ?? (o.dir || 1));
  if (ultima) {
    jogar(o, dir, G.fora * forca);
    erguer(o, G.ceu * Math.sqrt(forca));
  } else {
    const a = dir + (e.lado * Math.PI) / 2.4;
    o.vx += Math.cos(a) * G.lado * forca;
    o.vy += Math.sin(a) * G.lado * forca;
    erguer(o, G.sobe);
  }
  state.events.push({ type: 'castigo', slot: b.slot, alvo: o.slot, tipo: 'cerco', ultima, x: o.x, y: o.y });
  return true;
}

const COMECO = {
  erupcao(state, b, o, c) { c.leve = !seguraNoChao(o); },
  // T1 ep. 5, 7 e VF ep. 35: a pancada em chamas manda a outra para longe, e ela continua queimando.
  // Nunca mais fraca que a pancada do próprio golpe.
  queima(state, b, o, c, G) { jogar(o, c.dir, Math.max(G.joga * c.forca, Math.hypot(o.vx, o.vy))); erguer(o, G.sobe * Math.sqrt(c.forca)); },
  tombo(state, b, o, c, G) {
    c.leve = !seguraNoChao(o);
    const leva = Math.min(o.special, G.barra * c.forca);
    o.special -= leva;
    b.special = Math.min(1, b.special + leva);
    jogar(o, c.dir, G.joga);
    tirar(o, c, G.dano);
  },
};

// `u`: de 0 a 1, quanto do castigo já passou.
const PASSO = {
  orbita(state, b, o, c, G, u) {
    const fim = b.golpe?.forma === 'tornado' ? b.golpe.caca ?? b : null;
    if (fim) Object.assign(c, { cx: fim.x, cy: fim.y });
    else if (c.cx === undefined) Object.assign(c, { cx: c.x - Math.cos(c.a) * c.d, cy: c.y - Math.sin(c.a) * c.d });
    const a = c.a + c.gira * G.gira * c.t * (0.6 + 0.4 * u);
    const r = ligar(c.d, ligar(G.raio[0], G.raio[1], u), c.t / 0.35);
    por(o, c.cx + Math.cos(a) * r, c.cy + Math.sin(a) * r, ligar(c.alto, G.alto * suave(u), c.t / 0.2));
    tombar(o, a, 0.8);
    c.sai = a + c.gira * 0.9;
  },
  cobras(state, b, o, c, G, u) {
    const s = serra(u * G.vezes);
    const l = s * G.lado * (1 - 0.6 * u);
    por(o, c.x + Math.cos(c.dir) * 90 * u - Math.sin(c.dir) * l, c.y + Math.sin(c.dir) * 90 * u + Math.cos(c.dir) * l, G.alto * suave(u * 1.3));
    tombar(o, c.dir + Math.PI / 2, s);
  },
  queima(state, b, o, c, G) {
    if (o.invuln > 0) { c.t = c.dura; return; }
    o.folego = Math.max(0, o.folego - (G.folego / G.dura) * DT);
  },
  penas(state, b, o, c, G) {
    if (o.alto > 60 || o.air > 0) { c.t = c.dura; return; } // pulou a cerca
    if (state.chocou && c.t > 0.1) { c.lanca = true; c.t = c.dura; return; }
    const [dx, dy] = [o.x - c.x, o.y - c.y];
    const d = Math.hypot(dx, dy);
    if (d <= G.raio) return;
    const [ux, uy] = [dx / d, dy / d];
    o.x = c.x + ux * G.raio;
    o.y = c.y + uy * G.raio;
    const v = o.vx * ux + o.vy * uy;
    if (v > 0) { o.vx -= 1.5 * v * ux; o.vy -= 1.5 * v * uy; }
  },
  // A cambalhota é no ar, do começo ao fim: com um empurrão só, ela voltava ao chão em 0,2 s e virava escondida na chama.
  tombo(state, b, o, c, G, u) {
    Object.assign(o, { alto: ligar(c.alto, 0, u) + G.alto * Math.sqrt(c.forca) * (c.leve ? 1 : CASTIGO.firme) * Math.sin(Math.PI * u), vz: 0 });
    tombar(o, c.dir + u * Math.PI * 2, 1);
  },
  prensa(state, b, o, c, G, u) {
    const treme = 2.5 * Math.sin(c.t * 47);
    por(o, c.x + treme, c.y - treme, 0);
    tombar(o, c.t * 11, 0.25 + 0.35 * u);
  },
  coluna(state, b, o, c, G, u) {
    por(o, c.x + Math.cos(c.dir) * G.leva * suave(u) * c.forca, c.y + Math.sin(c.dir) * G.leva * suave(u) * c.forca, G.alto * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5));
    tombar(o, c.dir + c.t * 6, 0.7);
  },
  cristal(state, b, o, c, G) {
    const n = suave(c.t / G.nevoa);
    por(o, c.x, c.y, G.alto * suave((c.t - G.nevoa) / 0.3));
    tombar(o, c.dir, 0.9 * n);
    if (c.t < G.nevoa) { c.angulo = o.angle; return; }
    o.angle = c.angulo; // parada dentro do gelo
    if (state.chocou && c.t > G.nevoa + 0.15) { c.quebrou = true; c.t = c.dura; }
  },
  erupcao(state, b, o, c, G, u) {
    // As lajes a carregam: um salto baixo e outro alto. Só com o empurrão ela subia 26 mm e parecia não sair do chão.
    const corte = (G.segundo * c.dura) / G.dura;
    const n = c.t < corte ? 0 : 1;
    const k = n ? (c.t - corte) / (c.dura - corte) : c.t / corte;
    const peso = Math.sqrt(c.forca) * (c.leve ? 1 : CASTIGO.firme);
    Object.assign(o, { alto: G.saltos[n] * peso * Math.sin(Math.PI * Math.min(1, k)), vz: 0 });
    tombar(o, c.dir + u * 7, 0.7);
    if (c.bateu > n) return;
    jogar(o, c.dir, G.joga * c.forca * (0.5 + 0.5 * n));
    o.shield = Math.max(0, o.shield - G.escudo * 0.5);
    bater(state, o, c, 0);
  },
  arrasta(state, b, o, c, G, u) {
    const v = G.vel * (1 - 0.35 * u) * Math.sqrt(c.forca);
    Object.assign(o, { vx: Math.cos(c.dir) * v, vy: Math.sin(c.dir) * v, vz: 0, alto: 0 });
    if (Math.hypot(o.x, o.y) > 0.8 * R && o.x * o.vx + o.y * o.vy > 0) c.t = c.dura; // na borda, o vento a larga
    tombar(o, c.dir + Math.PI / 2, 1);
  },
  espiral(state, b, o, c, G, u) {
    const a = c.dir + c.gira * G.gira * c.t;
    const r = G.raio * u;
    por(o, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, G.alto * suave(u * 1.2));
    tombar(o, a * 1.7, 1);
    c.sai = a + (c.gira * Math.PI) / 2;
  },
  ergue(state, b, o, c, G, u) {
    const a = c.gira * c.t * 9;
    por(o, c.x + Math.cos(a) * 32 * u, c.y + Math.sin(a) * 32 * u, G.alto * suave(u / 0.75));
    tombar(o, a, 0.6);
  },
  trevas(state, b, o, c, G, u) {
    const a = c.dir + c.gira * G.gira * c.t + c.bateu * 1.9; // cada pancada a joga para outro canto do redemoinho
    const [x, y] = [c.x + Math.cos(a) * G.raio * suave(u * 3), c.y + Math.sin(a) * G.raio * suave(u * 3)];
    const k = 1 - Math.exp(-16 * DT);
    por(o, ligar(o.x, x, k), ligar(o.y, y, k), 40 + 100 * Math.max(0, 1 - (c.t - (c.ultima ?? -9)) / 0.4));
    tombar(o, a, 0.8);
    if (c.t < (G.bate[c.bateu] ?? 99) * (c.dura / G.dura)) return;
    c.ultima = c.t;
    bater(state, o, c, G.dano / 8);
  },
};
function bater(state, o, c, dano) {
  c.bateu++;
  tirar(o, c, dano);
  state.events.push({ type: 'castigoPancada', slot: c.de, alvo: o.slot, tipo: c.tipo, n: c.bateu, x: o.x, y: o.y });
}

const FIM = {
  orbita(state, b, o, c, G, k) {
    jogar(o, c.sai ?? c.dir, G.joga * k, 200);
    if (b.golpe?.forma === 'tornado') b.golpe.t = b.golpe.dura; // já arremessou: o tornado se desfaz
  },
  cobras(state, b, o, c, G, k) { jogar(o, c.dir, G.joga * k, G.sobe * k); if (b.golpe?.forma === 'tornado') b.golpe.t = b.golpe.dura; },
  penas(state, b, o, c, G, k) { if (c.lanca) { jogar(o, c.dir, 120); erguer(o, G.sobe * Math.sqrt(k)); } },
  prensa(state, b, o, c, G) {
    if (c.lutou > 0.3 && feraDaBey(state.defs[o.slot].id) === 'dragoon') { // GR ep. 25: a Dragoon sobe na onda e sai por cima
      const a = Math.atan2(o.y - b.y, o.x - b.x);
      jogar(o, a, G.surfa * P.maxSpeed, 650);
      state.events.push({ type: 'surfou', slot: o.slot, x: o.x, y: o.y });
    } else desequilibrar(state, o, G.bambo * c.forca, null);
  },
  coluna(state, b, o, c, G, k) { jogar(o, c.dir, G.joga * k); },
  cristal(state, b, o, c, G, k) {
    jogar(o, c.dir, G.joga * k, G.sobe);
    if (c.quebrou) tirar(o, c, 0.5);
    desequilibrar(state, o, G.bambo * c.forca, null);
  },
  arrasta(state, b, o, c, G, k) { if (Math.hypot(o.x, o.y) > 0.8 * R) jogar(o, c.dir, 0.6 * G.sai * k); else jogar(o, c.dir, G.sai * k); },
  espiral(state, b, o, c, G, k) { jogar(o, c.sai ?? c.dir, G.joga * k); desequilibrar(state, o, G.bambo * c.forca, null); },
  ergue(state, b, o, c, G) { o.vz = -G.cai; },
  trevas(state, b, o, c, G, k) { jogar(o, Math.atan2(o.y - b.y, o.x - b.x), G.joga * k, 300); desequilibrar(state, o, G.bambo * c.forca, null); },
};

// Depois dos golpes e dos poderes, antes do movimento: a última palavra sobre onde a vítima está é do castigo.
export function passoDosCastigos(state, inputs) {
  for (const o of state.beys) {
    o.castigoFolga = Math.max(0, (o.castigoFolga ?? 0) - DT);
    const c = o.castigo;
    if (!c) continue;
    const b = state.beys[c.de];
    // Interrompido por outra cena (duelo, disputa, supremo) ou por outra coisa que a levou: larga sem arremessar.
    if (!vivo(o) || state.suprema || o.levada || o.voo || state.tick - c.tick > 1) { largar(state, o, c); continue; }
    c.tick = state.tick;
    const G = CASTIGO[c.tipo];
    const m = inputs?.[o.slot]?.move ?? { x: 0, y: 0 };
    const d = Math.hypot(o.x - b.x, o.y - b.y) || 1;
    const luta = c.prende && m.x * (o.x - b.x) + m.y * (o.y - b.y) > 0.35 * d;
    if (luta) c.lutou += DT;
    const dt = DT * (luta ? 1 + CASTIGO.luta : 1);
    c.t += dt;
    if (!['tombo', 'trevas'].includes(c.tipo)) tirar(o, c, (G.dano * DT) / G.dura);
    PASSO[c.tipo](state, b, o, c, G, Math.min(1, c.t / c.dura));
    if (c.t < c.dura) continue;
    FIM[c.tipo]?.(state, b, o, c, G, Math.min(1.15, c.forca) * (c.lutou > 0.3 ? CASTIGO.luta : 1));
    largar(state, o, c);
  }
}
function largar(state, o, c) {
  o.castigo = null;
  o.castigoFolga = CASTIGO.folga;
  state.events.push({ type: 'castigoFim', slot: c.de, alvo: o.slot, tipo: c.tipo, lancou: Boolean(c.lanca || c.quebrou), x: o.x, y: o.y });
}
