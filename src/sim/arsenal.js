// O arsenal das feras (D-177): executa na arena o que src/content/arsenal.js descreve. Um passo por tick, determinístico.
// `state.pecas` guarda o que está na arena, para a tela desenhar.
import { empurraoNaAncora, erguer, passoDaAncora, seguraNoChao } from './firmeza.js';
import { arsenalDaFera } from '../content/arsenal.js';
import { feraDaBey } from '../content/especiais.js';
import { ARENA_RADIUS as R, DT, PHYSICS as P, POCKETS } from './constants.js';
import { desequilibrar } from './desequilibrio.js';
import { inclinar } from './eixo.js';
import { gastarFolego, registrarAcao } from './estrategia.js';
import { nextRandom } from './rng.js';

export const REGRA = {
  unidade: 0.012, // giro de uma unidade de dano; um golpe por comando tira 0,015 por unidade (D-143)
  folego: 0.13,
  espera: 6, // s entre um poder e outro
  // Cada poder custa (D-186): sem a fera, parte da barra que a chamaria; com ela, segundos dela em campo. Poupar é uma escolha.
  custo: { barra: 0.12, fera: 1.5 },
  brecha: 1.6, // no oponente aberto ou cambaleando o poder tira mais: usar na hora certa é o que compensa
  repete: 1, // s até a mesma peça machucar de novo a mesma bey
  // Peso do arsenal por fera, medido em 10 rodadas de todas contra todas (docs/jogo/ESTRATEGIA.md).
  peso: { draciel: 2.4, dranzer: 2, griffolyon: 2.3, dragoon: 4.8, galeon: 1.1, wolborg: 1.4, falborg: 1, driger: 0.35, 'gaia-dragoon': 0.35, 'black-dranzer': 0.1, zeus: 1.7 },
  // Sem a fera o poder sai, menor, mais fraco e mais raro; ela é que o deixa enorme (D-182).
  semFera: { dano: 0.6, tamanho: 0.7, espera: 9 },
  chefe: { dano: 0.62, espera: 8, folego: 0.2 }, // Zeus: maior e mais caro (D-178)
  cheia: 0.55, // empurrão na bey acima de 70% de giro: um poder no começo jogava para fora em 3 s
  teto: 34, // peças na arena
  trovao: { cada: 4.5, aviso: 0.75 }, // Zeus em campo: raios gigantes caem sozinhos
};
const TROVAO = { tipo: 'golpe', des: 'raio-gigante', r: 165, alto: 2600, dano: 0.5, empurra: 600, bambo: 0.4, dura: 0.5 };

const limita = (v, a, b) => Math.max(a, Math.min(b, v));
const ativa = (b) => b.state === 'active';
const livre = (b) => ativa(b) && b.invuln <= 0 && !b.levada && !b.voo;
const noPiso = (b) => livre(b) && b.air <= 0 && b.alto < 45;
const dentroDaArena = (q, m = 0.93) => { const d = Math.hypot(q.x, q.y); if (d > m * R) { q.x *= (m * R) / d; q.y *= (m * R) / d; } return q; };
const reage = (x, k) => 1 + (x - 1) * k;

export const arsenalDe = (state, b) => (b.meuArsenal ??= arsenalDaFera(feraDaBey(state.defs[b.slot].id)));
const chefe = (state, b) => feraDaBey(state.defs[b.slot].id) === 'zeus';

export function impedeArsenal(b) {
  if (!ativa(b) || b.golpe || b.voo || b.levada || b.congelada > 0) return 'ocupada';
  if (b.exposta > 0) return 'exposta';
  if (b.arsenalEspera > 0) return 'espera';
  const fera = b.effects.find((e) => e.fx === 'fera');
  return (fera ? fera.t > REGRA.custo.fera : b.special >= REGRA.custo.barra) ? null : 'barra';
}

