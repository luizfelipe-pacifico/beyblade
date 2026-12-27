// Constantes da batalha em unidades do mundo: milímetros, segundos e giro normalizado (0 a 1).
// Valores de protótipo (M1), calibrados no jogo; a ROM do GBA não tem física (REVERSE_ENGINEERING.md).

export const DT = 1 / 60;
export const SUBSTEPS = 2;

// Arena do app Beyblade Burst (37 beys de diâmetro, D-126), aumentada em 35% (D-185) e depois em 50% (D-252): 75 beys.
// A simulação continua nas medidas do app, então golpes, poderes e ritmo crescem junto com a arena, e quem fica
// menor nela é o raio da bey. 1 unidade = ESCALA_ARENA mm de verdade; o desenho usa MM de src/content/arenas-3d.js.
export const ESCALA_ARENA = 2.025;
export const TAMANHO_BEY = 1.4; // vezes a bey de verdade: em 46 mm ela sumia no estádio grande e as duas quase não se encontravam (D-252)
// Distâncias, velocidades e limiares de impacto foram desenhados para
// uma arena de 200 mm e escalam por S, então o ritmo da luta em segundos não muda com o tamanho;
// o dano por mm/s de impacto escala por 1/S.
export const ARENA_RADIUS = 850;
const S = ARENA_RADIUS / 200;
export const POCKETS = [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6];
export const POCKET_HALF_WIDTH = 0.26;

export const ROUND_SECONDS = 480; // batalhas mais longas, a pedido do usuário (D-184); eram 300 (D-142)
export const GIRO_MAXIMO = 16000; // o que o painel mostra com a bey cheia (D-184)
export const FINISH_SECONDS = 1.4;
export const ROUND_OVER_SECONDS = 1.8;
export const ROUNDS_TO_WIN = 2;

export const START_X = 110 * S;

export const PHYSICS = {
  bowlPull: 4,
  orbit: 260 * S,
  control: 900 * S,
  // Ritmo (D-040): mais lento que no protótipo, para dar tempo de ler a luta e mirar.
  maxSpeed: 500 * S,
  damping: 0.8,
  stoppedDamping: 2.6,
  restitution: 0.8,
  repel: 120 * S,
  dashSpeed: 360 * S,
  dashCooldown: 0.8,
  dashSpinCost: 0.002, // o custo de verdade é o fôlego (D-142)
  jumpTime: 0.45,
  jumpCooldown: 0.9,
  dodgeSpeed: 380 * S,
  dodgeCooldown: 0.8,
  dodgeInvuln: 0.25,
  wallRestitution: 0.6,
  // Saída da arena escalada junto com o ritmo (D-041): mesma proporção do teto de velocidade.
  pocketOutSpeed: 470 * S,
  rimOutSpeed: 635 * S,
  firmeNoPrato: 1, // com o giro acima de 80%, sair do prato pede mais velocidade
  fracaNoPrato: 0.32, // e, abaixo de 50%, cada vez menos
  hitDamage: 0.0000038 / S, // o choque comum só desgasta; quem decide é a punição (D-142)
  // Atrito de contato entre as beys (por choque, além da força do impacto).
  contactDamage: 0.00005,
  // Raspão (D-048): encostar sem bater também tira giro, empurra pelo giro e solta faísca.
  rubDamage: 0.012,
  rubPush: 0.35,
  rubSparkCooldown: 0.08,
  wallDamage: 0.000012 / S,
  equalization: 0.05,
  // Giro é a barra de vida (D-053): girar à toa gasta bem pouco; o que mais gasta são os choques.
  perda: 0.625, // 10 mil de giro em 16 mil: cada pancada tira o mesmo, e a bey aguenta 1,6 vez mais (D-184)
  spinDecay: 0.0006, // rodar à toa quase não gasta: quem gira mais não vence por isso (D-142)
  // Rodar parada no fundo gasta menos do que correr (D-140): a ponta que corre desliza e a bey ainda empurra o ar.
  gastoParada: 0.5, // do gasto normal
  gastoCorrendo: { attack: 0.25, balance: 0.6, defense: 0.9, stamina: 0.75 }, // a mais, na velocidade máxima; a de ataque vive correndo (D-192) e a ponta dela é feita para isso
  guardDrain: 0.003,
  specialPassive: 0.0065,
  specialPerImpact: 0.000017 / S, // a fera sai uma ou duas vezes por rodada: cada especial tem um vídeo (D-136)
  launchSpeed: 320 * S, // a força máxima do lançamento, igual para todos (D-135)
  launchDrift: 40 * S,
  specialRush: 900 * S,
  hitEventImpact: 60 * S,
  equalizeImpact: 50 * S,
  wallEventSpeed: 150 * S,
  // Faixas de impacto que a apresentação usa (som forte e vibração máxima).
  strongImpact: 300 * S,
  maxImpact: 600 * S,
};

