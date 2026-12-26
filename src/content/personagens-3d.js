// Personagens 3D (D-059): qual modelo e qual animação cada tela usa. Puro, sem three nem DOM.
// Os modelos saem de scripts/blender/personagem.py e do `npm run art:3d` (ART.md).

// `personagens` são os originais, versionados; `elenco` são os feitos só para o PC do usuário, fora do git (D-085).
export const PASTAS_3D = ['personagens', 'elenco'];
export const indice3d = (pasta) => `/3d/${pasta}/index.json`;
export const modelo3d = (slug, pasta = PASTAS_3D[0]) => `/3d/${pasta}/${slug}.glb`;

// Câmera do personagem, em metros: cabe do chão até a ponta do cabelo (mais alta que a altura do corpo).
export const ENQUADRAMENTO = { fov: 24, olhar: 0.86, distancia: 4.5 };
export function faixaVisivel({ fov, olhar, distancia } = ENQUADRAMENTO) {
  const meia = Math.tan((fov / 2) * (Math.PI / 180)) * distancia;
  return { base: olhar - meia, topo: olhar + meia };
}

// Enquadramentos de perto (D-078): a câmera mira o meio dos `ossos`, mais `acima`, e segue a animação.
// `subir` é quanto a câmera fica acima do alvo; `vista`, a virada (graus) em que a peça aparece melhor.
// "corpo" é o quadro das telas do jogo.
export const ENQUADRAMENTOS = {
  corpo: { nome: 'Corpo' },
  rosto: { nome: 'Rosto', ossos: ['head'], acima: 0.1, distancia: 1.1, subir: 0 },
  camisa: { nome: 'Camisa', ossos: ['spine_02', 'spine_03'], acima: 0.03, distancia: 1.8, subir: 0.05 },
  braco: { nome: 'Braço', ossos: ['upperarm_l', 'hand_l'], acima: 0.02, distancia: 1.5, subir: 0.05 },
  estojo: { nome: 'Estojo', ossos: ['estojo_tampa'], acima: 0, distancia: 0.7, subir: 0.1, vista: 270 },
  lancador: { nome: 'Lançador', ossos: ['hand_l', 'cordao'], acima: 0, distancia: 1.2, subir: 0.25, vista: 270 },
  bey: { nome: 'Bey', ossos: ['bey'], acima: 0, distancia: 0.8, subir: 0.2, vista: 270 },
  bermuda: { nome: 'Bermuda', ossos: ['thigh_l', 'thigh_r', 'calf_l', 'calf_r'], acima: 0.03, distancia: 1.7, subir: 0.05 },
  tenis: { nome: 'Tênis', ossos: ['foot_l', 'foot_r', 'ball_l', 'ball_r'], acima: 0.01, distancia: 1.2, subir: 0.35, vista: 325 },
};

// Luz de três pontos (docs/personagens-3d/ANIMACAO.md): principal de lado e acima da câmera, em graus; o
// preenchimento é a luz ambiente, até metade da principal. As duas somam π: na luz, a cor sai
// igual à do modelo, sem estourar. O recorte vem de trás, do lado da sombra, e `reflexo` é a força do ambiente nos
// brilhos (D-070). A luz do jogador é o filete em volta da silhueta.
export const LUZ = { lado: -38, altura: 38, preenchimento: 0.4, recorte: 1.5, reflexo: 0.22 };
export function luzes({ lado, altura, preenchimento, recorte, reflexo } = LUZ) {
  const [a, e] = [lado, altura].map((g) => g * (Math.PI / 180));
  const principal = Math.PI / (1 + preenchimento);
  return {
    principal,
    preenchimento: Math.PI - principal,
    recorte,
    reflexo,
    posicao: [Math.sin(a) * Math.cos(e) * 4, Math.sin(e) * 4, Math.cos(a) * Math.cos(e) * 4],
  };
}

