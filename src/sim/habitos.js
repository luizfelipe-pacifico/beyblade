// O que cada jogador costuma fazer em cada situação (D-260). Vale a partida inteira: quem apanhou na primeira rodada aprende e vira na terceira.
// Três das quatro últimas jogadas iguais na mesma situação viram um padrão, que a tela mostra aos dois: quem lê pune, quem é lido pode blefar.
// O padrão não dá dano nem fôlego a ninguém: vencer a jogada certa sobre ele deixa a guarda da outra aberta um pouco mais.
import { ARENA_RADIUS, DT } from './constants.js';

export const HABITO = { olha: 4, certo: 3, aberta: 1.25, momento: 1.8, borda: 0.68, cansado: 0.3, vale: 2 };
export const SITUACOES = ['apanhou', 'acertou', 'cansado', 'borda'];

export const habitosNovos = () => [{}, {}];

/** Em que situação a bey está; null: luta aberta, em que repetir não diz nada. */
export function situacao(state, b) {
  if (b.momento && state.tick - b.momento.tick < HABITO.momento / DT) return b.momento.tipo;
  if (b.folego < HABITO.cansado) return 'cansado';
  return Math.hypot(b.x, b.y) > HABITO.borda * ARENA_RADIUS ? 'borda' : null;
}

/** A jogada que ela costuma fazer nessa situação, ou null. */
export function habito(state, slot, sit) {
  const vistas = state.habitos?.[slot]?.[sit] ?? [];
  const ultima = vistas.at(-1);
  return [ultima, vistas.at(-2)].find((j) => j && vistas.filter((x) => x === j).length >= HABITO.certo) ?? null;
}

const JOGADAS = new Set(['rapida', 'cheia', 'pisao', 'aparo', 'esquiva']); // os golpes por comando têm a própria leitura

export function anotar(state, b, jogada) {
  b.previsto = null;
  const sit = situacao(state, b);
  if (!sit || !state.habitos || !JOGADAS.has(jogada)) return;
  const antes = habito(state, b.slot, sit);
  if (antes) b.previsto = { sit, seguiu: antes === jogada, tick: state.tick };
  const meus = state.habitos[b.slot];
  meus[sit] = [...(meus[sit] ?? []), jogada].slice(-HABITO.olha);
  const agora = habito(state, b.slot, sit);
  if (!agora || meus.ditos?.[sit] === agora) return; // dito uma vez só, até mudar
  meus.ditos = { ...meus.ditos, [sit]: agora };
  state.events.push({ type: 'costume', slot: b.slot, situacao: sit, acao: agora });
}

export const marcarMomento = (state, b, tipo) => { b.momento = { tipo, tick: state.tick }; };

/** `quem` venceu a jogada de `alvo`: quanto a guarda aberta dura a mais. */
export function peloHabito(state, quem, alvo) {
  const vale = (b) => b.previsto && state.tick - b.previsto.tick < HABITO.vale / DT;
  const tipo = vale(alvo) && alvo.previsto.seguiu ? 'padraoLido' : vale(quem) && !quem.previsto.seguiu ? 'blefe' : null;
  if (!tipo) return 1;
  if (tipo === 'blefe') { // enganou: o outro tem de aprender de novo
    const seus = state.habitos[quem.slot];
    seus[quem.previsto.sit] = [];
    if (seus.ditos) delete seus.ditos[quem.previsto.sit];
  }
  alvo.previsto = null;
  quem.previsto = null;
  state.events.push({ type: tipo, slot: quem.slot, alvo: alvo.slot });
  return HABITO.aberta;
}
