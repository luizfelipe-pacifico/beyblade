// Golpes por comando (D-143): o que cada bey sabe fazer, com a sequência. Os nomes são os do anime (fichas em
// pesquisa-bakuten); a forma diz como a pancada acontece na arena e é executada em src/sim/golpes.js.
import { CASTIGOS, castigoDoGolpe } from './castigos.js';

// Direções do ponto de vista da tela. O botão que encerra: attack (R2 ou ✕), jump (L1), defend (R1 ou ○).
const C = 'cima';
const B = 'baixo';
const E = 'esq';
const D = 'dir';

// Cada forma tem um gesto que lembra o golpe: quem voa termina no pulo, quem gira faz a volta inteira, quem defende
// termina na defesa. Assim, quem aprende uma bey já sabe jogar com as outras.
export const FORMAS = {
  investida: { seq: [B, D], botao: 'attack', faz: 'Dispara no oponente e bate muito mais forte' },
  garras: { seq: [E, D], botao: 'attack', faz: 'Vários golpes seguidos, um atrás do outro' },
  mergulho: { seq: [B, C], botao: 'jump', faz: 'Salta, passa por cima dos golpes e cai em cima do oponente. Errar desequilibra' },
  tornado: { seq: [D, B, E, C], botao: 'attack', volta: true, faz: 'Um tornado puxa o oponente e o arremessa. A bey quase não anda' },
  projetil: { seq: [E, B, D], botao: 'attack', faz: 'Atira de longe. Pular ou esquivar escapa' },
  aura: { seq: [D, E], botao: 'attack', faz: 'Por alguns segundos, cada choque machuca e empurra muito mais' },
  onda: { seq: [B, E], botao: 'defend', faz: 'Uma onda joga para a borda quem estiver perto' },
  campo: { seq: [D, B, E], botao: 'defend', faz: 'O oponente fica lento, desequilibrado e perde giro' },
  muralha: { seq: [B, B], botao: 'defend', faz: 'Fica pesada e quase não sente os choques' },
  centro: { seq: [C, C], botao: 'attack', faz: 'Toma o centro e obriga o oponente a vir' },
  respiro: { seq: [C, C], botao: 'attack', faz: 'Recupera giro aos poucos. Levar pancada interrompe' },
};

// custo: parte da barra da fera. O golpe principal não gasta a barra: ele pede a fera em campo.
export const CUSTO = { segundo: 0.6, tecnica: 0.35 };

const p = (nome, forma, extra = {}) => ({ nome, forma, ...extra });

