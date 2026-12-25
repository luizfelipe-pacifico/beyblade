// Personagens 3D (D-059): qual modelo e qual animação cada tela usa. Puro, sem three nem DOM.
// Os modelos saem de scripts/blender/personagem.py e do `npm run art:3d` (ART.md).

export const INDICE_3D = '/3d/personagens/index.json';
export const modelo3d = (slug) => `/3d/personagens/${slug}.glb`;

// Câmera do personagem, em metros: cabe do chão até a ponta do cabelo (mais alta que a altura do corpo).
export const ENQUADRAMENTO = { fov: 24, olhar: 0.86, distancia: 4.5 };
export function faixaVisivel({ fov, olhar, distancia } = ENQUADRAMENTO) {
  const meia = Math.tan((fov / 2) * (Math.PI / 180)) * distancia;
  return { base: olhar - meia, topo: olhar + meia };
}

// Animações gravadas pelo script do Blender, todas em laço menos a comemoração.
// "pronto" é a pose de lançamento do anime (pernas abertas, lançador apontado no peito):
// a posição final de cada tela, como os bladers ficam antes do "3, 2, 1, Let it rip!".
export const CLIPES = {
  parado: { laco: true },
  andando: { laco: true },
  pronto: { laco: true },
  comemorando: { laco: false },
};

// Etapa da seleção → animação: escolhendo e girando o carrossel, parado; travado, pronto.
// A comemoração fica para a vitória.
const POR_ETAPA = { character: 'parado', bey: 'parado', ready: 'pronto' };
export const clipeDaEtapa = (etapa) => POR_ETAPA[etapa] ?? 'parado';

// Um ciclo do clipe "andando" tem dois passos. Como nos quadros do GBA, o passo segue a
// distância andada, não o relógio: freando, a perna desacelera junto e o pé não escorrega.
export function faseDaCaminhada(pose, passadas) {
  // Chegou à borda do prato: pose de lançamento, como no anime.
  if (pose.fase !== 'andando') return { clipe: 'pronto', fase: null };
  const ciclos = (pose.avanco * passadas) / 2;
  return { clipe: 'andando', fase: ciclos - Math.floor(ciclos) };
}

// Para onde o personagem olha (rotação em Y, radianos; o modelo olha para a câmera em 0).
// Na seleção, cada um vira um pouco para o centro; na entrada, de lado, andando para o prato.
export function viradaDoLado(jogador, tela) {
  const sinal = jogador === 0 ? 1 : -1;
  return sinal * (tela === 'entrada' ? Math.PI / 2 : 0.45);
}

// index.json → slugs com modelo. Aceita só slugs válidos, para nunca montar um caminho estranho.
export function slugsComModelo(indice) {
  const lista = Array.isArray(indice?.personagens) ? indice.personagens : [];
  return new Set(lista.filter((s) => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)));
}
