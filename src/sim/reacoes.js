// Reações entre os poderes das duas feras (D-157, docs/jogo/REACOES.md): quando se tocam na arena, ou quando as beys se
// chocam com as duas feras fora, nasce uma fusão. Ela é de ninguém: vale para as duas beys, e quem tem o elemento dentro
// dela sente menos. `state.fusao` guarda a que está na arena, para a tela desenhar; `state.nevoa`, a fumaça solta.
import { PODERES } from '../content/poderes.js';
import { reacaoDe } from '../content/reacoes.js';
import { feraDaBey } from '../content/especiais.js';
import { ARENA_RADIUS as R, DT } from './constants.js';
import { desequilibrar } from './desequilibrio.js';
import { inclinar } from './eixo.js';
import { nextRandom } from './rng.js';
import { historiaDa } from './virada.js';

// estouro: na hora. dura, chao (o que muda no piso e no comando) e o resto: enquanto a fusão está na arena.
export const FORMA = {
  'nevoa-glacial': { estouro: { raio: 420, empurra: 1000, giro: 0.012, bambo: 0.75 }, dura: 8, chao: { mu: 0.6, speed: 1.15, vira: 0.65 }, dreno: 0.0008 },
  vapor: { estouro: { raio: 300, empurra: 420, giro: 0.004, bambo: 0.3 }, dura: 7, chao: { vira: 0.8 }, folego: 0.05, apaga: true },
  tromba: { dura: 7, vortice: { raio: 230, puxa: 4200, roda: 5200, pega: 0.8, joga: 1150, alto: 1500, giro: 0.022 } },
  'tufao-de-fogo': { dura: 7, vortice: { raio: 200, puxa: 3400, roda: 5200, pega: 0.8, joga: 900, alto: 1100, giro: 0.018, dreno: 0.012 } },
  'nevasca-total': { dura: 9, chao: { mu: 0.5, speed: 1.2, vira: 0.55 }, dreno: 0.0015 },
  tempestade: { dura: 7, raios: { cada: 0.55, aviso: 0.6, raio: 85, giro: 0.013, empurra: 420, bambo: 0.6 } },
  areia: { dura: 7, chao: { speed: 0.88 }, folego: 0.07, vortice: { raio: 260, puxa: 1900, roda: 3600, pega: 1.4, joga: 600, alto: 0, giro: 0.01 } },
  'agua-eletrica': { dura: 6, meio: 560, dreno: 0.0045, choque: { cada: 1.1, giro: 0.006, bambo: 0.5 } },
  lama: { dura: 8, meio: 520, chao: { speed: 0.68, vira: 0.75 }, breca: 1.1 },
  lava: { estouro: { raio: 260, empurra: 350, giro: 0.004, bambo: 0 }, dura: 8, pocas: { quantas: 6, raio: 82, dreno: 0.012, folego: 0.12 } },
  explosao: { estouro: { raio: 480, empurra: 1400, giro: 0.018, bambo: 0.85 }, dura: 1.2 },
  escuridao: { estouro: { raio: 300, empurra: 300, giro: 0.004, bambo: 0.2 }, dura: 7, chao: { vira: 0.75 }, folego: 0.05, barra: 0.012 },
};
// Cada batida mistura um pouco dos dois elementos (D-201): pega as duas beys, e a força cresce com as feras em campo.
export const MENOR = {
  espera: 0.45, dura: 0.9, forca: [0.35, 0.65, 1], // sem fera, com uma, com as duas
  'nevoa-glacial': { t: 1, speed: 0.88 }, 'nevasca-total': { t: 1.2, knockIn: 1.15 }, vapor: { folego: 0.03 }, tromba: { roda: 260, sobe: 260 }, 'tufao-de-fogo': { roda: 220, giro: 0.0015 },
  tempestade: { bambo: 0.42, giro: 0.001 }, areia: { t: 1, speed: 0.9, folego: 0.015 }, 'agua-eletrica': { bambo: 0.38, giro: 0.0015 }, lama: { t: 1.2, speed: 0.82 }, lava: { giro: 0.0025 },
  explosao: { empurra: 260, giro: 0.001 }, escuridao: { barra: 0.003, folego: 0.008 },
};
// O golpe principal contra outra fera em campo: a mesma fusão, enorme, e quase ninguém é poupado (D-201).
export const ENORME = { quando: 3.4, dura: 1.7, raio: 1.7, forca: 1.35, dona: 0.85, respiro: 9, tarde: 85, entre: 40 }; // tarde: na decisiva, s em que a guardada já pode sair; entre: s entre duas
const cresce = (G) => ({
  ...G, dura: Math.max(6, G.dura * ENORME.dura), ...(G.meio ? { meio: R } : {}),
  estouro: { raio: 760, empurra: 1100, giro: 0.012, bambo: 0.7, ...(G.estouro ? { raio: Math.min(R, G.estouro.raio * ENORME.raio), empurra: G.estouro.empurra * ENORME.forca } : {}) },
  ...(G.vortice ? { vortice: { ...G.vortice, raio: G.vortice.raio * ENORME.raio, puxa: G.vortice.puxa * ENORME.forca } } : {}),
  ...(G.raios ? { raios: { ...G.raios, cada: G.raios.cada * 0.6 } } : {}),
});