// Tigela funda (docs/jogo/BEY_BEHAVIOR.md, física da tigela): quem move a bey é a gravidade na rampa e o
// atrito da ponta que gira, não um motor. Perfil h(r) = d·(r/R)² + (rim·d/3)·(r/R)⁶: parabólico no meio e
// mais íngreme perto da parede. Com d = 0,2·R o período de pêndulo fica em ~2 s.
export const GRAVITY = 9810;
export const BOWL = {
  depth: 0.21 * ARENA_RADIUS,
  rim: 0,
  maxTilt: 0.4,
  // Abaixo deste giro o eixo inclina mais (o "bambear" do fim da rodada).
  wobbleSpin: 0.3,
  wobbleTilt: 0.15,
  // Atrito de quem já parou de girar: escorrega até o fundo e fica.
  stoppedSlide: 0.3,
  // Arrasto proporcional à velocidade (s⁻¹): com o impulso da ponta, dá uma velocidade de equilíbrio.
  drag: 0.9,
};

// Ponta, em frações de g: empurrão lateral na rampa (drive), impulso para frente que a borda da ponta
// tira do giro mesmo no plano (fwd), tração máxima (mu) e atrito de deslizamento (slide).
// Ponta fina quase não anda (fica no centro); ponta larga corre por fora. Medidas para a tigela rasa do app
// (D-135): com os números da arena antiga, todas subiam até a parede.
export const TIPS = {
  sharp: { drive: 0.05, fwd: 0, mu: 0.08, slide: 0.04 },
  bola: { drive: 0.12, fwd: 0.06, mu: 0.15, slide: 0.03 },
  'semi-flat': { drive: 0.3, fwd: 0.12, mu: 0.3, slide: 0.08 },
  flat: { drive: 0.34, fwd: 0.165, mu: 0.45, slide: 0.1 },
  grip: { drive: 0.45, fwd: 0.21, mu: 0.8, slide: 0.12 },
};

// Pontas do anel de ataque (D-140), como nas beys de plástico: girando, ou uma ponta pega em cheio e joga a outra
// longe, ou os anéis raspam entre duas pontas. Quanto mais ataque, mais salientes; anel redondo empurra pouco.
export const PONTAS = {
  quantas: 3, // sem anel no catálogo
  piso: 0.3, // o anel gira rápido: mesmo entre duas pontas, alguma parte dela pega
  forca: 1.9, // empurrão do giro a mais, com a ponta em cheio e ataque máximo
  volta: 0.35, // parte que volta em quem bateu
  lado: 0.3, // parte do empurrão que sai de lado, no sentido do giro
};

// O que a ponta não explica (massa efetiva, recuo próprio e "life after death" na equalização de giro)
// e o teto da velocidade própria (fração de PHYSICS.maxSpeed, D-032): ataque mais rápida, resistência mais lenta.
// Para onde a pancada joga (D-141). Upper: a rampa entra por baixo e levanta, e no ar não há tração nem comando.
// Smash: a ponta reta bate de cima, prensa a outra contra o piso e a desequilibra.
export const GOLPE = {
  minimo: 0.12, // abaixo disso foi só um raspão
  subida: 1500, // mm/s para cima, com a pancada em cheio (~0,3 s no ar)
  inclina: 0.5, // radianos
  danoUpper: 0.85, // a rampa empurra mais do que machuca
  danoSmash: 1.4,
  prensa: 0.03, // giro que a borda perde raspando no piso
  quica: 0.3, // parte da queda que volta, na primeira vez
};
export const TYPES = {
  attack: { mass: 0.9, recoil: 1.4, lad: 0.7, cap: 1 },
  balance: { mass: 1, recoil: 1, lad: 1, cap: 0.8 },
  defense: { mass: 1.5, recoil: 0.4, lad: 1.15, cap: 0.65 },
  stamina: { mass: 1, recoil: 0.8, lad: 1.3, cap: 0.5 },
};

