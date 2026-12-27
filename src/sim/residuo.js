// O que fica na bey depois da batida (D-256): fogo que pega nela, água, gelo, faísca ou pó. É metal girando, não álcool: o giro alto
// apaga o fogo e joga a água fora em menos de um segundo, e a bey cansada fica com ele por mais tempo. O que já está nela muda o que
// a próxima batida faz. Os números são pequenos: quem castiga é o golpe (castigo.js). Determinístico.
import { DT, PHYSICS as P } from './constants.js';
import { desequilibrar } from './desequilibrio.js';

export const RESIDUO = {
  batida: 0.4, // de quanto da pancada forte em diante ela suja
  sai: { fogo: [0.3, 1.25], agua: [0.45, 1.1], gelo: [0.16, 0.42], raio: [0.95, 0.2], po: [0.25, 0.9] }, // por segundo: parada, e o que o giro cheio soma
  arrancada: 0.9, // e o que soma correr com tudo
  folego: 0.024, freio: { gelo: 0.93, po: 0.95 }, // por segundo pegando fogo; velocidade com gelo ou lama
  aquece: 0.75, esfria: 0.2, quente: 0.3, // o metal: por segundo; de quanto em diante a água chia nele
  bambo: 0.55, giro: 0.0015, respiro: 0.9, // o tranco das misturas; s entre duas
};
const TIPO = { fogo: 'fogo', 'fogo-negro': 'fogo', trevas: null, agua: 'agua', gelo: 'gelo', nevasca: 'gelo', raio: 'raio', 'raio-negro': 'raio', terra: 'po', vento: 'vento', laminas: 'vento' };
// Os dois em ordem alfabética. vira: o que fica nela; tranco: desequilibra.
export const MISTURAS = {
  'agua+fogo': { nome: 'vapor', vira: null },
  'agua+gelo': { nome: 'congela', vira: 'gelo' },
  'agua+po': { nome: 'lama', vira: 'po' },
  'agua+raio': { nome: 'choque', vira: 'agua', tranco: 1 },
  'fogo+gelo': { nome: 'racha', vira: null, tranco: 1 }, // choque térmico
  'fogo+po': { nome: 'vidro', vira: null },
  'fogo+raio': { nome: 'plasma', vira: 'fogo' },
  'fogo+vento': { nome: 'atica', vira: 'fogo' },
  'gelo+po': { nome: 'crosta', vira: 'gelo' },
  'gelo+raio': { nome: 'estilhaca', vira: null, tranco: 0.7 },
  'agua+vento': { nome: 'sopra', vira: null },
  'gelo+vento': { nome: 'nevasca', vira: 'gelo' },
  'po+vento': { nome: 'sopra', vira: null },
  'po+raio': { nome: 'fagulha', vira: null },
  'raio+vento': { nome: 'sopra', vira: null },
};
export const misturaDe = (a, b) => MISTURAS[[a, b].sort().join('+')] ?? null;

/** O elemento `el` pega na bey `b`, com `forca` de 0 a 1. */
export function sujar(state, b, el, forca) {
  let tipo = TIPO[el];
  if (!tipo || b.state !== 'active' || b.castigo || b.invuln > 0) return;
  const q = Math.min(1, forca) * (b.guard ? 0.5 : 1);
  const tinha = b.residuo;
  const chia = tipo === 'agua' && !tinha && (b.quente ?? 0) > RESIDUO.quente;
  const m = tinha && tinha.tipo !== tipo ? misturaDe(tinha.tipo, tipo) : chia ? MISTURAS['agua+fogo'] : null;
  if (m) {
    if (b.misturaEspera > 0) return;
    b.misturaEspera = RESIDUO.respiro;
    state.events.push({ type: 'residuoMistura', slot: b.slot, nome: m.nome, a: tinha?.tipo ?? 'fogo', b: tipo, x: b.x, y: b.y, forca: Math.max(q, tinha?.q ?? 0) });
    if (m.tranco) { desequilibrar(state, b, RESIDUO.bambo * m.tranco * (0.5 + 0.5 * q)); b.spin = Math.max(0.02, b.spin - RESIDUO.giro * m.tranco); }
    if (tipo === 'agua' || tipo === 'gelo') b.quente = 0;
    if (!m.vira) { b.residuo = null; return; }
    tipo = m.vira;
  }
  if (tipo === 'vento') return; // sozinho, o vento não deixa nada
  b.residuo = { tipo, el: tipo === TIPO[el] ? el : tinha?.el ?? el, q: Math.min(1, Math.max(tinha?.tipo === tipo ? tinha.q : 0, q) + (m ? 0.3 : 0)) };
}

export function passoDosResiduos(state) {
  for (const e of state.events) {
    if (e.type !== 'hit' || e.impact < P.strongImpact * RESIDUO.batida) continue;
    for (const b of state.beys) {
      const el = state.beys[1 - b.slot].poder?.elemento;
      if (el) sujar(state, b, el, 0.35 + 0.65 * Math.min(1, e.impact / (1.6 * P.strongImpact)));
    }
  }
  for (const b of state.beys) {
    b.misturaEspera = Math.max(0, (b.misturaEspera ?? 0) - DT);
    if (b.castigo?.tipo === 'queima') b.quente = Math.min(1, (b.quente ?? 0) + 1.2 * DT); // o castigo já desenha o fogo e cobra por ele (D-253)
    else b.quente = Math.max(0, (b.quente ?? 0) - RESIDUO.esfria * DT);
    const p = state.beys[1 - b.slot].poder;
    if (p?.elemento === 'fogo' && p.arde > 0 && !(b.misturaEspera > 0)) sujar(state, b, 'fogo', 0.5); // passou pelo rastro de fogo
    const r = b.residuo;
    if (!r) continue;
    if (b.state !== 'active') { b.residuo = null; continue; }
    const [parada, giro] = RESIDUO.sai[r.tipo];
    r.q -= (parada + giro * b.spin ** 2 + RESIDUO.arrancada * Math.min(1, b.turbo ?? 0)) * DT;
    if (r.tipo === 'fogo') {
      b.quente = Math.min(1, b.quente + RESIDUO.aquece * r.q * DT);
      b.folego = Math.max(0, b.folego - RESIDUO.folego * Math.max(0, r.q) * DT);
    }
    const freio = RESIDUO.freio[r.tipo];
    if (freio && r.q > 0.25 && !b.effects.some((e) => e.fx === 'residuo')) b.effects.push({ t: 0.25, fx: 'residuo', speed: freio });
    if (r.q <= 0) b.residuo = null;
  }
}