export const REACAO = { encosta: 0.3, espera: 4, dona: 0.45, fumaca: 1, apaga: 5 }; // s tocando; s entre fusões; quanto o dono do elemento sente

// Onde o poder está agora: círculos [x, y, raio].
function lugares(b, p, chocou) {
  const el = p.elemento;
  if (el === 'agua') return [[0, 0, 600]];
  if (el === 'gelo') return [[0, 0, R]];
  if (el === 'vento') return [...(p.coisas ?? []).map((c) => [c.x, c.y, 120]), ...(p.furacao ? [[b.x, b.y, 260]] : [])];
  if (el === 'fogo') return (p.coisas ?? []).map((c) => [c.x, c.y, 44]);
  if (el === 'nevasca') return (p.coisas ?? []).map((c) => [c.x, c.y, 40]);
  if (el === 'laminas') return (p.coisas ?? []).filter((c) => c.t < 0.12).map((c) => [c.x, c.y, 66]);
  if (el === 'terra') return p.onda ? [[p.onda.x, p.onda.y, p.onda.r]] : [];
  if (el === 'fogo-negro') return [[b.x, b.y, 230]];
  if (el === 'trevas') return [[b.x, b.y, 300]];
  return chocou ? [[b.x, b.y, 110]] : []; // raio e raio negro: na hora do choque
}
function encontro(a, b) {
  for (const [x, y, r] of a) for (const [u, v, s] of b) {
    const d = Math.hypot(x - u, y - v);
    if (d >= (r + s) * 0.9) continue;
    // O ponto fica no poder menor: é ali que se vê os dois se tocando.
    return r < s ? [x, y] : [u, v];
  }
  return null;
}
const livre = (b) => b.state === 'active' && b.invuln <= 0;
const noPiso = (b) => livre(b) && b.air <= 0 && b.alto <= 0;
const resiste = (f, b) => (f.donos.includes(b.poder?.elemento) ? (f.enorme ? ENORME.dona : REACAO.dona) : 1) * (b.guard ? 0.5 : 1);
const longe = (b, x, y) => { const d = Math.hypot(b.x - x, b.y - y); return d > 1 ? [(b.x - x) / d, (b.y - y) / d, d] : [b.slot ? 1 : -1, 0, d]; };

function estourar(state, f, G) {
  for (const b of state.beys) {
    const [ux, uy, d] = longe(b, f.x, f.y);
    if (!livre(b) || b.voo || b.levada || d > G.raio + b.r) continue;
    const k = resiste(f, b) * (1 - 0.6 * (d / (G.raio + b.r)));
    b.vx += ux * G.empurra * k;
    b.vy += uy * G.empurra * k;
    b.spin -= G.giro * k;
    inclinar(b, ux, uy, 0.3 * k);
    if (G.bambo) desequilibrar(state, b, G.bambo * k, null);
  }
}

