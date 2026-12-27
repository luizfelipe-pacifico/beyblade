// O arsenal de cada fera (D-177, docs/jogo/ARSENAL.md): dez poderes por fera, todos na mesma grade do controle. Cada um é
// uma combinação de peças que src/sim/arsenal.js sabe executar e src/render/arsenal-3d.js sabe desenhar. Só dados.
//
// peça: tipo  zona (age em quem está dentro) | golpe (marca o chão e bate uma vez) | pilar (barra a passagem) | tiro (corre)
//       em    onde nasce: eu, alvo, previsto (onde o alvo vai estar), meio, saidas, anel, volta (do alvo), muro, sorteio
//       n, cada, prep, r (mm), dura (s), mov (como anda), ambos (vale também para quem fez: é o risco)
//       des   desenho; alto: altura da coluna, em mm
//       dano (unidades de golpe), empurra, sobe, bambo, congela, sentido: na pancada. puxa, roda, freia, dreno, folego,
//       barra, mu, speed, vira (negativo inverte o comando): enquanto está dentro
const z = (r, dura, x) => ({ tipo: 'zona', em: 'alvo', r, dura, prep: 0.5, ...x });
const g = (r, x) => ({ tipo: 'golpe', em: 'previsto', r, prep: 0.7, dura: 0.5, ...x });
const p = (r, dura, x) => ({ tipo: 'pilar', em: 'volta', r, dura, prep: 0.45, ...x });
const t = (r, x) => ({ tipo: 'tiro', em: 'eu', r, dura: 3, prep: 0.3, ...x });
const a = (nome, faz, foge, serve, pecas, eu = []) => ({ nome, faz, foge, serve, pecas, eu });
const segue = (quem, lag = 0.6) => ({ tipo: 'segue', quem, lag });
const orbita = (w, raio) => ({ tipo: 'orbita', w, raio });
const reta = (vel, para = 'alvo', x) => ({ tipo: 'reta', vel, para, ...x });
const caca = (vel, vira = 2.5) => ({ tipo: 'caca', vel, vira });

