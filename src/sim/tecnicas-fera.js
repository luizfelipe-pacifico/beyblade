// Técnica do acelerador (D-152, D-156, docs/jogo/PODERES.md): com a fera em campo, segurar R2 e fazer o gesto dela carrega
// um poder maior. Cada um é uma maneira de vencer, com risco para quem faz e saída para quem leva. Determinístico.
import { feraDaBey } from '../content/especiais.js';
import { ARENA_RADIUS as R, DT, GRAVITY } from './constants.js';
import { desequilibrar } from './desequilibrio.js';
import { inclinar, noChao } from './eixo.js';
import { empurraoNaAncora, erguer, firmeza, seguraNoChao } from './firmeza.js';

// gesto: parado (direcional solto), circulo (curva fechada e rápida), embalada (acelerador cheio, vale no próximo choque)
// ou salto (cair de um pulo com o acelerador cheio).
// Furacão gigante (D-168, D-176): a Dragoon parada no centro com R2. Nasce logo, cresce e dura enquanto segurar; gasta
// giro e fôlego dela. Um choque só interrompe antes de nascer.
// centro: metade da arena (D-237). Com 22%, o próprio acelerador a tirava do círculo antes de o gesto pegar.
export const GIGANTE = { centro: 0.5, nasce: 0.9, cresce: 2.2, raio: 850, puxa: [3000, 6000], pega: 165, leva: 1.2, alto: 1150, joga: 1350, giro: 0.035, descanso: 1.6, protege: 0.35, gasta: 0.034, folego: 0.14, espera: 7 };

// Furacão invertido (D-174): a Dragoon pula na mureta com R2, sobe ao céu, vira de ponta-cabeça e faz o furacão para baixo.
// Quem é levado cai tonto no centro dele, e ela mergulha de ponta. O golpe mais forte dela; no vazio, fica aberta.
export const INVERTIDO = {
  borda: 0.8, turbo: 0.45, alto: 640, sobe: 0.8, centro: 0.4, anda: 380, dura: 4.5, raio: 1250, puxa: 5200, pega: 135, leva: 1.1, larga: 520,
  espera: 14, mira: 1.7, cai: 0.24, bambo: 0.95, golpe: { raio: 170, empurra: 1500, vz: 1500, giro: 0.11 }, quebra: 0.6, errou: 1.5, folego: 0.45, gasta: 0.07, // giro que ela paga para subir (D-188)
};

export const TECNICAS = {
  dranzer: { gesto: 'parado', carga: 1.1, espera: 6, alto: 520, sobe: 0.75, mira: 2.4, anda: 950, alcance: 620, cai: 0.2, raio: 165, empurra: 1500, vz: 1750, giro: 0.026, quebra: 0.5, errou: 1.1 },
  dragoon: { gesto: 'circulo', carga: 1.2, espera: 7, dura: 3.4, raio: 400, puxa: 4200, pega: 120, leva: 0.95, alto: 640, joga: 950, giro: 0.02 },
  'black-dranzer': { gesto: 'parado', carga: 1.4, espera: 8, raio: 420, giro: 0.026, volta: 0.5, barra: 0.12 },
  zeus: { gesto: 'parado', carga: 1.5, espera: 9, dura: 3, puxa: 3400, giro: 0.022, folego: 0.35 },
  draciel: { gesto: 'parado', carga: 1.2, espera: 8, vel: 1100, faixa: 60, empurra: 1250, vz: 700, giro: 0.02 },
  'gaia-dragoon': { gesto: 'salto', espera: 5, vel: 1300, faixa: 70, empurra: 900, vz: 1100, giro: 0.02 },
  driger: { gesto: 'embalada', espera: 5, golpes: 3, cada: 0.16, giro: 0.009, empurra: 420 },
  galeon: { gesto: 'embalada', espera: 5, empurra: 1500, vz: 1000, giro: 0.055 },
  wolborg: { gesto: 'embalada', espera: 7, congela: 1.1, giro: 0.02 },
  falborg: { gesto: 'embalada', espera: 6, empurra: 1100, vz: 1500, giro: 0.022 },
  griffolyon: { gesto: 'embalada', espera: 6, empurra: 700, vz: 1700, giro: 0.038 },
};

