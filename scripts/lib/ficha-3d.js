// Ficha de um personagem 3D (D-084): o que cada entrada de scripts/blender/personagens-3d.json precisa
// ter. Confere antes de abrir o Blender: um erro aqui custa um segundo, lá custa um minuto.

export const CORES_DA_FICHA = [
  'pele', 'pele_sombra', 'cabelo', 'cabelo_luz', 'raspado', 'olho', 'iris_luz', 'jaqueta', 'jaqueta_linha', 'painel',
  'calca', 'calca_linha', 'legging', 'faixa', 'tenis', 'sola', 'cadarco', 'gola', 'contorno', 'boca', 'lancador',
  'lancador_detalhe', 'bey', 'olho_sombra', 'jaqueta_ponto', 'calca_ponto', 'legging_linha', 'sola_linha', 'estojo', 'bey_detalhe',
];
export const ESTILOS_DE_CABELO = ['varrido', 'espetado', 'caido', 'livre']; // scripts/blender/cabelos.py

const HEX = /^#[0-9a-f]{6}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Faixas em que o gerador foi conferido. Fora delas, primeiro ajuste o gerador e a prova.
const FAIXAS = {
  altura: [1.4, 1.8], 'corpo.muscle': [0, 0.2], 'corpo.proportions': [0, 0.6], 'cranio.cabecas': [3.8, 6.6],
  'estilo.tronco_largura': [0.6, 0.95], 'estilo.ombro': [0.7, 1.35], 'roupa.folga.jaqueta': [0.5, 1],
  'traje.manga': [-1.2, 0.95], 'traje.bermuda': [-0.95, 0.5], 'traje.gola.altura': [0.2, 1.3], 'bey.laminas': [2, 5],
};
const pegar = (obj, caminho) => caminho.split('.').reduce((o, k) => o?.[k], obj);

export function checarFicha(slug, ficha) {
  const erros = [];
  if (!SLUG.test(slug)) erros.push('slug: só minúsculas, números e hífen');
  if (!ficha?.nome) erros.push('nome: falta');
  for (const [caminho, [min, max]] of Object.entries(FAIXAS)) {
    const v = pegar(ficha, caminho);
    if (typeof v !== 'number') erros.push(`${caminho}: falta`);
    else if (v < min || v > max) erros.push(`${caminho}: ${v} fora de ${min} a ${max}`);
  }
  for (const cor of CORES_DA_FICHA) if (!HEX.test(ficha?.cores?.[cor] ?? '')) erros.push(`cores.${cor}: falta ou não é #rrggbb`);
  if (!ESTILOS_DE_CABELO.includes(ficha?.cabelo?.estilo)) erros.push(`cabelo.estilo: use ${ESTILOS_DE_CABELO.join(', ')}`);
  const m = ficha?.traje?.munhequeira;
  if (m && !(['l', 'r'].includes(m.lado) && m.de > ficha.traje.manga && m.ate > m.de && m.ate < 1)) erros.push('traje.munhequeira: lado l ou r, entre a manga e o punho');
  return erros;
}

const misturar = (a, b, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

// Sete cores escolhidas à mão; as outras (linha, ponto, sombra, brilho) saem delas, sempre na mesma relação.
export function paleta({ pele, cabelo, olho, principal, clara, calca, destaque }) {
  const [preto, branco] = ['#000000', '#ffffff'];
  return {
    pele, pele_sombra: misturar(pele, '#5a2010', 0.32), cabelo, cabelo_luz: misturar(cabelo, '#ffd9a0', 0.42), raspado: misturar(cabelo, preto, 0.52),
    olho, iris_luz: misturar(olho, branco, 0.5), jaqueta: principal, jaqueta_linha: misturar(principal, preto, 0.32), painel: clara,
    calca, calca_linha: misturar(calca, preto, 0.35), legging: misturar(calca, preto, 0.22), faixa: destaque, tenis: misturar(clara, branco, 0.1),
    sola: destaque, cadarco: principal, gola: '#fbfaf6', contorno: '#14171f', boca: '#6e2f2a', lancador: clara, lancador_detalhe: principal,
    bey: destaque, olho_sombra: '#c3d0da', jaqueta_ponto: misturar(principal, branco, 0.35), calca_ponto: misturar(calca, branco, 0.3),
    legging_linha: misturar(calca, preto, 0.6), sola_linha: misturar(destaque, preto, 0.3), estojo: misturar(principal, '#1b2a6b', 0.5), bey_detalhe: principal,
  };
}

// Ponto de partida de um personagem novo: o corpo e o crânio aprovados (`base`, de base-3d.json) com roupa, cabelo e
// cores neutros, para ninguém nascer cópia dele. O que dá a silhueta se escolhe depois, pela ficha.
export function novaFicha(base, nome) {
  return {
    nome,
    visual: `Personagem original (ficha em docs/jogo/PERSONAGENS.md): descreva ${nome} aqui`,
    altura: base.altura,
    corpo: structuredClone(base.corpo),
    estilo: structuredClone(base.estilo),
    porte: structuredClone(base.porte),
    cranio: structuredClone(base.cranio),
    rosto: structuredClone(base.rosto),
    cores: paleta({ pele: '#d6a07c', cabelo: '#4a4e5c', olho: '#5a6b8a', principal: '#6b7280', clara: '#e5e7eb', calca: '#3a3d47', destaque: '#9aa3b2' }),
    cabelo: { estilo: 'espetado', comprimento: 1 },
    traje: { manga: 0.12, bermuda: 0.35, gola: { altura: 0.45, ziper: false }, munhequeira: null, faixa_peito: false, emblema: null, divisas: false, listra_bermuda: false, listra_legging: false },
    bey: { laminas: 3 },
    roupa: structuredClone(base.roupa),
  };
}
