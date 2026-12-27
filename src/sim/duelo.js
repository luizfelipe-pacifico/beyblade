// Duelo das feras (D-204): com as duas feras em campo, um choque forte faz as duas se pegarem no meio da arena. Em até três
// trocas, cada jogador escolhe em segredo: a defesa segura o ataque, a esquiva contorna a defesa e o ataque pega a esquiva.
// No empate vale a força: giro, fôlego e o jeito do tipo. Quem vence joga a outra longe, encurta a fera dela e fica com o laço,
// que abre o modo supremo (suprema.js). Só regras; o desenho é do render.
import { DT, FERA, PHYSICS as P } from './constants.js';
import { inclinar } from './eixo.js';

export const DUELO = {
  impacto: 0.45, tarde: 15, impactoTarde: 0.15, espera: 38, primeira: 5, entra: 0.7, escolhe: 0.95, mostra: 0.95, trocas: 3, // s; a partir de quanto choque, e de quanto em quanto
  roda: 210, gira: 1.1, junta: 5, // as beys giram uma em volta da outra no meio, longe das patas: mm, rad/s, 1/s
  jeito: 0.3, parado: 0.45, igual: 0.05, // vantagem do tipo no empate; o que perde quem não escolheu; diferença que ainda é empate
  tudo: 1.4, // em 1 a 1, a troca que decide dá mais tempo para escolher e não empata (D-223)
  medo: 0.02, respira: 2, calma: 3, // giro que as duas perdem por repetir a mesma defesa ou esquiva (O-116); s sem fusão enorme depois do fim (O-115)
  tempo: 18, giro: 0.035, empurra: 1150, sobe: 900, tomba: 0.5, empate: 480, alivio: 0.6,
};
export const ESCOLHAS = ['ataque', 'defesa', 'esquiva'];
export const VENCE = { ataque: 'esquiva', defesa: 'ataque', esquiva: 'defesa' };
export const JEITO = { attack: 'ataque', defense: 'defesa', stamina: 'esquiva', balance: null };

// Em que ponto da cena (0 a 1) a pancada que decide pega (D-215). Quem segura ou contorna primeiro sofre ou foge, e só depois responde.
export const quandoPega = (fez, ponto) => (ponto !== null && fez[0] !== fez[1] && fez[ponto] !== 'ataque' ? 0.66 : fez[0] === 'esquiva' && fez[1] === 'esquiva' ? 0.62 : fez.includes('esquiva') && fez.includes('ataque') ? 0.44 : 0.36);

export const BLOQUEIO = 0.32; // em que ponto o ataque para no escudo que o segurou (O-110)
export const semPancada = (fez, ponto) => ponto === null && fez[0] === 'esquiva' && fez[1] === 'esquiva'; // uma procura as costas da outra e ninguém bate (O-109)
export const segurou = (fez, ponto) => fez.includes('ataque') && fez.includes('defesa') && ponto !== fez.indexOf('ataque');

const fera = (b) => b.effects.find((e) => e.fx === 'fera');
export const contra = (escolha) => ESCOLHAS.find((e) => VENCE[e] === escolha);

// Uma arena de golpe principal ou uma mistura comum não impedem mais: bloqueavam 80% do tempo das duas feras juntas (O-108).
export const podeDuelar = (state, impacto) => !state.treino && state.phase === 'battle' && !state.duelo && !state.disputa && !(state.fusao?.enorme) && !state.suprema
  && !(state.dueloEspera > 0) && impacto > P.strongImpact * (state.beys.every((b) => (fera(b)?.saiu ?? 0) > DUELO.tarde) ? DUELO.impactoTarde : DUELO.impacto) // já faz tempo que se encaram (O-71)
  && state.beys.every((b) => b.state === 'active' && (fera(b)?.t ?? 0) > 6 && (fera(b)?.saiu ?? 99) > DUELO.primeira && !b.golpe && !b.voo && !b.monta && b.alto <= 0);

export function comecarDuelo(state) {
  const [a, b] = state.beys;
  state.duelo = {
    t: 0, etapa: 'entra', troca: 0, escolhas: [null, null], antes: [true, true], placar: [0, 0], ponto: null,
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, ang: Math.atan2(b.y - a.y, b.x - a.x),
  };
  state.events.push({ type: 'dueloComeca' });
}

function apertou(i, d, h) {
  const agora = { ataque: Boolean(h?.attack), defesa: Boolean(h?.defend), esquiva: Boolean(h?.dodge || h?.jump) };
  const antes = d.antes[i];
  d.antes[i] = agora;
  if (antes === true) return null; // o que já vinha apertado do choque não conta
  return ESCOLHAS.find((e) => agora[e] && !antes[e]) ?? null;
}

// Quem leva a troca: 0, 1 ou null.
export function julgar(beys, escolhas, decide = false) {
  const usa = escolhas.map((e, i) => e ?? JEITO[beys[i].tipo] ?? 'ataque');
  if (escolhas.every(Boolean) || escolhas.some(Boolean)) {
    if (VENCE[usa[0]] === usa[1] && escolhas[0]) return 0;
    if (VENCE[usa[1]] === usa[0] && escolhas[1]) return 1;
  }
  const forca = beys.map((b, i) => 0.7 * b.spin + 0.3 * b.folego + (JEITO[b.tipo] === usa[i] ? DUELO.jeito : JEITO[b.tipo] === null ? DUELO.jeito / 2 : 0) - (escolhas[i] ? 0 : DUELO.parado));
  const dif = forca[0] - forca[1];
  return Math.abs(dif) < (decide ? 1e-6 : DUELO.igual) ? null : dif > 0 ? 0 : 1;
}

