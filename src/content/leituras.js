// O que a tela diz quando alguém lê o outro (D-142): o nome da jogada e, para quem joga, o que fazer agora.
export const LEITURAS = {
  aparo: { titulo: 'Aparou!', dica: 'Oponente aberto: ataque agora' },
  esquiva: { titulo: 'No vazio!', dica: 'Oponente aberto: ataque agora' },
  pisao: { titulo: 'Quebrou a guarda!', dica: 'Oponente aberto: ataque agora' },
  interrupcao: { titulo: 'Interrompeu!', dica: 'A rápida chegou antes da carga' },
};
const ACOES = { rapida: 'A investida rápida', cheia: 'A investida carregada', pisao: 'O pulo', aparo: 'A guarda', esquiva: 'A esquiva' };

const QUANDO = { apanhou: 'Depois de apanhar', acertou: 'Depois de acertar', cansado: 'Sem fôlego', borda: 'Na borda' };
const COSTUMA = { rapida: 'investe rápido', cheia: 'carrega a investida', pisao: 'pula em cima', aparo: 'apara', esquiva: 'esquiva' };

const fraseDoCostume = (situacao, acao, nome) => `${QUANDO[situacao]}, ${nome} ${COSTUMA[acao]}`;

// O padrão é dito uma vez só: espera a tela ficar livre, o mais novo de cada jogador, por `vale` ms.
export function criarFila(vale = 20000) {
  let fila = [];
  return {
    por(slot, aviso, agora) { fila = [...fila.filter((x) => x.slot !== slot), { slot, aviso, ate: agora + vale }]; },
    tirar(agora, livre) {
      fila = fila.filter((x) => x.ate > agora);
      return livre ? fila.shift()?.aviso ?? null : null;
    },
  };
}

// Entre as rodadas: o costume mais novo de quem venceu, para quem perdeu estudar (D-260). Vazio se não há.
export function costumeDe(habitos, slot, nome) {
  const [sit, acao] = Object.entries(habitos?.[slot]?.ditos ?? {}).at(-1) ?? [];
  return sit ? fraseDoCostume(sit, acao, nome) : '';
}

// { titulo, sub, ms } ou null. humano(slot): quem joga é gente, então a dica fala com ele.
export function avisoDaEstrategia(e, { nomes, humano, sozinho }) {
  if (e.type === 'leitura') {
    const l = LEITURAS[e.tipo];
    // Pelo costume do outro ou contra o próprio: vale mais dizer isso do que o nome da jogada (D-260).
    if (e.habito) return { titulo: e.habito === 'blefe' ? 'Blefe!' : 'Leu o padrão!', sub: e.habito === 'blefe' ? `${nomes[e.slot]} mudou de jogada` : `${nomes[e.slot]} já esperava por isso`, ms: 1300 };
    return { titulo: l.titulo, sub: !sozinho ? nomes[e.slot] : humano(e.slot) ? l.dica : 'Você está aberto: esquive', ms: 900 };
  }
  if (e.type === 'punicao') return { titulo: 'Em cheio!', sub: nomes[e.slot], ms: 800 };
  if (e.type === 'costume') return { titulo: 'Padrão', sub: fraseDoCostume(e.situacao, e.acao, nomes[e.slot]), ms: 2000 };
  if (e.type === 'disputa') return { titulo: 'Choque!', sub: null, ms: 600 };
  if (e.type === 'despertar') return e.nivel === 2 ? { titulo: 'Rodada decisiva!', sub: 'As feras estão prontas para sair', ms: 1600, antes: true } : { titulo: 'As feras acordaram!', sub: 'A barra delas já começa pela metade', ms: 1500, antes: true };
  if (e.type === 'retaFinal') return { titulo: 'Reta final!', sub: 'Pancadas mais fortes e fôlego mais rápido', ms: 1500, antes: true };
  if (e.type === 'suspiro') return { titulo: 'Último suspiro!', sub: 'As duas quase parando: a próxima batida pode decidir', ms: 1500, antes: true };
  if (e.type === 'zonaAvisa') return { titulo: 'Zona de choque!', sub: 'Acerte a outra bey dentro do círculo', ms: 1300 };
  if (e.type === 'zonaTomada') return { titulo: 'Tomou a zona!', sub: `${nomes[e.slot]} ganha fôlego e barra da fera`, ms: 1000 };
  if (e.type === 'ringue') return { titulo: 'Ringue!', sub: 'As duas presas: quem acertar leva tudo', ms: 1100, antes: true };
  if (e.type === 'virada') return { titulo: 'Virada!', sub: `${nomes[e.slot]} recupera giro e fôlego`, ms: 1500, antes: true };
  if (e.type === 'viradaAbre') return { titulo: 'Última chance!', sub: humano(e.slot) ? 'Apare, esquive ou acerte em cheio para virar' : `${nomes[e.slot]} pode virar: não erre agora`, ms: 1700, antes: true };
  if (!('slot' in e) || !humano(e.slot)) return null;
  if (e.type === 'cansou') return { titulo: 'Sem fôlego!', sub: 'Recue para o meio e respire', ms: 1100 };
  if (e.type === 'manjado') return { titulo: 'Manjado!', sub: `${ACOES[e.acao] ?? 'O golpe'} perdeu força: mude de jogada`, ms: 1100 };
  return null;
}