// Cair custa giro pela altura; o pulo simples, quase nada. Quem tem asas ou voa no anime cai melhor (D-156).
export const QUEDA = { porMetro: 0.045, teto: 0.045, pulo: 0.0003, voa: 0.6, voando: 0.3 };
const VOAM = new Set(['dragoon', 'dranzer', 'black-dranzer', 'gaia-dragoon', 'falborg', 'griffolyon', 'zeus']);
export function custoDaQueda(b, fera, vel) {
  const asas = !VOAM.has(fera) ? 1 : b.poder ? QUEDA.voando : QUEDA.voa;
  return Math.min(QUEDA.teto, (vel * vel) / (2 * GRAVITY) / 1000 * QUEDA.porMetro) * asas * (1 + (b.tropeco ?? 0));
}

const segura = (o) => (o.invuln > 0 ? 0 : o.guard ? 0.5 : 1);
const rumo = (b, o) => { const d = Math.hypot(o.x - b.x, o.y - b.y) || 1; return [(o.x - b.x) / d, (o.y - b.y) / d, d]; };

function atingir(state, b, o, G, ux, uy, k = 1) {
  const s = segura(o) * k * olhoDoFuracao(o);
  if (!s) return false;
  o.vx += ux * (G.empurra ?? 0) * s * empurraoNaAncora(o);
  o.vy += uy * (G.empurra ?? 0) * s * empurraoNaAncora(o);
  if (G.vz) erguer(o, G.vz * Math.sqrt(s));
  o.spin -= G.giro * s;
  inclinar(o, ux, uy, 0.4 * s);
  state.events.push({ type: 'tecnicaAcerta', slot: b.slot, alvo: o.slot, forca: s, x: o.x, y: o.y });
  return true;
}
const soltar = (state, b, mais) => {
  b.soltouTecnica = true; // a dica do painel já cumpriu o papel nesta rodada (O-23)
  state.events.push({ type: 'tecnicaFera', slot: b.slot, x: b.x, y: b.y, ...mais });
};
// O furacão gigante protege quem está no olho dele, mas gasta o giro dela (D-175).
export const olhoDoFuracao = (b) => (b.poder?.furacao?.gigante ? GIGANTE.protege : 1);
const onda = (b, G) => ({ x: b.x, y: b.y, r: 0, pegou: false, G });

const FAZ = {
  // Sobe no tornado de fogo, mira do alto e cai em cima.
  dranzer(state, b, o, p, G) { b.voo = { fase: 'sobe', t: 0, x: b.x, y: b.y, ox: b.x, oy: b.y }; },
  dragoon(state, b, o, p, G) { p.furacao = { t: 0, preso: 0 }; },
  'black-dranzer'(state, b, o, p, G) {
    const [ux, uy, d] = rumo(b, o);
    if (d > G.raio || !atingir(state, b, o, { giro: G.giro, empurra: 300 }, ux, uy)) return;
    b.spin = Math.min(1, b.spin + G.giro * G.volta * segura(o));
    const leva = Math.min(o.special, G.barra);
    o.special -= leva;
    b.special = Math.min(1, b.special + leva);
  },
  zeus(state, b, o, p) { p.eclipse = { t: 0 }; },
  draciel(state, b, o, p, G) { p.onda = onda(b, G); },
  'gaia-dragoon'(state, b, o, p, G) { p.onda = onda(b, G); },
  driger(state, b, o, p, G) { p.rajada = { faltam: G.golpes, t: G.cada }; },
  galeon(state, b, o, p, G) { const [ux, uy] = rumo(b, o); atingir(state, b, o, G, ux, uy); },
  wolborg(state, b, o, p, G) { if (segura(o) === 1) { o.congelada = G.congela; atingir(state, b, o, { giro: G.giro }, 0, 0); } },
  falborg(state, b, o, p, G) { const [ux, uy] = rumo(b, o); atingir(state, b, o, G, ux, uy); },
  griffolyon(state, b, o, p, G) { const [ux, uy] = rumo(b, o); atingir(state, b, o, G, ux, uy); },
};