export const ARSENAL = {
  dragoon: [
    a('Turbilhão ao avesso', 'O vento da borda empurra tudo para o centro', 'Correr no sentido do vento', 'longe', [z(980, 4, { em: 'meio', des: 'vento', puxa: 2600, roda: 1500, freia: 0.3 })]),
    a('Asas de retorno', 'Uma rajada vai até a parede e volta em curva', 'Sair da linha na volta', 'longe', [t(80, { des: 'tornado', alto: 260, mov: reta(1300, 'alvo', { volta: 1 }), dano: 1.2, empurra: 900, bambo: 0.5, fura: true })]),
    a('Prisão celeste', 'Uma coluna de vento levanta e segura o oponente no ar', 'Bater em quem fez antes de fechar', 'perto', [z(150, 1.8, { prep: 0.8, des: 'vento', alto: 900, sobe: 1300, puxa: 3000, bambo: 0.6 })], [{ faz: 'aberto', t: 0.6 }]),
    a('Sopro errante', 'O vento muda de lado e desvia os dois', 'Curvas curtas perto do meio', 'longe', [z(1100, 4, { em: 'meio', des: 'vento', vira: 0.45, rajada: 1500, ambos: 0.4 })]),
    a('Vórtice duplo', 'Dois tornados correm em órbitas contrárias', 'Passar quando eles se afastam', 'todos', [z(110, 6, { em: 'anel', raio: 0.45, des: 'tornado', alto: 520, puxa: 4200, sobe: 1000, dano: 0.8, mov: orbita(1.3) }), z(110, 6, { em: 'anel', raio: 0.75, giro: 3.1, des: 'tornado', alto: 520, puxa: 4200, sobe: 1000, dano: 0.8, mov: orbita(-1) })]),
    a('Passagem invisível', 'Vira vento, atravessa o oponente e sai pelas costas dele', 'Esperar na saída', 'perto', [z(120, 0.8, { em: 'eu', des: 'vento', empurra: 500 })], [{ faz: 'fase', t: 0.6 }, { faz: 'teleporta', onde: 'atras' }, { faz: 'corre', vel: 1.1 }]),
    a('Céu ao contrário', 'Os comandos de quem estiver no vento se invertem', 'Soltar o direcional', 'todos', [z(520, 3.5, { des: 'vento', alto: 220, vira: -0.8, mov: segue('alvo', 1.6) })]),
    a('Asa de arrasto', 'Prende o oponente numa órbita em volta da Dragoon', 'Bater de frente para romper', 'perto', [z(420, 3, { em: 'eu', des: 'vento', roda: 5200, puxa: 2200, mov: segue('eu', 0.05) })]),
    a('Olho da tempestade', 'Só o centro fica calmo: o resto da arena é rajada', 'Tomar o centro', 'todos', [z(1100, 4.5, { em: 'meio', dentro: 300, des: 'vento', roda: 3000, empurra: 380, bambo: 0.3, freia: 0.4, ambos: 0.3 })]),
    a('Dragão ascendente', 'Um dragão de vento sai do chão e lança para uma saída', 'Sair da marca', 'longe', [g(200, { des: 'tornado', alto: 1200, prep: 0.9, dano: 2, empurra: 1300, sobe: 2300, saida: true })], [{ faz: 'aberto', t: 0.4 }]),
  ],
  dranzer: [
    a('Cinzas que reacendem', 'Brasas pelo caminho: apagam e acendem de novo', 'Ficar onde já queimou', 'todos', [z(85, 7, { em: 'sorteio', n: 9, cada: 0.08, des: 'fogo', pisca: 1.4, dreno: 1.2, dano: 0.4 })]),
    a('Ninho incandescente', 'Um anel de fogo cerca o oponente', 'Sair pela abertura', 'perto', [p(34, 3.6, { n: 9, abre: 2, dist: 210, des: 'fogo', alto: 170, dano: 0.5, empurra: 300 })]),
    a('Cópia flamejante', 'Deixa uma fênix parada que explode se for tocada', 'Ignorar a cópia', 'perto', [z(75, 7, { em: 'eu', des: 'fogo', alto: 260, mina: true, dano: 2, empurra: 1500, sobe: 900, bambo: 0.7 })], [{ faz: 'corre', vel: 0.9, para: 'fora' }]),
    a('Chuva de brasas', 'Bolas de fogo caem em sequência sobre a arena', 'Correr entre as marcas', 'longe', [g(95, { em: 'sorteio', n: 10, cada: 0.16, des: 'fogo', dano: 0.9, empurra: 500, deixa: z(70, 2.5, { des: 'fogo', dreno: 1 }) })]),
    a('Mergulho solar', 'A fênix mergulha e abre uma onda de fogo em volta dela', 'Chegar perto na preparação', 'perto', [g(420, { em: 'eu', prep: 0.9, des: 'fogo', dano: 1.4, empurra: 1700, bambo: 0.4 })], [{ faz: 'casco', t: 0.9 }, { faz: 'aberto', t: 0.5 }]),
    a('Asas de sacrifício', 'A borda inteira pega fogo: só o meio é seguro', 'Lutar no centro', 'todos', [z(1100, 5, { em: 'meio', dentro: 560, prep: 0.9, des: 'fogo', dreno: 1.8, folego: 0.05, ambos: 0.35 })]),
    a('Pena explosiva', 'Uma pena gruda no oponente e estoura depois', 'Levar a explosão para perto de quem fez', 'todos', [g(190, { em: 'alvo', prep: 2.2, des: 'pena', gruda: true, dano: 2.2, empurra: 1100, sobe: 900, ambos: 0.5 })]),
    a('Sol aprisionado', 'Uma esfera de fogo persegue o oponente', 'Fazer ela bater na parede', 'longe', [t(70, { des: 'fogo', dura: 6, mov: caca(620, 2.2), dano: 1.7, empurra: 900, dreno: 0.6 })]),
    a('Coração das chamas', 'Puxa o fogo do chão e devolve numa explosão', 'Fugir antes do círculo fechar', 'perto', [z(430, 1.1, { em: 'eu', des: 'fogo', puxa: 3600, prep: 0.2 }), g(430, { em: 'eu', prep: 1.3, des: 'fogo', dano: 2.2, empurra: 1500, sobe: 700 })], [{ faz: 'trava', t: 1.2 }]),
    a('Última pluma', 'Troca de lugar com a silhueta que deixou para trás', 'Atacar o lugar da silhueta', 'todos', [z(80, 1, { em: 'eu', des: 'fogo', alto: 240, dano: 1.2, empurra: 900 })], [{ faz: 'teleporta', onde: 'oposto' }, { faz: 'rapido', t: 1.6, speed: 1.3 }]),
  ],
  'black-dranzer': [
    a('Cinzas famintas', 'Uma mancha negra caça o oponente e apaga os poderes dele', 'Levá-la até a parede', 'todos', [z(130, 5, { em: 'eu', des: 'trevas', mov: caca(480, 3), dreno: 1.6, barra: 0.06, come: true })]),
    a('Eclipse rasante', 'Metade da arena escurece e pesa', 'Lutar na outra metade', 'todos', [z(560, 5, { em: 'anel', raio: 0.5, des: 'trevas', alto: 120, vira: 0.5, folego: 0.08, ambos: 0.4 })]),
    a('Chama devoradora', 'Rouba o impulso do oponente e corre com ele', 'Parar de acelerar', 'perto', [z(300, 0.8, { em: 'eu', des: 'fogo-negro', freia: 5, dreno: 1.5, mov: segue('eu', 0.05) })], [{ faz: 'absorve' }]),
    a('Sepultura negra', 'Uma cratera engole quem passa e solta devagar', 'Girar em círculo para sair', 'longe', [z(190, 4, { em: 'previsto', prep: 0.8, des: 'trevas', puxa: 5200, freia: 1.6, dreno: 1 })]),
    a('Reflexo maldito', 'Uma sombra repete o caminho do oponente e bate nele', 'Mudar de ritmo', 'todos', [z(90, 5, { des: 'fogo-negro', alto: 230, eco: 0.8, dano: 1.1, empurra: 700, bambo: 0.4 })]),
    a('Pacto das cinzas', 'Paga giro por uma área que inverte os comandos', 'Esperar fora da área', 'longe', [z(420, 4.5, { prep: 0.8, des: 'fogo-negro', vira: -0.85, dreno: 1.4 })], [{ faz: 'gasta', giro: 0.02 }]),
    a('Pena sem fim', 'Uma pena negra gira em volta e vai fechando o cerco', 'Atravessar antes de fechar', 'perto', [z(60, 4, { des: 'pena-negra', alto: 160, mov: { tipo: 'cerca', w: 5, dist: 330, fecha: 0.22 }, dano: 0.8, empurra: 500 })]),
    a('Morte suspensa', 'Congela os dois por um instante e os joga para lados opostos', 'Escolher a posição antes', 'perto', [g(260, { em: 'eu', prep: 0.6, des: 'fogo-negro', congela: 0.8, dano: 1, empurra: 1900, ambos: 0.4 })]),
    a('Fogo sem sombra', 'Chamas negras brotam em volta do oponente, uma por vez', 'Sair pelo lado que ainda não acendeu', 'todos', [g(105, { em: 'volta', dist: 200, n: 8, cada: 0.14, prep: 0.6, des: 'fogo-negro', dano: 0.8, empurra: 450 })]),
    a('Ressurreição profana', 'Fraca, explode em chamas negras e recupera giro', 'Afastar-se e bater na volta', 'fraca', [g(400, { em: 'eu', prep: 0.8, des: 'fogo-negro', dano: 1.8, empurra: 1500, sobe: 800 })], [{ faz: 'renasce', giro: 0.1 }, { faz: 'aberto', t: 1.1 }]),
  ],
  driger: [
    a('Garra condutora', 'Marcas elétricas no chão puxam o oponente para elas', 'Cruzar as marcas de lado', 'longe', [z(150, 5, { em: 'muro', n: 5, des: 'raio', puxa: 3000, dreno: 0.6, dano: 0.3 })]),
    a('Salto relâmpago', 'Some e aparece onde o oponente acabou de passar', 'Mudar de direção', 'longe', [g(150, { em: 'alvo', prep: 0.45, des: 'raio', alto: 900, dano: 1.3, empurra: 900, bambo: 0.5 })], [{ faz: 'teleporta', onde: 'alvo', t: 0.45 }]),
    a('Jaula de raios', 'Seis pilares elétricos prendem o oponente', 'Bater num pilar para sair', 'perto', [p(36, 3.4, { n: 6, dist: 230, des: 'raio', alto: 420, dano: 0.7, empurra: 420, quebra: 700 })]),
    a('Pulso estático', 'Corta a aceleração e o fôlego em volta', 'Usar a inércia', 'perto', [g(520, { em: 'eu', prep: 0.5, des: 'raio', dano: 0.6, freia: 0.7, cansa: 0.35 })]),
    a('Caçada elétrica', 'Um raio corre pelo chão atrás do oponente', 'Curva brusca', 'longe', [t(60, { des: 'raio', dura: 4, mov: caca(1050, 1.7), dano: 1.6, empurra: 700, bambo: 0.6 })]),
    a('Rugido de trovão', 'Três ondas de choque saem do tigre', 'Pular cada onda', 'todos', [g(950, { em: 'eu', n: 3, cada: 0.55, prep: 0.5, des: 'raio', anel: 70, dano: 0.8, empurra: 700, bambo: 0.45 })]),
    a('Corrente predadora', 'Um arco elétrico liga as duas beys', 'Puxar para o outro lado', 'perto', [], [{ faz: 'elo', t: 3, puxa: 5200, dreno: 1.1 }]),
    a('Patas de plasma', 'O tigre salta por quatro pontos, batendo em cada um', 'Esperar no próximo ponto', 'todos', [g(150, { em: 'volta', dist: 130, n: 4, cada: 0.32, prep: 0.35, des: 'raio', alto: 700, dano: 0.8, empurra: 600 })], [{ faz: 'saltos', n: 4, cada: 0.32 }]),
    a('Raio dividido', 'Três descargas por rotas diferentes', 'O vão entre as rotas', 'longe', [t(52, { n: 3, abre: 0.5, des: 'raio', mov: caca(1250, 0.9), dano: 1, empurra: 500 })]),
    a('Instinto do tigre', 'Marca o oponente: a próxima batida pega no ponto fraco', 'Fugir até a marca sumir', 'todos', [z(70, 5, { des: 'raio', alto: 60, mov: segue('alvo', 0.02), speed: 0.92 })], [{ faz: 'marca', t: 5, bambo: 1, dano: 1.4 }, { faz: 'rapido', t: 3, speed: 1.2 }]),
  ],
  draciel: [
    a('Maré ao contrário', 'A água corre contra o movimento do oponente', 'Girar a favor da corrente', 'todos', [z(1050, 5, { em: 'meio', des: 'agua', contra: 1500, freia: 0.4 })]),
    a('Bolha', 'Prende numa bolha que desliza sem controle', 'Bater na parede para estourar', 'perto', [z(110, 3, { des: 'bolha', mov: segue('alvo', 0.02), mu: 0.15, vira: 0.1, speed: 1.2, parede: true })]),
    a('Redemoinho abissal', 'Um vórtice pequeno que cresce e afunda quem fica', 'Sair antes de crescer', 'longe', [z(380, 4.5, { em: 'previsto', cresce: 1.8, des: 'agua', puxa: 5000, roda: 4200, dreno: 1.6 })]),
    a('Casco oceânico', 'Uma cúpula de água dura: quase não sente nada, mas não anda', 'Esperar acabar', 'defesa', [z(150, 3.2, { em: 'eu', des: 'bolha', mov: segue('eu', 0.02), empurra: 700, dano: 0.5 })], [{ faz: 'casco', t: 3.2, forte: true }, { faz: 'trava', t: 3.2 }]),
    a('Espelho líquido', 'Uma onda repete o caminho do oponente ao contrário', 'Mudar o caminho', 'todos', [z(150, 4.5, { des: 'agua', alto: 90, espelho: true, dano: 1, empurra: 1000 })]),
    a('Dilúvio', 'Uma parede de água atravessa o prato', 'Pular a onda', 'todos', [t(120, { em: 'faixa', n: 7, prep: 0.8, des: 'agua', alto: 200, dura: 2.4, mov: reta(900, 'atravessa'), dano: 0.7, empurra: 1200, fura: true })]),
    a('Gotas de peso', 'Gotas grudam no oponente: pesado e torto', 'Círculos largos', 'perto', [z(90, 4.5, { des: 'agua', alto: 80, mov: segue('alvo', 0.02), speed: 0.75, vira: 0.55, balanca: 1.2 })]),
    a('Correnteza circular', 'Todos são levados em volta da arena', 'Cortar pelo meio', 'todos', [z(1080, 4.5, { em: 'meio', dentro: 330, des: 'agua', roda: 3600, ambos: 0.5 })]),
    a('Maré baixa', 'Seca o lado dela e joga a água toda no lado do oponente', 'Correr pelo lado seco', 'longe', [z(520, 4, { des: 'agua', freia: 1.4, dreno: 1, folego: 0.08 })], [{ faz: 'rapido', t: 3, speed: 1.25 }]),
    a('Tsunami', 'A onda vai até a borda, volta e arrasta para o centro', 'Escapar de lado antes da volta', 'longe', [t(150, { em: 'faixa', n: 7, prep: 1, des: 'agua', alto: 330, dura: 4, mov: reta(880, 'atravessa', { volta: 1 }), dano: 1, empurra: 1300, sobe: 600, fura: true })], [{ faz: 'aberto', t: 0.6 }]),
  ],
  'gaia-dragoon': [
    a('Mandíbula sísmica', 'Duas placas de pedra se fecham no oponente', 'Sair quando o chão racha', 'perto', [g(170, { em: 'alvo', prep: 0.9, des: 'pedra', alto: 260, dano: 2, congela: 0.7 })]),
    a('Coluna tectônica', 'Colunas de pedra mudam os caminhos da arena', 'Usar a coluna de escudo', 'todos', [p(70, 7, { em: 'sorteio', n: 5, cada: 0.12, prep: 0.7, des: 'pedra', alto: 260, dano: 0.8, sobe: 900 })]),
    a('Pele de granito', 'Carapaça de pedra: firme e pesada, mas só anda reto', 'Atacar pelas costas', 'defesa', [z(95, 4, { em: 'eu', des: 'pedra', mov: segue('eu', 0.02), empurra: 600, dano: 0.6 })], [{ faz: 'casco', t: 4, forte: true }, { faz: 'corre', vel: 0.9 }]),
    a('Chão torto', 'Um setor do prato vira descida para fora', 'Ficar do outro lado', 'longe', [z(480, 4, { em: 'alvo', prep: 0.8, des: 'terra', escorre: 2600, mu: 0.6 })]),
    a('Raízes de pedra', 'Raízes correm atrás e prendem a ponta', 'Mudar de direção antes', 'longe', [t(70, { des: 'pedra', alto: 90, dura: 4, mov: caca(800, 2), dano: 0.9, congela: 1.1 })]),
    a('Muralha errante', 'Uma parede anda e divide a arena', 'Passar pela abertura', 'todos', [p(48, 5, { em: 'faixa', n: 8, buraco: 2, prep: 0.7, des: 'pedra', alto: 190, mov: reta(260, 'atravessa'), empurra: 500 })]),
    a('Fenda profunda', 'Uma rachadura segue o oponente e abre atrás dele', 'Cruzar a fenda de lado', 'todos', [g(90, { em: 'alvo', n: 9, cada: 0.28, prep: 0.5, des: 'pedra', alto: 130, dano: 0.6, bambo: 0.35, empurra: 350 })]),
    a('Peso das montanhas', 'Tudo fica pesado: ninguém corre nem vira', 'Curvas largas', 'defesa', [z(1100, 4.5, { em: 'meio', des: 'terra', speed: 0.6, vira: 0.5, folego: 0.05, ambos: 0.5 })]),
    a('Terra viva', 'O chão sobe e desce em blocos', 'Ficar nas partes planas', 'todos', [g(120, { em: 'sorteio', n: 12, cada: 0.2, prep: 0.6, des: 'pedra', alto: 160, dano: 0.5, sobe: 1500, ambos: 0.4 })]),
    a('Dragão subterrâneo', 'Corre por baixo do chão e sai debaixo do oponente', 'Seguir a rachadura e desviar', 'longe', [t(60, { des: 'terra', dura: 3, mov: caca(900, 3), sobe: 2400, dano: 2, empurra: 500, bambo: 0.6 })], [{ faz: 'aberto', t: 0.4 }]),
  ],
  wolborg: [
    a('Presa congelante', 'Uma trilha de gelo sai reta: quem pisa não consegue virar', 'Sair antes de congelar', 'longe', [z(120, 5, { em: 'rumo', n: 6, cada: 0.07, des: 'gelo', vira: 0.08, mu: 0.2, speed: 1.3 })]),
    a('Uivo glacial', 'Anéis de frio se espalham pelo chão', 'Pular o anel', 'todos', [g(1000, { em: 'eu', n: 3, cada: 0.6, prep: 0.5, des: 'gelo', anel: 80, dano: 0.7, empurra: 450, freia: 0.4 })]),
    a('Matilha fantasma', 'Três lobos de gelo cercam o oponente', 'Fazer os lobos passarem direto', 'todos', [t(55, { em: 'volta', dist: 420, n: 3, des: 'lobo', dura: 4, mov: caca(780, 2.6), dano: 0.9, empurra: 450, bambo: 0.35 })]),
    a('Estacas boreais', 'Estacas de gelo formam um labirinto', 'Achar o vão entre duas', 'todos', [p(42, 6, { em: 'sorteio', n: 9, cada: 0.09, prep: 0.6, des: 'gelo', alto: 230, dano: 0.8, sobe: 700 })]),
    a('Mordida ártica', 'Prende o oponente e o faz rodar no lugar', 'Bater na mandíbula', 'perto', [g(180, { em: 'alvo', prep: 0.6, des: 'gelo', alto: 160, congela: 1, dano: 1.2, sentido: true })]),
    a('Nevasca cega', 'Neve por toda parte: escorrega, esfria e desvia', 'Seguir a luz da borda', 'todos', [z(1100, 5, { em: 'meio', des: 'gelo', alto: 200, mu: 0.4, vira: 0.6, dreno: 0.7, rajada: 700, ambos: 0.2 })]),
    a('Permafrost', 'Um pedaço da arena vira parede de gelo', 'Levar a luta para outro lado', 'todos', [p(105, 12, { em: 'previsto', n: 1, prep: 0.9, des: 'gelo', alto: 330, dano: 1.4, sobe: 1200 })]),
    a('Passo silencioso', 'Desliza entre as pegadas de gelo até as costas dele', 'Quebrar o ritmo e virar', 'longe', [z(80, 2, { em: 'eu', des: 'gelo', freia: 2 })], [{ faz: 'fase', t: 0.4 }, { faz: 'teleporta', onde: 'atras' }, { faz: 'corre', vel: 1 }]),
    a('Coração de inverno', 'Um núcleo de gelo cresce, apaga o fogo e congela tudo perto', 'Destruir o núcleo', 'defesa', [z(360, 4.5, { em: 'eu', cresce: 2.5, des: 'gelo', alto: 300, freia: 1.5, dreno: 1.2, come: true })]),
    a('Avalanche', 'Uma massa de neve varre a arena e enterra', 'Encostar na parede', 'longe', [t(130, { em: 'faixa', n: 7, prep: 0.9, des: 'gelo', alto: 240, dura: 2.6, mov: reta(820, 'atravessa'), dano: 1, empurra: 1100, congela: 0.4, fura: true })], [{ faz: 'aberto', t: 0.5 }]),
  ],
  falborg: [
    a('Lâmina orbital', 'Uma lâmina gira em volta do oponente e fecha', 'Atravessar o meio', 'perto', [z(60, 4, { des: 'lamina', alto: 90, mov: { tipo: 'cerca', w: 6.5, dist: 330, fecha: 0.26 }, dano: 0.7, empurra: 420 })]),
    a('Mergulho de precisão', 'Marca uma linha e a rasga de ponta a ponta', 'Mudar de setor', 'longe', [g(110, { em: 'rumo', n: 6, cada: 0.05, prep: 0.8, des: 'lamina', alto: 300, dano: 1.3, empurra: 900 })], [{ faz: 'corre', vel: 1.3, t: 0.8 }]),
    a('Pena bumerangue', 'Uma pena bate nas paredes e volta', 'Sair da rota dela', 'longe', [t(55, { des: 'pena', dura: 5, mov: { tipo: 'quica', vel: 1300 }, dano: 1, empurra: 500, fura: true })]),
    a('Corte horizontal', 'Um corte separa a arena em duas', 'Cruzar antes de fechar', 'todos', [p(30, 3.6, { em: 'muro', n: 11, prep: 0.6, des: 'lamina', alto: 220, dano: 0.8, empurra: 550 })]),
    a('Turbina de penas', 'Uma turbina inverte o caminho de quem entra', 'Passar pelo meio', 'todos', [z(330, 4, { em: 'previsto', dentro: 90, des: 'lamina', alto: 260, vira: -0.9, roda: 3200, dreno: 0.8 })]),
    a('Voo rasante', 'Plana sobre tudo e pousa em cima', 'Esperar no pouso', 'todos', [g(170, { em: 'previsto', prep: 0.75, des: 'lamina', dano: 1.4, empurra: 900, bambo: 0.5 })], [{ faz: 'salta', vz: 1700 }, { faz: 'corre', vel: 0.9 }]),
    a('Guilhotina', 'Duas lâminas descem e deixam só um corredor', 'Mudar de direção no fim', 'longe', [g(150, { em: 'lados', n: 2, dist: 190, prep: 0.7, des: 'lamina', alto: 900, dano: 1.9, sobe: 900 })]),
    a('Plumagem explosiva', 'Penas no chão estouram quando alguém chega perto', 'Atravessar rápido', 'todos', [z(80, 7, { em: 'sorteio', n: 8, cada: 0.06, des: 'pena', mina: true, dano: 1.2, empurra: 1000, sobe: 700 })]),
    a('Corrente de altitude', 'Uma coluna de ar ergue o oponente e o deixa sem comando', 'Contra-atacar no pouso', 'perto', [z(180, 2.4, { prep: 0.6, des: 'vento', alto: 900, sobe: 1500, vira: 0.2, dreno: 0.6 })]),
    a('Ciclone serrilhado', 'Um ciclone de lâminas varre a arena em espiral', 'Seguir a espiral até a abertura', 'todos', [z(200, 6, { em: 'anel', raio: 0.8, des: 'lamina', alto: 460, puxa: 2600, dano: 0.9, empurra: 700, mov: { tipo: 'orbita', w: 1.7, fecha: 0.13 } })]),
  ],
  galeon: [
    a('Trono elétrico', 'O centro dispara raios em quem tenta passar', 'Contornar pela parede', 'todos', [z(330, 5, { em: 'meio', des: 'raio-negro', alto: 260, dano: 1, empurra: 1200, bambo: 0.5, ambos: 0.3 })]),
    a('Rugido da ruína', 'Uma onda negra inverte os comandos', 'Não corrigir a direção', 'todos', [z(700, 2.8, { em: 'eu', des: 'raio-negro', cresce: 0.6, vira: -0.9, folego: 0.08 })]),
    a('Correntes do rei', 'As duas beys ficam presas e giram em volta do mesmo ponto', 'Usar a corrente para mudar a órbita', 'perto', [z(420, 3, { em: 'entre', des: 'raio-negro', roda: 4600, puxa: 3200, ambos: 0.6 })], [{ faz: 'elo', t: 3, puxa: 4200, dreno: 1 }]),
    a('Execução sombria', 'Um raio negro cai onde o oponente vai estar', 'Mudar de direção ao ver a sombra', 'longe', [g(150, { prep: 0.85, des: 'raio-negro', alto: 1500, dano: 2.4, empurra: 900, bambo: 0.8 })]),
    a('Coroa de raios', 'Sete descargas giram em volta dele', 'Esperar o vão', 'defesa', [z(48, 5, { em: 'eu', n: 7, des: 'raio-negro', alto: 200, mov: { tipo: 'cerca', w: 3.4, dist: 170, quem: 'eu' }, dano: 0.8, empurra: 700 })]),
    a('Sangue elétrico', 'Cada pancada que leva volta como raio', 'Não bater de frente', 'defesa', [z(85, 4.5, { em: 'eu', des: 'raio-negro', mov: segue('eu', 0.02) })], [{ faz: 'espinhos', t: 4.5, dano: 1.4 }]),
    a('Marca do predador', 'A próxima batida inverte o giro do oponente', 'Fugir até sumir', 'todos', [z(75, 5, { des: 'raio-negro', alto: 60, mov: segue('alvo', 0.02) })], [{ faz: 'marca', t: 5, sentido: true, bambo: 0.7, dano: 1 }]),
    a('Tempestade de correntes', 'Pontos elétricos jogam de um para o outro', 'Evitar os pontos', 'todos', [z(105, 6, { em: 'anel', raio: 0.55, n: 5, des: 'raio-negro', alto: 330, dano: 0.7, passa: 1700 })]),
    a('Garras do eclipse', 'Quatro garras vêm das bordas e fecham o centro', 'Passar entre duas garras', 'longe', [t(80, { em: 'anel', raio: 0.92, n: 4, prep: 0.8, des: 'raio-negro', alto: 240, dura: 1.7, mov: reta(620, 'centro'), dano: 1.2, empurra: 900, fura: true })]),
    a('Decreto do trovão', 'Um raio inverte a gravidade no lugar marcado', 'Sair da marca', 'longe', [g(210, { prep: 1.1, des: 'raio-negro', alto: 1500, dano: 1.6, sobe: 2200, deixa: z(210, 3, { des: 'raio-negro', alto: 500, sobe: 1100, vira: 0.3 }) })]),
  ],
  griffolyon: [
    a('Campo de lâminas', 'Penas fincam no chão e fecham caminhos', 'Achar o corredor livre', 'todos', [p(28, 6, { em: 'sorteio', n: 13, cada: 0.05, prep: 0.55, des: 'pena', alto: 170, dano: 0.7, empurra: 260 })]),
    a('Garras de captura', 'Agarra o oponente e o larga em outro lugar', 'Contra-atacar na chegada', 'perto', [g(180, { em: 'alvo', prep: 0.6, des: 'pena', dano: 1.4, leva: 0.7, bambo: 0.6 })]),
    a('Asa em pedaços', 'A asa se desfaz em penas que giram soltas', 'Afastar-se do centro', 'perto', [t(38, { n: 9, abre: 6.28, des: 'pena', dura: 2.6, mov: { tipo: 'solta', vel: 700, w: 2.4 }, dano: 0.7, empurra: 350 })]),
    a('Pena marcadora', 'Uma linha no chão desvia quem a cruza', 'Pular a linha', 'todos', [z(95, 6, { em: 'muro', n: 8, des: 'pena', vira: -0.6, empurra: 600, dano: 0.3, ambos: 0.5 })]),
    a('Rasgos no ar', 'Cortes ficam no ar e só abrem quando alguém passa', 'Esperar sumirem', 'todos', [z(85, 6, { em: 'rumo', n: 6, cada: 0.05, des: 'lamina', mina: true, dano: 1, empurra: 500, bambo: 0.4 })]),
    a('Escudo de plumas', 'Penas giram em volta e desviam os golpes', 'Atacar no vão', 'defesa', [z(42, 5, { em: 'eu', n: 5, des: 'pena', alto: 120, mov: { tipo: 'cerca', w: 5, dist: 125, quem: 'eu' }, dano: 0.5, empurra: 800 })], [{ faz: 'casco', t: 3 }]),
    a('Gaiola de asas', 'Duas asas se fecham em volta do oponente', 'Bater numa asa ao fechar', 'perto', [p(34, 3.2, { n: 10, dist: 190, des: 'pena', alto: 320, dano: 0.6, empurra: 350, quebra: 800 })]),
    a('Plumas em fila', 'Penas caem onde o oponente acabou de estar', 'Mudar a velocidade', 'todos', [g(85, { em: 'alvo', n: 10, cada: 0.2, prep: 0.45, des: 'pena', alto: 600, dano: 0.8, empurra: 300 })]),
    a('Redemoinho de penas', 'Uma espiral que inverte o giro de quem entra', 'Ficar fora da espiral', 'longe', [z(300, 4, { em: 'previsto', des: 'pena', alto: 340, puxa: 3400, roda: 3400, sentido: true, dano: 0.8 })]),
    a('Sentença do grifo', 'Uma pena gigante cai do céu e vira parede', 'Sair da sombra dela', 'longe', [g(200, { prep: 1, des: 'pena', alto: 1300, dano: 2.2, empurra: 1100, sobe: 900 }), p(80, 5, { em: 'previsto', n: 1, prep: 1.05, des: 'pena', alto: 520 })]),
  ],
  // O chefão: tudo dele é maior, com raios gigantes. Paga mais caro e fica mais tempo aberto.
  zeus: [
    a('Coroa do apocalipse', 'Raios gigantes caem nas três saídas e em volta do oponente', 'Ocupar o setor livre', 'todos', [g(330, { em: 'saidas', n: 3, prep: 1.1, des: 'raio-gigante', alto: 2600, dano: 2.4, empurra: 1500, sobe: 1200, bambo: 0.7 }), g(190, { em: 'volta', dist: 300, n: 4, cada: 0.25, prep: 1.4, des: 'raio-gigante', alto: 2600, dano: 1.4, empurra: 800 })], [{ faz: 'trava', t: 1.1 }]),
    a('Trovão dos mil céus', 'Um trovão colossal solta ondas que erguem o chão', 'Pular entre as ondas', 'todos', [g(1100, { em: 'meio', n: 4, cada: 0.6, prep: 0.9, des: 'raio-gigante', anel: 90, alto: 2600, dano: 1.1, empurra: 700, sobe: 1100, bambo: 0.5 })], [{ faz: 'aberto', t: 0.5 }]),
    a('Trono do vazio', 'Um buraco sem fundo se abre e suga tudo', 'Correr em círculo pela borda dele', 'longe', [z(460, 5, { em: 'previsto', cresce: 1.2, prep: 0.8, des: 'trevas', puxa: 7200, roda: 2600, dreno: 2.2, barra: 0.05 })]),
    a('Julgamento celestial', 'Um raio persegue o oponente e cai de novo e de novo', 'Mudar o ritmo a cada raio', 'todos', [g(145, { em: 'previsto', n: 9, cada: 0.42, prep: 0.6, des: 'raio-gigante', alto: 2600, dano: 1.2, empurra: 700, bambo: 0.4 })]),
    a('Tempestade de titãs', 'Quatro colunas de trovão varrem o prato', 'O vão entre duas colunas', 'todos', [z(150, 7, { em: 'anel', raio: 0.62, n: 4, des: 'raio-gigante', alto: 2200, mov: orbita(0.9), dano: 1.5, empurra: 1100, sobe: 900, bambo: 0.5 })]),
    a('Devorador de mundos', 'Uma esfera negra cresce, engole os poderes do outro e estoura', 'Bater nele durante a expansão', 'todos', [z(620, 2.6, { em: 'meio', cresce: 2.4, des: 'trevas', alto: 700, puxa: 5200, dreno: 1.5, come: true }), g(720, { em: 'meio', prep: 3, des: 'raio-gigante', alto: 2600, dano: 2.8, empurra: 2000, sobe: 1500, bambo: 0.9 })], [{ faz: 'trava', t: 1.4 }]),
    a('Ruptura dos céus', 'O prato racha em três setores que escorrem para fora', 'Ficar no setor firme', 'todos', [z(430, 5, { em: 'saidas', n: 2, prep: 0.9, des: 'trevas', alto: 160, escorre: 3400, mu: 0.5, dreno: 1 })]),
    a('Correntes do juízo', 'Raios gigantes prendem os dois e os puxam para o choque', 'Usar a corrente para sair de lado', 'perto', [g(210, { em: 'entre', prep: 1.5, des: 'raio-gigante', alto: 2600, dano: 2.2, empurra: 1700, sobe: 1000 })], [{ faz: 'elo', t: 2.6, puxa: 8200, dreno: 2 }, { faz: 'casco', t: 1.6 }]),
    a('Eclipse do rei', 'A arena apaga; só os relâmpagos mostram onde ele está', 'Olhar a cada clarão', 'todos', [z(1100, 5, { em: 'meio', des: 'trevas', alto: 260, vira: 0.45, folego: 0.08, dreno: 1 }), g(130, { em: 'sorteio', n: 9, cada: 0.45, prep: 0.6, des: 'raio-gigante', alto: 2600, dano: 1.1, empurra: 600 })], [{ faz: 'rapido', t: 5, speed: 1.3 }]),
    a('Deus da tempestade', 'O céu desaba: a arena gira ao contrário, chovem trovões e tudo explode', 'Aguentar de guarda e punir depois', 'fraca', [z(1100, 5.5, { em: 'meio', des: 'trevas', alto: 420, roda: -4200, dreno: 1.2, folego: 0.05 }), g(175, { em: 'sorteio', n: 16, cada: 0.26, prep: 0.6, des: 'raio-gigante', alto: 2800, dano: 1.2, empurra: 800, sobe: 700 }), g(1100, { em: 'meio', prep: 5.4, des: 'raio-gigante', alto: 3000, dano: 2.6, empurra: 1700, sobe: 1500, bambo: 1 })], [{ faz: 'gasta', giro: 0.05 }, { faz: 'casco', t: 2 }, { faz: 'aberto', t: 1.6, depois: 5.6 }]),
  ],
};

// A mesma grade em todas: L2 + direção + ataque, + defesa ou + pulo.
const DIRS = ['cima', 'dir', 'baixo', 'esq'];
export const GRADE = [...DIRS.map((d) => ({ seq: [d], botao: 'attack' })), ...DIRS.map((d) => ({ seq: [d], botao: 'defend' })), { seq: ['cima'], botao: 'jump' }, { seq: ['baixo'], botao: 'jump' }];
export const arsenalDaFera = (fera) => (ARSENAL[fera] ?? []).map((x, i) => ({ ...x, ...GRADE[i], i }));
