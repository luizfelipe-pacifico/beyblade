// Falas do comentarista na batalha (D-248). Escritas para o jogo, no jeito dos narradores do anime (chamam a plateia, explicam a
// jogada, duvidam e se espantam); nenhuma é transcrição. {a} é quem fez, {b} o outro; {beyA} e {beyB}, as beys deles.
// Regra: nenhum nome de blader, bey ou fera escrito à mão nas falas gerais. As de uma fera só moram em DA_FERA.

// peso: 4 é o fim da rodada e corta tudo; 3 corta a fala que está na tela; 2 espera ela acabar; 1 só entra em momento calmo.
export const MOMENTOS = {
  comeca: { peso: 3, falas: [
    'E começou! As duas beys já estão na arena!',
    'Lançamento feito! Quem vai tomar o centro primeiro?',
    'Que lançamento! {a} e {b} não vieram para brincar!',
    'Segurem-se nas cadeiras: {beyA} contra {beyB}!',
    'A plateia está de pé, e a batalha mal começou!',
    'Olho na arena, pessoal! Um piscar e você perde a jogada!',
  ] },
  pancada: { peso: 1, falas: [
    'Que pancada! Deu para sentir daqui!',
    'Choque direto! As duas perderam giro nessa!',
    'Bateu de frente! Ninguém quer recuar!',
    'Faísca para todo lado! É disso que a plateia gosta!',
    'Uau! Essa balançou a arena inteira!',
    'Mais uma dessas e alguém vai para fora!',
  ] },
  critico: { peso: 3, falas: [
    'Em cheio! {a} achou a brecha!',
    'Acertou no ponto certo! {b} vai sentir essa!',
    'Que precisão! {beyB} saiu cambaleando!',
    'Ninguém esperava esse golpe, muito menos {b}!',
  ] },
  escudo: { peso: 3, falas: [
    'A defesa de {a} foi para o espaço!',
    'O escudo quebrou! É agora ou nunca para {b}!',
    'Sem defesa! {beyA} está aberta!',
  ] },
  esquiva: { peso: 1, falas: [
    'Passou no vazio! {a} leu a jogada!',
    'Por um triz! {beyA} saiu na hora certa!',
    'Que reflexo de {a}!',
  ] },
  borda: { peso: 1, falas: [
    '{beyA} na beirada! Cuidado com a queda!',
    'Quase saiu da arena! Que susto, {a}!',
    'A borda segurou {beyA} dessa vez!',
  ] },
  costas: { peso: 2, falas: ['Pelas costas! {a} não perdoa um descuido!', '{b} correu demais e deixou a traseira aberta!'] },
  montou: { peso: 2, falas: ['Uma bey em cima da outra! Isso não se vê todo dia!', '{beyA} subiu em {beyB}! Haja equilíbrio!'] },
  forca: { peso: 2, falas: ['Travaram uma na outra! Vence quem tiver mais braço!', 'Medição de força no meio da arena! Ninguém cede!'] },
  embalo: { peso: 1, falas: ['{beyA} está pegando embalo. Isso vai doer!', 'Olha a velocidade de {beyA}!', 'Se {a} acertar nessa velocidade, acabou a conversa!'] },
  fera: { peso: 3, falas: ['A fera bit apareceu! O estádio inteiro parou para olhar!', '{a} chamou a fera bit! Agora ficou sério!'] },
  duelo: { peso: 3, falas: ['Fera contra fera! Esqueçam as beys por um instante!', 'As duas feras se encararam! Que cena!'] },
  dueloVence: { peso: 3, falas: ['A fera de {a} levou a melhor!', '{a} venceu o duelo das feras! E agora, {b}?'] },
  suprema: { peso: 3, falas: ['O que é isso? A fera tomou a arena inteira!', 'Força máxima de {a}! {b} precisa sair daí!'] },
  porUmFio: { peso: 3, falas: ['{beyA} está quase parando! Será o fim?', '{a} está por um fio! Alguém segura essa bey!'] },
  virada: { peso: 3, falas: ['Não acredito! {beyA} voltou a girar!', 'Que virada! {a} se recusa a perder!', 'Já estavam contando a derrota, e {a} levantou!'] },
  final: { peso: 2, falas: ['Reta final! As duas estão cansadas!', 'Agora qualquer toque decide!', 'O giro está acabando. Quem aguenta mais?'] },
  vantagem: { peso: 1, falas: ['{a} manda na arena até aqui!', '{b} precisa mudar o plano, e rápido!', '{beyA} gira solta, e {beyB} começa a perder força!'] },
  parelho: { peso: 1, falas: ['Está tudo igual! Não dá para apontar favorito!', 'Que equilíbrio! Ninguém abre vantagem!', 'Eu não apostaria em nenhum dos dois agora!'] },
  calmo: { peso: 1, falas: [
    'As duas se estudam. Quem ataca primeiro?',
    'Calmaria na arena. Isso nunca dura muito!',
    'Uma batalha se vence com a cabeça, não só com a força!',
    'Escutem esse silêncio: a plateia prendeu a respiração!',
  ] },
  acabou: { peso: 4, falas: ['Acabou! {a} fica com a rodada!', 'Fim da rodada! Que atuação de {a}!', '{beyB} parou! Ponto de {a}!'] },
  empate: { peso: 4, falas: ['As duas pararam juntas! Ninguém leva essa!', 'Empate! Vamos ter que ver tudo de novo!'] },
};

