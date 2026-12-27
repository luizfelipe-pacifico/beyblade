// Cenários clássicos do anime adaptados para estádios do jogo (D-039; mapa completo em docs/jogo/CENARIOS.md).
// Módulo puro (sem DOM): a seleção lê a lista para montar a grade e a batalha resolve o parâmetro arena.
// A arte é toda própria e desenhada em código; nenhum quadro do anime é usado.
//
// regras (lidas pela simulação, createMatch({ regras })):
//   atrito    multiplica tração e atrito da ponta (gelo < 1, areia > 1)
//   ringOut   false: parede alta, sem saída pelos bolsos nem pela borda
//   saida     multiplica a velocidade que tira a bey da arena (< 1 = sai mais fácil)
//   vento     aceleração lateral constante em mm/s², { x, y }
//   corre     multiplica a velocidade: no gelo a bey escorrega e corre mais, na areia menos (D-157)
//   giro      multiplica a perda de giro (frio > 1)
//   trilhos   arcos que aceleram a bey: { r (× raio), de, ate (rad) } (D-259)
//   paredao   true: a parede devolve quem bate forte apontando para dentro (D-262)
//   rocha     morro no meio: { r (× raio), alto (mm) }; só sobe quem chega correndo (D-263)
//   ciclones  redemoinhos que jogam a bey: { x, y, r } (× raio)
// tema (lido pelo render): cenário em volta do prato e cores da tigela.

export const ROM_STADIUMS = 6;
export const ALEATORIA = 'aleatoria';

