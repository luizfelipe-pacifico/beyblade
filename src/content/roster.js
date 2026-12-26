// Elenco da 1ª geração (pesquisa-bakuten/README.md). A arte vem de public/art/ (scripts/sync-art.js).
// `fera` aponta para o token de campo em src/design/tokens.js quando a cor da fera já foi fixada;
// as demais usam o painel neutro até a arte delas definir a cor.

export const roster = [
  { slug: 'tyson-granger', beySlug: 'dragoon-g', nome: 'Tyson', fera: 'dragoon', bey: 'Dragoon G', arteFera: 'dragoon' },
  { slug: 'kai-hiwatari', beySlug: 'dranzer-g', nome: 'Kai', fera: 'dranzer', bey: 'Dranzer G', arteFera: 'dranzer' },
  { slug: 'ray-kon', beySlug: 'driger-g', nome: 'Ray', fera: 'driger', bey: 'Driger G', arteFera: 'driger' },
  { slug: 'max-tate', beySlug: 'draciel-g', nome: 'Max', fera: 'draciel', bey: 'Draciel G', arteFera: 'draciel' },
  { slug: 'daichi-sumeragi', beySlug: 'gaia-dragoon-g', nome: 'Daichi', fera: 'gaia', bey: 'Gaia Dragoon G', arteFera: 'gaia-dragoon' },
  { slug: 'tala', beySlug: 'wolborg-4', nome: 'Tala', fera: null, bey: 'Wolborg 4', arteFera: 'wolborg' },
  { slug: 'bryan-kuznetsov', beySlug: 'falborg-2', nome: 'Bryan', fera: null, bey: 'Falborg 2', arteFera: 'falborg' },
  { slug: 'brooklyn-masefield', beySlug: 'zeus', nome: 'Brooklyn', fera: null, bey: 'Zeus', arteFera: null },
  { slug: 'lee', beySlug: 'galeon-2', nome: 'Lee', fera: null, bey: 'Galeon 2', arteFera: null },
  { slug: 'robert-jurgen', beySlug: 'griffolyon', nome: 'Robert', fera: null, bey: 'Griffolyon', arteFera: 'griffolyon' },
];

// Cards por linha na grade da seleção, centrados como no Street Fighter 6 (D-133); o último é o Aleatório.
export const LINHAS_DA_GRADE = [3, 4, 4];

export const retrato = (slug) => `/art/personagens/${slug}/retrato.svg`;
// Card 3:4 da seleção (D-133): feito no Gemini a partir da foto do modelo 3D, só no PC do usuário.
export const cardBlader = (slug) => `/cards/bladers/${slug}.webp`;
// Paisagem 4:3 do cenário, para a escolha de arena.
export const cardArena = (slug) => `/cards/arenas/${slug}.webp`;
// Foto 1:1 da bey 3D, para o carrossel.
export const cardBey = (slug) => `/cards/beys/${slug}.webp`;
// Rosto 1:1 da fera bit 3D, para o painel da batalha.
export const cardFera = (slug) => `/cards/feras/${slug}.webp`;
export const feraArte = (slug, pose = 'idle') => `/art/feras/${slug}/${pose}.svg`;
export const beySprite = (beySlug) => `/art/beys/${beySlug}.svg`;