// Só entram com o tipo na arena.
export const DO_TIPO = {
  attack: ['{beyA} é de ataque: ou resolve logo, ou cansa!', 'Tipo ataque não sabe esperar. Lá vem {beyA}!'],
  defense: ['{beyA} é uma muralha! Como passar por isso?', 'Bater em {beyA} de frente é perder giro à toa!'],
  stamina: ['{beyA} tem fôlego de sobra. O tempo joga a favor de {a}!', 'Se isso demorar, {a} leva!'],
  balance: ['{beyA} faz de tudo um pouco. Difícil de prever!', 'Equilíbrio é a arma de {a}!'],
};

// Só entram com a fera na arena. `chega`: quando ela é invocada; `luta`: durante a batalha.
export const DA_FERA = {
  dragoon: { nome: 'Dragoon', chega: ['A Dragoon chegou com o vento! Segurem os chapéus!', 'O dragão azul saiu da bey! Vai ter furacão!'], luta: ['Se a Dragoon pegar vento, ninguém segura!', 'A Dragoon gira para a esquerda: cada choque é diferente!'] },
  dranzer: { nome: 'Dranzer', chega: ['A Dranzer abriu as asas! A arena esquentou!', 'A fênix está no ar! Tudo vira brasa!'], luta: ['A Dranzer não precisa de pressa: ela espera o erro!', 'Onde a Dranzer passa, fica o rastro de fogo!'] },
  draciel: { nome: 'Draciel', chega: ['A Draciel subiu das águas! Que casco!', 'Lá vem a maré! A Draciel está em campo!'], luta: ['A Draciel fincou o pé no centro. Boa sorte para tirar!', 'Quanto mais batem, mais firme fica a Draciel!'] },
  driger: { nome: 'Driger', chega: ['O tigre branco rugiu! A Driger está na arena!', 'Raio e garra: a Driger chegou!'], luta: ['A Driger some e aparece do outro lado! Que velocidade!', 'Não tirem os olhos da Driger: ela ataca de onde menos se espera!'] },
  'gaia-dragoon': { nome: 'Gaia Dragoon', chega: ['O chão tremeu! É a Gaia Dragoon!', 'O dragão da terra acordou!'], luta: ['A Gaia Dragoon vem por cima de tudo!', 'Que força bruta a da Gaia Dragoon!'] },
  wolborg: { nome: 'Wolborg', chega: ['Esfriou de repente: a Wolborg está aqui!', 'O lobo do gelo uivou!'], luta: ['A Wolborg gira fria e calma. Isso assusta!', 'Com a Wolborg, cada segundo congela o adversário!'] },
  falborg: { nome: 'Falborg', chega: ['A Falborg mergulhou! Cuidado com a cabeça!', 'O falcão está solto, e o ar virou lâmina!'], luta: ['A Falborg corta o ar sem ninguém ver!', 'Ouviram? É o vento da Falborg!'] },
  galeon: { nome: 'Galeon', chega: ['O leão negro entrou na arena! A Galeon está solta!', 'Um raio, e a Galeon apareceu!'], luta: ['A Galeon caça como quem não tem pressa!', 'A Galeon chegou perto. Ninguém fica à vontade assim!'] },
  griffolyon: { nome: 'Griffolyon', chega: ['A Griffolyon abriu as asas! Que porte de realeza!', 'Asas de águia, corpo de leão: é a Griffolyon!'], luta: ['A Griffolyon luta com a elegância de um castelo inteiro!', 'O vento é da Griffolyon hoje!'] },
  zeus: { nome: 'Zeus', chega: ['Escureceu tudo. É a Zeus!', 'Eu nunca vi nada como a Zeus. A arena sumiu na sombra!'], luta: ['A Zeus copia, engole e devolve. Como se vence isso?', 'A Zeus joga em outro nível!'] },
  'black-dranzer': { nome: 'Black Dranzer', chega: ['Chamas negras! É a Black Dranzer!', 'A Black Dranzer apareceu, e a plateia recuou!'], luta: ['A Black Dranzer quer mais do que vencer!', 'Há algo errado no fogo da Black Dranzer!'] },
};