// Corrida em círculos (D-166): guiada em volta do centro, a bey de defesa, resistência ou equilíbrio acumula velocidade
// e sobe até a borda como a de ataque, só que demora mais. Parar de guiar em volta perde a corrida.
// Recuperar correndo (D-172): com pouco giro, sem acelerar, correr em volta da arena devolve um pouco. Uma pancada zera.
// Padrão de movimento (D-189, D-190): manter o traçado do próprio tipo é o que mais enche a barra da fera.
export const PADRAO = {
  curva: 0.45, // rad/s que o giro desvia a trajetória, sempre para o lado em que a bey gira
  volta: { favor: 1.35, contra: 0.65 }, // correr contra o próprio giro rende menos volta
  corre: 0.88, // e tem teto menor de velocidade
  centro: 0.24, // raio que conta como centro, em frações da arena
  planta: { defense: 2.2, stamina: 1.8 }, ate: 0.42, // freio por segundo da de defesa e da de resistência que voltam ao meio; sair é escolha de quem guia
  // Pancada forte tira do rumo (D-192): a bey sai rodando a arena, no sentido em que gira, e só depois volta a descer.
  solta: { minimo: 0.24, base: 1, forca: 5, teto: 4, roda: 2.6, arrasto: 0.4, rampa: 0.45, leva: 0.5, manda: 0.35 }, // empurrão (de maxSpeed) que solta; s; rad/s para a volta; do arrasto; da rampa; do empurrão que vira volta; do direcional
  inquieta: { vel: 0.42, empurra: 0.16 }, // a de ataque nunca fica parada (D-192): abaixo desta fração de maxSpeed, a ponta a empurra (em g)
  posse: 2.5, // s dona do centro para valer um padrão
  barra: 0.022, folego: 0.12, giro: 0.006, giroMaximo: 0.04, // o que um padrão devolve; o giro tem teto por rodada
  contra: 0.4,
  sobe: 0.34, fica: 6, perde: 0.2, // três padrões seguidos enchem; s sem perder e quanto perde por segundo depois
  vale: { volta: 1, petala: 0.45, posse: 0.9 },
  tipo: { // o padrão de cada tipo vale inteiro, os outros valem menos
    attack: { volta: 1, petala: 1, posse: 0.2 },
    balance: { volta: 0.9, petala: 0.9, posse: 0.7 },
    defense: { volta: 0.4, petala: 0.3, posse: 1 },
    stamina: { volta: 0.6, petala: 0.3, posse: 1 },
  },
  efeito: { attack: { bate: 0.45, aguenta: 0.08 }, balance: { bate: 0.13, aguenta: 0.1 }, defense: { bate: 0.05, aguenta: 0.06 }, stamina: { bate: 0, aguenta: 0.2 } },
};

export const RECUPERA = { abaixo: 0.7, espera: 1.5, porSegundo: 0.008, teto: 0.08 }; // s em volta antes de começar; o máximo por rodada

export const CORRIDA = {
  enche: { attack: Infinity, // já corre sozinha
     balance: 3, defense: 4.5, stamina: 5 }, // s até o máximo
  esvazia: 2.5,
  empurra: 0.3, // em frações de g, no máximo
  teto: 0.9, // do teto da de ataque
  arranca: 0.075, // empurrão mínimo do direcional, para a ponta fina sair do meio
  pancada: 0.5, // o que sobra depois de um choque forte
};

// Movimento no estilo do app da Burst (D-032): a força própria (rampa, ponta, comando) não passa do
// teto do tipo; o que um choque, a investida ou o especial dão acima do teto decai com meia-vida curta,
// então uma pancada forte ainda joga para fora. O comando curva a trajetória em vez de dirigir.
// Fera bit invocada (D-036): todos os atributos sobem por um tempo e depois voltam. Sem acumular:
// enquanto ela está fora, L1 + R1 não invoca de novo.
export const FERA = {
  seconds: 90, // três vezes mais (D-201); eram 30 (D-183)
  barra: 0.5, // até onde a barra enche com ela em campo
  atras: [1, 0.2, 90], // aos 90 s sem ter chamado nenhuma, quem perde enche até o dobro, com 0,2 de giro de diferença (O-105). Com o triplo, saber ler o outro valia menos (79% → 73%)
  principal: 30, // s até o golpe principal poder sair de novo com ela em campo
  boost: 1.15, // era 1,25 por 30 s: em 90 s, a mesma vantagem somada desequilibrava
  velocidade: 1.55, // corre como um supersônico
  parede: 0.3, // do giro que a batida na borda tira: correr mais não pode custar a rodada
  stamina: 1.5, // o giro gasta a metade
  giro: 0.0008, // e ainda volta um pouco por segundo (D-140): no total, o mesmo que em 8 s
};