export const CENARIOS = [
  {
    slug: 'piscina-publica',
    nome: 'Piscina pública',
    origem: 'G-Revolution, ep. 3',
    regras: { saida: 0.85 },
    regra: 'Prato numa boia: sair é mais fácil.',
    tema: { cenario: 'piscina', boia: true, tigela: ['#bfe9ff', '#4fb3ea', '#1477c4'] },
  },
  {
    slug: 'parque-lago-cachoeira',
    nome: 'Parque do lago',
    origem: 'Temporada 1, ep. 3',
    regras: { atrito: 1.15 },
    regra: 'Grama: as beys correm um pouco menos.',
    tema: { cenario: 'parque', tigela: ['#d8f0c8', '#6fb35a', '#2f6e2a'] },
  },
  {
    slug: 'terraco-blade-sharks',
    nome: 'Terraço dos Blade Sharks',
    origem: 'Temporada 1, ep. 1',
    regras: { vento: { x: 900, y: 0 } },
    regra: 'Vento: empurra as beys para a direita.',
    tema: { cenario: 'terraco', tigela: ['#e3e6ea', '#9aa3ad', '#4c5560'] },
  },
  {
    slug: 'bb-shop',
    nome: 'Prato da BB Shop',
    origem: 'Temporada 1, ep. 3',
    regras: { ringOut: false },
    regra: 'Parede alta: sem ring out, só vence por giro.',
    tema: { cenario: 'loja', paredeAlta: true },
  },
  {
    slug: 'becos-hong-kong',
    nome: 'Becos de Hong Kong',
    origem: 'Temporada 1, ep. 8',
    regras: { saida: 0.9 },
    regra: 'Prato de rua: sair é um pouco mais fácil.',
    tema: { cenario: 'beco', tigela: ['#ffd9a8', '#e0742f', '#7a2a12'] },
  },
  {
    slug: 'torres-da-china',
    nome: 'Topo das torres da China',
    origem: 'Temporada 1, ep. 10',
    regras: { saida: 0.7, ciclones: [{ x: 0.42, y: -0.42, r: 0.11 }, { x: -0.42, y: 0.42, r: 0.11 }] },
    regra: 'Redemoinhos jogam a bey para onde você aponta. Ring out acontece com menos força.',
    tema: { cenario: 'telhado', tigela: ['#ffe1b0', '#d9473a', '#7d1a18'] },
  },
  {
    slug: 'coliseu-de-enrique',
    nome: 'Coliseu do Enrique',
    origem: 'Temporada 1, ep. 35',
    regras: { saida: 1.5, atrito: 1.08, paredao: true },
    regra: 'Paredão: bata forte e aponte para dentro para ricochetear.',
    tema: { cenario: 'coliseu', tigela: ['#f0cf96', '#c98a4a', '#7a4522'] },
  },
  {
    slug: 'lago-baikal',
    nome: 'Lago Baikal congelado',
    origem: 'Temporada 1, ep. 45',
    regras: { atrito: 0.4, corre: 1.25 },
    regra: 'Gelo: as beys escorregam, correm mais e demoram a virar.',
    tema: { cenario: 'gelo', tigela: ['#ffffff', '#cfe8f7', '#7fb2d6'] },
  },
  {
    slug: 'prato-de-gelo-final',
    nome: 'Prato de gelo da final',
    origem: 'Temporada 1, ep. 50 e 51',
    regras: { atrito: 0.55, giro: 1.3, corre: 1.18 },
    regra: 'Gelo e frio: corre mais, escorrega, e o giro cai mais rápido.',
    tema: { cenario: 'rinque', tigela: ['#f4fbff', '#a9d8f2', '#3f7fb3'] },
  },
  {
    slug: 'praia-de-treino',
    nome: 'Praia de treino',
    origem: 'V-Force, ep. 15 e 40',
    regras: { atrito: 1.8, corre: 0.88 },
    regra: 'Areia: as beys agarram, freiam muito e correm menos.',
    tema: { cenario: 'praia', tigela: ['#fff3d1', '#e6c47a', '#a8823b'] },
  },
  {
    slug: 'estadio-ayers-rock',
    nome: 'Estádio Ayers Rock',
    origem: 'G-Revolution, ep. 25',
    regras: { rocha: { r: 0.37, alto: 72 } },
    regra: 'Rocha no meio: suba correndo e desça em cima do outro.',
    tema: { cenario: 'rocha', tigela: ['#d23a2c', '#9c1c18', '#4c0c0e'] },
  },
  {
    slug: 'estadio-bega',
    nome: 'Estádio da BEGA',
    origem: 'G-Revolution, ep. 36',
    regras: { ringOut: false, trilhos: [{ r: 0.74, de: -0.85, ate: 0.85 }, { r: 0.74, de: Math.PI - 0.85, ate: Math.PI + 0.85 }] },
    regra: 'Trilhos: entre correndo, saia apontando para o centro. Grades: sem ring out.',
    tema: { cenario: 'bega', paredeAlta: true, grade: true, tigela: ['#c9b8ff', '#6a4fd1', '#2a1a6e'] },
  },
  {
    slug: 'arena-champions',
    nome: 'Arena Champions',
    origem: 'V-Force, ep. 49 a 51 (final do Mundial)',
    regras: {},
    regra: 'Final do Mundial: sem vantagem para ninguém.',
    tema: { cenario: 'champions', tigela: ['#ff8a5c', '#d7261e', '#7c0f12'] },
  },
];

const PADRAO = { atrito: 1, ringOut: true, saida: 1, vento: null, giro: 1 };

// Estádio do GBA (rom-0…rom-5): só a tigela muda, com a imagem extraída da ROM; sem regra própria.
function romStadium(n) {
  return {
    slug: `rom-${n}`,
    nome: `Estádio ${n + 1} do GBA`,
    origem: 'Beyblade G-Revolution (GBA)',
    regras: {},
    tema: { cenario: 'estadio', tigelaImagem: `/rom/stadiums/${n}-bowl.png` },
  };
}

export function cenario(slug) {
  const rom = /^rom-(\d)$/.exec(slug ?? '');
  if (rom && Number(rom[1]) < ROM_STADIUMS) return romStadium(Number(rom[1]));
  return CENARIOS.find((c) => c.slug === slug) ?? null;
}

// arena: slug do cenário, rom-N, ou ausente/aleatoria/desconhecido → sorteio entre os cenários do anime.
export function resolverArena(arena, random = Math.random) {
  const achado = arena && arena !== ALEATORIA ? cenario(arena) : null;
  return achado ?? CENARIOS[Math.floor(random() * CENARIOS.length) % CENARIOS.length];
}

export function regrasDe(c) {
  return { ...PADRAO, ...(c?.regras ?? {}) };
}