// [principal, segundo]. Só entram golpes que aparecem nas fichas; "extra" ajusta a forma ao que ele faz no anime.
const POR_BEY = {
  'dragoon-grip-attacker': [p('Lançamento com corrida', 'investida', { vel: 1.1 })],
  'dragoon-s': [p('Storm Attack', 'tornado')],
  'dragoon-f': [p('Phantom Hurricane', 'tornado', { dura: 3.4, raio: 380 }), p('Storm Attack', 'tornado', { dura: 1.8, raio: 280, seq: [D, B, E], volta: false })],
  'dragoon-v': [p('Victory Tornado', 'investida', { guia: 5, dura: 1.5 })],
  'dragoon-v2': [p('Hyper Victory Tornado', 'investida', { guia: 6, dura: 1.9, poder: 1.15 }), p('Wave Attack', 'garras', { n: 3 })],
  'dragoon-v2-high-power-custom': [p('Hyper Victory Tornado', 'investida', { guia: 6, dura: 2.2, poder: 1.2 })],
  'dragoon-g': [p('Galaxy Storm', 'tornado', { dura: 3.2, raio: 400 })],
  'dragoon-gt': [p('Galaxy Turbo Twister', 'tornado', { dura: 3.2, raio: 440, poder: 1.1 })],
  'dragoon-ms': [p('Evolution Storm', 'tornado', { dura: 1.8, raio: 420, depois: 'investida' })],
  'dragoon-ms-ultimate-version': [p('Evolution Storm', 'tornado', { dura: 1.8, raio: 440, poder: 1.1, depois: 'investida' })],
  'dranzer-f': [p('Flame Saber', 'mergulho')],
  'master-dragoon': [p('Upper', 'investida', { levanta: 1 })],
  'dranzer-s': [p('Spin Fire', 'mergulho', { sobe: 0.5, poder: 1.1 }), p('Fire Arrow', 'investida')],
  'dranzer-f@kai-hiwatari': [p('Flame Saber', 'mergulho'), p('Flame Thrower', 'projetil', { n: 5, abre: 0.12, poder: 0.7 })],
  'dranzer-v': [p('Volcano Emission', 'aura', { depois: 'investida', dura: 2.4 }), p('Flame Saber', 'mergulho')],
  'dranzer-v2': [p('Volcano Excellent Emission', 'investida', { vel: 1.25, poder: 1.25 })],
  'dranzer-g': [p('Blazing Gigs', 'projetil', { n: 1, raio: 70, poder: 2.1 }), p('Blazing Gigs Tempest', 'campo', { alvo: 'oponente', dura: 2.6, depois: 'investida' })],
  'dranzer-gt': [p('Reverse Flame Gigs', 'campo', { alvo: 'oponente', dura: 2.2, dreno: 2, depois: 'investida' }), p('Blazing Gigs Tempest', 'projetil', { n: 6, abre: 0.5, poder: 0.8 })],
  'dranzer-ms': [p('Spiral Fireball', 'mergulho', { sobe: 0.8, altura: 180, poder: 1.4 })],
  'black-dranzer': [p('Black Flame Saber', 'mergulho', { fura: true, poder: 1.1 })],
  'driger-s': [p('Tiger Claw', 'garras', { n: 4 })],
  'driger-f': [p('Tiger Claw', 'garras', { n: 4 }), p('Tiger Fang', 'investida', { poder: 1.15 })],
  'driger-v': [p('Vulcan Claw', 'aura', { dura: 3 })],
  'driger-v2': [p('Vulcan Power Claw', 'investida', { levanta: 1, poder: 1.1 })],
  'driger-g': [p('Gatling Claw', 'garras', { n: 5 }), p('Gatling Claw Maximum', 'garras', { n: 7, poder: 1.15, gasta: 0.12, seq: [E, D, E, D] })],
  'driger-ms': [p('Thunder Slash', 'investida', { espera: 0.7, vel: 1.35, poder: 1.4 })],
  'draciel-metal-ball-defenser': [p('Metal Ball Guard', 'muralha')],
  'draciel-s': [p('Metal Ball Defense', 'muralha', { dura: 5 })],
  'draciel-f': [p('Fortress Defense', 'muralha', { dura: 5, devolve: 1.6 })],
  'draciel-v': [p('Viper Wall', 'campo', { alvo: 'si', raio: 380 }), p('Heavy Viper Wall', 'onda')],
  'draciel-v2': [p('Heavy Viper Wall', 'onda', { poder: 1.15 })],
  'draciel-g': [p('Gravity Control', 'campo', { alvo: 'oponente', dura: 4.5 }), p('Ultra Gravity Control', 'campo', { alvo: 'oponente', dura: 5, dreno: 1.4, seq: [D, B, E, D, B, E] })],
  'draciel-ms': [p('Aqua Shield', 'muralha', { devolve: 1.8 })],
  'gaia-dragoon': [p('Co-Ring Cutter', 'aura', { dura: 2.6 }), p('Spike Slash', 'investida', { dura: 0.8 })],
  'gaia-dragoon-v': [p('Vast Hurricane', 'tornado', { dura: 2.4, raio: 300 }), p('Vast Cutter', 'investida', { poder: 1.15 })],
  'gaia-dragoon-g': [p('Great Cutter', 'investida', { guia: 4, dura: 2, poder: 1.1 })],
  'gaia-dragoon-ms': [p('Spike Saw', 'mergulho', { sobe: 0.35, altura: 95, poder: 1.25 })],
  'wolborg-2': [p('Blizzalog', 'campo', { alvo: 'arena', dura: 5 })],
  'wolborg-4': [p('Novae Rog', 'campo', { alvo: 'oponente', dura: 1.6, freia: 7, depois: 'investida' })],
  falborg: [p('Stroblitz', 'projetil', { n: 3, abre: 0.35 })],
  'falborg-2': [p('Stroblitz Attack', 'investida', { espera: 0.6, vel: 1.4, poder: 1.3 })],
  zeus: [p('King of Darkness', 'garras', { n: 5, poder: 1.1 })],
  galeon: [p('Black Thunder', 'aura', { dura: 3 })],
  'galeon-2': [p('Spiral Lightning', 'onda', { raio: 560 })],
  'galeon-2-eg': [p('Spiral Lightning', 'onda', { raio: 560 })],
  griffolyon: [p('Wing Dagger', 'projetil', { n: 6, abre: 0.6, poder: 0.8 }), p('Wind Swords', 'mergulho')],
};

