// O mecanismo de cada bey (D-254): o que o brinquedo faz de próprio e a regra que isso virou no jogo.
// Fonte única: a simulação (src/sim/mecanismos.js), a tela e o bloco do README de cada bey leem daqui.
// `fato`: o que as fontes dizem do brinquedo. `jogo`: a nossa regra. `base`: o quanto o fato é seguro:
//   'wiki' (a página da peça na Beyblade Wiki diz), 'ficha' (só a nossa pesquisa anterior) ou 'anime' (nunca saiu o brinquedo).
// Cada modo troca a ponta e multiplica: recebe (dano levado), firme (empurrão levado), bate (dano dado), joga (empurrão dado),
// gasta (giro), traz (tração da ponta), corre (velocidade), leme (curva), apruma (volta a ficar em pé), lad (giro que aproveita).
const W = (pagina) => `https://beyblade.fandom.com/wiki/${pagina.replaceAll(' ', '_')}`;

// A ponta plana já gasta mais no piso (TIPS): aqui o gasto a mais é pequeno, senão ela pagava duas vezes.
const ataque = (ponta, extra) => ({ id: 'ataque', nome: 'Ataque', ponta, dica: 'corre a arena toda', bate: 1.1, corre: 1.1, gasta: 1.04, ...extra });
const equilibrio = (ponta, extra) => ({ id: 'equilibrio', nome: 'Equilíbrio', ponta, dica: 'um pouco de tudo', ...extra });
const resistencia = (ponta, extra) => ({ id: 'resistencia', nome: 'Resistência', ponta, dica: 'segura o centro e poupa giro', bate: 0.94, gasta: 0.85, ...extra });
const unico = (extra) => [{ id: 'unico', nome: 'Única', ...extra }];

const MOLA = {
  inicio: 'A mola solta sozinha logo depois do lançamento: por cerca de 2 s ela corre mais e bate mais forte. ✕ + ○ rende mais enquanto ela tem mais da metade do giro.',
  impacto: 'Depois de uma pancada forte, ou com menos de 40% do giro, a trava abre por um instante: ✕ + ○ nessa hora rende mais. Se ninguém usar, ela solta sozinha no fim.',
  meio: 'A trava abre no meio da luta, entre 65% e 35% do giro: ✕ + ○ nessa hora rende mais.',
};

const triplo = {
  tipo: 'escolha', nome: 'Três pontas', padrao: 1, base: 'wiki',
  fato: 'A Flame Change Base só funciona com o Spin Gear de três pontas: puxa-se a peça, gira-se e trava-se a ponta plana, a semiplana ou a fina antes da luta.',
  jogo: 'Antes de cada rodada, ↑ ↓ escolhem uma das três pontas.',
  modos: [ataque('flat'), equilibrio('semi-flat'), resistencia('sharp')],
  fontes: [W('Blade Base - Flame Change Base'), W('Spin Gear - Right SG (Triple Change Version)')],
};
const giroDuplo = (modo) => [
  { ...modo, id: 'direita', nome: 'Giro à direita', dir: 1, dica: 'gira igual à maioria: pancada mais forte' },
  { ...modo, id: 'esquerda', nome: 'Giro à esquerda', dir: -1, dica: 'contra quem gira à direita, aproveita o giro dela' },
];

