// O comentarista (D-248): ouve a simulação e escolhe a fala. Puro (sem DOM). Fala pouco, não se repete e só conhece quem está lutando.
import { DA_FERA, DO_TIPO, MOMENTOS } from '../content/comentarios.js';

export const RITMO = { mostra: 3.4, folga: 6, calmo: 11, lembra: 24 }; // s; `lembra` é quantas falas passam até uma poder voltar

const PANCADA = 0.75; // da força máxima do choque: menos que isso é rotina
const BORDA = 0.55; // idem, na mureta
const DE_EVENTO = {
  go: () => ['comeca', 0],
  critical: (e) => ['critico', e.slot],
  shieldBreak: (e) => ['escudo', e.slot],
  dodge: (e) => ['esquiva', e.slot],
  wall: (e, maxima) => (e.impact > BORDA * maxima ? ['borda', e.slot] : null),
  costas: (e) => ['costas', 1 - e.alvo],
  montou: (e) => ['montou', 1 - e.alvo],
  disputaComeca: () => ['forca', 0],
  embalo: (e) => (e.valor >= 1 ? ['embalo', e.slot] : null),
  fera: (e) => ['fera', e.slot],
  dueloComeca: () => ['duelo', 0],
  dueloFim: (e) => (e.slot === null ? null : ['dueloVence', e.slot]),
  suprema: (e) => ['suprema', e.slot],
  viradaAbre: (e) => ['porUmFio', e.slot],
  virada: (e) => ['virada', e.slot],
  retaFinal: () => ['final', 0],
  finish: (e) => (e.winner ? ['acabou', e.winner - 1] : ['empate', 0]),
};

export function criarComentarista({ lutadores, forcaMaxima = 1, random = Math.random }) {
  const ditas = [];
  let relogio = 0;
  let livreEm = 0; // a fala da tela acaba
  let calmoEm = RITMO.calmo;
  let peso = 0;

  const preencher = (fala, slot) => {
    const [a, b] = [lutadores[slot], lutadores[1 - slot]];
    return fala.replaceAll('{a}', a.nome).replaceAll('{b}', b.nome).replaceAll('{beyA}', a.bey).replaceAll('{beyB}', b.bey);
  };
  const sortear = (falas) => {
    const novas = falas.filter((f) => !ditas.includes(f));
    if (!novas.length) return null; // melhor calar do que repetir
    return novas[Math.floor(random() * novas.length) % novas.length];
  };
  const dizer = (falas, slot, p) => {
    const fala = sortear(falas);
    if (!fala) return null;
    ditas.push(fala);
    if (ditas.length > RITMO.lembra) ditas.shift();
    livreEm = relogio + RITMO.mostra;
    calmoEm = relogio + RITMO.calmo;
    peso = p;
    return { texto: preencher(fala, slot), ms: RITMO.mostra * 1000 };
  };

  const pode = (p) => {
    if (relogio >= livreEm + RITMO.folga) return true;
    if (p === 4) return true;
    if (p === 3) return peso < 3 || relogio >= livreEm;
    return p === 2 && relogio >= livreEm;
  };

  // Momento calmo: quem está na frente, o tipo, a fera de um dos dois ou uma fala geral.
  const calmaria = (state) => {
    const [s0, s1] = state.beys.map((b) => b.spin);
    const slot = random() < 0.5 ? 0 : 1;
    const opcoes = [[MOMENTOS.calmo.falas, slot]];
    if (Math.abs(s0 - s1) > 0.2) opcoes.push([MOMENTOS.vantagem.falas, s0 > s1 ? 0 : 1]);
    else if (relogio > 20) opcoes.push([MOMENTOS.parelho.falas, slot]);
    if (DO_TIPO[lutadores[slot].tipo]) opcoes.push([DO_TIPO[lutadores[slot].tipo], slot]);
    if (DA_FERA[lutadores[slot].fera]) opcoes.push([DA_FERA[lutadores[slot].fera].luta, slot]);
    const [falas, de] = opcoes[Math.floor(random() * opcoes.length) % opcoes.length];
    return dizer(falas, de, 1);
  };

  return {
    // Um passo da simulação. Devolve { texto, ms } quando há o que dizer.
    passar(state, dt) {
      relogio += dt;
      let melhor = null;
      for (const e of state.events) {
        const achou = e.type === 'hit' ? (e.impact > PANCADA * forcaMaxima ? ['pancada', 0] : null) : DE_EVENTO[e.type]?.(e, forcaMaxima);
        if (!achou) continue;
        const p = MOMENTOS[achou[0]].peso;
        if (!melhor || p > melhor.p) melhor = { momento: achou[0], slot: achou[1], p };
      }
      if (melhor && pode(melhor.p)) {
        const fera = melhor.momento === 'fera' ? DA_FERA[lutadores[melhor.slot].fera]?.chega : null;
        return dizer(fera ?? MOMENTOS[melhor.momento].falas, melhor.slot, melhor.p);
      }
      if (state.phase === 'battle' && relogio >= calmoEm) { calmoEm = relogio + 3; return calmaria(state); }
      return null;
    },
  };
}
