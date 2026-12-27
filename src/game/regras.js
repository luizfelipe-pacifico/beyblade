// Regras da partida (D-162): o que dá para escolher antes da luta, como vai na URL e o que a simulação recebe. Sem DOM.
// A primeira opção que aparece em PADRAO é a que vale quando nada foi escolhido ou o valor não existe.
export const OPCOES = {
  nivel: [
    ['1', 'Muito fácil', 'Demora a reagir e quase nunca lê a sua jogada'],
    ['2', 'Fácil', 'Erra bastante, mas já responde a golpes repetidos'],
    ['3', 'Normal', 'Defende, pune e muda de plano de vez em quando'],
    ['4', 'Difícil', 'Lê a sua jogada na maioria das vezes'],
    ['5', 'Mestre', 'Reage em um instante e castiga quem repete golpe'],
  ],
  vence: [
    ['m1', '1 rodada', 'Uma rodada só: quem vencer leva a partida'],
    ['m3', 'Melhor de 3', 'Vence quem ganhar duas rodadas'],
    ['m5', 'Melhor de 5', 'Vence quem ganhar três rodadas'],
    ['p4', '4 pontos', 'Jogar para fora vale 2, parar o giro ou vencer no tempo vale 1. Arriscar compensa'],
  ],
  beys: [
    ['1', 'Uma', 'A mesma bey do começo ao fim'],
    ['3', 'Três', 'Cada um leva três e escolhe uma por rodada, em segredo'],
  ],
  tempo: [
    ['60', '1 min', 'Rodada curta: acabou o tempo, vence quem tem mais giro'],
    ['120', '2 min', 'Acabou o tempo, vence quem tem mais giro'],
    ['180', '3 min', 'Acabou o tempo, vence quem tem mais giro'],
    ['300', '5 min', 'Acabou o tempo, vence quem tem mais giro'],
    ['480', '8 min', 'O tempo do jogo: dá para virar com calma'],
  ],
  feras: [
    ['sim', 'Sim', 'Com a barra cheia, a fera bit entra em campo'],
    ['nao', 'Não', 'Ninguém chama a fera. A barra serve só para as técnicas'],
  ],
  ajuda: [
    ['nenhuma', 'Ninguém', 'Os dois lutam iguais'],
    ['p1-leve', 'P1, leve', 'O giro do Jogador 1 acaba 15% mais devagar'],
    ['p1-grande', 'P1, grande', 'O giro do Jogador 1 acaba 30% mais devagar'],
    ['p2-leve', 'P2, leve', 'O giro do Jogador 2 acaba 15% mais devagar'],
    ['p2-grande', 'P2, grande', 'O giro do Jogador 2 acaba 30% mais devagar'],
  ],
};
export const PADRAO = Object.freeze({ nivel: '3', vence: 'm3', beys: '1', tempo: '480', feras: 'sim', ajuda: 'nenhuma' });
export const MODOS_COM_REGRAS = ['versus', 'cpu'];

// O que faz sentido oferecer: com três beys, uma rodada só deixaria duas sem lutar.
export const opcoesDe = (campo, regras) => OPCOES[campo].filter(([v]) => !(campo === 'vence' && v === 'm1' && regras.beys === '3'));

// Só entra valor que existe; o resto volta ao padrão, campo por campo.
export function limparRegras(cru) {
  const r = Object.fromEntries(Object.entries(PADRAO).map(([k, v]) => [k, OPCOES[k].some(([x]) => x === cru?.[k]) ? cru[k] : v]));
  return opcoesDe('vence', r).some(([v]) => v === r.vence) ? r : { ...r, vence: PADRAO.vence };
}

export function girarRegra(regras, campo, passo) {
  const lista = opcoesDe(campo, regras);
  const i = lista.findIndex(([v]) => v === regras[campo]);
  return limparRegras({ ...regras, [campo]: lista[(i + passo + lista.length) % lista.length][0] });
}

// Na URL da batalha vai só o que foge do padrão. O nível é da CPU: entre duas pessoas não existe.
export function regrasNaQuery(regras, modo) {
  const r = limparRegras(regras);
  return Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== PADRAO[k] && !(k === 'nivel' && modo !== 'cpu')).map(([k, v]) => [k === 'nivel' ? 'cpuNivel' : k, v]));
}

export const PONTOS = { ringout: 2, spin: 1, decision: 1 };
const AJUDA = { leve: 0.15, grande: 0.3 };

// O que createMatch recebe em `partida`.
export function partidaDe(regras) {
  const r = limparRegras(regras);
  const [quem, quanto] = r.ajuda.split('-');
  return {
    alvo: r.vence === 'p4' ? 4 : (Number(r.vence[1]) + 1) / 2,
    pontos: r.vence === 'p4' ? PONTOS : null,
    segundos: Number(r.tempo),
    feras: r.feras === 'sim',
    ajuda: ['p1', 'p2'].map((p) => (p === quem ? AJUDA[quanto] : 0)),
    troca: r.beys === '3',
  };
}

const CHAVE = 'beyblade:regras';
export function lerRegras(modo) {
  try { return limparRegras(JSON.parse(globalThis.localStorage?.getItem(`${CHAVE}:${modo}`) ?? '{}')); } catch { return { ...PADRAO }; }
}
export function guardarRegras(modo, regras) {
  try { globalThis.localStorage?.setItem(`${CHAVE}:${modo}`, JSON.stringify(limparRegras(regras))); } catch { /* sem armazenamento, vale só agora */ }
}
