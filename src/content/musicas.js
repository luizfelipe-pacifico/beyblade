// As músicas do anime (D-246). Os arquivos são do usuário e ficam fora do git: `npm run musicas -- <pasta>` copia o áudio e o vídeo
// pelo nome da música e tira a capa do vinil do próprio vídeo. `ganho` deixa todas no mesmo volume (a mais baixa mede -14,2 LUFS).
// capa: segundo do vídeo, e corte, de que lado (0 esquerda, 1 direita); fera: desenho nosso que entra no centro do vinil quando a capa não existe.
const T = { um: 'Beyblade', v: 'Beyblade V-Force', g: 'Beyblade G-Revolution' };
const M = [
  { slug: 'abertura', nome: 'Beyblade - Abertura Completa', temporada: T.um, capa: 12, fera: 'dragoon', ganho: 0.63 },
  { slug: 'vamos-beybladers', nome: 'Vamos Beybladers', temporada: T.um, capa: 3, fera: 'driger', ganho: 0.62 },
  { slug: 'o-show-vai-comecar', nome: 'O Show Vai Começar', temporada: T.um, capa: 60, fera: 'griffolyon', ganho: 0.59 },
  { slug: 'hora-de-lutar', nome: 'Hora de Lutar', temporada: T.um, capa: 60, fera: 'galeon', ganho: 0.6 },
  { slug: 'nunca-me-abandonara', nome: 'Nunca Me Abandonará', temporada: T.um, capa: 60, fera: 'dranzer', ganho: 0.52 },
  { slug: 'perder-nao-vai-acontecer', nome: 'Perder, Perder Não Vai Acontecer', temporada: T.um, capa: 12, fera: 'falborg', ganho: 0.54 },
  { slug: 'eu-vou-roubar-sua-forca', nome: 'Eu Vou Roubar Sua Força', temporada: T.v, capa: 40, fera: 'draciel', ganho: 0.54 },
  { slug: 'enquanto-o-mundo-segue-girando', nome: 'Enquanto o Mundo Segue Girando', temporada: T.v, capa: 80, fera: 'black-dranzer', ganho: 0.44 },
  { slug: 'lutando-contra-a-escuridao', nome: 'Lutando Contra a Escuridão', temporada: T.v, capa: 100, fera: 'zeus', ganho: 1 },
  { slug: 'nao-me-leve-a-mal', nome: 'Não Me Leve a Mal', temporada: T.g, capa: 40, fera: 'zeus', ganho: 0.63 },
  { slug: 'nao-me-leve-a-mal-estendida', nome: 'Não Me Leve a Mal (versão estendida)', temporada: T.g, capa: 40, corte: 0.85, fera: 'dranzer', ganho: 0.64, versaoDe: 'nao-me-leve-a-mal' },
  { slug: 'solte-sua-voz', nome: 'Solte Sua Voz', temporada: T.g, capa: 100, fera: 'wolborg', ganho: 0.61 },
  { slug: 'me-concentrar', nome: 'Me Concentrar', temporada: T.g, capa: 60, fera: 'gaia-dragoon', ganho: 0.65 },
];