// Quantas fusões enormes já cabem na rodada (O-124): uma, e outra na reta final. Na decisiva, só a da reta final: ela gastava tudo
// cedo e depois ficava um minuto sem cena grande.
// A segunda espera a primeira esfriar (O-138). Na decisiva curta, a guardada sai pelo relógio (O-131).
export const fusoesQueCabem = (state) => (historiaDa(state) === 2 ? 0 : 1) + Number(((state.fase ?? 0) >= 2 || (historiaDa(state) === 2 && state.phaseTicks * DT > ENORME.tarde)) && !(state.enormes && state.phaseTicks * DT - (state.fundiuEm ?? 0) < ENORME.entre));

// O golpe principal vai virar fusão enorme daqui a pouco? A primeira da rodada é certa; as outras dependem de um choque.
export const fusaoAVista = (state) => fusaoCerta(state) && fusoesQueCabem(state) > 0;
const fusaoCerta = ({ ambiente: A, calma, enormes, beys }) => Boolean(A && !A.fundiu && !calma && !enormes && A.total - A.t <= ENORME.quando + 2 * DT && beys.every((b) => b.poder) && reacaoDe(...beys.map((b) => b.poder.elemento)));

export function fundir(state, r, donos, x, y, enorme = false) {
  const G = enorme ? cresce(FORMA[r.forma]) : FORMA[r.forma];
  const f = { enorme, G, forma: r.forma, nome: r.nome, donos, t: 0, dura: G.dura, x, y, a: Math.atan2(y, x), preso: [0, 0] };
  if (G.pocas) f.coisas = Array.from({ length: G.pocas.quantas }, (_, i) => { const a = (i / G.pocas.quantas) * Math.PI * 2 + nextRandom(state); const d = R * (0.2 + 0.5 * nextRandom(state)); return { x: Math.cos(a) * d, y: Math.sin(a) * d }; });
  if (G.raios) f.coisas = [];
  state.fusao = f;
  state.fusaoEspera = G.dura + REACAO.espera;
  state.events.push({ type: 'reacao', forma: r.forma, nome: r.nome, donos, x, y, enorme });
  if (G.estouro) estourar(state, f, G.estouro);
}