export const MECANISMOS = {
  // Tyson
  'dragoon-grip-attacker': {
    tipo: 'passivo', nome: 'Borracha larga e baixa', base: 'wiki',
    fato: 'A Grip Base é muito baixa e tem uma ponta de borracha larguíssima: uma das mais rápidas de todas, e com péssimo tempo de giro.',
    jogo: 'A que mais corre e a que mais gasta giro.',
    modos: unico({ ponta: 'grip', corre: 1.1, traz: 1.12, bate: 1.05, gasta: 1.3 }), fontes: [W('Blade Base - Grip')],
  },
  'dragoon-s': {
    tipo: 'passivo', nome: 'Storm Grip', base: 'wiki',
    fato: 'Base baixa e rápida, com ponta de borracha que se gasta com o uso.',
    jogo: 'Curva mais fechada que a das outras de borracha; gasta mais giro.',
    modos: unico({ ponta: 'grip', leme: 1.12, traz: 1.05, gasta: 1.12 }), fontes: [W('Blade Base - Storm Grip')],
  },
  'dragoon-f': {
    tipo: 'passivo', nome: 'Fantom Grip', base: 'ficha',
    fato: 'Borracha com o disco Eight Wide, que leva o peso para fora.',
    jogo: 'Demora mais a perder a corrida e fica mais firme que a Dragoon S, com curva mais aberta.',
    modos: unico({ ponta: 'grip', firme: 0.94, gasta: 1.05, leme: 0.96 }), fontes: [W('Blade Base - Fantom Grip Base'), W('Dragoon F')],
  },
  'dragoon-v': {
    tipo: 'ima', nome: 'Ponta magnética', polo: 1, forca: 0.6, base: 'wiki',
    fato: 'A Magne Flat Base tem um ímã na ponta. Ela é de plástico, não de borracha: dura muito mais, mas corre menos e obedece menos.',
    jogo: 'Perto de outra bey com ímã, polos iguais se afastam e diferentes se puxam. Gasta menos giro que as Dragoons de borracha. O polo não está nas fontes: usamos Norte.',
    modos: unico({ ponta: 'flat', gasta: 0.88, leme: 0.94 }), fontes: [W('Blade Base - Magne Flat Base')],
  },
  'dragoon-v2': {
    tipo: 'ima', nome: 'Disco magnético de dois lados', escolhe: true, forca: 1, base: 'wiki',
    fato: 'O Magne Weight Disk tem um polo de cada lado: virando o disco, troca-se o polo que fica para cima. A ponta de borracha também tem ímã, e a base é alta.',
    jogo: 'Antes de cada rodada, ↑ ↓ viram o disco: Sul puxa quem é Norte e afasta quem é Sul. Alta, leva um pouco mais dos golpes que levantam.',
    modos: [
      { id: 'norte', nome: 'Polo Norte', ponta: 'grip', polo: 1, dica: 'puxa quem é Sul, afasta quem é Norte', traz: 1.05, firme: 1.04 },
      { id: 'sul', nome: 'Polo Sul', ponta: 'grip', polo: -1, dica: 'puxa quem é Norte, afasta quem é Sul', traz: 1.05, firme: 1.04 },
    ], fontes: [W('Blade Base - Customize Grip Base'), W('Weight Disk - Magnetic Weight Disk')],
  },
  'dragoon-v2-high-power-custom': {
    tipo: 'passivo', nome: 'Rádio controle', base: 'wiki',
    fato: 'É a bey de radiocontrole: a direção é comandada pelo próprio lançador durante a luta.',
    jogo: 'Obedece ao direcional muito mais que as outras, mas gasta mais giro.',
    modos: unico({ ponta: 'semi-flat', leme: 1.45, gasta: 1.12 }), fontes: [W('RC Beyblade'), W('Dragoon V2 High Power Custom')],
  },
  'dragoon-g': {
    tipo: 'mola', quando: 'inicio', nome: 'First Clutch', base: 'wiki',
    fato: 'A base solta o Engine Gear logo no lançamento. A ponta, chamada de semiplana, é quase plana.', jogo: MOLA.inicio,
    modos: unico({ ponta: 'metal-semi-flat' }), fontes: [W('Blade Base - Instant Release (Dragoon G Version)'), W('Engine Gear - Left Engine Gear')],
  },
  'dragoon-gt': {
    tipo: 'mola', quando: 'inicio', forca: 1.5, dura: 0.6, nome: 'Turbo', base: 'wiki',
    fato: 'O Left Engine Gear Turbo solta quatro vezes mais força que o comum, por menos tempo. A base solta no lançamento e tem ponta de borracha.',
    jogo: 'A largada é a mais forte do jogo, e a mais curta. Vale também para ✕ + ○.',
    modos: unico({ ponta: 'grip', gasta: 1.1 }), fontes: [W('Engine Gear - Left Engine Gear Turbo'), W('Blade Base - Instant Release (Dragoon GT Version)')],
  },
  'dragoon-ms': {
    tipo: 'escolha', nome: 'Grip Flat Core', borda: 1.25, padrao: 1, base: 'wiki',
    fato: 'Núcleo de borracha macia de 4 mm com um segundo degrau de borracha, que agarra no trilho do estádio quando a bey inclina. As HMS giram para os dois lados.',
    jogo: 'Na parte alta da arena a borracha agarra e ela acelera. Antes de cada rodada, ↑ ↓ escolhem o lado do giro.',
    modos: giroDuplo({ ponta: 'grip', gasta: 1.08 }), fontes: [W('Running Core - Grip Flat Core'), W('Dragoon MS')],
  },
  'dragoon-ms-ultimate-version': {
    tipo: 'escolha', nome: 'Grip Flat Core (Ultimate)', borda: 1.12, padrao: 1, base: 'wiki',
    fato: 'Borracha vermelha macia de 5 mm: tração e velocidade enormes, e muito difícil de usar até para quem tem experiência.',
    jogo: 'A maior tração do jogo, com curva mais aberta. Antes de cada rodada, ↑ ↓ escolhem o lado do giro.',
    modos: giroDuplo({ ponta: 'grip', traz: 1.18, corre: 1.06, leme: 0.86, gasta: 1.15 }), fontes: [W('Running Core - Grip Flat Core (Ultimate Mode)')],
  },
  'dranzer-f': triplo,
  'master-dragoon': {
    tipo: 'passivo', nome: 'SG Flat', base: 'wiki',
    fato: 'Ponta plana simples numa base bem baixa: rápida e boa para levantar as outras.',
    jogo: 'Baixa, joga a outra um pouco mais longe e é mais difícil de empurrar.',
    modos: unico({ ponta: 'flat', joga: 1.05, firme: 0.96 }), fontes: [W('Blade Base - SG Flat Base')],
  },
  // Kai
  'dranzer-s': {
    tipo: 'escolha', nome: 'Spiral Change', padrao: 0, base: 'wiki',
    fato: 'Empurrando e girando o fundo antes da luta, sai uma ponta plana de plástico ou uma fina de metal, sobre um eixo com rolamento.',
    jogo: 'Antes de cada rodada, ↑ ↓ escolhem a ponta. Nas duas o eixo gira livre: ela aproveita melhor o giro no fim, mas defende pouco.',
    modos: [ataque('flat', { lad: 1.2, firme: 1.05 }), resistencia('metal-sharp', { lad: 1.2, firme: 1.08 })],
    fontes: [W('Blade Base - Spiral Change Base'), W('Spin Gear - Right SG (Free Shaft Version)')],
  },
  'dranzer-f@kai-hiwatari': triplo,
  'black-dranzer': { ...triplo, nome: 'Três pontas (proibida)', base: 'ficha', fato: `${triplo.fato} A Black Dranzer usa a mesma base e o mesmo Spin Gear da Dranzer F.`, fontes: [...triplo.fontes, W('Black Dranzer')] },
  'dranzer-v': {
    tipo: 'ima', nome: 'Volcano Change', escolhe: true, polo: -1, forca: 1, padrao: 0, base: 'wiki',
    fato: 'O eixo é preso só pelo ímã: tira-se, vira-se e recoloca-se. Um lado é plano e estreito, fácil de controlar; o outro é fino e muito instável. Um disco em volta gira livre.',
    jogo: 'Antes de cada rodada, ↑ ↓ viram o eixo. Ataque obedece bem; Resistência aproveita o giro no fim, mas desequilibra fácil. Ímã Sul.',
    modos: [ataque('metal-flat', { leme: 1.12, lad: 1.1 }), resistencia('metal-sharp', { lad: 1.25, firme: 1.1, apruma: 0.75 })],
    fontes: [W('Blade Base - Volcano Change Base')],
  },
  'dranzer-v2': {
    tipo: 'clutch', nome: 'Customize Clutch', em: [0.5, 0.66], base: 'wiki',
    fato: 'Sai com a ponta fina. Quando o giro cai abaixo de um limite, ela recolhe sozinha no meio da luta e a bey passa a correr em pétalas. O ponto exato muda de base para base; no ataque ela gasta muito giro.',
    jogo: 'Começa em Resistência. Entre 66% e 50% do giro (sorteado a cada rodada), a ponta recolhe e ela dispara em pétalas. ✕ + ○ antecipam a troca. Não volta atrás na rodada.',
    modos: [resistencia('sharp'), ataque('flat', { corre: 1.15, bate: 1.1, gasta: 1.35, dica: 'pétalas rápidas, mas o giro vai embora' })],
    fontes: [W('Blade Base - Customize Clutch Base')],
  },
  'dranzer-g': {
    tipo: 'mola', quando: 'impacto', nome: 'Hit Release', base: 'wiki',
    fato: 'A base solta o Engine Gear quando leva uma pancada ou quando o giro está acabando.', jogo: MOLA.impacto,
    modos: unico({ ponta: 'metal-semi-flat' }), fontes: [W('Blade Base - Hit Release (Dranzer Version)'), W('Engine Gear System')],
  },
  'dranzer-gt': {
    tipo: 'mola', quando: 'meio', forca: 1.2, custa: 0.03, nome: 'Reverse com Middle Clutch', base: 'wiki',
    fato: 'É a única com a trava do meio da luta. O Engine Gear gira ao contrário da bey: ela ataca em zigue-zague e contra-ataca de surpresa, mas perde muito giro.',
    jogo: `${MOLA.meio} A reversão dela bate mais e custa um pouco de giro.`,
    modos: unico({ ponta: 'metal-semi-flat' }), fontes: [W('Dranzer GT'), W('Engine Gear - Right EG Reverse')],
  },
  'dranzer-ms': {
    tipo: 'escolha', nome: 'Manual Change Core', padrao: 0, base: 'wiki',
    fato: 'O núcleo troca entre ataque e resistência antes da luta. No ataque a velocidade é exagerada e ela vive saindo do estádio; na resistência fica no centro e balança com pouco giro. Gira para os dois lados.',
    jogo: 'Antes de cada rodada, ↑ ↓ escolhem ponta e lado do giro. Ataque: a mais veloz das Dranzers e a mais fácil de jogar para fora.',
    modos: [
      ataque('flat', { corre: 1.18, firme: 1.12, dir: 1 }),
      resistencia('sharp', { apruma: 0.85, dir: 1 }),
      ataque('flat', { id: 'ataque-esquerda', nome: 'Ataque, giro à esquerda', corre: 1.18, firme: 1.12, dir: -1 }),
      resistencia('sharp', { id: 'resistencia-esquerda', nome: 'Resistência, giro à esquerda', apruma: 0.85, dir: -1 }),
    ], fontes: [W('Running Core - Manual Change Core')],
  },
  // Ray
  // Inclinada, só parte do anel plano encosta: com a ponta plana inteira ela saía do centro e perdia o dobro.
  'driger-s': {
    tipo: 'inclina', nome: 'Metal Change', resposta: 1.18, base: 'wiki',
    fato: 'A ponta é fina no meio e plana em volta. De pé, gira por muito tempo; inclinada, corre e ataca. Ao levar uma pancada ela se inclina, devolve o golpe e volta a ficar de pé.',
    jogo: 'De pé, Resistência; inclinada, Ataque. Inclina com o lançamento Inclinado, ao acelerar (R2) ou ao apanhar, e aí a resposta sai mais forte.',
    modos: [resistencia('metal-sharp', { nome: 'De pé', bate: 1, recebe: 0.9 }), ataque('metal-semi-flat', { nome: 'Inclinada', bate: 1.22, gasta: 0.75, recebe: 0.9 })], fontes: [W('Blade Base - Metal Change')],
  },
  'driger-f': {
    tipo: 'giro', nome: 'Full Auto Clutch', em: 0.55, base: 'wiki',
    fato: 'Começa no ataque, com o eixo travado e uma ponta plana de metal muito agressiva. Com o giro caindo, as travas da base se soltam e o eixo passa a girar livre sobre o rolamento: é o modo resistência, em que cada pancada custa menos giro. O ponto exato da troca não está nas fontes.',
    jogo: 'Acima de 55% do giro ataca com a ponta travada. Abaixo, o eixo solta sozinho: ela perde menos giro ao apanhar e aguenta até o fim.',
    modos: [ataque('metal-flat', { nome: 'Ataque, eixo travado', leme: 0.94 }), resistencia('metal-flat', { nome: 'Resistência, eixo solto', dica: 'pancada custa menos giro', traz: 0.7, recebe: 0.84, lad: 1.15 })],
    fontes: [W('Engine Gear - Right Customize Gear (Full Auto Clutch Version)'), W('Driger F'), W('Spin Gear - Right SG (Full Auto Clutch Version)')],
  },
  'driger-v': {
    tipo: 'ima', nome: 'Magnecore Sul', polo: -1, forca: 1, base: 'wiki',
    fato: 'Núcleo com ímã Sul e a primeira ponta plana de metal: menos atrito, gira mais rápido e por mais tempo que a de plástico.',
    jogo: 'Puxa as beys de ímã Norte e afasta as de Sul. Corre gastando menos giro.',
    modos: unico({ ponta: 'metal-flat', gasta: 0.92 }), fontes: [W('Blade Base - SG Metal Flat Base'), W('Spin Gear - Neo Right SG (South Core version)')],
  },
  'driger-v2': {
    tipo: 'inclina', nome: 'Customize Metal Change', resposta: 1.12, base: 'wiki',
    fato: 'A mesma ideia da Driger S, com a ponta um pouco mais fina e a base mais pesada: menos agressiva. As garras Upper Attack descem até o chão e continuam a rampa do anel.',
    jogo: 'De pé, Resistência; inclinada, Ataque, mais comportada que a Driger S. As garras levantam mais a outra.',
    modos: [resistencia('metal-sharp', { nome: 'De pé', bate: 1, recebe: 0.92, firme: 0.96, joga: 1.05 }), ataque('metal-flat', { nome: 'Inclinada', corre: 1.04, bate: 1.16, gasta: 0.75, recebe: 0.92, joga: 1.08 })],
    fontes: [W('Blade Base - Custom Metal Change (w/ Upper Attack Support Parts)'), W('Support Part - Upper Attack SP')],
  },
  'driger-g': {
    tipo: 'mola', quando: 'inicio', nome: 'First Clutch', base: 'wiki',
    fato: 'Solta o Engine Gear no lançamento. A base é lisa e redonda, e por isso sobrevive melhor no fim.', jogo: `${MOLA.inicio} A base lisa aproveita um pouco melhor o giro no fim.`,
    modos: unico({ ponta: 'metal-semi-flat', lad: 1.08 }), fontes: [W('Blade Base - Instant Release (Driger G Version)')],
  },
  'driger-ms': {
    tipo: 'escolha', nome: 'Semi-Flat Core', padrao: 0, base: 'wiki',
    fato: 'Ponta fina com o fim achatado: mistura ataque e resistência. As HMS giram para os dois lados.',
    jogo: 'Antes de cada rodada, ↑ ↓ escolhem o lado do giro.',
    modos: giroDuplo({ ponta: 'semi-flat' }), fontes: [W('Running Core - Semi-Flat Core')],
  },
  // Max
  'draciel-metal-ball-defenser': {
    tipo: 'giro', nome: 'Esferas que sobem', em: 0.5, base: 'wiki',
    fato: 'Rápida, as esferas de metal sobem as rampas e vão para fora: a bey fica estável. Lenta, elas descem para o centro: menos equilíbrio, mais tempo de giro.',
    jogo: 'Acima de 50% do giro é uma rocha. Abaixo, fica mais fácil de empurrar, mas gasta bem menos giro.',
    modos: [{ id: 'fora', nome: 'Esferas fora', ponta: 'ball', dica: 'firme', firme: 0.86, apruma: 1.2 }, { id: 'dentro', nome: 'Esferas no centro', ponta: 'ball', dica: 'poupa giro', firme: 1.05, apruma: 0.85, gasta: 0.75 }],
    fontes: [W('Blade Base - Metal Ball Base')],
  },
  'draciel-s': {
    tipo: 'passivo', nome: 'Esferas de peso', base: 'wiki',
    fato: 'Bola de metal na ponta e esferas de metal dentro da base: fica no centro, e o peso compensa o pouco atrito.',
    jogo: 'Mais difícil de empurrar.',
    modos: unico({ ponta: 'metal-ball', firme: 0.9 }), fontes: [W('Blade Base - SG Metal Ball Base')],
  },
  'draciel-f': {
    tipo: 'passivo', nome: 'Bola com óleo', base: 'wiki',
    fato: 'A bola de metal rola dentro da ponta, com um reservatório de óleo em cima, e a base leva esferas de peso. Tende a ficar no centro.',
    jogo: 'A que menos gasta giro entre as Draciels, e firme.',
    modos: unico({ ponta: 'metal-ball', firme: 0.94, gasta: 0.85, lad: 1.1 }), fontes: [W('Blade Base - Fortress')],
  },
  'draciel-v': {
    tipo: 'ima', nome: 'Haste magnética', polo: 1, forca: 1.15, base: 'wiki',
    fato: 'O ímã Norte magnetiza a haste e prende as esferas nela. A base é alta e o peso fica embaixo: desequilibra com mais facilidade que as outras Draciels.',
    jogo: 'O ímã mais forte do jogo: segura as de polo Sul e empurra as de Norte. Em troca, demora mais a se aprumar.',
    modos: unico({ ponta: 'metal-ball', apruma: 0.85 }), fontes: [W('Blade Base - Viper Metal Ball Base')],
  },
  'draciel-v2': {
    tipo: 'ima', nome: 'Esferas que deslizam', escolhe: true, polo: -1, forca: 1, padrao: 1, base: 'wiki',
    fato: 'Duas esferas presas podem ficar para dentro ou para fora, posição escolhida antes da luta. A ponta é alta e redonda. Ímã Sul.',
    jogo: 'Antes de cada rodada, ↑ ↓ deslizam as esferas: para fora, mais firme e mais gasto; para dentro, mais ágil e mais tempo de giro.',
    modos: [
      { id: 'dentro', nome: 'Esferas dentro', ponta: 'ball', dica: 'gira por mais tempo e obedece mais', gasta: 0.86, leme: 1.1, firme: 1.04 },
      { id: 'fora', nome: 'Esferas fora', ponta: 'ball', dica: 'difícil de empurrar', firme: 0.88, gasta: 1.06 },
    ], fontes: [W('Blade Base - Switch Metal Ball Base')],
  },
  'draciel-g': {
    tipo: 'mola', quando: 'impacto', nome: 'Hit Release', tomba: 0.35, base: 'wiki',
    fato: 'Solta o Engine Gear na pancada ou no fim. A bola de metal termina num cone: quando a bey balança, o cone a empurra ainda mais para o lado.',
    jogo: `${MOLA.impacto} Com menos de 35% do giro, demora mais a se aprumar.`,
    modos: unico({ ponta: 'metal-ball', firme: 0.96 }), fontes: [W('Blade Base - Hit Release (Draciel Version)'), W('Engine Gear - Right EG (Metal Ball)')],
  },
  'draciel-ms': {
    tipo: 'escolha', nome: 'Sharp Core', padrao: 0, base: 'wiki',
    fato: 'Ponta fina de baixíssimo atrito: quase não anda e quase não perde giro, mas se desequilibra fácil. As HMS giram para os dois lados.',
    jogo: 'Poupa muito giro e demora mais a se aprumar. Antes de cada rodada, ↑ ↓ escolhem o lado do giro.',
    modos: giroDuplo({ ponta: 'sharp', gasta: 0.84, apruma: 0.8 }), fontes: [W('Running Core - Sharp Core')],
  },
  // Daichi
  'gaia-dragoon': {
    tipo: 'passivo', nome: 'G Ball', base: 'wiki',
    fato: 'Quatro esferas de metal presas pelo núcleo G Ball, em saliências que deixam a base instável.',
    jogo: 'O peso joga a outra mais longe, mas ela mesma demora a se aprumar.',
    modos: unico({ ponta: 'flat', joga: 1.12, apruma: 0.78 }), fontes: [W('Blade Base - G Special Base'), W('Spin Gear - Right SG (G Ball)')],
  },
  'gaia-dragoon-v': {
    tipo: 'ima', nome: 'Magnecore Sul', polo: -1, forca: 1, base: 'wiki',
    fato: 'Ímã Sul e a SG Metal Flat 2, uma das melhores pontas de ataque: metal, menos atrito, mais velocidade de giro.',
    jogo: 'Puxa as de ímã Norte e afasta as de Sul. Ataca forte gastando pouco.',
    modos: unico({ ponta: 'metal-flat', gasta: 0.94, bate: 1.04 }), fontes: [W('Blade Base - SG Metal Flat 2')],
  },
  'gaia-dragoon-g': {
    tipo: 'mola', quando: 'impacto', forca: 1.15, nome: 'Hit Release nos triângulos', base: 'wiki',
    fato: 'Os triângulos em volta da base soltam o Engine Gear quando levam pancada, e aí a bey fica quase incontrolável. É alta.',
    jogo: `${MOLA.impacto} O disparo é mais forte, e a curva mais aberta.`,
    modos: unico({ ponta: 'metal-flat', leme: 0.9 }), fontes: [W('Blade Base - Hit Release (Strata Dragoon G Version)'), W('Engine Gear - Right EG (Metal Flat)')],
  },
  'gaia-dragoon-ms': {
    tipo: 'escolha', nome: 'Flat Core', padrao: 0, base: 'wiki',
    fato: 'Um dos primeiros núcleos de ataque das HMS: ponta plana, movimento bom, sem truques. As HMS giram para os dois lados.',
    jogo: 'Antes de cada rodada, ↑ ↓ escolhem o lado do giro.',
    modos: giroDuplo({ ponta: 'flat', bate: 1.03 }), fontes: [W('Running Core - Flat Core')],
  },
  // Tala
  'wolborg-2': {
    tipo: 'passivo', nome: 'Borracha com rolamento', base: 'wiki',
    fato: 'A bey gira em volta de um eixo com rolamento, enquanto a borracha fica quase parada e a ancora no chão: defesa enorme sem perder resistência. É alta, e por isso sofre com golpes que levantam.',
    jogo: 'A borracha segura, não corre: difícil de empurrar e aproveita muito bem o giro no fim. Fora do chão, perde essa firmeza.',
    modos: unico({ ponta: 'grip', firme: 0.72, gasta: 0.75, lad: 1.35, traz: 0.35, corre: 0.88 }), fontes: [W('Spin Gear - Right SG (Bearing Version 2)'), W('Blade Base - Defense Grip 2')],
  },
  'wolborg-4': {
    tipo: 'mola', quando: 'sempre', nome: 'Circle Survivor', base: 'wiki',
    fato: 'Sem trava: o Engine Gear solta aos poucos a luta toda. A tigela da ponta gira livre: absorve golpe de quem gira à esquerda e, batida por quem gira à direita, dá corda na mola de novo.',
    jogo: 'Recupera um fio de giro o tempo todo. Pancada de quem gira à direita devolve um pouco mais e encurta a espera do ✕ + ○; a de quem gira à esquerda dói menos.',
    modos: unico({ ponta: 'ball', lad: 1.15 }), fontes: [W('Engine Gear - Right EG (Circle Survivor)'), W('Blade Base - Normal Base (Wolborg 4 Version)')],
  },
  // Bryan
  falborg: {
    tipo: 'ricochete', nome: 'Ricochete', base: 'anime',
    fato: 'Nunca saiu como brinquedo. No anime, usa a parede para ganhar velocidade e atacar de novo.',
    jogo: 'Bater na parede dá 1 s de velocidade a mais, uma vez a cada 2 s.',
    modos: unico({ ponta: 'semi-flat' }), fontes: [W('Falborg')],
  },
  'falborg-2': {
    tipo: 'mola', quando: 'impacto', nome: 'Hit Release (presumido)', base: 'anime',
    fato: 'Nunca saiu como brinquedo; as peças são hipótese da nossa pesquisa, com Engine Gear porque é da época dele no anime.', jogo: MOLA.impacto,
    modos: unico({ ponta: 'flat' }), fontes: [W('Falborg 2')],
  },
  // Brooklyn
  zeus: {
    tipo: 'passivo', nome: 'Dois rolamentos', base: 'wiki',
    fato: 'No lugar do Engine Gear, uma Customize Gear com o eixo solto sobre dois rolamentos, numa base redonda, pesada e bem distribuída.',
    jogo: 'O corpo gira solto do eixo: cada pancada custa menos giro, e ela aproveita bem o giro no fim.',
    modos: unico({ ponta: 'sharp', recebe: 0.92, lad: 1.15 }), fontes: [W('Spin Gear - Right Customize Gear (Free Shaft Version)'), W('Blade Base - First Clutch Base (Zeus Version)')],
  },
  // Lee
  galeon: {
    tipo: 'lancamento', nome: 'Semiplana', base: 'wiki',
    fato: 'Ponta fina, achatada só no fim. Lançada reta, serve para resistência; lançada inclinada, corre em círculos como uma de ataque.',
    jogo: 'O lançamento decide a rodada: Reto poupa giro; Inclinado corre e bate mais.',
    modos: [resistencia('semi-flat', { nome: 'Reta', traz: 0.8 }), ataque('semi-flat', { nome: 'Inclinada', traz: 1.15 })], fontes: [W('Blade Base - SG Semi-Flat')],
  },
  'galeon-2': {
    tipo: 'lancamento', nome: 'Semiplana com núcleo de metal', base: 'wiki',
    fato: 'A mesma ponta da Galeon, com o núcleo de peso de metal no eixo.',
    jogo: 'O lançamento decide a rodada, como na Galeon. O núcleo a deixa mais firme e menos veloz.',
    modos: [resistencia('semi-flat', { nome: 'Reta', traz: 0.8, firme: 0.94 }), ataque('semi-flat', { nome: 'Inclinada', traz: 1.1, corre: 1.04, firme: 0.94 })], fontes: [W('Blade Base - SG Semi Flat Base'), W('Core - Metal Weight Core')],
  },
  'galeon-2-eg': {
    tipo: 'mola', quando: 'inicio', nome: 'First Clutch', base: 'wiki',
    fato: 'Solta o Engine Gear no lançamento. O disco Wide Attack leva o peso para fora.', jogo: MOLA.inicio,
    modos: unico({ ponta: 'metal-semi-flat', joga: 1.03 }), fontes: [W('Blade Base - First Clutch Base'), W('Galeon 2 (Engine Gear)')],
  },
  // Robert
  griffolyon: {
    tipo: 'passivo', nome: 'Ponta em cilindro', base: 'wiki',
    fato: 'A ponta fica num cilindro que gira meio solto dentro da base; as hastes da figura raspam no chão quando ela inclina. No brinquedo é uma das piores bases da época.',
    jogo: 'A pancada custa um pouco menos giro, mas ela demora mais a se aprumar. A força dela vem do anime, nos atributos.',
    modos: unico({ ponta: 'ball', recebe: 0.95, apruma: 0.8 }), fontes: [W('Blade Base - Griffolyon Base')],
  },
};

export const mecanismoDe = (id) => MECANISMOS[id] ?? null;
// As opções de antes da luta: só as beys que trocam de modo na mão.
export const opcoesDe = (id) => { const m = MECANISMOS[id]; return m && (m.tipo === 'escolha' || m.escolhe) ? m.modos : []; };