export function usarArsenal(state, b, o, i) {
  const poder = arsenalDe(state, b)[i];
  if (!poder) return false;
  const motivo = impedeArsenal(b);
  if (motivo) { state.events.push({ type: 'golpeNegado', slot: b.slot, motivo, nome: poder.nome }); return false; }
  const C = chefe(state, b) ? REGRA.chefe : { dano: 1, espera: REGRA.espera, folego: REGRA.folego };
  const fera = b.effects.find((e) => e.fx === 'fera');
  if (fera) fera.t -= REGRA.custo.fera;
  else b.special -= REGRA.custo.barra;
  const inteiro = gastarFolego(state, b, C.folego);
  const forca = registrarAcao(state, b, `arsenal:${i}`) * (inteiro ? 1 : 0.6) * C.dano * (b.poder ? 1 : REGRA.semFera.dano) * (REGRA.peso[feraDaBey(state.defs[b.slot].id)] ?? 1);
  b.arsenalEspera = b.poder ? C.espera : Math.max(C.espera, REGRA.semFera.espera);
  for (const m of poder.pecas) nascer(state, b, o, b.poder ? m : menor(m), forca);
  for (const m of poder.eu) agir(state, b, o, m, forca);
  state.events.push({ type: 'arsenal', slot: b.slot, i, nome: poder.nome, x: b.x, y: b.y });
  return true;
}

const menor = (m) => { const k = REGRA.semFera.tamanho; return { ...m, r: m.r * k, ...(m.alto && { alto: m.alto * k }), ...(m.dentro && { dentro: m.dentro * k }) }; };

// Onde cada peça nasce.
function nascer(state, b, o, m, forca) {
  const n = m.n ?? 1;
  const rnd = () => nextRandom(state);
  const rumo = Math.atan2(o.y - b.y, o.x - b.x);
  const gira = rnd() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    let q = { x: o.x, y: o.y };
    let a = rumo;
    const meioN = i - (n - 1) / 2;
    switch (m.em) {
      case 'eu': q = { x: b.x, y: b.y }; a = rumo + (m.abre ? (meioN * m.abre) / Math.max(1, n - 1) * (m.abre > 6 ? 1 : 2) : 0); break;
      case 'previsto': q = { x: o.x + o.vx * 0.45 * (m.prep ?? 0.5), y: o.y + o.vy * 0.45 * (m.prep ?? 0.5) }; break;
      case 'meio': q = { x: 0, y: 0 }; break;
      case 'entre': q = { x: (b.x + o.x) / 2, y: (b.y + o.y) / 2 }; break;
      case 'saidas': q = { x: Math.cos(POCKETS[i]) * R * 0.78, y: Math.sin(POCKETS[i]) * R * 0.78 }; break;
      case 'anel': { const t = (m.giro ?? gira) + (i / n) * Math.PI * 2; q = { x: Math.cos(t) * R * m.raio, y: Math.sin(t) * R * m.raio }; break; }
      case 'volta':
        if (m.abre && i < m.abre) continue; // a abertura por onde se sai
        a = gira + (i / n) * Math.PI * 2;
        q = { x: o.x + Math.cos(a) * m.dist, y: o.y + Math.sin(a) * m.dist };
        break;
      case 'lados': a = Math.atan2(o.vy, o.vx) + (i ? -1 : 1) * (Math.PI / 2); q = { x: o.x + Math.cos(a) * m.dist, y: o.y + Math.sin(a) * m.dist }; break;
      case 'muro': a = rumo + Math.PI / 2; q = { x: Math.cos(a) * meioN * ((1.75 * R) / n), y: Math.sin(a) * meioN * ((1.75 * R) / n) }; break;
      case 'rumo': q = { x: b.x + Math.cos(rumo) * (i + 1) * m.r * 1.7, y: b.y + Math.sin(rumo) * (i + 1) * m.r * 1.7 }; if (Math.hypot(q.x, q.y) > 0.95 * R) continue; break;
      case 'faixa': { // uma linha que atravessa, do lado de quem fez
        if (m.buraco !== undefined && Math.abs(i - Math.floor((gira / 6.2832) * n)) < m.buraco / 2) continue;
        const l = meioN * ((1.8 * R) / n);
        q = { x: -Math.cos(rumo) * 0.85 * R - Math.sin(rumo) * l, y: -Math.sin(rumo) * 0.85 * R + Math.cos(rumo) * l };
        break;
      }
      case 'sorteio': { const d = R * Math.sqrt(0.04 + 0.72 * rnd()); a = rnd() * Math.PI * 2; q = { x: Math.cos(a) * d, y: Math.sin(a) * d }; break; }
      default: break;
    }
    if (m.em !== 'faixa') dentroDaArena(q);
    const mov = m.mov;
    const c = { m, slot: b.slot, forca, x: q.x, y: q.y, ox: q.x, oy: q.y, a, i, n, t: -(m.prep ?? 0.4) - i * (m.cada ?? 0), prep: (m.prep ?? 0.4), pegou: [0, 0], r: m.r };
    if (mov?.vel) { const v = mov.para === 'centro' ? Math.atan2(-q.y, -q.x) : a; c.vx = Math.cos(v) * mov.vel; c.vy = Math.sin(v) * mov.vel; }
    if (mov?.tipo === 'cerca') c.fase = (i / n) * Math.PI * 2;
    if (state.pecas.length < REGRA.teto) state.pecas.push(c);
  }
}