function viver(state, f) {
  const { G } = f;
  f.t += DT;
  if (f.t > f.dura) { state.fusao = null; return; }
  if (G.vortice) { // anda pela arena, em espiral
    f.a += 0.75 * DT;
    const r = R * (0.42 + 0.22 * Math.sin(f.t * 0.9));
    f.x += (Math.cos(f.a) * r - f.x) * 1.4 * DT;
    f.y += (Math.sin(f.a) * r - f.y) * 1.4 * DT;
  }
  if (G.raios) {
    f.falta = (f.falta ?? 0.3) - DT;
    if (f.falta <= 0 && f.t < f.dura - G.raios.aviso) {
      f.falta = G.raios.cada;
      const alvo = state.beys[Math.floor(nextRandom(state) * 2)];
      const [a, d] = [nextRandom(state) * Math.PI * 2, nextRandom(state) * 230];
      f.coisas.push({ x: alvo.x + alvo.vx * 0.3 + Math.cos(a) * d, y: alvo.y + alvo.vy * 0.3 + Math.sin(a) * d, t: G.raios.aviso });
    }
    for (const c of f.coisas) {
      if ((c.t -= DT) > 0) continue;
      state.events.push({ type: 'raioCai', x: c.x, y: c.y });
      estourar(state, { ...f, x: c.x, y: c.y }, G.raios);
    }
    f.coisas = f.coisas.filter((c) => c.t > 0);
  }
  if (G.choque) f.pulsa = (f.pulsa ?? G.choque.cada) - DT;
  state.beys.forEach((b, i) => {
    if (!livre(b)) return;
    const k = resiste(f, b);
    const dentro = noPiso(b) && (!G.meio || Math.hypot(b.x, b.y) < G.meio);
    if (dentro) {
      if (G.chao) b.sofre = Object.assign(b.sofre ?? {}, Object.fromEntries(Object.entries(G.chao).map(([n, v]) => [n, (b.sofre?.[n] ?? 1) * (1 + (v - 1) * (v > 1 ? 1 : k))])));
      b.spin -= (G.dreno ?? 0) * k * DT;
      b.folego = Math.max(0, b.folego - (G.folego ?? 0) * k * DT);
      b.special = Math.max(0, b.special - (G.barra ?? 0) * k * DT);
      if (G.breca) { b.vx *= 1 - G.breca * k * DT; b.vy *= 1 - G.breca * k * DT; }
      if (G.choque && f.pulsa <= 0) { b.spin -= G.choque.giro * k; desequilibrar(state, b, G.choque.bambo * k, null); state.events.push({ type: 'reacaoAcerta', forma: f.forma, alvo: i, x: b.x, y: b.y }); }
    }
    if (G.pocas && noPiso(b) && f.coisas.some((c) => Math.hypot(c.x - b.x, c.y - b.y) < G.pocas.raio)) {
      b.spin -= G.pocas.dreno * k * DT;
      b.folego = Math.max(0, b.folego - G.pocas.folego * k * DT);
    }
    const V = G.vortice;
    if (!V) return;
    const [ux, uy, d] = longe(b, f.x, f.y);
    if (!noPiso(b) || d > V.raio || f.largou > 0) { f.preso[i] = Math.max(0, f.preso[i] - DT); return; }
    b.vx -= (ux * V.puxa + uy * V.roda) * k * DT;
    b.vy -= (uy * V.puxa - ux * V.roda) * k * DT;
    b.spin -= (V.dreno ?? 0) * k * DT;
    f.preso[i] += DT * k;
    if (f.preso[i] < V.pega) return;
    f.preso[i] = -1.2;
    b.vx += ux * V.joga * k;
    b.vy += uy * V.joga * k;
    if (V.alto) b.vz = Math.max(b.vz, V.alto * k);
    b.spin -= V.giro * k;
    desequilibrar(state, b, 0.6 * k + 0.1, null);
    state.events.push({ type: 'reacaoAcerta', forma: f.forma, alvo: i, x: b.x, y: b.y });
  });
  if (G.choque && f.pulsa <= 0) f.pulsa = G.choque.cada;
}

export const soltarNevoa = (state, x, y, cor = 'fumaca') => { state.nevoa.push({ x, y, t: REACAO.fumaca, cor }); if (state.nevoa.length > 60) state.nevoa.shift(); };

// A bey que cruza o rastro de fogo abre um buraco do tamanho dela, e o trecho vira fumaça por 1 s; a água o apaga.
function rasgarFogo(state) {
  state.beys.forEach((b, i) => {
    if (b.poder?.elemento !== 'fogo' || !b.poder.coisas) return;
    const o = state.beys[1 - i];
    const molha = o.poder?.elemento === 'agua' && o.poder.t > 0.6;
    const some = (c) => (noPiso(o) && Math.hypot(c.x - o.x, c.y - o.y) < o.r * 1.6) || (state.fusao && FORMA[state.fusao.forma].apaga && Math.hypot(c.x, c.y) < 600);
    let corte = false;
    const ficam = [];
    for (const c of b.poder.coisas) {
      if (molha && Math.hypot(c.x, c.y) < 600) c.t -= REACAO.apaga * DT;
      if (some(c)) { soltarNevoa(state, c.x, c.y, molha ? 'vapor' : 'fumaca'); corte = true; continue; }
      if (c.t <= 0) { if (molha) soltarNevoa(state, c.x, c.y, 'vapor'); corte = true; continue; }
      if (corte && ficam.length) c.corta = true; // a cortina não emenda por cima do buraco
      corte = false;
      ficam.push(c);
    }
    b.poder.coisas = ficam;
  });
}

