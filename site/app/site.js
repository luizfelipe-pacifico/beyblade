// Endereços e dados fixos da landing. Mude aqui, não espalhado pelas páginas.
import images from './images.generated.json';

export const REPO = 'https://github.com/luizfelipe-pacifico/beyblade';
export const INSTALLER = 'BeybladeArena-Setup.exe';
// Link fixo para o instalador da última release (D-016). Funciona assim que a primeira versão for publicada.
export const DOWNLOAD_URL = `${REPO}/releases/latest/download/${INSTALLER}`;
export const RELEASES_URL = `${REPO}/releases`;
export const ISSUES_URL = `${REPO}/issues`;
export const ROADMAP_URL = `${REPO}/blob/main/docs/projeto/ROADMAP.md`;
export const LICENSE_URL = `${REPO}/blob/main/LICENSE`;

export const UPDATED_AT = '27 de dezembro de 2026';

const byId = Object.fromEntries(images.map((img) => [img.id, img]));
export function image(id) {
  const img = byId[id];
  if (!img) throw new Error(`Imagem desconhecida: ${id}`);
  return img;
}
export { images };

// Cores das feras bit, restritas à identidade dos personagens.
export const BEASTS = {
  dragoon: { name: 'Dragoon', color: 'var(--fera-dragoon)', text: 'var(--fera-dragoon-texto)' },
  dranzer: { name: 'Dranzer', color: 'var(--fera-dranzer)', text: 'var(--fera-dranzer-texto)' },
  driger: { name: 'Driger', color: 'var(--fera-driger)', text: 'var(--fera-driger-texto)' },
  draciel: { name: 'Draciel', color: 'var(--fera-draciel)', text: 'var(--fera-draciel-texto)' },
};

// Atributos da beyblade da 1ª temporada de cada um: os números do jogo (src/content/beys.generated.json), arredondados.
export const BLADERS = [
  {
    id: 'tyson',
    name: 'Tyson',
    fullName: 'Tyson Granger',
    beast: 'dragoon',
    beastLabel: 'Dragoon, o dragão azul do vento',
    bey: 'Dragoon S',
    type: 'Ataque',
    spin: 'Esquerda',
    tip: 'Ponta de borracha',
    special: { name: 'Storm Attack', text: 'Com o Dragoon em campo, dois furacões varrem a arena e cospem quem ficar dentro.' },
    stats: { Ataque: 6, Defesa: 3, Stamina: 5, Velocidade: 10 },
    blurb: 'Impulsivo e veloz. Gira para a esquerda, contra quase todo mundo.',
    image: 'tyson',
    focus: '38% 30%',
  },
  {
    id: 'kai',
    name: 'Kai',
    fullName: 'Kai Hiwatari',
    beast: 'dranzer',
    beastLabel: 'Dranzer, a fênix de fogo',
    bey: 'Dranzer S',
    type: 'Equilíbrio',
    spin: 'Direita',
    tip: 'Ponta de metal ou plana, trocável',
    special: { name: 'Spin Fire', text: 'Com a Dranzer em campo, a bey deixa uma cortina de fogo por onde passa.' },
    stats: { Ataque: 7, Defesa: 5, Stamina: 7, Velocidade: 6 },
    blurb: 'Frio, calculista e o rival de sempre. Ataca de cima.',
    image: 'kai',
    focus: '52% 22%',
  },
  {
    id: 'ray',
    name: 'Ray',
    fullName: 'Ray Kon',
    beast: 'driger',
    beastLabel: 'Driger, o tigre branco',
    bey: 'Driger S',
    type: 'Equilíbrio',
    spin: 'Direita',
    tip: 'Metal change',
    special: { name: 'Tiger Claw', text: 'Com o Driger em campo, cada choque chama um tigre de raio que bate de novo.' },
    stats: { Ataque: 5, Defesa: 6, Stamina: 5, Velocidade: 5 },
    blurb: 'Calmo e ágil. A bey mais equilibrada do time.',
    image: 'ray',
    focus: '40% 28%',
  },
  {
    id: 'max',
    name: 'Max',
    fullName: 'Max Tate',
    beast: 'draciel',
    beastLabel: 'Draciel, a tartaruga',
    bey: 'Draciel S',
    type: 'Defesa',
    spin: 'Direita',
    tip: 'Bola de metal',
    special: { name: 'Metal Ball Defense', text: 'Com o Draciel em campo, um redemoinho no centro puxa, freia e enfraquece a rival.' },
    stats: { Ataque: 4, Defesa: 7, Stamina: 6, Velocidade: 3 },
    blurb: 'Alegre e paciente. Aguenta o tranco e vence no cansaço.',
    image: 'max',
    focus: '50% 30%',
  },
];

// Marcos do docs/projeto/ROADMAP.md. Atualize junto com o roadmap.
export const MILESTONES = [
  { name: 'Beta', status: 'Em andamento', note: 'Equilíbrio entre as beys, desempenho em notebook e testes com jogadores', atual: true },
  { name: 'Fundação técnica', status: 'Pronto', note: 'App, banco de dados e testes automáticos' },
  { name: 'Batalha', status: 'Pronto', note: 'Física, golpes, feras bit e os jeitos de vencer' },
  { name: 'Modos e personagens', status: 'Pronto', note: '10 bladers, 46 beys e cinco modos' },
  { name: 'Arenas em 3D', status: 'Pronto', note: '13 lugares do anime, cada um com a sua regra' },
  { name: 'Depois do Beta', status: 'Planejado', note: 'Replays, troca de peças e jogo online' },
];