const efeito = (b, t, x) => b.effects.push({ t, fx: 'arsenal', ...x });
// O que a própria bey faz.
function agir(state, b, o, m, forca) {
  const [ux, uy] = (() => { const d = Math.hypot(o.x - b.x, o.y - b.y) || 1; return [(o.x - b.x) / d, (o.y - b.y) / d]; })();
  switch (m.faz) {
    case 'aberto': if (m.depois) b.ars.push({ faz: 'aberto', em: m.depois, t: m.t }); else b.exposta = Math.max(b.exposta, m.t); break;
    case 'fase': b.invuln = Math.max(b.invuln, m.t); break;
    case 'casco': efeito(b, m.t, { dmgIn: m.forte ? 0.3 : 0.5, knockIn: m.forte ? 0.25 : 0.5, mass: m.forte ? 1.8 : 1.2 }); break;
    case 'trava': b.ars.push({ faz: 'trava', t: m.t }); break;
    case 'rapido': efeito(b, m.t, { speed: m.speed }); break;
    case 'gasta': b.spin = Math.max(0.03, b.spin - m.giro); break;
    case 'renasce': if (b.spin < 0.45 && !b.renasceu) { b.renasceu = true; b.ars.push({ faz: 'renasce', em: 0.8, giro: m.giro }); } break;
    case 'absorve': { const [vx, vy] = [o.vx, o.vy]; if (Math.hypot(o.x - b.x, o.y - b.y) < 320 && livre(o) && !o.guard) { Object.assign(o, { vx: vx * 0.15, vy: vy * 0.15 }); const v = Math.min(1.2 * P.maxSpeed, Math.hypot(vx, vy) + Math.hypot(b.vx, b.vy)); b.vx = ux * v; b.vy = uy * v; } break; }
    case 'corre': if (m.t) b.ars.push({ faz: 'corre', em: m.t, vel: m.vel }); else { const s = m.para === 'fora' ? -1 : 1; b.vx = s * ux * m.vel * P.maxSpeed; b.vy = s * uy * m.vel * P.maxSpeed; } break;
    case 'salta': b.vz = Math.max(b.vz, m.vz); b.alto = Math.max(b.alto, 1); break;
    case 'marca': b.marca = { ...m, forca }; break;
    case 'espinhos': b.espinhos = { t: m.t, dano: m.dano * forca }; break;
    case 'elo': state.elo = { slot: b.slot, t: m.t, puxa: m.puxa, dreno: m.dreno * forca }; break;
    case 'teleporta': b.ars.push({ faz: 'teleporta', em: m.t ?? 0.3, onde: m.onde }); break;
    case 'saltos': b.ars.push(...Array.from({ length: m.n }, (_, i) => ({ faz: 'pula', em: 0.35 + i * m.cada, i, n: m.n }))); break;
    default: break;
  }
}