// Ataque especial (D-137): além do golpe do tipo, a bey fica mais rápida e mais forte enquanto a aura durar.
export const ESPECIAL = {
  seconds: 4,
  speed: 1.35,
  damage: 1.3,
  giro: 0.1, // o que a de resistência recupera na hora
};

// Embalo do traçado (D-138, embalo.js). Raios em parte da arena (0 no centro, 1 na parede).
export const EMBALO = {
  porTracado: 1 / 3, // três voltas ou três pétalas enchem
  semComando: 1 / 3, // até onde sobe sem o jogador guiar
  maximo: 2, // acima de 1 é excesso: não bate mais forte e joga para fora
  centrifuga: 0.9, // aceleração para fora com excesso cheio, em v²/r
  desce: 2, // apontando para o fundo, sem embalo: é o que deixa entrar em flor com qualquer lançamento (D-155)
  mergulho: 2.5, // com embalo cheio e o direcional para o fundo, quanto a mais a bey vira
  escapa: 0.6, // parte da velocidade em volta que, com excesso cheio, vira saída ao passar por um bolso da parede
  velMin: 250, // mm/s: parada no fundo não conta
  raioMin: 0.4,
  faixa: 0.2, // quanto o raio pode variar na mesma volta
  petalaFora: 0.42,
  petalaMeio: 0.2,
  petalaTempo: 2.6, // s entre duas passadas pelo meio
  espera: 2.6, // s sem completar um traçado até começar a perder
  perde: 0.5, // por segundo
  velocidade: 0.35, // a mais no teto, cheio
  empurra: 0.5, // da tração da ponta, para a frente
  dano: 0.7, // a mais na pancada, cheio
};

// Golpe crítico (D-040): só sai com a investida perfeita. Soltar ✕ dentro de perfectWindow depois de a
// carga encher (o "estalo" do brilho) arma o golpe por hitWindow; ele só vale se o choque for de frente
// (direção da investida a no máximo ~12° da linha entre os centros). Aí o tipo do alvo quase não
// protege: é como o ataque consegue vencer a defesa, mas precisa de jogo muito preciso.
export const CRITICAL = {
  perfectWindow: 0.08,
  hitWindow: 0.35,
  minAlign: 0.978,
  knock: 2.4,
  damage: 2.1,
  selfKnock: 0.5,
  selfDamage: 0.4,
  // Teto do empurrão no crítico, em múltiplos da parte do impulso que cabe ao alvo (D-043).
  pushShare: 1.6,
  // Ponto do choque: o empurrão tem que mandar o alvo para a borda (de dentro para fora).
  minOutward: 0.5,
};

// Escudo da defesa (○, D-042): enquanto aguenta, quem defende não perde giro no choque (só quem bateu
// perde). Tem vida: uma pancada forte (strongImpact) tira perHit, então duas quebram; o crítico tira em
// dobro. Quebrado, só volta a subir quando passar de minToRaise; recarrega devagar sem estar em uso.
export const SHIELD = {
  perHit: 0.5,
  regen: 0.03,
  minToRaise: 0.25,
  // Encostado (raspando, sem choque), o escudo gasta por tempo de contato (D-048).
  contactWear: 0.18,
};

// Engine Gear (D-053): devolve giro (mais na ataque), recarrega devagar e, depois de usado, a bey
// passa a gastar giro um pouco mais rápido até o fim da rodada.
export const ENGINE_GEAR = {
  recover: 0.08, // valia oito punições por rodada: a bey com a peça ganhava mal jogada (D-142)
  recoverAttack: 0.12,
  cooldown: 110, // até duas vezes na rodada longa (D-142)
  decayAfter: 1.15,
  // A mola fica presa na própria ponta (D-138): ao destravar, a bey dispara e corre muito até a corda acabar.
  seconds: 4,
  arranque: 0.55, // do teto do tipo, na hora
  // A reversão (D-191): a engrenagem gira a bey ao contrário e ela volta na mesma linha, em cima de quem a persegue.
  // Quando a corda da engrenagem acaba, o giro retoma o sentido certo. Errou: fica aberta.
  reverte: { dura: 1.4, mira: 0.45, giro: 0.045, perseguida: 1.5, empurra: 620, levanta: 420, bambo: 0.55, errou: 0.7 },
  motor: 1.6, // empurrão e aderência a mais da ponta, com a mola cheia
};

