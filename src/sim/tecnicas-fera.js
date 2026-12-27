// Técnica do acelerador (D-152, D-156, docs/jogo/PODERES.md): com a fera em campo, segurar R2 e fazer o gesto dela carrega
// um poder maior. Cada um é uma maneira de vencer, com risco para quem faz e saída para quem leva. Determinístico.
import { feraDaBey } from '../content/especiais.js';
import { ARENA_RADIUS as R, DT, GRAVITY } from './constants.js';
import { inclinar, noChao } from './eixo.js';

// gesto: parado (direcional solto), circulo (curva fechada e rápida), embalada (acelerador cheio, vale no próximo choque)
// ou salto (cair de um pulo com o acelerador cheio).
export const TECNICAS = {
  dranzer: { gesto: 'parado', carga: 1.1, espera: 6, alto: 520, sobe: 0.75, mira: 2.4, anda: 950, alcance: 620, cai: 0.2, raio: 165, empurra: 1500, vz: 1750, giro: 0.034, quebra: 0.5, errou: 1.1 },
  dragoon: { gesto: 'circulo', carga: 1.2, espera: 7, dura: 3.4, raio: 400, puxa: 4200, pega: 120, leva: 0.95, alto: 640, joga: 950, giro: 0.02 },
  'black-dranzer': { gesto: 'parado', carga: 1.4, espera: 8, raio: 420, giro: 0.026, volta: 0.5, barra: 0.12 },
  zeus: { gesto: 'parado', carga: 1.5, espera: 9, dura: 3, puxa: 3400, giro: 0.022, folego: 0.35 },
  draciel: { gesto: 'parado', carga: 1.2, espera: 8, vel: 1100, faixa: 60, empurra: 1250, vz: 700, giro: 0.02 },
  'gaia-dragoon': { gesto: 'salto', espera: 5, vel: 1300, faixa: 70, empurra: 900, vz: 1100, giro: 0.02 },
  driger: { gesto: 'embalada', espera: 5, golpes: 3, cada: 0.16, giro: 0.009, empurra: 420 },
  galeon: { gesto: 'embalada', espera: 6, empurra: 1500, vz: 1000, giro: 0.038 },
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
  const s = segura(o) * k;
  if (!s) return false;
  o.vx += ux * (G.empurra ?? 0) * s;
  o.vy += uy * (G.empurra ?? 0) * s;
  if (G.vz) o.vz = Math.max(o.vz, G.vz * Math.sqrt(s));
  o.spin -= G.giro * s;
  inclinar(o, ux, uy, 0.4 * s);
  state.events.push({ type: 'tecnicaAcerta', slot: b.slot, alvo: o.slot, forca: s, x: o.x, y: o.y });
  return true;
}
const soltar = (state, b) => state.events.push({ type: 'tecnicaFera', slot: b.slot, x: b.x, y: b.y });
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

// O furacão em volta da Dragoon puxa, levanta quem encosta e joga do alto.
function girarFuracao(state, b, o, p, G) {
  const f = p.furacao;
  f.t += DT;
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
    p.furacao = null;
    return;
  }
  if (f.t > G.dura) { p.furacao = null; return; }
  if (!noChao(o) || !segura(o) || d > G.raio) return;
  const k = segura(o) * DT * G.puxa * (1 - 0.5 * (d / G.raio));
  o.vx -= ux * k;
  o.vy -= uy * k;
  if (d < G.pega && segura(o) === 1) Object.assign(f, { preso: DT, a: Math.atan2(uy, ux) });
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

export const tecnicaDe = (state, b) => TECNICAS[feraDaBey(state.defs[b.slot].id)] ?? null;

// Chamado com a fera em campo, depois do poder dela.
export function passoDaTecnica(state, b, o, p, inp) {
  const slug = feraDaBey(state.defs[b.slot].id);
  const G = TECNICAS[slug];
  if (!G) return;
  p.espera = Math.max(0, (p.espera ?? 0) - DT);
  if (b.voo) return void voar(state, b, o, inp, G);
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