function depois(state, b, o) {
  b.ars = b.ars.filter((m) => {
    if (m.em > 0) { m.em -= DT; return m.em > 0 ? true : void fazer(state, b, o, m); }
    if (m.faz === 'trava') { b.vx *= 1 - 5 * DT; b.vy *= 1 - 5 * DT; return (m.t -= DT) > 0; }
    return false;
  });
}
function fazer(state, b, o, m) {
  if (!ativa(b) || b.levada || b.voo) return;
  const v = Math.hypot(o.vx, o.vy) || 1;
  const ir = (x, y) => {
    state.events.push({ type: 'sumiu', slot: b.slot, x: b.x, y: b.y });
    const q = dentroDaArena({ x, y }, 0.86);
    const d = Math.hypot(q.x - o.x, q.y - o.y);
    if (d < b.r + o.r + 6) { const a = Math.atan2(q.y - o.y, q.x - o.x); q.x = o.x + Math.cos(a) * (b.r + o.r + 8); q.y = o.y + Math.sin(a) * (b.r + o.r + 8); }
    b.x = q.x;
    b.y = q.y;
    state.events.push({ type: 'surgiu', slot: b.slot, x: b.x, y: b.y });
  };
  switch (m.faz) {
    case 'aberto': b.exposta = Math.max(b.exposta, m.t); break;
    case 'renasce': b.spin = Math.min(0.6, b.spin + m.giro); break;
    case 'corre': { const a = Math.atan2(o.y - b.y, o.x - b.x); b.vx = Math.cos(a) * m.vel * P.maxSpeed; b.vy = Math.sin(a) * m.vel * P.maxSpeed; break; }
    case 'teleporta':
      if (m.onde === 'atras') { ir(o.x - (o.vx / v) * 130, o.y - (o.vy / v) * 130); b.vx = (o.vx / v) * 0.9 * P.maxSpeed; b.vy = (o.vy / v) * 0.9 * P.maxSpeed; }
      else if (m.onde === 'oposto') ir(-b.x || 200, -b.y || 0);
      else ir(o.x - o.vx * 0.12, o.y - o.vy * 0.12);
      break;
    case 'pula': { const a = (m.i / m.n) * Math.PI * 2; ir(o.x + Math.cos(a) * 130, o.y + Math.sin(a) * 130); break; }
    default: break;
  }
}