// Inclinação do eixo (D-053). A bey gira quase em pé; a inclinação é a soma da rampa (o piso inclinado
// sob ela) com um desvio próprio, que choques e pisões aumentam e o giro (efeito giroscópico) endireita.
// É ela que define o movimento: a ponta inclinada rola para o lado da inclinação, no sentido do giro.
// Muito inclinada, a bey raspa, perde tração e gasta giro.
export const TILT = {
  recover: 4,
  perHit: 0.18,
  stomp: 0.5,
  max: 0.7,
  scrape: 0.012, // era 0,02: correr, que inclina, custava mais que apanhar (D-192)
  loseGrip: 0.6,
};

// Lançamento inclinado (D-138, docs/jogo/LAUNCH.md): o Impetuoso do anime. A bey mergulha pelo centro e faz pétalas de
// flor, até o efeito acabar ou uma pancada forte tirá-la do traçado.
// O que as aulas da Escola de Bladers mostram (D-145, docs/jogo/ESCOLA_DE_BLADERS.md).
export const ESCOLA = {
  // Giro oposto encostado: engrenagens. Parte da diferença que passa por segundo e o teto por rodada.
  iguala: 0.3,
  igualaTeto: 0.15,
  igualaPerto: 1.12, // da soma dos raios: conta enquanto estão coladas, não só no instante do toque
  engata: { ate: 2, vel: 260, puxa: 1600 }, // da soma dos raios, mm/s entre as duas, mm/s²
  gruda: 0.25, // do empurrão normal, no raspão de giros opostos perto do centro
  grudaRaio: 0.45,
  cansada: { fwd: 0.35, drive: 0.7 }, // sem fôlego, o círculo fecha e ela cai para o meio
  bola: 0.2, // aderência a mais da ponta bola na rampa, cheia em bolaLonge (da arena)
  bolaLonge: 0.6,
  metal: { mu: 0.85, slide: 0.85 }, // agarra menos e escorrega mais do que o plástico (ponta larga)
};

export const BANK = {
  entra: 0.86, // a velocidade da largada: a que sobe até aqui do outro lado
  sobe: 0.86, // até que parte da arena as pétalas chegam: o limite, sem bater na parede (D-140)
  curva: 1.15, // rad/s que o giroscópio desvia a trajetória: o ângulo entre as pétalas
  empurra: 0.9, // da tração da ponta, para a frente, até `corre`
  corre: 1.0, // do teto do tipo
  segura: 0.8, // freio, em frações de g, para quem passaria do limite
  halfLife: 7, // segundos até o efeito cair pela metade
  // Ponta fina ou bola inclinada não abre pétalas: vai e volta pela rampa e chega antes ao centro (banking, D-145).
  centro: { entra: 0.62, sobe: 0.66, halfLife: 1.5 },
  hit: 0.35, // o que sobra dele depois de uma pancada forte
  guiada: 0.7, // o que a pétala feita pelo jogador liga, com qualquer lançamento (D-155)
  sai: 1.6, // por segundo, guiando de lado: a flor se desfaz
  assenta: 0.9, // por segundo: a de defesa ou resistência lançada inclinada perde a corrida até tomar o centro
  espiral: 0.6, // rad: ponta fina ou bola inclinada entra de lado, descendo em volta do centro
};

// Golpe pelas costas tira mais giro; de frente tira menos e o dano se divide entre os dois (D-053).
export const HIT_ANGLE = {
  back: 0.6,
  front: 0.3,
  share: 0.5,
};

