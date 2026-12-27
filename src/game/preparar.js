// O que dá para buscar antes de precisar (D-150): a espera que não acontece é a melhor de todas.
import { cardBlader, roster } from '@/content/roster';
import { PALCO } from '@/content/palco-menu';
import { indice3d, PASTAS_3D } from '@/content/personagens-3d';

const pedidos = new Set();

// Deixa os arquivos no cache do navegador, em baixa prioridade, uma vez só cada.
export function aquecer(urls) {
  for (const url of urls) {
    if (!url || pedidos.has(url)) continue;
    pedidos.add(url);
    fetch(url, { priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => pedidos.delete(url));
  }
}

const imagem = (src) => { const i = new Image(); i.src = src; return i.decode(); };

// Primeira abertura: fontes, arte do título, cards e lista de modelos. Nada disso é obrigatório: o que falhar é pulado,
// e depois de LIMITE o jogo abre com o que tiver.
const LIMITE = 8000;
export async function prepararJogo(aoAvancar) {
  const passos = [
    ['Abrindo a arena', () => document.fonts.ready],
    ['Acordando a Dragoon', () => fetch(`/3d/arenas/${PALCO.arena}.glb`).then((r) => r.arrayBuffer())],
    ...PASTAS_3D.map((p) => ['Chamando os bladers', () => fetch(indice3d(p))]),
    ...roster.map((c) => ['Chamando os bladers', () => imagem(cardBlader(c.slug))]),
  ];
  let feitos = 0;
  const tudo = Promise.all(passos.map(([etapa, fazer]) => Promise.resolve().then(fazer).catch(() => {}).then(() => aoAvancar(++feitos / passos.length, etapa))));
  await Promise.race([tudo, new Promise((r) => { setTimeout(r, LIMITE); })]);
}