// Animações gravadas pelo script do Blender. `depois` é o clipe que entra quando este termina.
// "preparo" é o ritual do lançamento: braço do lançador à frente, a outra mão tira a bey do estojo
// preso nesse braço, encaixa por baixo e vai para a alça do ripcord. Emenda em "pronto", a mesma pose parada, para a contagem.
// "pronto" é a pose de lançamento do anime (pernas abertas, lançador apontado no peito):
// a posição final de cada tela, como os bladers ficam antes do "3, 2, 1, Let it rip!".
// `expressao`: o rosto de cada clipe (src/content/expressoes.js). `surrado`: roupa suja e rasgada (src/render/surrado.js).
export const CLIPES = {
  parado: { laco: true, expressao: 'neutro' },
  andando: { laco: true, expressao: 'determinado' },
  mostrar: { laco: false, depois: 'mostrando', expressao: 'determinado' }, // estende a bey ao adversário, com o topo à mostra
  mostrando: { laco: true, expressao: 'fala' },
  preparo: { laco: false, depois: 'pronto', expressao: 'determinado' },
  pronto: { laco: true, expressao: 'determinado' },
  pronto_inclinado: { laco: true, expressao: 'determinado' },
  // A largada: puxa o ripcord, a bey cai girando, e ele acompanha. A câmera recua (`distancia`)
  // para a bey no chão, à frente dele, caber no quadro. `largada` e `chao`: segundos em que a bey
  // sai do lançador e toca o chão, para os efeitos (PUXADA, em scripts/blender/personagem.py).
  lancar: { laco: false, depois: 'assistindo', distancia: 5.8, largada: 11 / 30, chao: 21 / 30, expressao: 'grito' },
  lancar_inclinado: { laco: false, depois: 'assistindo', distancia: 5.8, largada: 11 / 30, chao: 21 / 30, expressao: 'grito' },
  assistindo: { laco: true, distancia: 5.8, expressao: 'esforco' },
  // Ergue os braços em V com um pulo e emenda nos pulinhos com as mãos bombando.
  // A distância cabe o personagem mais alto da prova (1,74 m) com os braços erguidos.
  comemorando: { laco: false, depois: 'festejando', distancia: 5.2, expressao: 'alegria' },
  festejando: { laco: true, distancia: 5.2, expressao: 'sorriso' },
  // Leva o golpe, cambaleia e cai num joelho; fica ali, bravo e sem fôlego.
  derrota: { laco: false, depois: 'derrotado', expressao: 'esforco', surrado: 1 },
  derrotado: { laco: true, expressao: 'bravo', surrado: 1 },
};

// Etapa da seleção → animação: escolhendo e girando o carrossel, parado; travado, prepara e fica pronto.
// A comemoração fica para a vitória.
const POR_ETAPA = { character: 'parado', bey: 'parado', ready: 'preparo' };
// Ângulo do lançador (0 reto, 1 inclinado, D-080) → a versão do clipe.
export const clipeDoAngulo = (clipe, tilt) => (tilt >= 0.5 && CLIPES[`${clipe}_inclinado`] ? `${clipe}_inclinado` : clipe);

export const clipeDaEtapa = (etapa) => POR_ETAPA[etapa] ?? 'parado';

// Um ciclo do clipe "andando" tem dois passos. Como nos quadros do GBA, o passo segue a
// distância andada, não o relógio: freando, a perna desacelera junto e o pé não escorrega.
export function faseDaCaminhada(pose, passadas) {
  // Chegou à borda do prato: encaixa a bey e pega o ripcord, antes da contagem.
  if (pose.fase !== 'andando') return { clipe: 'preparo', fase: null };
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
export function slugsComModelo(indice, pasta = PASTAS_3D[0]) {
  const lista = Array.isArray(indice?.[pasta]) ? indice[pasta] : [];
  return new Set(lista.filter((s) => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)));
}