// O voo da Dranzer. Enquanto dura, a bey não encosta em ninguém e só o direcional e o ataque valem.
function voar(state, b, o, inp, G) {
  const v = b.voo;
  v.t += DT;
  Object.assign(b, { vx: 0, vy: 0, vz: 0, turbo: 1 });
  if (v.fase !== 'cai') {
    const m = inp?.move ?? { x: 0, y: 0 };
    v.x += m.x * G.anda * DT;
    v.y += m.y * G.anda * DT;
    const d = Math.hypot(v.x - v.ox, v.y - v.oy);
    if (d > G.alcance) { v.x = v.ox + ((v.x - v.ox) * G.alcance) / d; v.y = v.oy + ((v.y - v.oy) * G.alcance) / d; }
    const r = Math.hypot(v.x, v.y);
    if (r > 0.88 * R) { v.x *= (0.88 * R) / r; v.y *= (0.88 * R) / r; }
    const k = Math.min(1, v.t / G.sobe);
    b.alto = Math.max(1, G.alto * k * (2 - k));
    // Na tela a bey se inclina para a marca.
    [b.tx, b.ty] = [((v.x - v.ox) / G.alcance) * 0.6, ((v.y - v.oy) / G.alcance) * 0.6];
    if (v.t > G.sobe && (!inp?.held?.acelera || inp?.held?.attack || v.t > G.sobe + G.mira)) Object.assign(v, { fase: 'cai', t: 0 });
    return;
  }
  const k = Math.min(1, v.t / G.cai);
  b.x = v.ox + (v.x - v.ox) * k;
  b.y = v.oy + (v.y - v.oy) * k;
  b.alto = Math.max(1, G.alto * (1 - k * k));
  if (k < 1) return;
  Object.assign(b, { voo: null, alto: 0, vz: 0 });
  const [ux, uy, d] = rumo(b, o);
  const acertou = o.state === 'active' && o.alto < 60 && d < G.raio + o.r;
  const guardava = o.guard;
  state.events.push({ type: 'quedaDeFogo', slot: b.slot, x: b.x, y: b.y, acertou: acertou && segura(o) > 0 });
  if (acertou && atingir(state, b, o, G, d < 5 ? 1 : ux, d < 5 ? 0 : uy, 1 - 0.35 * (d / (G.raio + o.r)))) {
    if (guardava) o.shield = Math.max(0, o.shield - G.quebra);
    b.vx = -ux * 200;
    b.vy = -uy * 200;
  } else b.exposta = Math.max(b.exposta, G.errou); // no vazio: fica aberta no chão
}