// Enquanto dura, os botões escolhem e as beys giram no meio. Devolve true se o duelo tomou o tick.
export function passoDoDuelo(state, inputs) {
  state.dueloEspera = Math.max(0, (state.dueloEspera ?? 0) - DT);
  for (const b of state.beys) { const f = fera(b); if (f) f.saiu = (f.saiu ?? 0) + DT; }
  const d = state.duelo;
  if (!d) return false;
  if (state.beys.some((b) => b.state !== 'active' || !fera(b))) { state.duelo = null; state.dueloEspera = DUELO.espera; return false; }
  d.t += DT;
  const k = 1 - Math.exp(-DUELO.junta * DT);
  d.x -= d.x * k;
  d.y -= d.y * k;
  d.ang += DUELO.gira * DT;
  state.beys.forEach((b, i) => {
    const s = i ? 1 : -1;
    const [x, y] = [d.x + s * Math.cos(d.ang) * DUELO.roda, d.y + s * Math.sin(d.ang) * DUELO.roda];
    b.x += (x - b.x) * k;
    b.y += (y - b.y) * k;
    Object.assign(b, { vx: 0, vy: 0, attackCharge: 0, guard: false, bote: null, turbo: 0, corre: 0 });
    Object.assign(b.btn, { attack: false, defend: false, jump: false, dodge: false, comboLR: true, comboAD: true });
  });
  if (d.etapa === 'entra') { if (d.t >= DUELO.entra) trocar(state, d); return true; }
  if (d.etapa === 'escolhe') {
    state.beys.forEach((b, i) => {
      const e = apertou(i, d, inputs[i]?.held);
      if (!e || d.escolhas[i]) return; // a primeira vale: não dá para mudar vendo o outro
      d.escolhas[i] = e;
      state.events.push({ type: 'dueloPronto', slot: i });
    });
    if (d.t < tempoDeEscolher(d) && !(d.escolhas[0] && d.escolhas[1] && d.t > (d.tudo ? 1 : 0.45))) return true;
    d.ponto = julgar(state.beys, d.escolhas, d.tudo);
    if (d.ponto !== null) d.placar[d.ponto]++;
    d.escolhas.forEach((e, i) => { if (e) ((state.beys[i].duelou ??= {})[e] = (state.beys[i].duelou[e] ?? 0) + 1); });
    d.fez = d.escolhas.map((e, i) => e ?? JEITO[state.beys[i].tipo] ?? 'ataque');
    Object.assign(d, { etapa: 'mostra', t: 0, troca: d.troca + 1 });
    d.igual = d.fez[0] === d.fez[1];
    if (d.igual && d.fez[0] !== 'ataque') for (const b of state.beys) b.spin = Math.max(0.02, b.spin - DUELO.medo);
    d.mornas = d.fez.includes('ataque') ? 0 : (d.mornas ?? 0) + 1;
    state.events.push({ type: 'dueloTroca', slot: d.ponto, fez: [...d.fez], placar: [...d.placar] });
    return true;
  }
  if (!d.travou && segurou(d.fez, d.ponto) && d.t >= BLOQUEIO * DUELO.mostra) {
    d.travou = true;
    state.events.push({ type: 'dueloBloqueio', slot: d.fez.indexOf('defesa'), tudo: d.tudo });
  }
  if (!d.pegou && !semPancada(d.fez, d.ponto) && !(d.ponto === null && segurou(d.fez, d.ponto)) && d.t >= quandoPega(d.fez, d.ponto) * DUELO.mostra) {
    d.pegou = true;
    state.events.push({ type: 'dueloPancada', slot: d.ponto, fez: [...d.fez], tudo: d.tudo });
  }
  if (d.t < DUELO.mostra) return true;
  if (d.troca >= DUELO.trocas || Math.max(...d.placar) > DUELO.trocas / 2) acabar(state, d); else trocar(state, d);
  return true;
}

export const tempoDeEscolher = (d) => (d.tudo ? DUELO.tudo : DUELO.escolhe);

function trocar(state, d) {
  Object.assign(d, { etapa: 'escolhe', t: 0, escolhas: [null, null], antes: [true, true], ponto: null, pegou: false, travou: false, tudo: d.placar[0] === 1 && d.placar[1] === 1 });
  if (d.tudo) state.events.push({ type: 'dueloTudo' });
}

function acabar(state, d) {
  const [p, q] = d.placar;
  const slot = p === q ? null : p > q ? 0 : 1;
  state.duelo = null;
  state.dueloEspera = DUELO.espera;
  state.calma = DUELO.calma;
  state.disputaFolga = DUELO.alivio;
  state.beys.forEach((b, i) => {
    const s = i ? 1 : -1;
    const [nx, ny] = [s * Math.cos(d.ang), s * Math.sin(d.ang)];
    const v = slot === null ? DUELO.empate : slot === i ? 150 : DUELO.empurra;
    Object.assign(b, { vx: nx * v, vy: ny * v });
    if (slot === null) return;
    if (slot === i) { b.laco = true; b.superVolta = Math.min(b.superVolta ?? 0, 1); return; }
    b.vz = DUELO.sobe;
    b.spin -= DUELO.giro;
    inclinar(b, nx, ny, DUELO.tomba);
    const f = fera(b);
    f.t = Math.max(1, f.t - DUELO.tempo);
  });
  state.events.push({ type: 'dueloFim', slot, placar: [...d.placar], x: d.x, y: d.y });
}