// A pancada de uma peça. A guarda segura metade; quem é dono do poder sente só a parte do risco.
function pancada(state, c, b, k, ux, uy) {
  const { m } = c;
  const s = k * (b.guard ? 0.45 : 1) * Math.min(1.3, c.forca);
  const firme = b.effects.reduce((x, e) => x * (e.knockIn ?? 1), 1) * (b.spin > 0.7 ? REGRA.cheia : 1);
  const sente = b.effects.reduce((x, e) => x * (e.dmgIn ?? 1), 1);
  const brecha = c.slot !== b.slot && (b.exposta > 0 || b.bambo > 0.3) ? REGRA.brecha : 1;
  b.spin -= (m.dano ?? 0) * REGRA.unidade * s * sente * brecha * (c.forca > 1 ? c.forca : 1);
  if (b.guard) b.shield = Math.max(0, b.shield - 0.12 * (m.dano ?? 0));
  let [dx, dy] = [ux, uy];
  if (m.saida) { const p = POCKETS.reduce((x, y) => (Math.cos(y) * b.x + Math.sin(y) * b.y > Math.cos(x) * b.x + Math.sin(x) * b.y ? y : x)); const [ex, ey] = [Math.cos(p) * R - b.x, Math.sin(p) * R - b.y]; const d = Math.hypot(ex, ey) || 1; [dx, dy] = [ex / d, ey / d]; }
  if (m.freia && m.tipo === 'golpe') { b.vx *= 1 - m.freia * s; b.vy *= 1 - m.freia * s; }
  const ancora = empurraoNaAncora(b);
  b.vx += dx * (m.empurra ?? 0) * s * firme * ancora;
  b.vy += dy * (m.empurra ?? 0) * s * firme * ancora;
  if (m.sobe && !b.guard) erguer(b, m.sobe * Math.sqrt(Math.max(0, s)));
  if (m.cansa) b.folego = Math.max(0, b.folego - m.cansa * s);
  if (m.congela && !b.guard) b.congelada = Math.max(b.congelada, m.congela * Math.min(1, s));
  if (m.leva && !b.guard && !seguraNoChao(b)) { b.x *= -m.leva; b.y *= -m.leva; b.vx *= 0.2; b.vy *= 0.2; b.vz = 900; b.alto = Math.max(1, b.alto); }
  if (m.sentido && !b.guard) inverterGiro(b);
  if (m.bambo) desequilibrar(state, b, m.bambo * Math.min(1.1, s), null);
  inclinar(b, dx, dy, 0.25 * s);
  state.events.push({ type: 'arsenalAcerta', slot: c.slot, alvo: b.slot, des: m.des, forca: Math.min(1, 0.45 * (m.dano ?? 0.6)), x: b.x, y: b.y });
}
export function inverterGiro(b) {
  if (b.desvira > 0) return;
  b.dir *= -1;
  b.desvira = 5;
}

function andar(state, c, dono, alvo) {
  const mov = c.m.mov;
  if (c.m.gruda && c.t < 0) { c.x = alvo.x; c.y = alvo.y; return; }
  if (c.m.eco || c.m.espelho) { // repete o caminho do alvo, atrasado ou espelhado
    (c.rastro ??= []).push([alvo.x, alvo.y]);
    if (c.m.espelho) { c.x += (-alvo.x - c.x) * 3 * DT; c.y += (-alvo.y - c.y) * 3 * DT; }
    else if (c.rastro.length > c.m.eco / DT) [c.x, c.y] = c.rastro.shift();
    return;
  }
  if (!mov || (c.t < 0 && !['segue', 'cerca'].includes(mov.tipo))) return;
  const quem = mov.quem === 'eu' ? dono : alvo;
  switch (mov.tipo) {
    case 'segue': { const k = 1 - Math.exp(-DT / Math.max(0.01, mov.lag * 0.5)); c.x += (quem.x - c.x) * k; c.y += (quem.y - c.y) * k; break; }
    case 'cerca': { const d = mov.dist * (mov.fecha ? Math.max(0.12, 1 - mov.fecha * Math.max(0, c.t)) : 1); const a = c.fase + mov.w * Math.max(0, c.t); c.x = quem.x + Math.cos(a) * d; c.y = quem.y + Math.sin(a) * d; break; }
    case 'orbita': { const a = Math.atan2(c.y, c.x) + mov.w * DT; const d = Math.hypot(c.x, c.y) * (1 - (mov.fecha ?? 0) * DT); c.x = Math.cos(a) * d; c.y = Math.sin(a) * d; break; }
    case 'caca': {
      const a = Math.atan2(c.vy, c.vx);
      const q = Math.atan2(alvo.y - c.y, alvo.x - c.x) - a;
      const n = a + limita(Math.atan2(Math.sin(q), Math.cos(q)), -mov.vira * DT, mov.vira * DT);
      c.vx = Math.cos(n) * mov.vel; c.vy = Math.sin(n) * mov.vel;
      break;
    }
    case 'solta': { const a = Math.atan2(c.vy, c.vx) + mov.w * DT; c.vx = Math.cos(a) * mov.vel; c.vy = Math.sin(a) * mov.vel; break; }
    default: break;
  }
  if (c.vx === undefined) return;
  c.x += c.vx * DT;
  c.y += c.vy * DT;
  const d = Math.hypot(c.x, c.y);
  const fora = d > 0.95 * R && c.x * c.vx + c.y * c.vy > 0;
  if (!fora) return;
  if (mov.tipo === 'quica') { const v = (2 * (c.x * c.vx + c.y * c.vy)) / (d * d); c.vx -= v * c.x; c.vy -= v * c.y; c.pegou = [0, 0]; }
  else if (mov.volta && !c.voltou) { c.voltou = true; c.vx *= -1; c.vy *= -1; c.pegou = [0, 0]; }
  else c.fim = true;
}