// No céu: sobe da mureta, puxa de cima, larga quem pegou no centro e mergulha.
function inverter(state, b, o, inp) {
  const G = INVERTIDO;
  const v = b.voo;
  v.t += DT;
  Object.assign(b, { vx: 0, vy: 0, vz: 0, air: 0, turbo: 1 });
  const fase = (nome) => Object.assign(v, { fase: nome, t: 0 });
  const [dx, dy] = [o.x - v.x, o.y - v.y];
  const d = Math.hypot(dx, dy) || 1;
  if (v.fase === 'sobe') {
    const k = Math.min(1, v.t / G.sobe);
    const s = k * k * (3 - 2 * k);
    b.x = v.ox + (v.x - v.ox) * s;
    b.y = v.oy + (v.y - v.oy) * s;
    b.alto = Math.max(1, G.alto * k * (2 - k));
    if (k === 1) { fase('suga'); soltar(state, b, { invertido: true }); }
    return;
  }
  if (v.fase === 'suga' || v.fase === 'mira') {
    const m = inp?.move ?? { x: 0, y: 0 };
    v.x += m.x * G.anda * DT;
    v.y += m.y * G.anda * DT;
    const r = Math.hypot(v.x, v.y);
    if (r > 0.7 * R) { v.x *= (0.7 * R) / r; v.y *= (0.7 * R) / r; }
    Object.assign(b, { x: v.x, y: v.y, alto: G.alto });
  }
  if (v.fase === 'suga') {
    if (v.preso) {
      v.preso += DT;
      const k = Math.min(1, v.preso / G.leva);
      v.a += b.dir * (8 + 5 * k) * DT;
      const raio = 110 * (1 - k) + 12; // a espiral fecha: ela cai no centro
      Object.assign(o, { x: v.x + Math.cos(v.a) * raio, y: v.y + Math.sin(v.a) * raio, vx: 0, vy: 0, vz: 0, alto: Math.max(1, G.larga * k), levada: true });
      if (k < 1) return;
      Object.assign(o, { levada: false, vz: 0 });
      desequilibrar(state, o, G.bambo, null);
      v.pegou = true;
      fase('mira');
      return;
    }
    if (v.t > G.dura || inp?.pressed?.attack) return void fase(inp?.pressed?.attack ? 'cai' : 'mira');
    const s = segura(o);
    if (o.state !== 'active' || !noChao(o) || !s || d > G.raio) return;
    const k = (s * DT * G.puxa * (1 - 0.6 * (d / G.raio))) / Math.max(1, firmeza(o));
    o.vx -= (dx / d) * k;
    o.vy -= (dy / d) * k;
    if (d < G.pega && s === 1 && !seguraNoChao(o)) Object.assign(v, { preso: DT, a: Math.atan2(dy, dx) });
    return;
  }
  if (v.fase === 'mira') {
    // Tonto no olho do furacão: por um instante quase não sai do lugar. É a brecha do mergulho.
    if (v.pegou && v.t < 1 && o.invuln <= 0) { o.vx -= (o.vx * 9 + dx * 14) * DT; o.vy -= (o.vy * 9 + dy * 14) * DT; }
    if (v.t > G.mira || (inp?.pressed?.attack && v.t > 0.1)) fase('cai');
    return;
  }
  const k = Math.min(1, v.t / G.cai);
  Object.assign(b, { x: v.x, y: v.y, alto: Math.max(1, G.alto * (1 - k * k)) });
  if (k < 1) return;
  Object.assign(b, { voo: null, alto: 0 });
  const acertou = o.state === 'active' && o.alto < 140 && d < G.golpe.raio + o.r;
  const guardava = o.guard;
  state.events.push({ type: 'quedaDeFogo', slot: b.slot, x: b.x, y: b.y, acertou: acertou && segura(o) > 0 });
  if (acertou && atingir(state, b, o, G.golpe, d < 5 ? 1 : dx / d, d < 5 ? 0 : dy / d, 1 - 0.3 * (d / (G.golpe.raio + o.r)))) {
    if (guardava) o.shield = Math.max(0, o.shield - G.quebra);
    b.vx = (-dx / d) * 220;
    b.vy = (-dy / d) * 220;
  } else b.exposta = Math.max(b.exposta, G.errou);
}

// Pular na mureta com o acelerador apertado, com a fera em campo.
function subirNaMureta(state, b, p, inp) {
  const G = INVERTIDO;
  const r = Math.hypot(b.x, b.y);
  if (p.furacao || p.esperaCeu > 0 || b.state !== 'active' || !(b.air > 0) || !inp?.held?.acelera || b.turbo < G.turbo || b.cansada || r < G.borda * R || b.x * b.vx + b.y * b.vy <= 0) return false;
  b.voo = { invertido: true, fase: 'sobe', t: 0, ox: b.x, oy: b.y, x: (b.x / r) * G.centro * R, y: (b.y / r) * G.centro * R };
  p.esperaCeu = G.espera;
  p.carga = 0;
  b.folego = Math.max(0, b.folego - G.folego);
  b.spin = Math.max(0.03, b.spin - G.gasta);
  state.events.push({ type: 'mureta', slot: b.slot, x: b.x, y: b.y });
  return true;
}

