// Dicas da tela de carregamento (D-150). Cada uma ensina uma regra que vale no jogo e diz o porquê: a base está em
// docs/jogo/ESTRATEGIA.md, ESCOLA_DE_BLADERS.md e BEY_BEHAVIOR.md. Regra mudou? A dica muda junto.
// `tipos`: confronto de que ela fala; vem primeiro quando as duas beys são essas.
import { PODERES } from './poderes.js';

export const DICAS = [
  { tema: 'Tipos', tipos: ['attack', 'stamina'], texto: 'Ataque leva vantagem sobre resistência: ela fica parada no centro, vira alvo fácil e quase não tem atrito para segurar a pancada.' },
  { tema: 'Tipos', tipos: ['defense', 'attack'], texto: 'Defesa leva vantagem sobre ataque: ela aguenta o choque no lugar, e o recuo volta para quem bateu.' },
  { tema: 'Tipos', tipos: ['stamina', 'defense'], texto: 'Resistência leva vantagem sobre defesa: o peso que protege também gasta giro, e a mais leve dura mais.' },
  { tema: 'Tipos', tipos: ['balance'], texto: 'Equilíbrio não tem vantagem nem fraqueza fixa. A força dela é mudar de plano no meio da luta.' },
  { tema: 'Peças', texto: 'Ponta plana agarra o piso: a bey corre pela borda e bate forte, mas gasta o giro mais cedo.' },
  { tema: 'Peças', texto: 'Ponta fina quase não toca o piso: a bey fica no centro e gira por mais tempo.' },
  { tema: 'Peças', texto: 'Ponta de bola rola em volta do centro. Inclinada, encosta mais no piso, ganha velocidade e contra-ataca.' },
  { tema: 'Física', texto: 'Beys de giros opostos engrenam no contato: quem tem menos giro recebe de quem tem mais.' },
  { tema: 'Física', texto: 'Uma bey com muito giro é difícil de tirar da arena. Primeiro canse, depois empurre para fora.' },
  { tema: 'Lançamento', texto: 'Inclinado com ponta larga faz a bey cortar o centro em pétalas. Com ponta fina, ela desce para o meio e fica.' },
  { tema: 'Estratégia', texto: 'Levantar a guarda na hora do choque apara a investida e deixa o oponente aberto. Ataque nessa hora.' },
  { tema: 'Estratégia', texto: 'O oponente só se defende? Pule em cima: o pisão quebra a guarda.' },
  { tema: 'Estratégia', texto: 'O oponente está carregando um golpe? A investida rápida chega antes e interrompe.' },
  { tema: 'Estratégia', texto: 'Esquivar no momento certo vence a investida carregada e o pisão. Contra a rápida, prefira aparar.' },
  { tema: 'Estratégia', texto: 'Repetir o mesmo golpe tira a força dele, porque o oponente já espera. Varie as jogadas.' },
  { tema: 'Fôlego', texto: 'Cada ação gasta fôlego, e sem ele o golpe sai fraco. Volte para o centro e respire.' },
  { tema: 'Reta final', texto: 'No fim do tempo as pancadas ficam mais fortes. Quem está atrás ainda pode virar.' },
  { tema: 'Ataque', texto: 'Segure ✕, ou F no teclado: a bey persegue a outra e investe quando a carga enche. Soltar bem na hora em que ela enche é o golpe perfeito.' },
  { tema: 'Acelerar', texto: 'Segure R2, ou V no teclado, para acelerar: a bey corre e bate mais, mas gasta de 2 a 3 vezes mais giro.' },
  { tema: 'Acelerar', texto: 'Quem vem acelerando e leva um aparo ou uma esquiva perde bem mais giro no contra-ataque.' },
  ...Object.values(PODERES).map((p) => ({ tema: p.nome, texto: `${p.faz}.` })),
  { tema: 'Golpes', texto: 'Segure L2, ou Espaço no teclado, para ver os golpes da sua bey e a sequência de cada um.' },
];

// Ordem para esta espera: as do confronto primeiro, depois as outras a partir de `inicio`, sem repetir.
export function ordemDasDicas(inicio = 0, tipos = []) {
  const doConfronto = DICAS.filter((d) => d.tipos && tipos.length && d.tipos.every((t) => tipos.includes(t)));
  const n = DICAS.length;
  const resto = Array.from({ length: n }, (_, i) => DICAS[(inicio + i) % n]).filter((d) => !doConfronto.includes(d));
  return [...doConfronto, ...resto];
}

// Tempo na tela: o de ler com calma (15 letras por segundo), nunca menos de 5 s.
export const tempoDaDica = (texto) => Math.max(5000, Math.round((texto.length / 15) * 1000));