function atuar(state, c, b) {
  const { m } = c;
  const k0 = b.slot === c.slot ? m.ambos ?? 0 : 1;
  if (!k0 || c.t < 0) return;
  c.pegou[b.slot] = Math.max(0, c.pegou[b.slot] - DT);
  const [dx, dy] = [b.x - c.x, b.y - c.y];
  const d = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / d, dy / d];
  if (m.tipo === 'golpe') {
    if (m.anel) { // onda que cresce: pular escapa
      const raio = (c.t / 0.75) * m.r;
      if (!c.pegou[b.slot] && noPiso(b) && Math.abs(d - raio) < m.anel) { c.pegou[b.slot] = 9; pancada(state, c, b, k0 * Math.max(0.45, 1 - raio / (1.6 * R)), ux, uy); }
      return;
    }
    if (c.bateu || d > m.r + b.r * 0.6 || !livre(b) || b.air > 0) return;
    pancada(state, c, b, k0 * (1 - 0.45 * (d / (m.r + b.r))), ux, uy);
    return;
  }
  if (m.tipo === 'pilar') {
    if (d > m.r + b.r || !livre(b) || b.alto > (m.alto ?? 200) * 0.6 || b.air > 0) return;
    const v = -(b.vx * ux + b.vy * uy) + (c.vx ?? 0) * ux + (c.vy ?? 0) * uy;
    b.x = c.x + ux * (m.r + b.r);
    b.y = c.y + uy * (m.r + b.r);
    if (v > 0) { b.vx += ux * v * 1.45; b.vy += uy * v * 1.45; }
    if (b.slot !== c.slot && !c.pegou[b.slot] && (m.dano || m.empurra)) { c.pegou[b.slot] = REGRA.repete; pancada(state, c, b, 0.6, ux, uy); }
    if (m.quebra && v > m.quebra) { c.fim = true; state.events.push({ type: 'quebrou', x: c.x, y: c.y, des: m.des }); }
    return;
  }
  if (m.tipo === 'tiro') {
    if (c.pegou[b.slot] || !noPiso(b) || d > m.r + b.r * 0.7) return;
    c.pegou[b.slot] = 0.8;
    const v = Math.hypot(c.vx, c.vy) || 1;
    pancada(state, c, b, k0, c.vx / v, c.vy / v);
    if (!m.fura) c.fim = true;
    return;
  }
  // zona
  if (!noPiso(b) || d > c.r + b.r * 0.4 || (m.dentro && d < m.dentro) || (m.pisca && Math.floor((c.t + c.i * 0.37) / m.pisca) % 2)) return;
  const k = k0 * (b.guard ? 0.55 : 1);
  if (m.mina) { if (!c.pegou[b.slot]) { c.fim = true; pancada(state, c, b, k0, ux, uy); state.events.push({ type: 'quebrou', x: c.x, y: c.y, des: m.des }); } return; }
  if ((m.dano || m.sobe || m.sentido || m.passa || (m.bambo && m.empurra)) && !c.pegou[b.slot]) {
    c.pegou[b.slot] = m.sentido ? 9 : REGRA.repete;
    if (m.passa) { // joga para o ponto seguinte
      const outros = state.pecas.filter((x) => x.m === m && x !== c);
      const q = outros[Math.floor(nextRandom(state) * outros.length)];
      if (q) { const l = Math.hypot(q.x - b.x, q.y - b.y) || 1; b.vx = ((q.x - b.x) / l) * m.passa; b.vy = ((q.y - b.y) / l) * m.passa; }
    }
    pancada(state, m.dentro ? { ...c, m: { ...m, empurra: 0 } } : c, b, k0, ux, uy);
  }
  const q = k * DT;
  b.vx -= (ux * (m.puxa ?? 0) + uy * (m.roda ?? 0)) * q;
  b.vy -= (uy * (m.puxa ?? 0) - ux * (m.roda ?? 0)) * q;
  if (m.dentro && m.empurra) { b.vx += ux * m.empurra * 3 * q; b.vy += uy * m.empurra * 3 * q; }
  if (m.escorre) { const l = Math.hypot(b.x, b.y) || 1; b.vx += (b.x / l) * m.escorre * q; b.vy += (b.y / l) * m.escorre * q; }
  if (m.rajada) { const w = c.t * 1.7; b.vx += Math.cos(w) * m.rajada * q; b.vy += Math.sin(w) * m.rajada * q; }
  if (m.contra) { const v = Math.hypot(b.vx, b.vy) || 1; if (v > 150) { b.vx -= (b.vx / v) * m.contra * q; b.vy -= (b.vy / v) * m.contra * q; } }
  if (m.freia) { b.vx *= 1 - Math.min(0.9, m.freia * q); b.vy *= 1 - Math.min(0.9, m.freia * q); }
  if (m.balanca) { b.tx += Math.cos(c.t * 9) * m.balanca * q; b.ty += Math.sin(c.t * 9) * m.balanca * q; }
  if (m.dreno) b.spin -= m.dreno * REGRA.unidade * c.forca * q;
  if (m.folego) b.folego = Math.max(0, b.folego - m.folego * q);
  if (m.barra) b.special = Math.max(0, b.special - m.barra * q);
  if (m.mu || m.speed || m.vira !== undefined) {
    b.sofre = { ...b.sofre };
    if (m.mu) b.sofre.mu = (b.sofre.mu ?? 1) * reage(m.mu, k);
    if (m.speed) b.sofre.speed = (b.sofre.speed ?? 1) * reage(m.speed, k);
    if (m.vira !== undefined) b.sofre.vira = (b.sofre.vira ?? 1) * reage(m.vira, k);
  }
  if (m.come && b.poder) { // engole o que o outro pôs na arena
    if (b.poder.coisas?.length) b.poder.coisas = b.poder.coisas.filter((x) => Math.hypot(x.x - c.x, x.y - c.y) > c.r + 40);
    state.pecas.forEach((x) => { if (x.slot === b.slot && Math.hypot(x.x - c.x, x.y - c.y) < c.r) x.fim = true; });
  }
  if (m.parede && Math.hypot(b.x, b.y) > 0.9 * R) c.fim = true;
}