// O furacão em volta da Dragoon puxa, levanta quem encosta e joga do alto.
function girarFuracao(state, b, o, p, G) {
  const f = p.furacao;
  if (f.G) G = f.G;
  f.t += DT;
  if (f.G) {
    f.gigante = 0.35 + 0.65 * Math.min(1, f.t / G.cresce);
    G = { ...G, puxa: G.puxa[0] + (G.puxa[1] - G.puxa[0]) * f.gigante, raio: G.raio * f.gigante };
    f.descansa = Math.max(0, (f.descansa ?? 0) - DT);
    b.spin -= G.gasta * DT;
    b.folego = Math.max(0, b.folego - G.folego * DT);
  }
  if (f.G) { b.vx = b.vx * (1 - 4 * DT) - b.x * 8 * DT; b.vy = b.vy * (1 - 4 * DT) - b.y * 8 * DT; } // fica no olho
  const [ux, uy, d] = rumo(b, o);
  if (f.preso) {
    f.preso += DT;
    const k = Math.min(1, f.preso / G.leva);
    f.a += b.dir * (7 + 6 * k) * DT;
    const r = 60 + 60 * k;
    Object.assign(o, { x: b.x + Math.cos(f.a) * r, y: b.y + Math.sin(f.a) * r, vx: 0, vy: 0, vz: 0, alto: Math.max(1, G.alto * k), levada: true });
    if (k < 1) return;
    o.levada = false;
    // Sai pelo lado do centro da arena para fora, sem escolher um bolso.
    Object.assign(o, { vx: Math.cos(f.a) * G.joga, vy: Math.sin(f.a) * G.joga, vz: 500 });
    o.spin -= G.giro;
    state.events.push({ type: 'tecnicaAcerta', slot: b.slot, alvo: o.slot, forca: 1, x: o.x, y: o.y });
    // O gigante continua enquanto ela segurar.
    if (f.G && !f.solta) Object.assign(f, { preso: 0, descansa: G.descanso });
    else { p.furacao = null; if (f.G) p.espera = G.espera; }
    return;
  }
  if (f.G && f.descansa > 0) return;
  if (!f.G && f.t > G.dura) { p.furacao = null; return; }
  if (!noChao(o) || !segura(o) || d > G.raio) return;
  const k = (segura(o) * DT * G.puxa * (1 - 0.5 * (d / G.raio))) / Math.max(1, firmeza(o)); // o vento puxa menos quem está plantado
  o.vx -= ux * k;
  o.vy -= uy * k;
  if (d < G.pega && segura(o) === 1 && !seguraNoChao(o)) Object.assign(f, { preso: DT, a: Math.atan2(uy, ux) });
}

function gesto(b, o, p, tipo, inp, state) {
  const anda = Math.hypot(inp?.move?.x ?? 0, inp?.move?.y ?? 0);
  const segurando = Boolean(inp?.held?.acelera) && b.exposta <= 0 && !b.cansada;
  if (tipo === 'parado') return segurando && anda < 0.25 && noChao(b) && !state.chocou;
  if (tipo === 'circulo') {
    const v = Math.hypot(b.vx, b.vy);
    const a = Math.atan2(b.vy, b.vx);
    const vira = p.rumo === undefined ? 0 : Math.abs(Math.atan2(Math.sin(a - p.rumo), Math.cos(a - p.rumo))) / DT;
    p.rumo = a;
    p.vira = (p.vira ?? 0) + (vira - (p.vira ?? 0)) * 0.12;
    return segurando && noChao(b) && v > 350 && v / Math.max(0.1, p.vira) < 260; // raio da curva, em mm
  }
  return false;
}

// Devolve true enquanto carrega ou gira, para o gesto do círculo não disputar com ele.
function furacaoGigante(state, b, p, inp) {
  const g = GIGANTE;
  const aperta = Boolean(inp?.held?.acelera) && !b.cansada && b.state === 'active' && noChao(b);
  const f = p.furacao;
  if (f?.gigante) {
    // Dura enquanto segurar. Quem já está no ar termina a volta.
    f.solta = !aperta || b.folego <= 0.02;
    if (f.solta && !f.preso) { p.furacao = null; p.espera = g.espera; }
    return true;
  }
  const parada = aperta && Math.hypot(inp.move.x, inp.move.y) < 0.25 && Math.hypot(b.x, b.y) < g.centro * R && b.exposta <= 0 && !f && !p.espera && !state.chocou;
  if (!parada) { p.gigante = 0; return false; }
  p.gigante = (p.gigante ?? 0) + DT;
  b.vx = b.vx * (1 - 5 * DT) - b.x * 10 * DT;
  b.vy = b.vy * (1 - 5 * DT) - b.y * 10 * DT;
  p.carga = Math.min(1, p.gigante / g.nasce);
  if (p.gigante < g.nasce) return true;
  p.gigante = 0;
  p.carga = 0;
  p.furacao = { t: 0, preso: 0, gigante: 0.35, G: { ...g } };
  soltar(state, b, { gigante: true });
  return true;
}

