// Três beys por jogador (D-163): a cada rodada cada um escolhe uma, em segredo. Puro, sem DOM.
// Os dois dividem a mesma tela, então não há cursor: cada direção é uma bey, e a tela só diz "escolhida".
export const DIRECOES = { left: 0, up: 1, right: 2 };
export const TEMPO_DA_ESCOLHA = 20; // s

export const criarTrio = () => ({ usadas: [[], []], escolha: [null, null] });

// Quem já lutou fica de fora até as três terem lutado; aí as três voltam.
export function livres(t, slot) {
  const l = [0, 1, 2].filter((i) => !t.usadas[slot].includes(i));
  return l.length ? l : [0, 1, 2];
}

const trocar = (t, slot, valor) => ({ ...t, escolha: t.escolha.map((v, i) => (i === slot ? valor : v)) });

export function escolher(t, slot, i) {
  return t.escolha[slot] === null && livres(t, slot).includes(i) ? trocar(t, slot, i) : t;
}
// Mudar de ideia vale enquanto o outro ainda pensa.
export const desfazer = (t, slot) => (t.escolha[slot] !== null && t.escolha[1 - slot] === null ? trocar(t, slot, null) : t);
export const completa = (t) => t.escolha.every((v) => v !== null);

// Quem tem uma opção só não precisa apertar nada.
export function automaticas(t) {
  return [0, 1].reduce((acc, slot) => (acc.escolha[slot] === null && livres(acc, slot).length === 1 ? trocar(acc, slot, livres(acc, slot)[0]) : acc), t);
}

// O tempo acabou: sorteia para quem não escolheu.
export function sortearFaltantes(t, random = Math.random) {
  return [0, 1].reduce((acc, slot) => {
    if (acc.escolha[slot] !== null) return acc;
    const l = livres(acc, slot);
    return trocar(acc, slot, l[Math.floor(random() * l.length) % l.length]);
  }, t);
}

export function fecharRodada(t) {
  return {
    escolha: [null, null],
    usadas: t.usadas.map((u, slot) => [...(u.length >= 3 ? [] : u), t.escolha[slot]]),
  };
}

const VENCE = { attack: 'stamina', stamina: 'defense', defense: 'attack' };
export const vantagem = (a, b) => (VENCE[a] === b ? 1 : VENCE[b] === a ? -1 : 0);

// A CPU não vê a escolha do outro: olha só quais beys ele ainda tem e pega a que se sai melhor contra elas.
// Quanto maior o nível, mais vezes faz essa conta em vez de sortear.
export function escolhaDaCpu(t, slot, { nivel, tipos, random = Math.random }) {
  const minhas = livres(t, slot);
  if (random() > nivel * 0.18) return minhas[Math.floor(random() * minhas.length) % minhas.length];
  const delas = livres(t, 1 - slot);
  const nota = (i) => delas.reduce((soma, k) => soma + vantagem(tipos[slot][i], tipos[1 - slot][k]), 0);
  const melhor = Math.max(...minhas.map(nota));
  const boas = minhas.filter((i) => nota(i) === melhor);
  return boas[Math.floor(random() * boas.length) % boas.length];
}
