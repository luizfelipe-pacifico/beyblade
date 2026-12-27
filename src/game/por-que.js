// Por que a rodada acabou assim (D-232): o que jogou a bey para fora, ou por quanto a outra ainda girava. Lê os eventos da
// simulação; quem mostra é a faixa do fim da rodada.
import { DT, GIRO_MAXIMO } from '../sim/constants.js';

const VALE = 2.5; // s: a pancada mais velha que isso não foi a que tirou a bey da arena
export const POR_UM_FIO = 0.03; // giro que sobrou

export const criarMemoria = () => ({ nome: [null, null], arsenal: [null, null], levou: [null, null] });

export function lembrar(m, e, tick, limpo = (nome) => nome) {
  if (e.type === 'roundStart') { Object.assign(m, criarMemoria()); return; }
  if (e.type === 'golpe' || e.type === 'special') m.nome[e.slot] = limpo(e.nome);
  if (e.type === 'arsenal') m.arsenal[e.slot] = e.nome;
  const [alvo, causa] = e.type === 'golpeAcerta' ? [e.alvo, m.nome[e.slot]]
    : e.type === 'arsenalAcerta' ? [e.alvo, m.arsenal[e.slot]]
      : e.type === 'supremaBate' && e.pegou ? [1 - e.slot, 'a fera em modo supremo']
        : e.type === 'dueloFim' && e.slot !== null ? [1 - e.slot, 'o duelo das feras']
          : e.type === 'punicao' ? [e.alvo, 'um golpe em cheio']
            : e.type === 'critical' ? [1 - e.slot, 'um choque crítico'] : [];
  if (causa) m.levou[alvo] = { causa, tick };
}

const giro = (v) => Math.round(Math.max(0, v) * GIRO_MAXIMO); // sem ponto de milhar, como no painel
export function porQue({ winner, finish }, beys, m, tick, nomes) {
  if (!winner) return 'As duas ao mesmo tempo';
  const [venceu, perdeu] = [beys[winner - 1], beys[2 - winner]];
  const quem = nomes[perdeu.slot]; // a frase vem embaixo do nome de quem venceu: sem o nome, parecia falar dele
  if (finish === 'ringout') {
    const l = m.levou[perdeu.slot];
    return l && (tick - l.tick) * DT <= VALE ? `${quem} foi para fora com ${l.causa}` : `${quem} saiu da arena com ${giro(perdeu.spin)} de giro`;
  }
  if (finish === 'decision') return `O tempo acabou: ${giro(venceu.spin)} contra ${giro(perdeu.spin)} de giro`;
  return venceu.spin < POR_UM_FIO ? `${quem} parou primeiro, por um fio: sobravam ${giro(venceu.spin)} de giro` : `${quem} parou primeiro: sobravam ${giro(venceu.spin)} de giro`;
}