export const tecnicaDe = (state, b) => TECNICAS[feraDaBey(state.defs[b.slot].id)] ?? null;

// Chamado com a fera em campo, depois do poder dela.
export function passoDaTecnica(state, b, o, p, inp) {
  const slug = feraDaBey(state.defs[b.slot].id);
  const G = TECNICAS[slug];
  if (!G) return;
  p.espera = Math.max(0, (p.espera ?? 0) - DT);
  p.esperaCeu = Math.max(0, (p.esperaCeu ?? 0) - DT);
  if (b.voo?.invertido) return void inverter(state, b, o, inp);
  if (b.voo) return void voar(state, b, o, inp, G);
  if (slug === 'dragoon' && subirNaMureta(state, b, p, inp)) return;
  if (p.furacao) girarFuracao(state, b, o, p, G);
  if (p.eclipse) {
    p.eclipse.t += DT;
    const [ux, uy, d] = rumo(b, o);
    const s = o.state === 'active' ? segura(o) * DT : 0;
    if (noChao(o) && d > b.r + o.r) { o.vx -= ux * G.puxa * s; o.vy -= uy * G.puxa * s; }
    o.spin -= (G.giro / G.dura) * s;
    o.folego = Math.max(0, o.folego - (G.folego / G.dura) * s);
    if (p.eclipse.t > G.dura) p.eclipse = null;
  }
  if (p.rajada) {
    p.rajada.t -= DT;
    if (p.rajada.t <= 0) {
      const [ux, uy] = rumo(b, o);
      if (o.state === 'active') atingir(state, b, o, G, ux, uy);
      p.rajada = p.rajada.faltam > 1 ? { faltam: p.rajada.faltam - 1, t: G.cada } : null;
    }
  }
  // Onda da maré (Draciel) e do salto (Gaia Dragoon); a da Gaia comum fica em poderes.js.
  if (p.onda?.G) {
    const w = p.onda;
    w.r += G.vel * DT;
    const [dx, dy] = [o.x - w.x, o.y - w.y];
    const d = Math.hypot(dx, dy) || 1;
    if (!w.pegou && noChao(o) && Math.abs(d - w.r) < G.faixa) w.pegou = atingir(state, b, o, G, dx / d, dy / d, Math.max(0.4, 1 - w.r / (2 * R)));
    if (w.r > 2 * R) p.onda = null;
  }
  if (slug === 'dragoon' && furacaoGigante(state, b, p, inp)) return;
  if (p.furacao || p.espera > 0 || b.state !== 'active') { p.carga = 0; return; }

  let vai = false;
  if (G.gesto === 'embalada') { p.carga = b.turbo; vai = b.turbo >= 0.95 && state.chocou && o.state === 'active' && segura(o) > 0; }
  else if (G.gesto === 'salto') {
    const no = b.air > 0;
    vai = p.noAr && !no && b.turbo >= 0.6;
    p.noAr = no;
    p.carga = no ? b.turbo : 0;
  } else {
    p.carga = Math.max(0, Math.min(1, (p.carga ?? 0) + (gesto(b, o, p, G.gesto, inp, state) ? DT / G.carga : (-2 * DT) / G.carga)));
    if (G.gesto === 'parado' && p.carga > 0) { b.vx *= 1 - 3.5 * DT; b.vy *= 1 - 3.5 * DT; } // gira no lugar
    vai = p.carga >= 1;
  }
  if (!vai) return;
  p.carga = 0;
  p.espera = G.espera;
  soltar(state, b);
  FAZ[slug](state, b, o, p, G);
}
