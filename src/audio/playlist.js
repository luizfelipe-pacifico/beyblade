// O que toca em cada tela (D-246). Puro (sem DOM). Na luta, as músicas do anime saem sorteadas, e nenhuma volta antes de
// todas terem tocado; fora dela, só o instrumental próprio, em laço.
import { MUSICAS, musicaDe } from '../content/musicas.js';

// Trilha própria (D-239): a das feras em campo, a versão calma dela para a luta de quem não tem as músicas, e a dos menus.
export const TRILHA_DAS_FERAS = '/audio/trilha/feras-cheia.ogg';
export const INSTRUMENTAL = '/audio/trilha/tela-inicial.ogg';
export const RESERVA_DA_LUTA = '/audio/trilha/feras-base.ogg';

// 'decisiva' é a mesma luta: a rodada decisiva não corta a música no meio.
export const contextoDaMusica = (c) => (c === 'decisiva' ? 'batalha' : c);
export const sorteiaMusica = (contexto) => contextoDaMusica(contexto) === 'batalha';

// Próxima música da luta. `ouvidas`: slugs na ordem em que tocaram. Devolve o slug e a lista nova.
export function proximaMusica(ouvidas = [], random = Math.random) {
  const ultima = ouvidas.at(-1);
  const obra = (slug) => musicaDe(slug)?.versaoDe ?? slug; // a versão estendida é a mesma música: não emenda uma na outra
  const faltam = MUSICAS.filter((m) => !ouvidas.includes(m.slug));
  const base = faltam.length ? faltam : MUSICAS;
  const livres = base.filter((m) => !ultima || obra(m.slug) !== obra(ultima));
  const lista = livres.length ? livres : MUSICAS.filter((m) => obra(m.slug) !== obra(ultima));
  const { slug } = lista[Math.floor(random() * lista.length) % lista.length];
  return { slug, ouvidas: faltam.length > 0 && !ouvidas.includes(slug) ? [...ouvidas, slug] : [slug] };
}
