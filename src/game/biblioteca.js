// Carrossel da Biblioteca (D-249). Puro: posição de cada capa em volta da que está em foco, dando a volta na lista.
export const VIZINHAS = 3;
export const TROCA_HISTORIA = 7000; // ms de cada texto

export function lugarNoCarrossel(i, foco, total) {
  let d = (((i - foco) % total) + total) % total;
  if (d > total / 2) d -= total;
  return { distancia: d, visivel: Math.abs(d) <= VIZINHAS };
}
export const passo = (foco, lado, total) => (foco + lado + total) % total;