function elo(state) {
  const e = state.elo;
  if (!e) return;
  const [a, b] = state.beys;
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const o = state.beys[1 - e.slot];
  if ((e.t -= DT) <= 0 || !ativa(a) || !ativa(b) || o.invuln > 0 || (state.chocou && e.t < 1.5)) { state.elo = null; return; }
  if (d < 150) return;
  const f = e.puxa * Math.min(1, d / 500) * DT;
  const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
  const [ka, kb] = e.slot === 0 ? [0.45, 1] : [1, 0.45]; // quem prendeu também é puxado
  a.vx += ux * f * ka; a.vy += uy * f * ka;
  b.vx -= ux * f * kb; b.vy -= uy * f * kb;
  o.spin -= e.dreno * REGRA.unidade * DT * (o.guard ? 0.5 : 1);
}

// Depois dos poderes e das reações, antes do movimento.
export function passoDoArsenal(state) {
  for (const b of state.beys) {
    const o = state.beys[1 - b.slot];
    passoDaAncora(state, b);
    b.arsenalEspera = Math.max(0, b.arsenalEspera - DT);
    if (b.desvira > 0 && (b.desvira -= DT) <= 0) { b.desvira = 0; b.dir *= -1; }
    if (b.espinhos && (b.espinhos.t -= DT) <= 0) b.espinhos = null;
    if (b.marca && (b.marca.t -= DT) <= 0) b.marca = null;
    if (state.chocou && ativa(o)) {
      const [ux, uy] = (() => { const d = Math.hypot(o.x - b.x, o.y - b.y) || 1; return [(o.x - b.x) / d, (o.y - b.y) / d]; })();
      const bate = (m, forca) => pancada(state, { m: { tipo: 'choque', ...m }, slot: b.slot, forca }, o, 1, ux, uy);
      if (b.marca && o.invuln <= 0) { bate({ des: 'raio', dano: b.marca.dano, bambo: b.marca.bambo, sentido: b.marca.sentido, empurra: 500 }, b.marca.forca); b.marca = null; }
      if (b.espinhos && !(b.espinhos.espera > state.tick)) { b.espinhos.espera = state.tick + 40; bate({ des: 'raio-negro', dano: b.espinhos.dano, empurra: 800, bambo: 0.4 }, 1); }
    }
    if (b.ars.length) depois(state, b, o);
    // O chefão traz a tempestade: com a fera dele em campo, os trovões caem sozinhos (D-178).
    if (b.poder?.elemento === 'trevas' && b.poder.t > 1.5) {
      b.poder.trovao = (b.poder.trovao ?? 1) - DT;
      if (b.poder.trovao <= 0) {
        b.poder.trovao = REGRA.trovao.cada;
        const [w, d] = [nextRandom(state) * Math.PI * 2, 160 * nextRandom(state)];
        const q = dentroDaArena({ x: o.x + o.vx * 0.5 + Math.cos(w) * d, y: o.y + o.vy * 0.5 + Math.sin(w) * d });
        if (state.pecas.length < REGRA.teto) state.pecas.push({ m: TROVAO, slot: b.slot, forca: 1, ...q, a: 0, i: 0, n: 1, t: -REGRA.trovao.aviso, prep: REGRA.trovao.aviso, pegou: [0, 0], r: TROVAO.r });
      }
    }
  }
  elo(state);
  for (const c of state.pecas) {
    const antes = c.t;
    c.t += DT;
    const { m } = c;
    if (m.cresce) c.r = m.r * Math.min(1, 0.25 + 0.75 * (Math.max(0, c.t) / m.cresce));
    andar(state, c, state.beys[c.slot], state.beys[1 - c.slot]);
    if (antes < 0 && c.t >= 0) {
      state.events.push({ type: 'pecaNasce', des: m.des, tipo: m.tipo, x: c.x, y: c.y, r: m.r });
      if (m.tipo === 'pilar') for (const b of state.beys) if (b.slot !== c.slot && noPiso(b) && Math.hypot(b.x - c.x, b.y - c.y) < m.r + b.r) { c.pegou[b.slot] = REGRA.repete; pancada(state, c, b, 1, 1, 0); }
    }
    for (const b of state.beys) if (!c.fim) atuar(state, c, b);
    if (m.tipo === 'golpe' && !m.anel && c.t >= 0 && !c.bateu) {
      c.bateu = true;
      if (m.deixa) nascerEm(state, c, m.deixa);
    }
  }
  state.pecas = state.pecas.filter((c) => !c.fim && c.t < (c.m.anel ? 0.8 : c.m.dura));
}
const nascerEm = (state, c, m) => { if (state.pecas.length < REGRA.teto) state.pecas.push({ m, slot: c.slot, forca: c.forca, x: c.x, y: c.y, ox: c.x, oy: c.y, a: 0, i: 0, n: 1, t: 0, prep: 0, pegou: [0.4, 0.4], r: m.r }); };