// Histórias curtas, com as nossas palavras. Fontes: wiki de Beyblade no Fandom (página Music e as dos episódios), créditos da Anime
// News Network e as descrições dos vídeos, conferidas em 27/12/2026 (docs/arte/AUDIO.md). Os episódios são os da versão em
// inglês; nenhuma fonte diz onde cada versão brasileira tocou, e o texto não afirma isso.
const HISTORIA = {
  abertura: { original: 'Let\'s Beyblade!', textos: [
    ['Três temporadas, um tema', 'Abriu as três temporadas da série clássica, da estreia ao último episódio: 154 no total.'],
    ['A voz do Brasil', 'Quem canta em português é Nil Bernardes. Esta é a versão completa, mais longa que a da TV.'],
    ['Quem fez', 'A original é da banda Sick Kid com Lukas Rossi, com música de Martin Kucaj e letra de Arlene Bishop e Blair Packham.'],
  ] },
  'vamos-beybladers': { original: 'Let\'s Go Beybladers', textos: [
    ['Do começo de tudo', 'É da primeira temporada, quando o grupo de Tyson ainda disputava os primeiros torneios.'],
    ['Quem fez', 'Na versão em inglês, toca a Krystal Band, de David Krystal, que escreveu a música com Chris Szczesniak.'],
  ] },
  'o-show-vai-comecar': { original: 'All Across The Nation', textos: [
    ['Contra os White Tigers', 'Tocou no episódio 17 da primeira temporada, o das batalhas de Tyson e de Ray contra Lee.'],
    ['Ray contra Mariah', 'Também está no episódio 12, com Ray diante da antiga companheira de equipe.'],
    ['A despedida', 'Voltou uma última vez no episódio 13 de V-Force, na luta em dupla de Max e Ray contra Mariam e Joseph.'],
  ] },
  'hora-de-lutar': { original: null, textos: [
    ['Cinco anos de trabalho', 'O fã que publicou esta versão completa conta que levou cinco anos para terminá-la, e que foi uma das mais difíceis.'],
    ['Um mistério', 'Não encontramos fonte que diga qual é a música original em inglês. Se você souber, conte para a gente.'],
  ] },
  'nunca-me-abandonara': { original: 'Never Gonna Take Me Down', textos: [
    ['Da primeira temporada', 'Faz parte das músicas de batalha da temporada de estreia e entrou no disco oficial.'],
    ['Quem fez', 'Anthony Vanderburgh canta a original. Em português, a voz é de Nil Bernardes, o mesmo da abertura.'],
  ] },
  'perder-nao-vai-acontecer': { original: 'Swing Low', textos: [
    ['Nas três temporadas', 'É uma das poucas que tocaram em todas as temporadas da série clássica.'],
    ['Abriu o filme', 'Na versão em inglês, é ela que abre o filme de Beyblade, Fierce Battle.'],
    ['Ficou de fora do disco', 'Mesmo tão presente, não entrou no álbum oficial, de 2004. A original é de Jason Dean Bennison.'],
  ] },
  'eu-vou-roubar-sua-forca': { original: 'Underdog', textos: [
    ['Max contra Jim', 'Estreou no episódio 22 de V-Force, com Max na arena.'],
    ['Até a G-Revolution', 'Apareceu pela última vez no episódio 11 da terceira temporada.'],
    ['Quem fez', 'A original é do Mudd, de Paul Murphy. O nome dela quer dizer azarão: quem ninguém espera que vença.'],
  ] },
  'enquanto-o-mundo-segue-girando': { original: 'Always Be In The Game', textos: [
    ['Tyson contra Zeo', 'Estreou no episódio 32 de V-Force, o do confronto entre Tyson e Zeo.'],
    ['Despedida na G-Revolution', 'A última vez dela foi no episódio 18 da terceira temporada.'],
  ] },
  'lutando-contra-a-escuridao': { original: 'Switchblade', textos: [
    ['Tyson contra Kane', 'Estreou no episódio 27 de V-Force, na batalha de Tyson com Kane.'],
    ['Quem fez', 'É do Lenz, de Jack e Asher Lenz.'],
    ['De volta em 2021', 'As músicas da série clássica chegaram ao streaming em 12 de novembro de 2021, na coletânea Beyblade Classics.'],
  ] },
  'nao-me-leve-a-mal': { original: 'I\'m Not Going Down', textos: [
    ['A final contra Brooklyn', 'Tocou no episódio 52 da G-Revolution, o último da série clássica, com Tyson e Brooklyn na arena.'],
    ['Kenny encara Tala', 'Estreou no episódio 13, quando Kenny começa a batalha contra Tala.'],
    ['Daichi vira o jogo', 'Está também no episódio 14, em que Daichi derrota Tala.'],
  ] },
  'nao-me-leve-a-mal-estendida': { original: 'I\'m Not Going Down', textos: [
    ['O trecho escondido', 'Segundo quem publicou o vídeo, os versos a mais só tocaram duas vezes no anime, por baixo das falas.'],
    ['A mesma música, maior', 'São 55 segundos a mais que a outra versão. No sorteio da luta, uma nunca vem logo depois da outra.'],
  ] },
  'solte-sua-voz': { original: 'Rise Above the Storm', textos: [
    ['As lutas de Ray', 'Estreou no episódio 12 da G-Revolution, com Ray contra Claude e contra Miguel.'],
    ['Fecha o filme', 'Uma versão instrumental dela encerra o filme de Beyblade.'],
    ['Quem fez', 'Daniel Leblanc e Creighton Doane assinam a original.'],
  ] },
  'me-concentrar': { original: 'Hang On', textos: [
    ['Tyson contra Garland', 'Está no episódio 49 da G-Revolution, o de Tyson contra Garland.'],
    ['Quase o fim', 'A última vez foi no episódio 51, com Tyson e Brooklyn já em batalha. Também toca na luta final do filme.'],
    ['A gravação perdida', 'O autor contou que nem ele nem o estúdio tinham mais a gravação em inglês. Ela só foi lançada em 2021.'],
  ] },
};

export const MUSICAS = M.map((m) => ({
  ...m,
  original: HISTORIA[m.slug].original,
  historia: HISTORIA[m.slug].textos.map(([titulo, texto]) => ({ titulo, texto })),
  audio: `/audio/musica/${m.slug}.m4a`,
  video: `/video/musicas/${m.slug}.mp4`,
  imagem: `/video/musicas/${m.slug}.webp`,
  reserva: `/art/feras/${m.fera}/idle.svg`,
}));
export const musicaDe = (slug) => MUSICAS.find((m) => m.slug === slug) ?? null;
