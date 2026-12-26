// Regras das esperas (D-150), sem DOM. Fontes em docs/arte/CARREGAMENTO.md.
export const ESPERA = {
  atraso: 300, // ms: carregou antes disso, nada aparece (indicador que pisca atrapalha)
  minimo: 900, // ms: se apareceu, fica o bastante para não piscar
  demorou: 10_000, // ms: daqui em diante a tela diz que está demorando mais que o normal
};

// Quanto ainda segurar a tela quando o carregamento acaba, para ela não aparecer e sumir na mesma hora.
export function seguraMais(decorrido) {
  if (decorrido <= ESPERA.atraso) return 0;
  return Math.max(0, ESPERA.atraso + ESPERA.minimo - decorrido);
}

const ETAPAS = [
  [/\/3d\/arenas\//, 'Montando o estádio'],
  [/\/3d\/(elenco|personagens)\//, 'Chamando os bladers'],
  [/\/3d\/beys\//, 'Encaixando as beys'],
  [/\/3d\/feras/, 'Acordando as feras bit'],
];
export const etapaDoArquivo = (url) => ETAPAS.find(([re]) => re.test(url))?.[1] ?? null;

// Progresso de verdade: conta arquivos prontos. Nunca volta e só chega a 1 quando `acabar` é chamado, porque depois
// do último arquivo ainda há a montagem da cena.
export function criarProgresso(esperados) {
  const prontos = new Set();
  let valor = 0;
  return {
    pronto(id) {
      prontos.add(id);
      valor = Math.max(valor, Math.min(0.95, (prontos.size / Math.max(1, esperados)) * 0.95));
      return valor;
    },
    acabar() { valor = 1; return valor; },
    get valor() { return valor; },
  };
}