// O que o tipo faz, como a habilidade básica do app da Burst: vale para toda bey daquele tipo.
const TECNICAS = {
  attack: p('Smash', 'investida', { dura: 0.7, vel: 0.9, poder: 0.8, seq: [C, C] }),
  defense: p('Dona do centro', 'centro'),
  stamina: p('Fôlego', 'respiro'),
  balance: p('Virada', 'sorteio', { seq: [C, C], botao: 'attack', faz: 'Sorteia: smash, dona do centro ou fôlego' }),
};

// Bey sem ficha (testes, elenco novo): o golpe do tipo dela.
const DO_TIPO = {
  attack: p('Investida', 'investida'),
  defense: p('Muralha', 'muralha', { dura: 3 }),
  stamina: p('Fôlego máximo', 'respiro', { ja: 0.1, dura: 2 }),
  balance: p('Aura', 'aura', { rouba: 0.4, dura: 3 }),
};

const montar = (g, papel) => {
  const f = FORMAS[g.forma] ?? {};
  const castigo = castigoDoGolpe(g.nome); // o que ele faz com a rival (D-253)
  const c = CASTIGOS[castigo];
  const faz = c ? `${g.faz ?? f.faz}. ${c.faz}. Para escapar: ${c.foge.charAt(0).toLowerCase()}${c.foge.slice(1)}` : g.faz ?? f.faz;
  return { ...f, ...g, castigo, faz, papel, custo: papel === 'principal' ? 0 : CUSTO[papel] };
};

export function golpesDaBey(id, tipo = 'balance') {
  const lista = POR_BEY[id] ?? POR_BEY[String(id ?? '').split('@')[0]] ?? [DO_TIPO[tipo] ?? DO_TIPO.balance];
  return [montar(lista[0], 'principal'), ...lista.slice(1).map((g) => montar(g, 'segundo')), montar(TECNICAS[tipo] ?? TECNICAS.balance, 'tecnica')];
}

export const tecnicaDoTipo = (tipo) => montar(TECNICAS[tipo], 'tecnica');
export const BEYS_COM_GOLPE = Object.keys(POR_BEY);

// Combos (D-143): acertou uma pancada, o golpe por comando que vier em seguida encaixa. Cada passo é uma ação comum
// ('investida', 'pisao', 'fera') ou um golpe da bey.
export function combosDaBey(golpes) {
  const [principal, ...outros] = golpes;
  const segundo = outros.find((g) => g.papel === 'segundo');
  const tecnica = golpes.at(-1);
  return [
    { nome: 'Abertura', passos: ['investida', tecnica], faz: 'Um toque de ataque e, no choque, a técnica do tipo' },
    segundo ? { nome: 'Pisão e golpe', passos: ['pisao', segundo], faz: 'Caia em cima e emende o segundo golpe' } : { nome: 'Pisão e técnica', passos: ['pisao', tecnica], faz: 'Caia em cima e emende a técnica do tipo' },
    { nome: 'Final', passos: ['fera', 'investida', principal], faz: 'Chame a fera, acerte uma pancada e solte o golpe do anime' },
  ];
}
