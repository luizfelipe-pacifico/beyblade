// O castigo de cada golpe (D-253): o que ele faz com a bey de quem apanha, como foi visto no anime
// (docs/referencias/ATAQUES_NO_ANIME.md, seção 8). O movimento está em src/sim/castigo.js e o desenho em src/render/castigo-3d.js.
export const CASTIGOS = {
  orbita: { faz: 'Prende a rival na parede do tornado, que a sobe em voltas e a arremessa', foge: 'Segure o direcional para longe do tornado' },
  cobras: { faz: 'Tornados finos enrolam a rival no ar, em zigue-zague, e a espremem', foge: 'Segure o direcional para longe' },
  queima: { faz: 'A rival sai em chamas: perde giro e fôlego por um tempo', foge: 'A esquiva apaga o fogo' },
  penas: { faz: 'Penas em brasa cravam em volta da rival. Bater nela ali dentro a joga reto para o alto', foge: 'Pule a cerca' },
  tombo: { faz: 'Entra por baixo, vira a rival no ar e rouba parte da barra da fera dela', foge: 'Defenda ou esquive antes' },
  cerco: { faz: 'Cada golpe joga a rival para um lado, e o último a manda para o céu', foge: 'Defenda: um golpe parado não a tira do lugar' },
  prensa: { faz: 'Uma parede de água prensa a rival contra o piso, sem sair do lugar, e a ponta raspa', foge: 'Segure o direcional para longe. A Dragoon surfa a onda e escapa' },
  coluna: { faz: 'Uma coluna de água ergue a rival e a carrega para a borda', foge: 'Segure o direcional para longe da Draciel' },
  cristal: { faz: 'A névoa tomba a rival e a fecha num cristal, que estoura com ela dentro', foge: 'Segure o direcional para longe. Uma batida quebra o gelo antes' },
  erupcao: { faz: 'O chão se ergue debaixo da rival duas vezes e racha o escudo dela', foge: 'Esquive antes da batida' },
  arrasta: { faz: 'O vento cortante deita a rival e a arrasta em linha reta', foge: 'Tenha o meio da arena nas costas' },
  espiral: { faz: 'Raios negros enrolam a rival e a soltam em espiral, tonta', foge: 'Solte o direcional depois, para ela se aprumar' },
  ergue: { faz: 'O vento ergue a rival no lugar e a larga do alto', foge: 'Segure o direcional para longe' },
  trevas: { faz: 'A escuridão arrasta a rival em círculo e bate quatro vezes sem ser vista', foge: 'Segure o direcional para longe de Zeus' },
};

const DO_GOLPE = {
  orbita: ['Storm Attack', 'Phantom Hurricane', 'Victory Tornado', 'Hyper Victory Tornado', 'Galaxy Storm', 'Evolution Storm', 'Vast Hurricane'],
  cobras: ['Galaxy Turbo Twister'],
  queima: ['Spin Fire', 'Fire Arrow', 'Flame Saber', 'Flame Thrower', 'Volcano Emission', 'Volcano Excellent Emission', 'Blazing Gigs', 'Reverse Flame Gigs', 'Spiral Fireball'],
  penas: ['Blazing Gigs Tempest'],
  tombo: ['Black Flame Saber'],
  cerco: ['Tiger Claw', 'Tiger Fang', 'Vulcan Claw', 'Vulcan Power Claw', 'Gatling Claw', 'Gatling Claw Maximum', 'Thunder Slash'],
  prensa: ['Gravity Control', 'Ultra Gravity Control'],
  coluna: ['Viper Wall', 'Heavy Viper Wall'],
  cristal: ['Blizzalog', 'Novae Rog'],
  erupcao: ['Co-Ring Cutter', 'Spike Slash', 'Vast Cutter', 'Great Cutter', 'Spike Saw'],
  arrasta: ['Stroblitz', 'Stroblitz Attack'],
  espiral: ['Black Thunder', 'Spiral Lightning'],
  ergue: ['Wing Dagger', 'Wind Swords'],
  trevas: ['King of Darkness'],
};
const DE = Object.fromEntries(Object.entries(DO_GOLPE).flatMap(([c, nomes]) => nomes.map((n) => [n, c])));
export const castigoDoGolpe = (nome) => DE[nome] ?? null;
