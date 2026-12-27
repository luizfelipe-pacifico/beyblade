// Sorteios da seleção (D-047). Puro: recebe o catálogo de beys (beys.generated.json) e o sorteio.
export const ALEATORIO = 'aleatoria';

// As três da partida de três (D-163): só ids que existem, sem repetir; o que faltar entra com as do blader e depois as outras.
export function equipeDeTres(beys, personagem, lista) {
  const pedidas = String(lista ?? '').split(',').filter((id) => Object.hasOwn(beys, id));
  const todas = Object.values(beys);
  return [...new Set([...pedidas, ...todas.filter((b) => b.dono === personagem).map((b) => b.id), ...todas.map((b) => b.id)])].slice(0, 3);
}

// "aleatoria" vira uma das beys do próprio personagem; qualquer outro valor passa direto.
export function sortearBey(beys, personagem, escolha, random = Math.random) {
  if (escolha !== ALEATORIO) return escolha;
  const lista = Object.values(beys).filter((b) => b.dono === personagem);
  return lista.length ? lista[Math.floor(random() * lista.length) % lista.length].id : undefined;
}