// Estratégia (D-142, estrategia.js, docs/jogo/ESTRATEGIA.md). Tempos em segundos; fôlego e giro de 0 a 1.
// Acelerador (D-149): segurado, a bey ganha em pouco tempo mais velocidade do que muitas voltas dão, bate mais forte e
// queima de 2 a 3 vezes o giro.
export const TURBO = {
  enche: 1.2, // s até o máximo
  esvazia: 0.5,
  velocidade: 0.8, // a mais no teto; o embalo cheio de excesso dá 0,7
  empurra: 1.1, // da tração da ponta, para a frente
  dano: 0.45, // a mais na pancada
  gasto: [1.6, 2.4], // vezes o giro que ela gastaria, do começo ao máximo
  saida: 0.35, // a mais para sair do prato: a pressa sozinha não joga para fora
  cansada: 0.5, // até onde vai sem fôlego
  contra: 0.5, // a mais na punição de quem vinha acelerado e foi lido: a pressa tem risco
};

export const ESTRATEGIA = {
  firmeza: { defense: 0.75 }, // a pesada se recompõe antes de abrir a guarda por muito tempo
  contragolpe: { defense: 1.35, attack: 1.7 }, // e, quando acerta a leitura, a massa dela pesa: poucas chances, cada uma vale mais
  custo: { rapida: 0.16, cheia: 0.3, pulo: 0.18, esquiva: 0.16 },
  respira: 0.09, // fôlego por segundo
  respiraMeio: 1.4, // devagar no fundo da tigela
  respiraEmbalo: 1.4, // a de ataque respira correndo em volta
  respiraCarregando: 0.45,
  respiraReta: 1.3,
  garraDe: 0.2, // diferença de giro para quem está atrás respirar mais
  garra: 1.25,
  descansada: 0.35,
  fraca: 0.55, // força da ação feita sem fôlego
  cargaCheia: 0.45, // da carga em diante, a investida é "cheia"
  interrompe: 0.25,
  boteDura: 0.9,
  aparo: 0.2,
  aparoDefesa: 0.27,
  aparoDescanso: 0.45, // guarda abaixada antes de poder aparar de novo: bater em ○ sem parar não apara
  raspao: 0.26, // da arena
  pisaoAlcance: 0.6,
  abre: { aparo: 1.7, esquiva: 1.6, pisao: 1.7, interrupcao: 1.4, errou: 0.8 },
  punicao: 0.025, // giro que a pancada na abertura tira, além do choque
  acertoLimpo: 0.007, // investida que o outro nem tentou responder
  voltaLimpo: 0.35, // o que quem bateu perde nela
  premioFolego: 0.2,
  premioFera: 0.02,
  fila: 5,
  memoria: 14,
  manjado: 0.16, // por repetição na fila
  manjadoEquilibrio: 0.11, // a de equilíbrio é mais difícil de ler
  manjadoMinimo: 0.4,
  avisaManjado: 0.7,
  semLeitor: { apos: 4, dano: 2.5, volta: 0.5 }, // s sem comando nenhum: não lê o golpe repetido e sente mais a pancada (D-208)
  reta: 60, // último minuto: mais fôlego e pancada mais forte
  danoReta: 1.5,
};

// Pisão: cair do pulo em cima da outra empurra para longe e a desequilibra (D-053).
export const STOMP = {
  push: 420 * S,
  damage: 0.022,
};

export const MOTION = {
  excessHalfLife: 0.25,
  steerRate: 2.6,
  steerPush: 0.45,
};

// Ponta do catálogo (calculo.ponta) → classe de comportamento; sem ponta confirmada, o tipo decide.
export function tipClass(ponta, tipo) {
  const p = String(ponta ?? '');
  if (/grip|rubber|borracha/.test(p)) return 'grip';
  if (/sharp|bearing/.test(p)) return 'sharp';
  if (/ball|bola/.test(p)) return 'bola';
  if (/semi/.test(p)) return 'semi-flat';
  if (/flat/.test(p)) return 'flat';
  return { attack: 'flat', defense: 'bola', stamina: 'sharp' }[tipo] ?? 'semi-flat';
}

// Altura na tigela (mm) e inclinação |h'(r)|, usadas pela física e pelo render (e pelo 3D depois).
export function bowlHeight(r) {
  const u = Math.min(1, r / ARENA_RADIUS);
  return BOWL.depth * (u * u + (BOWL.rim / 3) * u ** 6);
}
export function bowlSlope(r) {
  const u = Math.min(1, r / ARENA_RADIUS);
  return ((2 * BOWL.depth) / ARENA_RADIUS) * u * (1 + BOWL.rim * u ** 4);
}

export const FINISHES = {
  spin: 'Parada',
  ringout: 'Fora',
  decision: 'Decisão',
  draw: 'Empate',
};