// Folhas de conferência (D-084): as mesmas fotos, na mesma ordem, para todo personagem. Cada foto é
// [clipe, quadro, virada em graus, enquadramento]; o enquadramento é um nome de ENQUADRAMENTOS ou um objeto igual.
const PERTO = {
  mao: { ossos: ['hand_l'], acima: -0.04, distancia: 0.42, subir: 0.05 },
  mao_baixo: { ossos: ['hand_l'], acima: -0.04, distancia: 0.42, subir: -0.25 },
  puxa: { ossos: ['hand_r'], acima: -0.03, distancia: 0.45, subir: 0.05 },
  mecanica: { ossos: ['hand_l', 'cordao'], acima: 0, distancia: 0.62, subir: 0.35 },
  mecanica_baixo: { ossos: ['bey'], acima: 0, distancia: 0.42, subir: -0.25 },
  bey_cima: { ossos: ['bey'], acima: 0, distancia: 0.34, subir: 0.22 },
  pe: { ossos: ['foot_l'], acima: 0.02, distancia: 0.7, subir: 0.5 },
  pe_tras: { ossos: ['foot_r'], acima: 0, distancia: 0.9, subir: 0.15 },
  cabeca: { ossos: ['head'], acima: 0.14, distancia: 1.5, subir: 0.05 },
};
export const FOLHAS = {
  corpo: { nome: 'Corpo', colunas: 5, fotos: [0, 325, 270, 180, 90].map((g) => ['parado', 0, g, 'corpo']) },
  rosto: { nome: 'Rosto e cabelo', colunas: 3, fotos: [[0, 'rosto'], [325, 'rosto'], [270, 'rosto'], [180, 'cabeca'], [90, 'cabeca'], [0, 'cabeca']].map(([g, q]) => ['parado', 0, g, PERTO[q] ?? q]) },
  roupa: { nome: 'Roupa e tênis', colunas: 4, fotos: [['parado', 0, 0, 'camisa'], ['parado', 0, 180, 'camisa'], ['parado', 0, 270, 'camisa'], ['parado', 0, 0, 'bermuda'], ['parado', 0, 325, 'tenis'], ['parado', 0, 270, 'tenis'], ['parado', 0, 180, PERTO.pe], ['pronto', 0, 90, PERTO.pe_tras]] },
  maos: { nome: 'Mãos', colunas: 3, fotos: [['pronto', 0, 0, PERTO.mao], ['pronto', 0, 315, PERTO.mao], ['pronto', 0, 0, PERTO.mao_baixo], ['parado', 0, 270, PERTO.mao], ['parado', 0, 90, PERTO.puxa], ['pronto', 0, 0, PERTO.puxa]] },
  mecanica: { nome: 'Lançador e bey', colunas: 3, fotos: [['pronto', 0, 0, PERTO.mecanica], ['pronto', 0, 40, PERTO.mecanica], ['parado', 0, 270, PERTO.mecanica], ['assistindo', 0, 0, PERTO.bey_cima], ['pronto', 0, 0, PERTO.mecanica_baixo], ['parado', 0, 270, 'estojo']] },
  lancamento: { nome: 'Lançamento', colunas: 5, fotos: [['preparo', 16, 325, 'corpo'], ['preparo', 26, 325, 'corpo'], ['preparo', 42, 325, 'corpo'], ['pronto', 0, 325, 'corpo'], ['pronto', 0, 270, 'corpo'], ['pronto_inclinado', 0, 270, 'corpo'], ['lancar', 9, 325, 'corpo'], ['lancar', 14, 325, 'corpo'], ['lancar', 34, 325, 'corpo'], ['assistindo', 10, 325, 'corpo']] },
  poses: { nome: 'Outras poses', colunas: 5, fotos: [['andando', 0, 270, 'corpo'], ['andando', 8, 270, 'corpo'], ['comemorando', 12, 0, 'corpo'], ['festejando', 6, 0, 'corpo'], ['festejando', 6, 325, 'corpo'], ['mostrar', 12, 325, 'corpo'], ['mostrando', 0, 0, 'corpo'], ['mostrando', 0, 325, 'corpo'], ['mostrando', 0, 270, 'corpo'], ['mostrando', 0, 0, 'bey'], ['derrota', 6, 325, 'corpo'], ['derrota', 24, 325, 'corpo'], ['derrotado', 0, 325, 'corpo'], ['derrotado', 60, 325, 'corpo'], ['derrotado', 60, 0, 'corpo']] },
  expressoes: { nome: 'Expressões', colunas: 4, fotos: ['neutro', 'determinado', 'esforco', 'sorriso', 'alegria', 'fala', 'grito', 'bravo'].map((e) => ['parado', 0, 0, 'rosto', e]) },
};