function misturar(state) {
  state.misturas = (state.misturas ?? []).filter((m) => (m.t += DT) < MENOR.dura);
  state.misturaEspera = Math.max(0, (state.misturaEspera ?? 0) - DT);
  const [a, b] = state.beys;
  if (!state.chocou || state.misturaEspera > 0 || a.state !== 'active' || b.state !== 'active') return;
  const donos = state.defs.map((d) => elementoDaBey(d.id));
  const r = donos.every(Boolean) && reacaoDe(...donos);
  if (!r) return;
  state.misturaEspera = MENOR.espera;
  const M = MENOR[r.forma];
  const k = MENOR.forca[(a.poder ? 1 : 0) + (b.poder ? 1 : 0)];
  const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  for (const q of state.beys) {
    if (!livre(q)) continue;
    const g = k * (q.guard ? 0.5 : 1);
    const [ux, uy] = longe(q, x, y);
    q.vx += (ux * (M.empurra ?? 0) - uy * (M.roda ?? 0)) * g;
    q.vy += (uy * (M.empurra ?? 0) + ux * (M.roda ?? 0)) * g;
    if (M.sobe && k === 1) q.vz = Math.max(q.vz, M.sobe * g);
    q.spin -= (M.giro ?? 0) * g;
    q.folego = Math.max(0, q.folego - (M.folego ?? 0) * g);
    q.special = Math.max(0, q.special - (M.barra ?? 0) * g);
    if (M.bambo) desequilibrar(state, q, M.bambo * g, null);
    if (M.t) q.effects.push({ t: M.t * g, fx: 'mistura', speed: M.speed ?? 1, knockIn: M.knockIn ?? 1 });
  }
  state.misturas.push({ x, y, t: 0, k, donos, forma: r.forma });
  state.events.push({ type: 'mistura', forma: r.forma, nome: r.nome, donos, forca: k, x, y });
}

// Depois dos poderes, a cada tick.
export function passoDasReacoes(state) {
  state.nevoa = (state.nevoa ?? []).filter((n) => (n.t -= DT) > 0);
  rasgarFogo(state);
  if (state.fusao) viver(state, state.fusao);
  state.fusaoEspera = Math.max(0, (state.fusaoEspera ?? 0) - DT);
  state.calma = Math.max(0, (state.calma ?? 0) - DT);
  misturar(state);
  const [a, b] = state.beys;
  const A = state.ambiente;
  // A primeira da rodada nasce sozinha. A outra, só se as beys se baterem com o ambiente aberto (O-103): eram todas iguais,
  // 203 ticks depois do golpe, e agora quem joga decide se chama a fusão ou foge dela.
  if (A && !A.fundiu && !state.calma && A.total - A.t > ENORME.quando && a.poder && b.poder && (state.enormes ?? 0) < fusoesQueCabem(state) && (!state.enormes || state.chocou)) {
    A.fundiu = true;
    state.enormes = (state.enormes ?? 0) + 1;
    state.fundiuEm = state.phaseTicks * DT;
    const r = reacaoDe(a.poder.elemento, b.poder.elemento);
    // Vídeo, fusão enorme e outro vídeo em 4 s ninguém acompanha (O-56): os dois golpes principais voltam a carregar um pouco.
    if (r) for (const x of [a, b]) { x.superUsed = true; x.superVolta = Math.max(x.superVolta ?? 0, ENORME.respiro); }
    if (r) fundir(state, r, [a.poder.elemento, b.poder.elemento], (a.x + b.x) / 2, (a.y + b.y) / 2, true);
  }
  const fora = a.poder?.t > 1.2 && b.poder?.t > 1.2 && a.state === 'active' && b.state === 'active';
  if (!fora || state.fusao || state.fusaoEspera > 0) { state.tocando = 0; return; }
  const r = reacaoDe(a.poder.elemento, b.poder.elemento);
  if (!r) return;
  const ponto = state.chocou ? [(a.x + b.x) / 2, (a.y + b.y) / 2] : encontro(lugares(a, a.poder, false), lugares(b, b.poder, false));
  state.tocando = ponto ? state.tocando + DT : Math.max(0, state.tocando - DT);
  if (ponto && (state.chocou || state.tocando > REACAO.encosta)) fundir(state, r, [a.poder.elemento, b.poder.elemento], ...ponto);
}
export const elementoDaBey = (id) => PODERES[feraDaBey(id)]?.elemento ?? null;
