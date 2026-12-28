# Registro de decisões

Toda decisão de produto ou técnica tomada durante o desenvolvimento entra aqui, a mais recente no topo. Uma decisão só muda com uma nova entrada que a substitua (marque a antiga como **Substituída por D-XXX**); não apague o histórico.

Formato:

```
## D-XXX: título curto
- Data: AAAA-MM-DD
- Status: Aceita | Substituída por D-YYY
- Contexto: por que a decisão foi necessária
- Decisão: o que foi decidido
- Consequências: o que isso implica no código, nos testes e na documentação
```

---

## D-268: landing mostra o jogo de verdade
- Data: 2026-12-27
- Status: Aceita (pedido do usuário: "ajustar a LP"). Complementa a D-016
- Contexto: a página dizia que não havia versão jogável, mostrava comandos que mudaram, ilustrações do "fluxo planejado" e um botão que levava a um erro do GitHub.
- Decisão: textos, comandos, atributos, modos e estágio seguem o jogo atual; as quatro etapas da partida usam capturas do jogo **instalado**, com arte própria. O botão pergunta ao GitHub **no build** se há instalador publicado: com ele, baixa; sem ele, leva à página de versões. O navegador do visitante continua sem pedir nada a terceiros.
- Consequências: `site/app/release.js` e `site/public/images/jogo/`. Publicou uma versão: refaça o deploy da landing (ou o próximo push na `main`).

## D-267: "Aprender a jogar", seis lições no menu
- Data: 2026-12-27
- Status: Aceita (sugerido na D-265; o usuário mandou concluir)
- Contexto: "não muito intuitivo para o jogador". Dica escrita não ensina o momento de defender e esquivar.
- Decisão: uma jogada por vez (andar, toque, segurar, defender, esquivar, fera bit), contra o boneco do treino. Só passa quem fez; ninguém perde, cansa ou fica manjado. Quem solta o direcional para ler sossega perto do centro, e o ataque da rival é guiado até a bey, para o erro ser só do momento.
- Consequências: `src/game/aula.js` (puro, com teste que joga as seis lições em 8 sementes) e `aula.jsx`. Defeito do treino corrigido junto: o boneco que repete um ataque caía na regra do golpe manjado e parava no meio do caminho.

## D-266: instalador do Windows sai de uma cópia limpa do git
- Data: 2026-12-27
- Status: Aceita (pedido do usuário: "empacotar"). Executa a D-014 e a D-016
- Contexto: no PC do usuário há músicas, vídeos e imagens do anime e dados de ROM fora do git. Empacotar a pasta de trabalho os distribuiria.
- Decisão:
  - `npm run empacotar` monta o jogo a partir do **último commit**, num worktree limpo, e gera `dist/BeybladeArena-Setup.exe` (electron-builder, NSIS, por usuário, sem senha de administrador). O caminho da pasta de quem empacota é apagado do build.
  - O Electron instalado sobe o `server.js` num processo à parte (`utilityProcess`), com SQLite em `userData/beyblade.db`. Schema do SQLite gerado do principal; migrações próprias aplicadas ao abrir, com cópia do arquivo antes.
  - Driver: `@prisma/adapter-libsql`, que traz o binário pronto (N-API) e não precisa ser recompilado para o Electron.
  - `asar` desligado: o Next lê muitos arquivos por caminho. Sem assinatura digital: o SmartScreen avisa.
  - O workflow `instalador.yml` gera, instala, abre o jogo e grava uma partida num Windows do GitHub. Uma tag `v*` deixa a versão em **rascunho**; publicar é sempre do usuário. A v1.0.0 foi publicada em 2026-12-27, a pedido dele.
- Consequências: sem o material do anime, o jogo instalado usa retratos, trilha e modelos próprios; a Biblioteca some do menu e o golpe principal mostra a arte da fera no lugar do vídeo.

## D-265: jogo mais fácil de controlar e de entender
- Data: 2026-12-27
- Status: Aceita (pedido do usuário depois de jogar com o DualShock 4: "achei o jogo rápido e difícil de controlar e não muito intuitivo", "a luta das feras, o que deve escolher? foi rápido demais", "aparece G, o que é G no controle?", "segurar X devia fazer a bey atacar"). Substitui o tempo de escolha da D-204 e da D-223
- Contexto: a dica olhava a configuração ("Automático") e não o aparelho na mão. O duelo dava 0,95 s para escolher. A bey levava 0,33 s (mediana) para obedecer ao direcional, e obedecia só 35% por até 4 s depois de uma pancada. ChatGPT e Gemini foram consultados: os dois pediram freio assistido, duelo de 3 s ou mais e toque curto separado do botão segurado.
- Decisão:
  - **Dicas** só com o botão do último aparelho usado, por jogador.
  - **Segurar ✕** persegue a rival e investe sozinho quando a carga enche, e repete. Toque curto continua a investida rápida, e soltar no instante certo continua o golpe perfeito. O fôlego e o golpe manjado limitam a repetição.
  - **Freio assistido:** apontar para outro lado freia e vira a bey (mediana de 0,13 s), e guiar depois de uma pancada a recupera três vezes mais depressa.
  - **Duelo:** 6 s na primeira escolha da partida, 3,5 s nas outras e 4 s na que decide; se os dois escolheram, não espera. O painel diz o que cada botão vence, o que cada um já usou e por que a troca foi ganha.
  - **Ritmo da luta** em Configurações: Calmo (65%), Normal (80%, padrão) e Rápido (100%, o de antes). Não muda contagem, duelo nem cenas.
  - A ajuda é só de quem joga, nunca da CPU, e desliga em Configurações ("Ajuda no controle").
- Consequências: `src/sim/assistencia.js`, `emUso` e `dicaDe` em `src/input/devices.js`, `RITMOS` em `src/game/ajustes.js`. Bug corrigido junto: jogada para a borda com ✕ apertado, a bey soltava uma investida sem carga e gastava fôlego.

## D-264: a ponta muda no modelo 3D, com animação
- Data: 2026-12-27
- Status: Aceita (pedido do usuário: "agora faça a ponta mudar no modelo 3D", "quero tudo visual e funcionando, crie animação para a mudança de ponta também"). Completa a D-254
- Contexto: a troca de ponta só mudava o comportamento. E, na luta, a ponta fica embaixo da bey, onde a câmera não alcança.
- Decisão: em dez modelos as peças que se mexem são objetos próprios e andam de um modo ao outro. Um quadro mostra a bey de baixo: na tela "Como vai lançar?", junto da escolha, e por 2,8 s na luta, quando a ponta muda sozinha. A troca tem estalo, faísca e onda no piso. Com movimento reduzido, a peça vai direto para o lugar.
- Consequências: posições em `src/content/pontas-3d.js`, animação e quadro em `src/render/ponta-3d.js`, `Peca.movel` em `scripts/blender/beys/pecas.py`, fotos por `npm run art:pontas`. Ponta nova que muda precisa entrar na tabela: o teste cobra, e confere se ela toca o piso em cada modo. É adaptação nossa: os pesos da Driger F se recolhem quando o eixo solta, e o caminho das esferas da Draciel Metal Ball Defenser.
- Ajuste (27/12, pedido do usuário: "aumenta a diferença da ponta da Dranzer MS"): a ponta fina sai 1,8 mm do anel, e não mais 0,75 mm, e o quadro a mostra quase de lado. É exagero de propósito: na foto do brinquedo ela sai menos.

## D-263: Estádio Ayers Rock, com uma rocha no meio para subir
- Data: 2026-12-27
- Status: Aceita (pedido do usuário por lugares novos com coisas para usar). Segue a D-129 e a D-262
- Contexto: a ficha do lugar dizia deserto. No episódio 25 do G-Revolution (12:25 a 12:37) ele é um ginásio lotado, com um prato vermelho e uma rocha no centro.
- Decisão: `estadio-ayers-rock`. A rocha é o primeiro relevo da arena. Só sobe quem chega correndo e apontando para ela, ou cai em cima; devagar, o pé dela é parede e a bey rola em volta. Lá em cima o fôlego volta mais depressa, mas a rocha escorre para fora. Descer apontando deixa a pancada seguinte 20% mais forte por 0,9 s; de guarda ou derrubada, não ganha nada. Depois de descer, 3 s até subir de novo. A zona de choque não nasce em cima dela.
- Consequências: regra `rocha` em `src/content/cenarios.js`, `ROCHA` e `naRocha` em `src/sim/extras.js`; no render, a altura do piso passa por `piso()` (`src/render/batalha-3d.js`) e `alturaDaRocha` (`src/content/arenas-3d.js`), que tem de bater com o modelo (há teste). Em 24 partidas de CPU, quem ficou mais tempo em cima venceu 12 e perdeu 12: ajuda, mas não decide.

## D-262: Coliseu do Enrique, com paredão que devolve a bey
- Data: 2026-12-27
- Status: Aceita (pedido do usuário por lugares novos com coisas para usar). Segue a D-129 e a D-259
- Contexto: faltavam lugares do anime em 3D além dos que ganharam trilho e redemoinho.
- Decisão: `coliseu-de-enrique`, feito a partir do episódio 35 da primeira temporada: pedra em blocos, paredão, degraus vazios, fileira de arcos e túneis. Quem bate forte na parede apontando para dentro ricocheteia para onde aponta, com a pancada seguinte 15% mais forte por 0,8 s; custa fôlego e só vale de novo depois de 3 s. Sem apontar, é uma batida comum. Sair dali é 50% mais difícil.
- Consequências: regra `paredao` em `src/content/cenarios.js`, `PAREDAO` em `src/sim/extras.js`, cenário em `scripts/blender/arenas/cenarios.py` e fotos por `npm run art:arenas3d:fotos`. Em 12 partidas de CPU: 37 ricochetes por partida e 6 vitórias para cada lado.

## D-261: o golpe que prende dá tempo de reagir a quem está firme
- Data: 2026-12-27
- Status: Aceita. Muda a D-253
- Contexto: o usuário quer que a luta dependa de estratégia. Só 12% dos castigos pegavam alguém de guarda aberta, e 180 de 372 pegavam em menos de 0,35 s de golpe, sem tempo de reação (medido pela sessão a0).
- Decisão: quem está indefesa (guarda aberta, sem fôlego ou apanhando agora) leva o castigo inteiro, na hora. Quem está firme tem 0,4 s para responder e, se for pego depois, leva 60%. A CPU que lê espera a abertura para soltar o golpe por comando.
- Consequências: `indefesa` em `src/sim/castigo.js`, teste em `tests/castigo.test.js`. É uma regra de justiça, não de equilíbrio: com a mesma bey, quem lê o outro venceu 337 de 480 partidas sem ela e 340 com ela, ou seja, nada mudou. Amostra de 160 partidas engana (±10 pontos); para comparar duas versões, use 480.

## D-260: aprender o padrão do outro e virar o jogo
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "o jogo deve ser mais adulto, sóbrio e depender de muita estratégia"; quem está perdendo pode aprender o padrão do outro e virar. Debatido com o ChatGPT: olhar a jogada junto da situação, informar em vez de dar dano, e deixar blefar.
- Decisão: o jogo guarda, por jogador e pela partida inteira, as 4 últimas jogadas em cada situação (depois de apanhar, depois de acertar, sem fôlego, na borda). Três iguais são um **padrão**, dito uma vez na tela aos dois ("Depois de apanhar, Kai carrega a investida") e lembrado na faixa do fim da rodada. Vencer a jogada esperada deixa a guarda da outra aberta 25% mais (**Leu o padrão**). Quem foi lido pode mudar e vencer (**Blefe**): vale o mesmo, e o padrão se apaga. Nada disso dá dano, giro ou fôlego, nem depende de estar perdendo.
- Consequências: `src/sim/habitos.js`, frases em `src/content/leituras.js`, a CPU lê e varia conforme o nível, testes em `tests/habitos.test.js`. Entre CPUs o resultado não muda (107 de 160 com, 112 de 160 sem). Falta a prova com duas pessoas.

## D-259: estádios com trilho e redemoinho
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "arenas especiais da Burst, com trilhos e ciclones que aceleram; lugares com extras que dão para usar, por exemplo para escapar". Pesquisa: na linha Slingshock (Burst Turbo) os trilhos externos relançam a bey; no Beyblade X a engrenagem da ponta engata no trilho e dispara.
- Decisão: no Estádio da BEGA, dois arcos perto da parede. Quem chega correndo engata, acelera até 28% acima do teto e sai no fim, ou antes, apontando para o centro, com a pancada 18% mais forte por 0,9 s; guarda e pancada soltam. Nas torres da China, dois redemoinhos jogam a bey para onde o direcional aponta e a deixam leve por 0,7 s, para fugir ou para atacar; depois descansam 7 s, para as duas. São iguais dos dois lados: vale quem usa na hora certa.
- Consequências: regra em `src/sim/extras.js`, lugares em `src/content/cenarios.js` (`trilhos`, `ciclones`), desenho em `src/render/extras-3d.js`, testes em `tests/extras.test.js`.

## D-258: vídeos das feras com lugar de verdade e dragão que cai do céu
- Data: 2026-12-27
- Status: Aceita (pedido do usuário). Muda a chegada dos dragões da D-243
- Contexto: "melhore o ambiente, shaders, sombras e texturas; a Dragoon pousa no chão tremendo tudo, com poeira; as penas da cauda da Dranzer soltas, aleatórias"; efeitos mais reais e menos de criança.
- Decisão: pedra cortada em faces, com rachaduras, camadas e musgo ou neve por cima; chão com relevo, poças e folhas; montanhas ao longe; o céu ilumina e se reflete nas coisas; neblina baixa; sombra de contato, brilho e grão no acabamento. Dragoon e Gaia Dragoon voam, param no alto e caem em pé: o chão racha, sobe poeira, voam pedras e a câmera treme; o som é o da queda no duelo. A cauda da Dranzer mistura ondas que não se repetem, e cada pena tem um balanço próprio.
- Consequências: `src/render/materia-do-video.js`, `POUSO` em `src/content/percurso-da-fera.js`, `agacha` em `gesto-da-fera.js`. A luz principal é dura e rasante, o lugar fica mais escuro que a fera (`PENUMBRA`), a cor só é viva no que brilha, e a lente termina de lado, baixa e torta. Os corais saíram (pareciam brinquedo) e a onda virou água escura com espuma rasgada. Nota do Gemini por rodada: 4,8, 5,9, 6,8, 7,1 e 7,3 (Galeon 8,2, Driger 6,6); a meta de 8 ainda não foi atingida no conjunto. A cena ficou pesada para tempo real (cerca de 90 ms por quadro no notebook); no jogo entra o vídeo gravado.

## D-257: impacto e contagem sóbrios
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: efeitos "mais reais e menos jogos de criança" e contagem "igual nas lutas". A pancada abria uma estrela de gibi e a contagem era um número num disco amarelo.
- Decisão: a pancada vira clarão de metal, com ponto branco, halo curto e raios finos de tamanhos diferentes, por 0,12 a 0,24 s. O número da contagem é branco e pesado, cai de longe e trava com um risco de luz que corta a tela; os olhos dos dois ficam.
- Consequências: `clarao()` em `src/render/batalha-efeitos.js` no lugar de `estrela()`; `.contagem-n` em `src/components/game/moldura.css`.

## D-256: a batida deixa resíduo na bey
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "se a Dranzer põe fogo, por que as outras beys não saem pegando fogo em volta um pouco? Se fosse na vida real, a bey iria pegar fogo por um tempo, porém o giro rápido apagaria o fogo dela; a bey não é álcool, é metal. Reação, mistura, fusão por cada ação."
- Decisão: com a fera em campo, a pancada forte deixa o elemento na rival (fogo, água, gelo, faísca ou pó). O giro alto apaga o fogo em menos de 1 s, correr ajuda, e a bey cansada arde por mais de 2 s. O metal fica quente depois do fogo, e água nele vira vapor. O elemento que chega se mistura com o que já está nela: 15 pares. O custo é pequeno; quem castiga é o golpe (D-253), e quem está presa num castigo não paga duas vezes.
- Consequências: regra em `src/sim/residuo.js`, desenho em `src/render/residuos-3d.js` (uma chamada de desenho), tabela em `docs/jogo/REACOES.md`, testes em `tests/residuo.test.js`.

## D-255: o duelo das feras termina no céu
- Data: 2026-12-27
- Status: Aceita (pedido do usuário). Abre exceção à D-241 para as feras de corpo inteiro
- Contexto: "se as feras bits quiserem voar para o espaço e lutar, crescer o tamanho, o dragão voar pro céu, girar em círculos, criar nuvens e depois mergulhar cortando as nuvens"; "o barulho de soco, os grunhidos de bater e ao apanhar"; "se a fera bit for muito mais forte consegue fazer a outra voltar". Sóbrio e estratégico não quer dizer sem impacto.
- Decisão: quem vence o duelo joga a outra fera para cima das nuvens, cerca-a, acerta, sobe e mergulha com ela até o piso (6,4 s; do segundo da partida em diante, 3 s). Quem perdeu tem um aperto de defesa no mergulho, que corta a perda pela metade; cedo demais gasta a chance. Com 2 a 0 e bem mais força, a fera vencida volta para o bit. Soco, queda e a voz de cada fera (esforço e dor) soam só no duelo e no modo supremo.
- Consequências: regra em `src/sim/duelo.js` (`CEU`), roteiro puro em `src/render/roteiro-do-ceu.js`, céu e nuvens em `ceu-do-duelo.js`, vozes sintetizadas em `scripts/lib/vozes-das-feras.js`. Com movimento reduzido, as duas ficam na arena, frente a frente.

## D-254: cada bey joga com o mecanismo do brinquedo dela
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "eu sei que possui uma Dranzer do Kai que muda de ponta no meio da partida; no jogo não consigo escolher a ponta nem trocar no meio da partida. Cada modelo possui suas especificidades, que devem ser construídas no jogo." O jogo tirava a média das pontas da bey.
- Decisão: as 46 beys têm ficha de mecanismo, com fato e fonte separados da nossa regra. Ponta ou lado do giro se escolhem antes da rodada (↑ ↓); a Dranzer V2 recolhe a ponta sozinha no meio da luta, ou com ✕ + ○; a mola do Engine Gear rende mais na hora da trava de cada base; ímãs se puxam e se afastam. Cada efeito vale de 5% a 20%: dá um plano, não a vitória.
- Consequências: dados em `src/content/mecanismos.js`, regras em `src/sim/mecanismos.js`, documentos em `docs/jogo/MECANISMOS.md` e `PESQUISA_DE_BEYS.md`, e seção em cada ficha gerada por `npm run beys:mecanismos`. A reversão do Engine Gear (D-191) continua para todas. Na bey com opções, ↑ ↓ deixam de marcar o ângulo do lançamento (D-138).

## D-253: cada golpe faz com a rival o que faz no anime
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "veja quais efeitos esses ataques causam na outra bey: puxa ela, empurra, joga pro alto, desacelera... se tiver, lapide para ficar mais próximo ao do anime". Cada golpe já tinha forma própria (D-207), mas a vítima levava sempre o mesmo empurrão.
- Decisão: 14 castigos, vistos em vídeo golpe a golpe: órbita na parede do tornado, tornados finos em zigue-zague, fogo que continua, penas que cercam, prensa de água, cristal que estoura, e outros. Todos têm resposta: guarda e esquiva impedem, o direcional para longe encurta, e há 3,5 s de folga entre um e outro.
- Consequências: regra em `src/sim/castigo.js`, textos em `src/content/castigos.js` (aparecem na lista de golpes da pausa), desenho em `src/render/castigo-3d.js`, câmera que acompanha quem está no alto, e CPU que defende e luta. O que o vídeo não mostrou está marcado como adaptação em `docs/referencias/ATAQUES_NO_ANIME.md`.

## D-252: estádio 50% maior, bey 1,4 vez a de verdade e janelinha só para as feras de corpo inteiro
- Data: 2026-12-27
- Status: Aceita (pedido do usuário). Substitui os números da D-185
- Contexto: "aumenta mais o tamanho das arenas" e "aumenta o tamanho padrão dos beystadium também, uns 50%"; depois, "a batalha é o foco": as beys não podem ficar pequenas na tela, e o quadro delas é para quando as feras lutam de corpo inteiro, não em espírito.
- Decisão: o prato vai de 2,30 m para 3,44 m (`ESCALA_ARENA` 2,025). O cenário não estica: abre 65 cm em volta do prato, com cada coisa no tamanho real. As beys são desenhadas e simuladas 1,4 vez maiores que a de verdade (`TAMANHO_BEY`): em 46 mm, quem atacava bem vencia metade das vezes de uma bey largada, porque quase não acertava. A janelinha das beys só abre no duelo e no modo supremo.
- Consequências: a física continua nas medidas do app (`ARENA_RADIUS` 850). `longe()` em `scripts/blender/arenas/kit.py` afasta o cenário; os testes conferem modelo, simulação e desenho.

## D-251: o telão da arena mostra a luta ao vivo
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "nas arenas o telão com que está lutando não aparece os personagens 3D que criamos [...] ele deve mudar e usar as imagens dos personagens 3D, marcar as contagens de ponto e tempo também".
- Decisão: os dois bladers 3D da partida são filmados ao vivo para o telão, cada um no seu lado, com rodada, relógio igual ao do painel, pontos e giro que resta. Sem o modelo 3D, entra o card e, sem ele, o retrato.
- Consequências: `Placar3D.filmar` desenha um blader por vez, 12 vezes por segundo no total e só com o telão no quadro, para caber na GPU integrada. O menu continua com a marca do jogo.

## D-250: o som do jogo é rock, com hall e grave, e a pancada é de metal
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "aplique pro áudio rodar com um pouco mais de reverb hall e os harmônicos de sub e grave mais evidentes, ou seja, o bumbo da bateria nas músicas vai marcar mais"; os temas próprios "mais próximos do estilo de rock, as músicas de Beyblade são a maioria esmagadora rocks"; "a pancada da bey ser metal batendo".
- Decisão: todo áudio passa por uma mesa (`src/audio/mesa.js`): grave e bumbo reforçados, o sub vira 2º e 3º harmônicos (a caixa do notebook não toca 50 Hz) e uma sala grande sem grave dentro. Os temas próprios ganharam banda (`scripts/lib/rock.js`: bateria, baixo, guitarra base dobrada e solo). A pancada tem quatro variações de cada força, de metal seco, sem nota (D-241).
- Consequências: `npm run audio:trilhas` gera também os choques; `tests/mesa.test.js`.

## D-249: Biblioteca de músicas
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: o usuário quer uma aba com um carrossel dos vídeos das músicas e, ao lado, textos curtos com a história de cada uma, que trocam sozinhos.
- Decisão: `/biblioteca`, no menu principal. Os textos são nossos, de fatos com fonte (`docs/arte/AUDIO.md`); o que não tem fonte é dito na tela ("original não identificada"). Nenhuma letra de música é escrita.

## D-248: comentarista na luta, em texto
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: falas de comentarista no decorrer da partida, genéricas, e outras só de quem está lutando: "Draciel e Dranzer lutando e o comentarista fala a Dragoon do Tyson? Não faz sentido".
- Decisão: uma linha acima dos comandos, sem voz (D-241). As falas são escritas para o jogo, no jeito dos narradores do anime; não achamos fonte com as frases da dublagem brasileira, e transcrição não entra. Só quem está na arena é citado, e um teste trava isso. Uma fala a cada 6 s no mínimo, sem repetir as últimas 24.
- Consequências: `src/content/comentarios.js`, `src/game/comentarista.js`, `tests/comentarista.test.js`.

## D-247: tela inicial com instrumental, e a abertura entra depois de um minuto parada
- Data: 2026-12-27
- Status: Aceita (pedido do usuário). Substitui a D-038 no momento em que o vídeo toca
- Decisão: a tela inicial toca só o instrumental próprio (`tela-inicial.ogg`). Com um minuto sem ninguém mexer, o vídeo da abertura passa inteiro e a tela volta por mais um minuto. Qualquer tecla, clique ou botão no vídeo volta para a tela, sem escolher nada nela. O vídeo não abre mais sozinho ao ligar o jogo.
- Consequências: `src/game/ociosidade.js`; `?parada=5` encurta a espera para conferir.

## D-246: as músicas do anime tocam sorteadas na luta, com um vinil no canto
- Data: 2026-12-27
- Status: Aceita (pedido do usuário). Substitui a D-055 e a parte da D-239 que abria a luta com o tema
- Contexto: o usuário mandou 13 músicas em áudio e vídeo, e pediu ordem aleatória na partida e um aviso discreto com o nome e um vinil com a imagem de cada uma.
- Decisão: catálogo em `src/content/musicas.js`. A luta sorteia, e nenhuma volta antes de todas tocarem; a rodada decisiva não corta mais a música. O vinil aparece por 6,5 s quando a música começa. Todas no mesmo volume, medido em LUFS.
- **As gravações continuam fora do git (D-030).** O usuário pediu o commit das músicas e dos vídeos, mas este repositório é público e as gravações são de terceiros. `npm run musicas -- <pasta>` traz tudo de volta em outro PC.
- Consequências: `scripts/musicas.js`; a capa do vinil sai do próprio vídeo, também fora do git, e sem ela entra o desenho nosso da fera.

## D-245: ícone novo, com duas beys se chocando
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "não está lembrando muito um jogo de bakuten shoot". O ChatGPT sugeriu uma estrela de quatro pontas; desenhada, parecia um cata-vento.
- Decisão: a Dragoon G e a Dranzer G dos nossos modelos 3D se chocando, com contorno grosso de anime, faísca e o clarão do lançamento. Até 32 px, só a Dragoon, maior. O chip é o desenho do projeto, não a arte original (D-092).
- Consequências: `scripts/build-icon.mjs` refeito; fontes em `assets/icon/dragoon.png` e `dranzer.png`. Substitui o emblema redondo.

## D-244: as beys nunca somem debaixo das feras
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "fica muito difícil ver as beyblades com tantos efeitos", sem tirar nem diminuir os efeitos externos, e a câmera abria demais na briga das feras. Debatido com o ChatGPT: ele propôs recorte de transparência e janela pequena.
- Decisão: com fera ou poder em campo, as beys são desenhadas de novo por cima de tudo, só onde o prato não as cobre, com um aro na cor do jogador que tem tamanho mínimo na tela. De longe, a bey é desenhada até 40% maior. Quando a lente passa de 2 m, abre uma janela à direita só com as duas e o piso. Não usamos o recorte: ele apagaria parte do efeito.
- Consequências: `src/render/beys-por-cima.js`. A câmera do respiro chega mais perto (1,25 m). No duelo das feras de corpo inteiro as beys esperam, e nada disso aparece. Medido: 60 quadros por segundo com tudo ligado.

## D-243: feras que voam, correm e saem do mar
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "os dragões voando, a coluna não deve ser travada, as caudas devem se movimentar", "a dragão parece que anda", e fundos vivos nos vídeos: tempestade, corais, tsunami, tromba d'água, selva com o tigre pulando na pedra.
- Decisão: a Dragoon e a Gaia Dragoon voam deitadas, na luta e no vídeo, com a cauda desenrolada e uma onda só, que corre da cabeça à ponta em 2,8 s; erguem o corpo para bater e rugir. Nos vídeos, dragões e aves chegam voando; tigre, leão e lobo correm e saltam numa pedra; Zeus galopa; a Draciel sai do mar. Cada lugar tem algo vivo: tornados, trombas, tsunami, corais, raios, colunas de fogo, selva. A cauda das outras feras balança 60% mais.
- Consequências: `src/render/voo-do-dragao.js`, `src/content/percurso-da-fera.js`, `src/render/cenario-da-fera.js`, e os 11 vídeos regravados (fora do git: em outro PC, `npm run art:videos-feras`).

## D-242: silêncio longo acelera as feras, e os finais apertados
- Data: 2026-12-27
- Status: Aceita
- Contexto: o meio da rodada passava até 65 s sem nada grande (O-135), duas fusões enormes saíam em 15 s (O-138) e um final de 1% contra 17% passou sem o último suspiro (O-136). A regra do silêncio foi debatida com o ChatGPT: igual para as duas, para não punir quem defende.
- Decisão: depois de 20 s sem cena grande, a barra das duas feras e a volta do golpe principal aceleram, e a CPU para de guardar o golpe. Entre duas fusões enormes, 40 s. Na decisiva, a fusão guardada também pode sair aos 85 s (O-131). O último suspiro vale também com uma abaixo de 6% e a outra abaixo de 25%.
- Consequências: `CALMARIA` e `SUSPIRO` em `virada.js`, `ENORME.entre` e `ENORME.tarde` em `reacoes.js`, com testes. Em 120 rodadas simuladas de cada tipo, o maior vazio (mediana) caiu de 77 para 46 s na primeira, de 53 para 45 s na segunda e de 37 para 32 s na decisiva.

## D-241: na luta só soam a contagem, a batida e a vida baixa
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "não para de usar barulho". Mais de 50 avisos tinham som, a contagem servia de alerta para tudo, e a batida leve soava como um sino, até 16 vezes por segundo.
- Decisão: na luta soam só a contagem regressiva, a batida das beys e o coração da vida baixa, além da música e do toque de entrada da fera. Raspão não faz som. O próprio vídeo do especial continua com o rugido.
- Consequências: `src/audio/batida.js`, novo timbre da batida em `sons-batalha/sons.json`, e um teste que falha se a tela da batalha ganhar outro som. Substitui os sons por evento das decisões anteriores.

## D-240: menos efeito na tela
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "tem muito efeito especial".
- Decisão: uma cena grande por vez, e o resto recua. Faíscas, brasas, anéis, desenho do poder no piso, parede de água e colunas de vento ficam com 35% a 75% do que eram, e com 30% durante uma cena grande. São no máximo duas rachaduras no piso, mais fracas, e três tornados em volta da Dragoon, em vez de cinco.
- Consequências: os números ficam em `SOBRIO` (`batalha-efeitos.js`) e `CICATRIZ`.

## D-239: tema da abertura na luta, toque de cada fera e música das feras
- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: o usuário quer o tema da abertura tocando na batalha, um toque sinistro e próprio para o vídeo de entrada de cada fera, e um fundo de intensidade para quando elas são invocadas e brigam. Os vídeos eram mudos até o rugido, aos 4,8 s.
- Decisão: o tema da abertura abre toda batalha. Cada fera tem uma peça de 7 s, com instrumento próprio, que cresce, cala e bate junto com o rugido. Na invocação, no duelo, no modo supremo e na fusão enorme, a música das feras toma o lugar do tema, e depois ele volta de onde parou. Tudo composto por nós, por código, sem melodia do anime.
- Consequências: `npm run audio:trilhas`, `scripts/lib/orquestra.js`, `src/audio/intensidade.js` e `pesquisa-bakuten/trilhas/`. **As faixas do usuário (D-030) e a abertura em vídeo (D-038) não estão neste PC**, e nunca estiveram no git: os 283 commits foram conferidos. Sem elas, a batalha toca a versão calma da música das feras.

## D-238: rodada decidida acaba logo, e o duelo respira
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: uma bey já derrotada levou 74 s para parar (O-128), e o golpe seguinte saía no mesmo segundo do fim do duelo (O-130).
- Decisão: na reta final, quem já gastou a última chance, tem menos de 15% de giro e está 25 pontos atrás perde 0,5 ponto de giro por segundo a mais. Depois do duelo, a fera, o golpe principal e o supremo por L1 + R1 esperam 2 s; com o comando segurado, saem assim que podem.
- Também: durante a queda do cenário, raios e colunas somem e a poeira aumenta (O-129), e a pedra que segura a cachoeira não cai (O-132).
- Consequências: `DECIDIDA` em `virada.js` e `DUELO.respira`, com testes. Em 180 rodadas simuladas, as que passavam de 25 s já decididas caíram de 8 para 2, e a mais longa, de 45 para 29 s.

## D-237: o furacão gigante pega na metade de dentro da arena
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário; ajusta a D-176)
- Contexto: com o direcional solto e o acelerador apertado, a Dragoon ia para a borda e o furacão não carregava (O-24). O gesto só valia a 22% do raio, e o acelerador a tirava dali.
- Decisão: o gesto vale até 50% do raio. Quem segura o acelerador com o direcional solto é puxado para o meio enquanto carrega.
- Consequências: `GIGANTE.centro`, com teste em `postura`. A Dragoon continuou vencendo entre 40% e 55% (100 lutas por rodada, antes e depois).

## D-236: um toque a mais já vence a disputa de força
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário; completa a D-154)
- Contexto: eram precisos 2 toques de vantagem, e 42% (CPU nível 2) e 35% (nível 4) das disputas empatavam (O-10).
- Decisão: quem toca mais vence, como no pedido original. Só o número igual empata.
- Consequências: os empates caem para 19% e 20%, em 30 rodadas de cada nível; `DISPUTA.folga` com teste em `postura`.

## D-235: o último suspiro da rodada decisiva
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário; ideia do agente observador, adaptação nossa)
- Contexto: a decisiva acabava por giro sem que ninguém percebesse o momento.
- Decisão: na decisiva, depois da reta final, com as duas beys abaixo de 15% de giro e a tela limpa, o lugar apaga, a música some e fica o coração. A próxima batida devolve a luz em câmera lenta. Uma vez por rodada, por até 6 s. Nenhum número da luta muda.
- Consequências: `SUSPIRO` em `src/sim/virada.js`, com teste. Em 48 decisivas simuladas, a condição de giro apareceu em 23.

## D-234: uma fusão enorme por rodada, e a decisiva guarda o clímax para o fim
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário; muda a D-216)
- Contexto: a mesma fusão enorme saiu 7 vezes numa partida, e a rodada decisiva gastava tudo cedo e ficava um minuto sem cena grande (O-124).
- Decisão: cabe uma fusão enorme por rodada e mais uma na reta final. Na decisiva, só a da reta final, que devolve a barra da fera e o golpe principal às duas beys. As misturas pequenas a cada batida (D-201) não mudam.
- Também nesta entrega: a marca na lente não volta no golpe da outra fera (O-123); "Rodada decisiva!" e "As feras acordaram!" falam sozinhas (O-125); a hélice some perto da lente (O-126); um quadro que falha no desenho não congela a partida (O-127); a faixa da fera usa o nome curto (O-32).
- Consequências: `fusoesQueCabem` em `reacoes.js` e `passarVirada` em `virada.js`, com testes; medidas em `docs/jogo/ESTRATEGIA.md`.

## D-233: o cenário sofre com o duelo
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário; ideia do agente observador, adaptação nossa, não é cena do anime)
- Contexto: as feras se batiam com força e o lugar em volta ficava igual.
- Decisão: quando uma fera ganha o duelo, uma peça solta do cenário treme, tomba e fica no chão: coluna de pedra (torres da China), cristais (prato de gelo), bloco de gelo (Baikal), pedra (parque) e caixa (beco). As outras arenas não têm peça solta e nada cai. Só imagem: nenhuma regra lê isso.
- Como escolhe: a peça mais alta que a lente enxerga, com espaço ao lado, nunca sobre um blader nem atrás dele quando dá para evitar. Uma tomada de 1,75 s mostra a queda por cima do prato, com as beys na frente. Com as tomadas desligadas ou movimento reduzido, a câmera não sai do lugar.
- Consequências: `src/render/cenario-que-cai.js` acha as peças dentro da malha única que vem do Blender (ilhas de triângulos), sem gerar arena de novo; `lenteDaQueda` em `batalha-3d.js`; teste em `cenario-que-cai`.

## D-232: o fim da rodada diz por que acabou
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: as beys chegavam quase juntas ao fim, os dois painéis marcavam 0 e a tela só dizia "Parada" ou "Fora" (O-11).
- Decisão: a faixa do vencedor explica: quem parou primeiro e quanto giro sobrava, ou qual golpe dos últimos 2,5 s jogou a bey para fora.
- Consequências: `src/game/por-que.js`, com teste em `por-que`.

## D-231: de quem é a bey e como soltar a técnica da fera
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: o anel vermelho do jogador 1 sumia no piso vermelho (O-18, O-41), e a luta não contava que existe a técnica do acelerador (O-23).
- Decisão: o anel tem a cor do jogador entre dois fios brancos e uma borda escura. Com a fera em campo, o painel mostra o nome e o gesto da técnica, com a tecla de quem joga, até ela sair pela primeira vez na rodada.
- Consequências: disco em `batalha-efeitos.js`; `comoSoltar` em `src/content/poderes.js`, com teste.

## D-230: no próprio golpe, a fera é a figura principal
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); ajusta a D-221 e a D-223
- Contexto: na tomada aberta, a Falborg e a Gaia Dragoon sumiam no próprio golpe (O-121).
- Decisão: só nesse plano, a fera fica quase sólida, nas cores dela e com contorno escuro, e 3,4 vezes maior que na luta (eram 2,8). No tudo ou nada, a lente reabre quando a troca começa. A fera chamada logo depois da última chance chega rugindo.
- Consequências: uniforme `corpo` em `src/render/fera-viva.js` e `NO_GOLPE = 2.4`.

## D-229: a câmera procura lugar para o duelo e espera a fusão
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); ajusta a D-188 e a D-204
- Contexto: nas torres-da-china um duelo inteiro foi filmado de dentro de uma pedra (O-118), e a fusão enorme tirava e devolvia a tomada aberta em segundos (O-119).
- Decisão: antes de as feras entrarem, a linha do duelo gira até o lado livre mais perto. A tomada aberta do golpe principal continua até a fusão enorme quando ela é certa; a que nasce logo depois sem aviso não reabre o plano.
- Consequências: `ladoComLugar` em `src/game/camera-batalha.js` e `fusaoAVista` em `src/sim/reacoes.js`, com testes.

## D-228: o golpe principal marca a lente
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: os golpes principais mudavam a arena, mas nada chegava até quem assiste.
- Decisão: a garra do Driger rasga a tela, o corte da Falborg a divide e a geada da Wolborg cobre as bordas. Uma vez por golpe, atrás do painel, por 1,7 s (a geada, 2,8 s). Com movimento reduzido, a marca só aparece e some, mais fraca. É adaptação nossa, não vem do anime.
- Consequências: `src/components/game/marca-na-lente.jsx`; estilos em `battle.css`.

## D-227: cada rodada começa de um ponto diferente
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: toda rodada seguia a mesma ordem (só as beys, feras perto dos 70 s, golpe principal, fusão, duelo), e na terceira cansava. Em conversa com o ChatGPT, a saída foi mudar os gatilhos, e não as cenas.
- Decisão: na 1ª rodada a barra da fera começa vazia; nas seguintes, em 40% ("As feras acordaram!"); na rodada que decide para os dois, em 75% ("Rodada decisiva!"). Vale igual para os dois lados. Treino e partida sem feras ficam como eram.
- Consequências: `DESPERTA`, `historiaDa` e `acordarFeras` em `src/sim/virada.js`, com teste em `virada`. Medições em `docs/jogo/ESTRATEGIA.md`.

## D-226: tornados-cobra no golpe da Dragoon
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); completa a D-207
- Contexto: no Galaxy Turbo Twister (GR ep. 27), o golpe da Dragoon são vários tornados finos e curvos, como cobras de anéis brancos. Aqui havia só o funil.
- Decisão: cinco tornados serpenteiam em volta do funil, só no plano aberto; perto da câmera da luta eles tapariam as beys.
- Consequências: `Helice` de `mistura-3d.js` com cinco braços, usada em `monstro-3d.js`.

## D-225: a fusão enorme é uma hélice dupla
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); ajusta a D-201
- Contexto: no choque de Tyson e Kai (GR ep. 30), vento azul e fogo laranja sobem trançados do chão ao teto. A fusão enorme era uma coluna pintada, sem corpo.
- Decisão: depois que as duas metades se chocam, dois braços grossos, um de cada elemento, sobem trançados do prato até o alto em 1 s e somem aos 3 s. O lugar escurece para eles brilharem, e o plano aberto dura 0,5 s a mais. Vale para todos os pares.
- Consequências: `Helice` e `cobras` em `src/render/mistura-3d.js`, com teste em `mistura-3d`.

## D-224: o golpe da Zeus apaga a arena
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); completa a D-207 e a D-220
- Contexto: no King of Darkness do anime (GR ep. 42), a arena apaga e asas negras abrem atrás de Brooklyn. Aqui, o buraco negro nascia num ginásio claro.
- Decisão: no plano aberto do golpe da Zeus, o lugar some no escuro e fica só o prato aceso; enquanto a arena é dela, metade disso. Brooklyn ganha asas negras de borda violeta. Com movimento reduzido, o escuro é a metade.
- Consequências: `noite` em `batalha-3d.js` e `aura-blader.js`. A cúpula da penumbra cresce com a câmera: de fora, ela aparecia como uma tigela preta sobre a arena.

## D-223: tudo ou nada no duelo das feras
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); ajusta a D-204
- Contexto: o observador pediu um momento exagerado no duelo empatado em 1 a 1. A sugestão dele era obrigar as duas a atacar; a escolha ficou, porque sem ela não há leitura do outro.
- Decisão:
  - Em 1 a 1, a última troca vira **Tudo ou nada**: o lugar some no escuro e só o prato fica aceso, a música cai e sobra o coração, a câmera chega perto e o painel fica vermelho.
  - O tempo para escolher sobe de 0,95 para 1,4 s, e a revelação espera pelo menos 1 s, para a tensão existir também entre CPUs.
  - Ela não empata por pouco: só com forças exatamente iguais.
  - A pancada devolve a luz, em câmera lenta, e racha o piso. Com movimento reduzido, o escuro é a metade e não há câmera lenta nem aproximação.
- Consequências: acontece em 12 de 29 duelos (CPU nível 4), e só 1 terminou empatado. `tudo` e evento `dueloTudo` em `src/sim/duelo.js`, `foco` em `batalha-3d.js`; teste em `duelo`.

## D-222: tela limpa nos momentos grandes e duelo menos morno
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); ajusta a D-204, a D-207, a D-216 e a D-217
- Contexto: relatório do observador (O-113 a O-117), nota 8. O duelo ficava atrás de colunas, da borda e do braço do blader; metade deles não tinha nenhum ataque; a fusão enorme vinha logo depois e cobria a vitória; e as duas feras acabavam feridas, então a marca não dizia nada.
- Decisão:
  - No duelo, colunas, redemoinhos, poderes e a chegada da fera saem da imagem. Um blader na frente da lente ou atrás das feras some.
  - Todo plano que sai do prato passa por cima da borda (`sobreABorda`): baixa, a câmera filmava só a parede do bb-shop.
  - Os galhos do golpe da Galeon encolhem quando apontam para a câmera ou quando ela chega perto.
  - Duas defesas ou duas esquivas iguais custam um pouco de giro às duas. Depois de uma troca sem ataque, a CPU tende a atacar.
  - Depois do duelo, 3 s sem fusão enorme.
  - Só a fera que levou o último golpe fica ferida. A imagem dela empalidece e falha em fatias, umas duas vezes por segundo (parada com movimento reduzido). Quando ela se levanta na última chance, ganha 1,1 s de câmera.
  - No plano aberto do golpe principal, o jogador 1 fica à esquerda, como no painel, quando esse lado tem espaço. Se a câmera teria de atravessar o prato, ela corta.
- Consequências: `medo`, `calma` e `mornas` em `src/sim/duelo.js`, `escolherNoDuelo` em `ai.js`, plano `levanta` em `planos.js`; testes em `duelo` e `camera-batalha`. Quem lê o outro vence 78%. A Zeus foi de 43% para 38% (400 partidas cada), diferença que cabe no acaso: conferir de novo na próxima medição.

## D-221: a fera do tamanho do golpe
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); ajusta a D-137 e a D-188
- Contexto: no plano aberto do golpe principal, a fera era menor que o tronco do blader e sumia dentro do efeito (O-54).
- Decisão: enquanto dura o plano aberto, a fera de quem soltou o golpe cresce até quase o triplo e volta ao tamanho normal quando a câmera volta. Na luta, o tamanho é o de sempre. Não vale com movimento reduzido.
- Consequências: `NO_GOLPE` em `src/render/batalha-3d.js`.

## D-220: o blader queima com o golpe principal
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: no anime, o blader arde no elemento da fera ao soltar o golpe: raios verdes sobem em volta de Ray (GR ep. 23) e asas de fogo abrem atrás de Kai (GR ep. 16). Aqui, ele só fazia o gesto.
- Decisão: uma coluna do elemento em volta de quem soltou o golpe principal, cheia por 3,5 s e baixa enquanto a arena é dele. Também na última chance e em quem vence a partida. A metade na frente do corpo é quase transparente, para o rosto aparecer. Quem usa fera de fogo ganha as asas. Só visual; não aparece com movimento reduzido.
- Consequências: `src/render/aura-blader.js`, com teste em `aura-blader`.

## D-219: a luta deixa cicatriz, e a partida tem um último golpe
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: o observador pedia surpresa e um fim que marcasse. Das cinco ideias discutidas com o ChatGPT, duas eram novas e baratas; a "colisão de espíritos" já é o nosso duelo (D-204).
- Decisão:
  - **Cicatrizes:** cada golpe principal e cada fusão enorme racham o piso, na cor de quem fez. A racha esfria em uns 7 s e volta a brilhar na última fase da luta. No máximo quatro; somem na rodada seguinte.
  - **Último golpe:** só quando a rodada fecha a partida. A imagem congela 0,4 s em negativo, estoura na cor de quem venceu, e a fera do vencedor surge com quase o dobro do tamanho sobre a bey, rugindo, com o blader comemorando. Vale também para quem não estava com a fera em campo.
  - Os dois são só visuais. O último golpe não acontece com movimento reduzido.
- Consequências: `src/render/cicatriz-3d.js`, `passarFinal` em `batalha-3d.js` e `fechaAPartida` em `src/sim/virada.js`, com testes em `cicatriz`.

## D-218: a câmera respira com as duas feras em campo
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: com as duas feras juntas, a câmera baixa da perseguição mostrava só patas (O-106).
- Decisão: a cada 9 s com as duas em campo, sem golpe, carga, plano ou cena em curso, a câmera recua por 2,8 s até caberem as duas inteiras. Ela recua na mesma direção e nunca gira, para o direcional continuar valendo o mesmo. Uma ação a encerra em 0,6 s. Não acontece com movimento reduzido.
- Consequências: `passarRespiro` em `src/game/planos.js`, com teste em `planos`.

## D-217: o duelo das feras em quase toda rodada
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); ajusta a D-204, a D-213 e a D-215
- Contexto: relatório do observador (O-108 a O-112). O duelo, a melhor cena nova, faltava em 11 de 29 rodadas com as duas feras juntas: a arena aberta por um golpe principal o bloqueava.
- Decisão:
  - A arena de um golpe principal e a mistura comum não impedem mais o duelo. Só a fusão enorme e o modo supremo. Durante o duelo, a arena congela.
  - O choque que abre o duelo não chama a fusão; ela fica para o próximo. Uma cena por vez.
  - A CPU que lê aposta no que o outro mais faz em 70% das vezes, em vez de sortear pelo hábito. Repetir e trocar na hora certa a engana.
  - Ataque que pega a esquiva segue a outra e a toca; esquiva com esquiva empatada não tem pancada; o ataque morre no escudo com faísca, som e tremor próprios.
  - Manias de 1,2 s no meio da luta; as longas, na chegada da fera e fora da batalha. Cortada no começo, a mesma recomeça.
  - Neve redonda, que some perto da lente.
- Consequências: faltou duelo em 2 de 29 rodadas. Quem lê o outro vence 77% (71% antes da mudança na CPU). Testes em `duelo`, `coreografia` e `gesto-da-fera`.

## D-216: fera ferida, e fera para quem está perdendo
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); ajusta a D-201 e a D-206
- Contexto: relatório do observador (O-103 a O-107). Nove golpes principais seguidos viraram a mesma fusão, no mesmo instante. A última chance, de 8 s, ficou aberta por 52 s. E em 12% das rodadas alguém não chamava a fera, quase sempre quem perdia.
- Decisão:
  - **Fusão enorme:** a primeira da rodada nasce sozinha. As outras, só se as beys se baterem com o ambiente aberto: quem joga chama a fusão ou foge dela.
  - **Última chance:** no máximo 15 s aberta, com ou sem tela limpa.
  - **Barra da fera:** aos 90 s de rodada, quem ainda não chamou nenhuma fera e está atrás no giro enche até duas vezes mais rápido, só até a primeira. Com três vezes, quem lê o outro vencia 73% em vez de 79%; com duas, 77%. A CPU não guarda a barra cheia por mais de 8 s.
  - **Zeus:** o poder dela não esvazia mais a barra do outro na arena toda. Esse dreno impedia a fera adversária de aparecer; com a ajuda acima, a Zeus ia a 66%. Sem o dreno, fica em 49%.
  - **Fera ferida:** quem leva um golpe principal com a fera em campo fica com ela marcada até o fim da rodada (asa caída, pata recolhida, cabeça baixa). Na virada, ela se levanta de uma vez e ruge. É só visual.
  - **Rugido e Zeus:** aves, dragões e tartaruga recolhem e lançam o peito no rugido; o Zeus troca o peso entre as patas e a cauda chicoteia.
- Consequências: rodadas de alguém sem fera caíram de 12% para 6% na amostra; a barra cheia parada, de até 25 s para 9 s. Testes em `virada`, `ambiente` e `gesto-da-fera`. Os 11 vídeos do especial foram gravados com o rugido antigo.

## D-215: o duelo das feras é uma cena de duas, não dois golpes
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); completa a D-204
- Contexto: o usuário pediu "melhorar as feras bits brigando entre si". No duelo, cada fera tocava o seu golpe e a outra só recuava. Em conversa com o ChatGPT, o diagnóstico foi o mesmo: falta uma responder à outra.
- Decisão: cada par de escolhas tem a sua cena. Ataque com ataque trava e empurra até a mais forte romper. A defesa segura a pancada e só depois responde. A esquiva dá a volta por trás, e o golpe passa reto. Defesa com defesa é só peso. O golpe ameaça devagar, bate rápido e para um instante no contato; som, tremor e um avanço curto da câmera saem nesse instante, não quando a escolha aparece.
- Consequências: `src/render/coreografia.js` (puro, com teste), `quandoPega` em `src/sim/duelo.js` e o evento `dueloPancada`. Cada troca mostra por 0,95 s (era 0,85); o duelo mais longo continua abaixo de 6,5 s.

## D-214: o dono da arena aparece no painel
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); completa a D-198
- Contexto: o relógio do ambiente ficava só na borda da arena, e ninguém o entendia (O-45, O-102). Testado com o rosto do dono na ponta do anel, o motivo apareceu: na câmera de luta a borda quase sempre está fora da tela.
- Decisão: uma tarja sob os dados do dono diz "Arena de Tala", o nome do ambiente e se esvazia com o tempo. A borda continua acesa, agora sobre um trilho escuro, para as tomadas abertas. O rosto na borda foi descartado. Pedra do ambiente encolhe perto da lente: o raio dela fica perto de 9% da altura da tela, no máximo.
- Consequências: `hud-ambiente` em `battle-hud.jsx`, `cabeNaLente` em `src/render/monstro-3d.js`. O ícone do tipo (D-189) entrou também na ficha e no carrossel da seleção.

## D-213: cada fera tem as suas manias
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); completa a D-203
- Contexto: o usuário pediu feras que mexam braços, pernas, pescoço e asas. Fora do golpe, elas só respiravam, e as lâminas do Driger e as asas do Wolborg nem tinham osso (O-62).
- Decisão: cada fera tem duas ou três manias próprias (o tigre escava e espreita, o lobo fareja e uiva, a tartaruga bate no peito, a ave alisa a pena). A mania começa quando a fera tem meio segundo de paz e cede, sem tranco, a qualquer ordem da luta. Andando, as pernas ficam de fora.
- Consequências: `MANIAS` e `passarMania` em `src/render/gesto-da-fera.js`, asas do Driger e do Wolborg em `ossos-da-fera.js`, que abrem no rugido. Na primeira versão, presa ao relógio e à fera parada, nenhuma apareceu em 12 s de luta; agora foram 6 em 40 s, na única partida medida. É só visual: não muda a simulação.

## D-212: a investida mira na curva, e o silêncio chama a luta
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); completa a D-199 e a D-142
- Contexto: metade dos primeiros 80 s não tinha lance forte (O-89, O-94, O-100). Medindo, não faltava ataque: de cada quatro investidas a 200 mm, três passavam ao lado, porque a mira previa linha reta e toda bey corre em curva na tigela. E as CPUs descansavam ao mesmo tempo.
- Decisão: a mira da investida (de todos, também no controle) procura o ponto da curva que dá para alcançar; o ímã suave usa a mesma conta, com a força de antes. Na CPU: de longe, encosta antes de soltar; com 1,5 s sem lance forte, quem tem mais fôlego vai buscar, já carregando se tiver precisão.
- Consequências: `ondeVai` e `pontoDeEncontro` em `src/sim/ima.js`, `SILENCIO` em `src/sim/ai.js`. Investidas de 120 a 300 mm que pegam: de 29% para 38%. Vazios acima de 5 s: de 40,6 para 27,9 s por partida. Vitórias entre 42% e 60%. A desviada continua valendo: quem muda de rumo sai da conta.

## D-211: o muro do ringue encolhe
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário); completa a D-209
- Contexto: metade dos ringues acabava sem ninguém acertar, e a maioria dos outros se decidia no instante em que o muro fechava (O-93).
- Decisão: a pancada que fecha o muro não decide: há 0,5 s para as duas se armarem, e quem estava sem fôlego recupera um mínimo (menos quem só repete golpe). Até 1,8 s, acertar vale o prêmio dobrado. Depois o muro encolhe, esquenta de dourado para vermelho e joga uma contra a outra: a primeira pancada o estoura, e a forçada vale bem menos.
- Consequências: medido em 27 rodadas, 72 de 83 ringues com dono (87%, eram 50%). Vitórias por bey entre 40% e 61% (308 partidas cada). No caminho o playtest achou uma bey empurrada para dentro da outra e o repetidor ganhando fôlego de graça; os dois viraram regra e teste.

## D-210: sentir a última chance e a rodada decisiva sem texto
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: o observador sugeriu exagerar a última chance e a rodada que decide.
- Decisão: na última chance, a música cai e sobra um coração, que acelera e bate também no controle de quem está por um fio. Na rodada que qualquer um pode fechar, o lugar fica na penumbra com a borda em brasa desde o começo.
- Complemento (mesma noite, O-101 e O-102): a última chance espera a tela limpa, o relógio dela para durante um golpe principal e um feixe dourado preso à bey encolhe com o tempo que resta. A rodada decisiva já abre com as luzes apagadas, desde o lançamento.
- Consequências: `decisiva` em `src/sim/virada.js`, `abafarMusica` em `src/audio/music.js` e o som próprio `coracao`. Não ouvi o som em jogo: falta a nota do usuário.

## D-209: zona de choque antes das feras
- Data: 2026-12-27
- Status: Aceita (tomada na noite da D-202, sem consulta ao usuário)
- Contexto: o observador mediu (O-82) que os primeiros 80 s são iguais: cerca de 70 investidas por partida, metade "Manjado!", e nada muda na arena até a primeira fera. A conversa com o ChatGPT chegou ao mesmo ponto.
- Decisão: enquanto nenhuma fera está em campo, um círculo avisa por 2,6 s, fica aceso por 9 s e volta 6 s depois em outro lugar, nunca no centro. A primeira jogada certa ali dentro toma a zona: pancada de quem chegou mais rápido, crítico ou leitura. Quem toma ganha fôlego e 18% da barra da fera, e joga a outra longe; a leitura vale 40% disso, porque já tem o prêmio dela. Só estar no círculo não rende nada. A fase da luta (D-206) espera a tela limpa, e nenhum golpe principal sai por 1,7 s depois dela (O-83). Na cena aberta, a câmera escolhe o lado sem pedra e fica mais alta (O-81, O-85).
- Consequências: `src/sim/zona.js`, `src/render/zona-3d.js`, `tests/zona.test.js` e a CPU em `src/sim/ai.js`. Entre CPUs de nível 4, cerca de um terço das zonas é tomado, e quem toma mais não vence sempre (10 de 19 rodadas). O equilíbrio das 11 beys fica entre 41% e 59%.
- Complemento (O-82): a CPU punia e interrompia sempre com a rápida, e 52% das investidas saíam manjadas. Agora ela escolhe a jogada menos repetida que cabe na abertura (rápida, pisão ou cheia) e quase não pune com golpe gasto: 38%.
- Complemento (O-88 a O-91), depois de o observador ver que as CPUs quase não disputavam o círculo:
  - **Ringue:** com as duas dentro, um muro de luz as prende por até 3 s, a arena escurece e a jogada que decide vale 1,6 vez. Fecha em 98 de 124 zonas entre CPUs de nível 4, e metade das zonas é tomada.
  - **Zona perdida volta maior** e com prêmio maior, até duas vezes seguidas.
  - **Uma estrela de choque** no meio do círculo mostra o que fazer sem texto.
  - **A CPU de nível 3 para cima não solta golpe gasto:** 16% das investidas saem manjadas, contra 52% antes. Isso depende da leitura: a CPU que não lê o outro não tem essa disciplina, e ler vence 78% das partidas com a mesma bey.
  - **Golpe manjado não toma a zona:** sem isso, repetir a mesma investida vencia sempre no playtest, contra a D-142.
  - A barra da zona caiu para 12%, e a primeira fera sai perto dos 67 s. As 11 beys ficam entre 41% e 57%.

## D-208: bater em quem não reage funciona, e entre dois vídeos há luta

- Data: 2026-12-27
- Status: Aceita (escolhida pela IA na noite da D-202)
- Contexto: no playtest, quem só atacava acertava 90 pancadas e não vencia um oponente parado: o golpe ficava manjado sem ninguém para ler, e o giro oposto devolvia o dano. E o olheiro viu dois vídeos com 0,6 s de luta no meio, 14,1 s sem controle.
- Decisão: bey sem comando há 4 s não lê golpe repetido, sente 2,5 vezes a pancada, devolve metade e não recebe giro da outra. Depois de um golpe principal com a fera, o do outro lado espera pelo menos 8 s de luta. Velocidade depois do choque limitada a 2,4 vezes a máxima.
- **Espera resposta do usuário:** depois do primeiro especial, um terço do tempo é vídeo. A proposta é passar o vídeo inteiro só na primeira vez de cada fera na rodada e, depois, só os 2 s do golpe. Não foi feito, porque a D-147 pede o vídeo inteiro, sempre.
- Consequências: `ESTRATEGIA.semLeitor`, `semLeitor()` em `estrategia.js`, `ENTRE_VIDEOS` em `golpes.js`; regressões em `tests/estrategia.test.js` e `tests/duelo.test.js`.

## D-207: cada golpe principal tem a forma que tem no anime

- Data: 2026-12-27
- Status: Aceita (escolhida pela IA na noite da D-202; crítica veio de conversa com o ChatGPT, formas da pesquisa da D-180)
- Contexto: os 11 golpes principais eram o mesmo funil da D-188 com outra cor e outro tamanho.
- Decisão: o funil fica com a Dragoon, a Griffolyon (lilás, com anéis e farpas) e a Black Dranzer (coluna preta reta, com as feras roubadas subindo em fitas). As outras: Dranzer, nove penas cravadas e asas de fogo; Driger, feixe que fura o céu e domo; Draciel, parede de água em pé; Gaia Dragoon, lajes e vulcão; Wolborg, dois arcos de cristais e flocos; Falborg, riscos diagonais; Galeon, galhos pretos de borda magenta; Zeus, buraco negro que engole pedras. Só muda o desenho: as regras de cada golpe continuam iguais.
- Consequências: `src/render/assinatura-3d.js`, usado por `monstro-3d.js`; `tests/assinatura.test.js` garante que nenhuma forma se repete. Substitui o desenho único da D-188, mas mantém o tamanho dela.

## D-206: a luta esquenta pelo giro, e quem está perdendo tem uma última chance

- Data: 2026-12-27
- Status: Aceita (escolhida pela IA na noite da D-202, com ideias discutidas no ChatGPT)
- Contexto: os quatro minutos da rodada pareciam iguais do começo ao fim. A reta final só vinha aos sete minutos, e quase nenhuma rodada chegava lá.
- Decisão: três fases, abertas pelo giro da bey mais cansada (66% e 36%), que nunca voltam atrás. O sol esquenta, o céu escurece, brasas sobem da borda, o fôlego volta mais rápido e as pancadas pesam até 25% mais; a última fase troca a música para a decisiva. Quem cai abaixo de 28% de giro, dez pontos atrás do outro, tem 8 s para acertar uma leitura, uma punição ou um crítico: recupera 10% de giro, todo o fôlego e um terço da barra. Uma vez por rodada. Nos vídeos do especial, a fera agora salta na lente depois do rugido.
- Consequências: `src/sim/virada.js` e `tests/virada.test.js`. O relógio continua levando à reta final nas rodadas longas (D-162).

## D-205: modo supremo, a fera de corpo inteiro

- Data: 2026-12-27
- Status: Aceita (pedido do usuário; regras escolhidas pela IA na noite da D-202)
- Contexto: "dar utilidade de uso para as feras bits aparecer sem a opção de espírito, como se fosse um ultimate mode".
- Decisão: quem domina completa o laço com a fera, vencendo o duelo ou com sete jogadas boas (leitura, punição, crítico, contra-ataque) enquanto ela está em campo. Com o laço, L1 + R1 traz a fera sólida e enorme para dentro da arena, por 10 a 13 s, uma vez por rodada. Ela caça sozinha, com marca no chão antes de cada golpe; o jogador segue na bey e dá as ordens (atacar: o golpe sai com o dobro da força; defender: ela vem para perto). Cada tipo tem a sua versão. O outro responde saindo da marca, pulando, ou batendo na dona e nas patas, o que tira 1,6 s dela.
- Consequências: `src/sim/suprema.js`, `src/render/feras-solidas.js`, testes em `tests/duelo.test.js`. Não gasta o golpe principal, que continua no mesmo botão sem o laço. O laço espera o jogador, mesmo se a fera voltar para o bit; durante o supremo, ninguém solta golpe principal (O-64, O-67).

## D-204: duelo das feras

- Data: 2026-12-27
- Status: Aceita (pedido do usuário; regras escolhidas pela IA na noite da D-202)
- Contexto: "melhorar as feras bits brigando entre si". Em espírito, as duas se sobrepunham e a cabeça saía do quadro (O-53, O-55).
- Decisão: com as duas feras em campo, um choque forte pode abrir um duelo de até três trocas, com no mínimo 38 s entre um e outro. As feras ficam sólidas, de lado para a câmera, a do jogador 1 sempre à esquerda. Em cada troca, cada um escolhe em segredo: a defesa segura o ataque, a esquiva contorna a defesa e o ataque pega a esquiva. No empate decide a força (giro, fôlego e o jeito do tipo). Quem perde é jogado longe, com 3,5% menos giro e 18 s menos de fera; quem vence completa o laço (D-205).
- Consequências: `src/sim/duelo.js`, `duelo-painel.jsx`, e a CPU lê o que o outro costuma escolher, conforme o nível.

## D-203: feras com esqueleto e gestos próprios

- Data: 2026-12-27
- Status: Aceita (pedido do usuário)
- Contexto: "melhore as ações e movimentações da fera bit, mexer braços, pernas, pescoços, quem tem asa bater asa e voar, tigres e leão pular e rugir".
- Decisão: cada fera ganha ossos nas juntas da escultura, com os pesos calculados ao carregar o modelo, sem gerar nada de novo no Blender. A pele dobra; garra, chifre e pena são peças inteiras presas pela raiz. Os gestos são funções puras: andar, galopar, rugir, soco, patada, bote, chute, cauda, rasante, guarda e apanhar, por tipo de corpo (quatro patas, de pé, ave).
- Consequências: `src/render/ossos-da-fera.js`, `gesto-da-fera.js`, prévia em `/design-system/feras-movimento`, testes em `tests/gesto-da-fera.test.js`. Substitui a deformação sem ossos da D-136 e da D-153. Fera nova precisa de uma entrada em `ESQUELETOS`.

## D-202: noite de melhoria contínua das batalhas

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "você deve ficar nesse loop infinitamente, sem parar para nada. Então você tem minha aprovação para seguir sem perguntar"
- Decisão: na noite de 26 para 27/12, o ciclo é assistir às lutas, achar pontos, discutir com o ChatGPT, desenvolver, medir, corrigir e subir, sem parar. Prioridades: feras com movimento de verdade (braços, pernas, pescoço, asas; tigre que pula e ruge), feras brigando entre si, modo supremo em que a fera aparece sem o efeito de espírito, vídeos e ataques do anime. Fechar sempre as abas do navegador que não estiverem em uso, para o Chrome não cair por falta de memória
- Consequências: o que for visto entra em `docs/jogo/OBSERVACOES.md`; cada melhoria sobe com teste e documento

## D-201: fera por 90 s, misturas a cada batida e fusões enormes

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "o tempo de duração das feras bits está muito curto, deve durar 3 vezes mais, ter mais conflitos e fusões entre elementos, cada batida ter uma reação menor e os ataques especiais fusões enormes que afetam ambas as beys"
- Decisão: a fera fica 90 s em campo, com bônus menor por segundo; o golpe principal volta a carregar a cada 30 s; toda batida mistura os dois elementos (fraca sem fera, inteira com as duas); o golpe principal contra outra fera em campo gera a mesma fusão em tamanho enorme, que quase não poupa ninguém. Com a fera fora, a barra só enche até a metade: sem isso, uma fera emendava na outra e quem gastava em golpes perdia sempre
- Consequências: substitui os 30 s da D-183. `MENOR` e `ENORME` em `src/sim/reacoes.js`, `mistura-3d.js`, `FERA` em `constants.js`

## D-199: ímã suave na mira

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "crie uma maneira de ímã muito suave para quando jogar na manete não ficar muito difícil as beys se acertarem"
- Decisão: quem aponta mais ou menos para a outra recebe uma correção de até 14 graus, que some na beira do cone, com a distância e quando a outra esquiva, pula ou cai. Só vira a direção escolhida: nunca empurra, e vale igual para os dois
- Consequências: `src/sim/ima.js`, na direção e na investida

## D-198: o golpe principal muda a arena e a luta

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "o ataque especial bufa quem usa e cria algo que atrapalhe o outro"
- Decisão: com a fera em campo, o golpe principal abre por 9 s um ambiente próprio de cada fera: fortalece o dono e atrapalha o outro pela física do elemento, e sempre há uma resposta. Exemplo: no Mar revolto a Draciel fica firme no centro, a outra fica lenta e é puxada, e quem bate nela é lançado longe
- Consequências: tabela `AMBIENTE` em `src/sim/ambiente.js`; a borda da arena acende na cor do dono e apaga como relógio; o aviso diz o que fazer

## D-197: furacão que caça

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "deve ter um furacão grande que usa contra outras beys como ataque"
- Decisão: no golpe principal da Dragoon com a fera, o furacão se solta dela e vai atrás da outra. É pesado: acelera devagar, e quem troca de lado escapa
- Consequências: `caca` em `src/sim/golpes.js`

## D-196: a chegada da fera na batalha

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "ao ativar a fera bit do dragão, rasgar o céu e descer, a Draciel ter uma entrada na bey, isso na batalha fora o vídeo"
- Decisão: três jeitos: rasgo no céu e descida (Dragoon, Dranzer, Black Dranzer, Falborg, Griffolyon, Zeus), coluna que sobe do chão (Draciel, Wolborg, Gaia Dragoon) e raios (Driger, Galeon). Sem pausa
- Consequências: `src/render/entrada-3d.js`

## D-195: firmeza: força, peso e intensidade

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "ela devia ficar mais firme e forte no centro e difícil desestabilizar. Sempre busque construir lógicas assim baseado em força, peso, intensidade"
- Decisão: uma medida só, a firmeza, vem de peso, giro, estar no centro, guarda e do próprio redemoinho. Ela decide quanto uma bey tomba, sobe ou é arrastada
- Consequências: `src/sim/firmeza.js`; vale para desequilíbrio, golpes, furacões e parede

## D-194: golpe gigante é da fera

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "deve manter com as feras bits ativas. Toda bey deve ter uma"
- Decisão: o golpe principal só vira monstro com a fera em campo, e cada elemento tem o seu; sem ela, sai fraco (0,7)
- Consequências: `src/render/monstro-3d.js`

## D-193: reduzir não é tirar

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "era pra reduzir mas não tirar"
- Decisão: cada bey solta de 2 a 5,5 poderes por minuto
- Consequências: teste em `tests/arsenal.test.js`

## D-192: ataque nunca para; pancada forte tira do rumo

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "a tendência dos beys de ataque não é ficar parada, sempre estar correndo. Se o ataque na bey de defesa for forte deve tirar ela do rumo do centro"
- Decisão: abaixo de uma velocidade a ponta empurra a de ataque, e correr custa pouco giro a ela. Pancada forte solta a bey em volta da arena, no sentido do giro, por 1 a 4 s, antes de ela voltar ao centro
- Consequências: `PADRAO.inquieta` e `PADRAO.solta`; `gastoCorrendo` por tipo

## D-191: Engine Gear também é reversão

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "a da frente usa a reversão e bate na bey de trás, e após as engrenagens volta a girar para o sentido correto"
- Decisão: ao ativar, a bey inverte o sentido por 1,4 s; se for perseguida, acerta de frente quem vem atrás
- Consequências: é licença do jogo: nas fontes, só a Dranzer GT tem engrenagem reversa. A Zeus da Takara não tem Engine Gear e perdeu o dela nos dados

## D-190: tipo e sentido do giro claros na tela

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "toda bey deve ter a identificação do tipo. Lembre de usar os ícones e não apenas o nome"
- Decisão: ícone, tipo e lado do giro no painel, e setas em volta da bey. Defesa e resistência se plantam no centro, mas podem sair para caçar
- Consequências: `tipo-bey.jsx`. Tipos e sentidos das 45 beys conferidos na web; só a Dragoon MS UV mudou. Fontes em `docs/jogo/BEYBLADES.md`

## D-189: cada bey corre para o lado do giro, e padrão vale

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "uma bey que gira para direita sempre corre para um lado, e a da esquerda por outro. Correr em círculos, manter padrões de movimento ter mais valor"
- Decisão: o giro desvia a trajetória; correr contra ele rende menos e tem teto menor. Voltas, pétalas e posse do centro enchem o Domínio, que fortalece e devolve fôlego, conforme o tipo
- Consequências: `src/sim/padrao.js`

## D-188: golpes principais são monstros

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "furacões que destroem casas, que quase pegam os jogadores… gastar muito dele. Toda bey precisa"
- Decisão: funil enorme, pedras, nuvem e raios, com os dois bladers arrastados; custa giro e fôlego
- Consequências: câmera aberta por 3 s e depois o funil se abre

## D-187: olheiro em tempo integral

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "só tire esse Claude olheiro quando eu disser"
- Decisão: um agente assiste às lutas o tempo todo e escreve em `docs/jogo/OBSERVACOES.md`
- Consequências: ao terminar um ciclo, começa outro

## D-186: poder tem custo

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "não apenas spammar"
- Decisão: cada poder do arsenal gasta 12% da barra, ou 4 s da fera; na brecha do outro ele machuca mais. A CPU guarda a barra para a fera
- Consequências: `REGRA` em `src/sim/arsenal.js`; atalho e motivo na tela

## D-185: arenas 35% maiores

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "as arenas/beystadium podiam ser maiores, crescer uns 30-40% de tamanho".
- Decisão: o prato e as peças dele crescem 35% em todas as arenas (de 1,70 m para 2,30 m, 50 beys de diâmetro). Beys, personagens e cenário em volta mantêm o tamanho; os personagens recuam de 1,6 m para 1,9 m do centro (2,08 m na piscina).
- Consequências:
  - `ESCALA_ARENA` em `src/sim/constants.js` e `escala` em `scripts/blender/arenas/prototipo.json`; o teste exige que sejam iguais;
  - a simulação continua nas medidas do app (`ARENA_RADIUS` 850), então golpes, poderes e velocidades crescem junto; quem encolhe nela é o raio da bey. O desenho usa `MM` de `src/content/arenas-3d.js`;
  - as rodadas ficaram de 10 a 15% mais longas, e o peso da Draciel no arsenal foi de 1,9 para 2.

## D-184: giro até 16 mil e batalha mais longa

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "aumenta o limite de giro para 16k"; "a batalha pode ser mais demorada".
- Decisão: o painel vai a 16 mil. A mesma pancada tira o mesmo número de giro de antes, então a bey aguenta 1,6 vez mais. A rodada passa de 5 para 8 min no padrão.
- Consequências: `GIRO_MAXIMO`, `PHYSICS.perda` e `ROUND_SECONDS`. Entre CPUs nível 4, a rodada dura de 3 a 5 min. Substitui os 300 s da D-142.

## D-183: a maior parte da luta é sem a fera

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "a fera bit está crescendo muito rápido, a maior parte deve ser sem a fera bit".
- Decisão: a barra enche mais devagar e a fera fica 30 s em campo (eram 40, D-147). No teste ao vivo a barra não é mais acelerada.
- Consequências: a fera de alguma das duas fica em campo de 10% a 25% da rodada, medido entre CPUs.

## D-182: ataque especial não depende da fera

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "não deve depender de fera bit para fazer ataque especial, porém a fera bit deve deixar os ataques maiores, mais fortes e mais imersivos".
- Decisão: os dez poderes e o golpe principal saem sem a fera. Sem ela, os poderes têm 60% da força e 70% do tamanho, e o principal gasta a barra cheia e tem 70% da força. Com ela, tudo inteiro, com vídeo e o elemento em volta da arena.
- Consequências: `REGRA.semFera` e `GOLPES.semFera`; [`ARSENAL.md`](../jogo/ARSENAL.md).

## D-181: câmera perto das beys mesmo com a fera em campo

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "quando ativa as feras as beys ficam tão pequenas que nem dá para ver"; "diminuir o zoom só podia ser para o ataque especial principal, o mais difícil e que dá mais dano. O foco próximo ficou muito melhor".
- Decisão: a fera em campo não afasta a câmera e pode passar do quadro. Só o golpe principal abre a imagem, e depois ela volta. A luz sobre a bey fica fraca no close, e a grade entre a lente e a luta some.
- Consequências: `passarPalco` em `src/game/camera-batalha.js`. Substitui o afastamento com a fera da D-147.

## D-180: os ataques especiais seguem o que se vê no anime

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: o usuário pediu para ver no YouTube as lutas do anime (por exemplo, o tamanho do tornado da Dragoon), mapear forma e cores de cada ataque, documentar tudo e depois criar esses ataques no jogo.
- Decisão: tamanho, forma, cor e sequência de cada especial partem de [`ATAQUES_NO_ANIME.md`](../referencias/ATAQUES_NO_ANIME.md), feito vendo os episódios. O que for adaptação nossa fica marcado.
- Consequências: a pesquisa vem primeiro e os efeitos depois, um por vez. As imagens do anime ficam no YouTube.

## D-179: elementos da natureza muito mais fortes

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "muito mais fogo, muito mais vento, muito mais raio; está muito simples e sutil".
- Decisão: cada fera em campo enche a arena com o seu elemento (partículas e uma parede na borda), cada choque estoura no elemento, e o golpe principal ergue a parede em volta da arena.
- Consequências: `src/render/arsenal-3d.js`. O tamanho cresce para fora das beys, para não cobri-las.

## D-178: Zeus é o chefe final

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "ele era o boss final que só o Tyson venceu, devia criar tempestade, trovões gigantes".
- Decisão: poderes maiores, raios gigantes que caem sozinhos com a fera em campo e mais força que as outras.
- Consequências: vence cerca de 8 em 10 entre CPUs, mas pode ser vencido.

## D-177: dez poderes novos para cada fera

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "10 novos para todas as beys e uma quantidade equivalente para a Dragoon e Dranzer". As ideias foram pedidas ao ChatGPT, como o usuário mandou.
- Decisão: 110 poderes na mesma grade: L2, uma direção e um botão.
- Consequências: [`ARSENAL.md`](../jogo/ARSENAL.md).

## D-176: furacão gigante mais rápido e segurado

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "aparecer mais rápido, e no tempo que a pessoa segurar mantém o furacão, porém gasta energia da bey".
- Decisão: nasce em cerca de 1 s, dura enquanto R2 estiver apertado e gasta giro e fôlego.
- Consequências: `GIGANTE` em `src/sim/tecnicas-fera.js`. Substitui os 3 a 5 s da D-168.

## D-175: furacão gigante defende e custa

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "deve aumentar a defesa da Dragoon, porém o próprio ataque tira mais a sua vida"; "coloque a CPU usar mais as habilidades".
- Decisão: dentro dele a Dragoon sente bem menos dano e perde giro por usá-lo. A CPU usa técnica, golpe e poder com mais frequência, sem repetir os últimos.
- Consequências: `src/sim/ai.js` e [`IA.md`](../jogo/IA.md).

## D-174: furacão invertido da Dragoon

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: o usuário descreveu o golpe: bater na mureta pulando, voar, virar de cabeça para baixo e soltar um furacão que puxa o oponente.
- Decisão: com a fera, pular na mureta leva a Dragoon ao céu; o furacão puxa, ergue e larga o oponente tonto no centro, e ela cai de ponta. Tira um pouco mais que os especiais comuns.
- Consequências: `INVERTIDO` em `src/sim/tecnicas-fera.js`; teste em `tests/postura.test.js`.

## D-173: a bey gira rápido na tela até quase parar

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "quando o giro está em 2000 a bey já está girando muito lento".
- Decisão: a rotação só fica lenta perto de 100 de giro.
- Consequências: `src/render/giro-visual.js`.

## D-172: correr em volta da arena recupera um pouco de giro

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "se a bey estiver perdendo giro e ela, sem acelerar, começar a correr em círculo em volta da arena, faz ela recuperar um pouco de vida de giro, se nenhuma bey bater nela".
- Decisão: abaixo de 70% de giro, depois de 1,5 s guiando em volta sem R2, a bey recupera até 0,9% por segundo e no máximo 12% por rodada. Um choque recomeça a contagem.
- Consequências: `RECUPERA` em `src/sim/constants.js`. A CPU foge para recuperar e caça quem está recuperando.

## D-171: bater em quem cambaleia dói mais, e a fera luta com o corpo

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "se uma bey está sem equilíbrio e a outra bate nela, ela leva mais dano e o desequilíbrio aumenta, porém volta o equilíbrio mais rápido"; "as feras bits poderiam chutar, dar soco, a Dragoon voar".
- Decisão:
  - pancada em bey desequilibrada tira até 60% a mais de giro e aumenta o desequilíbrio; ela se apruma mais rápido depois, mas no total perde mais giro do que perderia;
  - a fera em campo golpeia com o corpo a cada choque: soco, chute, garra, cauda ou rasante, conforme a fera.
- Consequências: `src/sim/desequilibrio.js`; golpes da fera em `src/render/batalha-3d.js`.

## D-170: os feitos do anime viram ações no jogo

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "pesquisando todos os feitos que todas as beys que temos já fez no anime, para recriarmos todas essas ações".
- Decisão: um agente dedicado pesquisa, por fera, os feitos, os elementos e as interações vistas no anime, com fonte. Cada feito vira ação jogável, com risco e resposta.
- Consequências: [`FEITOS_NO_ANIME.md`](../referencias/FEITOS_NO_ANIME.md). O que for adaptação nossa fica marcado.

## D-169: quem é jogado para o canto dá a volta antes de voltar

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "se uma bey bateu e empurrou a outra para o canto, ela não deve no mesmo tempo conseguir voltar; deve girar em torno da arena para restaurar a estabilidade".
- Decisão: depois de um empurrão forte para fora, a bey corre em volta da arena, no sentido em que foi jogada, até se aprumar. Só depois o direcional para o meio, o pulo e a investida voltam. Defender, esquivar e soltar a fera continuam valendo.
- Consequências: `VOLTA` em `src/sim/desequilibrio.js`; regra em [`POSTURA.md`](../jogo/POSTURA.md).

## D-168: furacão gigante da Dragoon no centro

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "se a Dragoon ficar parada no centro e a pessoa ficar de 3 a 5 segundos segurando o botão de velocidade sem sair de lá, faz um furacão alto e gigante na arena".
- Decisão: com a fera em campo. Soltar entre 3 e 5 s já lança; quanto mais tempo, maior. Um choque interrompe a carga, e depois dele a Dragoon fica com pouco fôlego.
- Consequências: `GIGANTE` em `src/sim/tecnicas-fera.js`.

## D-167: pancada forte ou no ponto fraco desequilibra

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "se um upper ou smash fizer a bey perder o equilíbrio, ela siga meio maluca e gastando mais giro; a intensidade influencia".
- Decisão: pancada muito forte, pisão ou golpe no ponto fraco do tipo deixa a bey cambaleando: o rumo balança, o comando obedece menos e o giro cai mais rápido. Ficar calma apruma mais depressa do que forçar. Pontos fracos: ataque pelas costas, defesa por cima, resistência por baixo, equilíbrio com a guarda aberta.
- Consequências: `src/sim/desequilibrio.js`. Os pontos fracos por tipo são escolha nossa.

## D-166: todas as beys sobem até a borda correndo em círculos

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "as beys de defesa e resistência deviam conseguir ir para a borda, mesmo que mais devagar; elas podem acumular velocidade em círculos e subir com uma velocidade bem próxima".
- Decisão: guiada em volta do centro, a bey junta velocidade. A de ataque chega em cerca de 2 s, a de equilíbrio em 3, a de defesa em 5 e a de resistência em 6.
- Consequências: `CORRIDA` em `src/sim/constants.js`. Causa do defeito: o empurrão do direcional na ponta fina era menor que o atrito.

## D-165: título, menu, regras e resultado em 3D, com o ChatGPT como avaliador

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "possui telas que têm os flat design antigos, ao invés do 3D que criamos; envie print da tela para o ChatGPT, peça para identificar problemas e melhorias, gerar a imagem com as melhorias e se ajuste a partir disso".
- Decisão:
  - título, menu e regras têm atrás a mesma cena da batalha: Arena Champions com torcida, Dragoon viva e Tyson, com uma câmera por tela; o telão mostra o nome do jogo e a Dragoon ruge ao entrar no menu;
  - no fim da partida a câmera mostra quem perdeu, sujo e de joelhos, depois quem venceu comemorando; só então o painel abre à esquerda, com placar e uma linha por rodada;
  - o painel dos menus corta a tela na diagonal; o amarelo continua só no foco;
  - o desenho chapado fica só como reserva, quando o modelo ou o WebGL faltam;
  - a faixa da rodada diz sempre quem venceu, com o rosto e a cor desse jogador, também contra a CPU.
- Consequências: `src/content/palco-menu.js`, `src/render/cena-menu.js`, `palco-menu.jsx`, `resultado.jsx`. A tela de carregamento continua com a bey desenhada, como pedido na D-150. Notas em [`DESIGN_SYSTEM.md`](../arte/DESIGN_SYSTEM.md#telas-em-3d-d-165).

## D-164: treino com boneco que age, grava e mede

- Data: 2026-12-26
- Status: aceita
- Contexto: o boneco do treino ficava parado, então só dava para treinar golpe, nunca a resposta.
- Decisão: na pausa do treino há 11 comportamentos (`src/sim/boneco.js`): parado, anda, defende, apara, esquiva, pula, ataque rápido, ataque carregado, pisão, repetir a gravação e lutar como a CPU. A gravação tem até 10 s: quem treina move a bey do boneco e depois ela repete tudo. A tela mostra o giro tirado por golpe, na sequência e no maior golpe, e por quanto tempo o boneco fica aberto.
- Consequências: o boneco não entra na disputa de força (D-154), que quem treina ganharia sempre; no modo "luta de verdade" entra.

## D-163: três beys por jogador, escolhidas em segredo

- Data: 2026-12-26
- Status: aceita
- Decisão: opção das regras. Cada um leva três beys e escolhe uma por rodada. As duas pessoas olham a mesma tela, então não há cursor: cada direção é uma bey e a tela só diz "Escolhida!". Quem já lutou fica de fora até as três terem lutado. Sem escolha em 20 s, sorteia.
- Consequências: quem tem menos de três beys completa com a principal de outro blader, marcada como emprestada (só neste modo). A CPU olha as beys que o outro ainda tem, nunca a escolha dele; acerta mais no nível alto. Com três beys, "1 rodada" não aparece.

## D-162: regras da partida antes da luta

- Data: 2026-12-26
- Status: aceita
- Contexto: `COMPARATIVO_JOGOS.md`. O nível da CPU existia, mas o 1 vs CPU jogava sempre no 3.
- Decisão: no 1 vs 1 e no 1 vs CPU, uma tela escolhe nível da CPU, melhor de 1, 3 ou 5, ou **4 pontos** (Fora vale 2; Parada e Decisão, 1), uma ou três beys, tempo, feras e vantagem (o giro acaba 15% ou 30% mais devagar). O padrão é o jogo de sempre. "Escolher os bladers" já vem em foco e as regras ficam guardadas.
- Consequências: `ROUND_SECONDS` e `ROUNDS_TO_WIN` viraram o padrão de `state.partida`; a reta final é o último minuto, ou o último quarto em rodada curta. Arcade e treino não têm a tela.

## D-161: todo trabalho passa pelo ciclo com nota até passar de 8

- Data: 2026-12-26
- Status: aceita (pedido do usuário)
- Decisão: mapear, planejar, executar, testar, validar, analisar e melhorar. Na análise, listar erros, problemas e melhorias e dar nota de 0 a 10; repetir enquanto a nota não passar de 8. Vale para tudo. Passo a passo em [`PROCESSOS.md`](PROCESSOS.md).
- Consequências: a nota do ciclo é de quem fez, com a lista do que tirou pontos; ela não substitui a do usuário nem os selos (D-124).

## D-160: o jogo é só batalha

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; reforça a D-005)
- Contexto: "não teremos missão, história, carreira ou qualquer coisa. Teremos apenas batalhas". Também pediu o mapa do que outros jogos têm no 1 contra 1.
- Decisão: nada de história, missão, carreira, loja ou desbloqueio. Ideia nova só entra se melhorar a batalha. O Arcade fica, por ser uma sequência de lutas.
- Consequências: o mapa, por prioridade, está em [`COMPARATIVO_JOGOS.md`](../referencias/COMPARATIVO_JOGOS.md); cada item espera a escolha do usuário.

## D-150: todo carregamento tem um indicador próprio, e a tela cheia ensina o jogo

- Data: 2026-12-26
- Status: Aceita
- Contexto: o usuário pediu uma tela cheia de carregamento com uma beyblade em flat design, inclinada para a frente e girando em laço, com frases que ensinam e o porquê de cada uma, e carregamento em todo o jogo, a partir de pesquisa. Também perguntou da barra de controles à direita: é da página de teste `/design-system/testar-controles`, que agora diz isso.
- Decisão: tela cheia para o jogo e as cenas, com barra só quando há o que contar; chip girando para uma parte da tela; esqueleto para cards; busca antecipada na escolha da arena. Nada aparece antes de 0,3 s.
- Consequências: tela ou espera nova segue [`CARREGAMENTO.md`](../arte/CARREGAMENTO.md). As dicas repetem regras do jogo: mudou a regra, mude a dica.

## D-159: a CPU luta com tudo e troca de movimento

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "a CPU não deve estar apenas para rodar, deve batalhar por conta própria": atacar, defender, Engine Gear, especiais e trocar a movimentação.
- Decisão: a CPU usa a técnica do acelerador das 11 feras, acelera para chegar pelas costas e escolhe entre voltas, flor, centro e perseguição, repetindo o que rende mais giro.
- Consequências: `src/sim/ai.js`, [`IA.md`](../jogo/IA.md).

## D-158: batalhas automáticas com um observador em paralelo

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "deixe batalhas automáticas e acompanhe; o agente em paralelo vai criando demandas, realimentando a evolução das batalhas".
- Decisão: `auto=1` na página da batalha põe a CPU nos dois lados, emenda uma partida na outra e não grava estatística; `npm run assistir` grava fotos e diário de uma partida inteira. Um agente assiste do lançamento à comemoração e escreve demandas. Em desenvolvimento, perder o foco não pausa o jogo; no `.exe`, continua pausando.
- Consequências: [`OBSERVACOES.md`](../jogo/OBSERVACOES.md).

## D-157: os elementos reagem entre si, com as beys e com o chão

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "a bey passa pelo rastro da Dranzer de fogo, mas não criou buraco no rastro"; "o tornado dele deveria sugar água, assim aconteceria um furacão de água, o fogo do Kai na água apagar. Deve ter essa imersão e conflito entre eles também".
- Decisão:
  - a bey que atravessa o fogo **abre um buraco do tamanho dela** no rastro, e o trecho vira névoa por cerca de 1 segundo;
  - com as duas feras em campo, os poderes **se encontram**: tornado que passa na água vira tromba d'água, água apaga fogo e solta vapor, e assim por diante para cada par de elementos;
  - poder novo só está pronto quando reage ao que já existe na arena.
- Consequências: tabela de reações em [`docs/jogo/PODERES.md`](../jogo/PODERES.md).

## D-156: a técnica do acelerador de cada fera, e cair custa giro

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "se a Dragoon rodar muito rápido em círculo muito pequeno, segurando o botão de acelerar, ela cria um furacão em volta dela"; "a queda da beyblade deve gastar giro. O pulo simples deve gastar quase nada. Quanto mais alta a queda, mais giro deve perder"; "brinque com as características da fera bit. Podemos extrapolar em ideias".
- Decisão:
  - a **Dragoon** acelerando em círculo fechado vira um furacão que puxa, levanta e joga o oponente do alto;
  - **cair custa giro pela altura**. O pulo simples é imperceptível, o mergulho da Dranzer não custa nada e quem voa cai melhor;
  - as outras feras ganham a sua técnica, com gesto próprio, escolha nossa a partir do elemento de cada uma.
- Consequências: `src/sim/tecnicas-fera.js`; tabela em [`docs/jogo/PODERES.md`](../jogo/PODERES.md).

## D-155: o traçado é de quem guia, não do lançamento

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; completa a D-138 e a D-145)
- Contexto: "se a pessoa lançar reto, ela pode com o controle fazer a bey pegar o padrão de movimento em flor. O padrão não deve ficar preso ao lançamento".
- Decisão:
  - o lançamento só dá o começo: guiando, qualquer bey entra em flor, volta para as voltas de fora ou toma o centro a qualquer hora;
  - a de **defesa** lançada inclinada desce girando em torno do centro até tomá-lo; lá fica firme, aguenta pancada e repele;
  - a de **resistência** parada no centro economiza muito giro.
- Consequências: [`docs/jogo/POSTURA.md`](../jogo/POSTURA.md).

## D-154: disputa de força no choque, para quem está atento

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "crie uma situação em que as beys se chocam e quem apertar várias vezes o botão mais rápido de ataque em 2 segundos vai dar um ataque forte que joga a bey longe".
- Decisão: num choque forte de frente, as duas podem travar por **2 s**; quem tocar mais vezes o botão de ataque vence e joga a outra longe. **A tela não mostra contagem nem manda apertar**: só se vê as beys presas, faiscando. O jogador precisa perceber.
- Consequências: `src/sim/disputa.js`; regra em [`docs/jogo/POSTURA.md`](../jogo/POSTURA.md).

## D-153: a fera bate junto com a bey

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Decisão: com a fera em campo, cada choque da bey leva o golpe da fera na mesma hora. Com as duas feras em campo, elas também batem uma na outra.
- Consequências: é imagem e som. A força já vem do bônus da fera (D-147), então o equilíbrio não muda.

## D-152: a Dranzer sobe num tornado de fogo e cai em cima do outro

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Decisão: com a Dranzer em campo, segurar o acelerador **parado** levanta um tornado de fogo que tira a bey do chão. No alto, o jogador mira com o direcional, a bey se inclina para a marca e cai; se acertar, o oponente voa muito longe. Errar deixa a Dranzer aberta. O rastro dela é uma cortina de fogo contínua, não pontos.
- Consequências: o usuário quer que cada fera abra **maneiras novas de vencer**. Poder novo segue este caminho: um comando, um risco e uma resposta possível do outro.

## D-151: a inclinação, o lado do golpe e a borracha mudam a luta

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "o jogo precisa de estratégia". No anime, a bey que corre se inclina para a frente, e isso abre as costas dela.
- Decisão:
  - quem corre ou acelera **se inclina para a frente**. Se uma mais rápida bate por trás, ela tropeça: voa, quica no chão e perde giro a cada batida. Quem bateu quase não sente;
  - cair em cima pode deixar uma bey **montada** na outra. Com giro oposto e ponta de borracha, quem está em cima e gira mais drena a de baixo; se girar menos, é ela quem perde. A de baixo se livra pulando, esquivando ou investindo;
  - **anel com borracha** joga mais longe. Com giros opostos, o choque na borracha passa um pouco de giro da mais rápida para a mais lenta.
- Consequências: [`docs/jogo/POSTURA.md`](../jogo/POSTURA.md). A inclinação aparece na tela, porque é por ela que o outro lê a chance.

## D-149: botão de acelerar

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Decisão: segurar **R2** (V no P1 e U no P2, no teclado) acelera. Em pouco mais de 1 s a bey passa a velocidade de quem juntou o embalo todo girando por fora, deixa rastro, bate mais forte e gasta de **2 a 3 vezes** mais giro. Com L2 segurado, R2 continua encerrando o golpe por comando.
- Consequências: para não ser só vantagem, quem vem acelerado e é lido (aparo, esquiva) leva uma punição até 50% maior. Com a guarda alta não acelera; sem fôlego, vai só até a metade.

## D-148: cada fera em campo muda a arena com o elemento dela

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "cada beyblade deve ter uma cor, a dranzer emana luz vermelha e solta fogo, a dragoon faz furacões [...] a draciel faz tudo virar um moinho de água".
- Decisão: cada uma das 11 feras tem **cor, elemento e poder próprios** enquanto está fora, baseados no anime. Feras de mesmo elemento agem de jeitos diferentes. A Draciel fica no centro e puxa o outro: ele anda menos, bate mais fraco, apanha mais e sofre mais com o contra-ataque dela.
- Consequências: [`docs/jogo/PODERES.md`](../jogo/PODERES.md) tem a tabela, os números e o que é adaptação nossa. Todo poder tem saída: a esquiva atravessa e a guarda segura metade.

## D-147: a fera bit é o auge da luta, e o vídeo dela não se pula

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; muda a D-136, a D-140 e a opção de vídeo da D-144)
- Contexto: o usuário quer a fera 3x maior e mais alta, durando 5x mais, com a bey mais rápida, aura forte e movimento supersônico, e o vídeo sem poder pular.
- Decisão:
  - o vídeo do ataque especial passa **inteiro, sempre**: nenhum botão o tira, e a opção saiu das Configurações;
  - a fera tem **0,63 m** (era 0,21) e flutua a 0,24 m da bey; a câmera recua e sobe para caber tudo;
  - ela fica **40 s** (eram 8), com a bey **80% mais rápida**, em chamas da cor da fera, com cone de choque, estrondo e rastro largo;
  - a força a mais caiu de 35% para **25%** e o giro devolvido por segundo foi dividido por 5: com 40 s, os números antigos desequilibravam os tipos.
- Consequências: `FERA` em `src/sim/constants.js`. A velocidade da fera não joga a própria bey para fora, e a batida na borda custa 30%. Medido em 40 partidas por par, entre 18 × 22 e 26 × 14.

## D-146: as telas seguem o padrão dos jogos de Bakuten Shoot Beyblade

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; soma-se à D-022, à D-133, à D-137 e à D-144, sem mudar paleta nem fontes)
- Contexto: o usuário pediu para pesquisar outros jogos de Bakuten Shoot Beyblade, pegar os elementos padrão e aplicar no frontend, para ficar mais caracterizado.
- Decisão:
  - contagem com os **olhos dos dois em faixas** e o número no círculo; o grito passa a ser **"Go Shoot!"**, o do original japonês, no lugar de "Let it rip!";
  - **anel do torneio**, **placa de título com letreiro** e **caixa do locutor** nos menus; bit chip que gira no item em foco;
  - ficha com **triângulo de ataque, defesa e resistência**; painel com o **giro em número** e chapa escura atrás dos textos; vencedor da rodada numa **oval**, com o rosto;
  - só o padrão é copiado: nenhum logotipo, imagem ou som desses jogos, e nenhum personagem inventado para o locutor.
- Consequências: `moldura.css` e os componentes `contagem`, `emblema`, `faixa-titulo`, `locutor` e `triangulo-tipos`. Card de blader novo ou refeito: conferir `src/content/olhos.js`. Pesquisa e fontes em `docs/referencias/JOGOS_BAKUTEN.md`.

## D-145: a física segue as aulas da Escola de Bladers

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; ajusta a D-138, em que toda bey inclinada abria pétalas)
- Contexto: o usuário pediu para extrair o conhecimento das aulas e deixar a física mais real, com o que muda entre tipos, pontas e giro direito ou esquerdo.
- Decisão:
  - giros opostos colados **engrenam e igualam o giro** (até 0,15 por rodada, sem inverter quem está na frente); giros iguais se empurram;
  - lançamento inclinado: **pétalas** só com ponta larga; **ponta fina e bola** cortam o meio logo e ficam embaixo (*banking*);
  - a bey **sem fôlego fecha o círculo** e cai para o meio; a bola agarra mais na rampa; o metal agarra menos que o plástico;
  - toda Dragoon de giro esquerdo gira à esquerda.
- Consequências: números em `ESCOLA` e `BANK.centro` (`src/sim/constants.js`), testes em `tests/escola-de-bladers.test.js`. Nenhum vídeo dá números: os valores são nossos, calibrados com `npm run estrategia`. O lançamento fraco, que as aulas também ensinam, contraria a D-135 e espera a resposta do usuário.

## D-144: menus no padrão dos jogos, com configurações

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; substitui a tela `/modos` da D-044 e a escolha de aparelho em cards da D-135)
- Contexto: o usuário pediu para pesquisar o padrão de pausa, tela inicial e configurações e adotar o mais usado, com mais cara de jogo.
- Decisão:
  - abertura → título com **"Aperte qualquer botão"** → **menu principal** em lista vertical, com os modos a um passo;
  - pausa de lado, com a luta à vista: **Continuar** primeiro e em foco, Lista de golpes, Configurações, Reiniciar e **sair por último, com confirmação**;
  - **Configurações** iguais no menu e na pausa, em Áudio, Vídeo, Controles e Jogo; valem na hora e ficam guardadas no computador.
- Consequências: `/modos` só redireciona. Toda lista usa `menu-lista.jsx`; todo ajuste entra em `src/game/ajustes.js`. Regras e fontes em `docs/jogo/GAME_FLOW.md`.

## D-143: golpes do anime por sequência de comandos, com um botão segurado

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: o usuário quer os ataques especiais do anime de cada bey, feitos por comando com sentido, como o hadouken; quem pula no anime tem o pulo no comando; um botão segurado ativa os controles especiais; o analógico esquerdo anda e o direito faz a técnica, como no FIFA.
- Decisão: **L2 segurado** (Espaço ou J no teclado) abre o modo técnica; o **analógico direito** faz a sequência e R2/✕, L1 ou R1/○ encerram. Cada bey tem o golpe principal (com a fera em campo), às vezes um segundo, e a técnica do tipo. Acertar uma pancada abre a janela do **combo**. L1 + R1 segue valendo, mais fraco. A pausa tem a **lista de golpes**, como no Tekken.
- Consequências: `src/content/golpes.js` (o que cada bey faz), `src/sim/comandos.js`, `src/sim/golpes.js` e `src/render/golpes-3d.js`. Tabela completa em `docs/jogo/GOLPES.md`. Bey nova no catálogo precisa entrar em `golpes.js`: há teste que cobra.

## D-142: vence quem lê o outro e se adapta, em rodadas três vezes mais longas

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; muda a duração e a economia de giro da D-140)
- Contexto: o usuário pediu pesquisa de física e de imersão, batalha três vezes mais demorada, câmera e animação próprias de cada ação, e vitória por estratégia e adaptação, não por atacar, defender ou girar mais, nem pela bey mais forte.
- Decisão:
  - cada jogada vence umas e perde para outras; quem erra a leitura fica com a **guarda aberta**, e a punição decide a rodada;
  - **fôlego** limita as ações e **golpe repetido** perde força; no último minuto tudo pesa mais;
  - relógio de 300 s por rodada; atributos pesam menos;
  - cada jogada tem o seu **plano de câmera**, pausa, vibração e aviso fora do meio da tela; a lente e o corpo da bey reagem ao que se faz.
- Consequências: `src/sim/estrategia.js`, `src/game/planos.js`, `src/content/leituras.js`, CPU que lê hábitos e `npm run estrategia`. Regras, números e fontes em `docs/jogo/ESTRATEGIA.md`; câmera em `docs/jogo/BATALHA_3D.md`.

## D-141: upper joga para cima, smash joga contra o piso, conforme o anel de cada bey

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: as beys de plástico têm pontas evidentes e uma pancada empurra bastante a outra. O usuário pediu a lógica do upper (rampa, como na Driger) e do smash.
- Decisão: o choque depende do anel de ataque da ficha de cada bey. Rampa: para trás e **para cima**. Ponta reta: para trás e **para baixo**. Anel redondo só empurra. O empurrão varia com a ponta que pega em cheio.
- Consequências: `scripts/sync-art.js` leva `anel` (pontas, recuo, vertical) para o jogo; `PONTAS` e `GOLPE` em `src/sim/constants.js`; a Triple Tiger (Driger G) e a Tiger Defenser (Driger S) ganharam `rampa` na ficha da peça. Fontes e números em `docs/jogo/BEY_BEHAVIOR.md`.

## D-140: batalha mais longa, giro que se poupa no centro e câmera de cinema

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; ajusta D-053, D-036 e D-138)
- Contexto: o lançamento inclinado batia na parede, a batalha acabava cedo e a câmera era parada demais.
- Decisão: as pétalas vão até 86% da arena e voltam, sem tocar a parede; a rodada tem 90 s e a pancada tira 35% menos giro; ficar no centro gasta metade e correr gasta mais; a fera dá 35% de força e velocidade, corta a perda de giro pela metade e devolve um pouco; o Engine Gear devolve 50% (65% na de ataque). A câmera ganha planos curtos na largada, na fera, na pancada decisiva e na vitória.
- Consequências: sair da arena exige uma pancada mais forte (`pocketOutSpeed`, `rimOutSpeed`). Com movimento reduzido, os planos, a pausa do golpe e a câmera lenta não acontecem.

## D-139: os dez personagens 3D do elenco estão prontos

- Data: 2026-12-26
- Status: Aceita (o usuário olhou e disse "ficou bom. Marca tudo como pronto")
- Contexto: só o Tyson tinha os três selos da D-124; os outros nove tinham o do corpo.
- Decisão: Kai, Ray, Max, Daichi, Lee, Tala, Bryan, Brooklyn e Robert recebem também os selos de rosto e de roupa. O Daichi fica com a regata azul.
- Consequências: `npm run art:personagens3d` não refaz nenhum dos dez. Para mudar um, o usuário precisa tirar o selo da parte. O casaco do Lee ainda amassa quando ele ajoelha; foi aceito assim.

## D-138: o traçado repetido acelera a bey, e cada lançamento abre um traçado

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; substitui a regra do inclinado da D-080)
- Contexto: o usuário quer que seguir o mesmo traçado, em círculos ou em pétalas passando pelo meio, dê velocidade e uma pancada mais forte; que círculos demais joguem a bey para fora, pela força centrífuga; e que os lançamentos se movam como o Relâmpago e o Impetuoso do Valt na primeira temporada de Beyblade Burst.
- Decisão:
  - **embalo** (`src/sim/embalo.js`): cada volta ou pétala enche um terço. Mais embalo, mais velocidade, e o círculo abre. A pancada seguinte bate até 60% mais forte e gasta tudo;
  - **excesso:** só as voltas passam de 100%. Daí em diante a pancada não cresce, a centrífuga empurra para a borda e os bolsos deixam sair. Apontar para o meio mergulha e escapa disso;
  - sem o jogador guiar, o embalo para em um terço;
  - **Reto = Relâmpago:** círculos por fora. **Inclinado = Impetuoso:** mergulha pelo centro e faz pétalas;
  - o **Engine Gear** ganha o arranque da mola: a bey dispara na hora e corre mais por 4 s. O giro devolvido e a recarga da D-053 não mudam.
- Consequências: o inclinado deixou de poupar giro e de bater mais fraco. Referências, física e números em [`LAUNCH.md`](../jogo/LAUNCH.md) e [`BEY_BEHAVIOR.md`](../jogo/BEY_BEHAVIOR.md); testes em `tests/embalo.test.js`.

## D-137: especial com aura e fera maior, holograma, brilho do Engine Gear e painel com a arte 3D

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; completa a D-136)
- Decisão:
  - retrato de quem luta = o **card da seleção**, fechado no rosto; círculo da fera = **foto de perto da fera 3D**, não mais o desenho chapado;
  - com a fera em campo, o círculo dela **pega fogo** e um **ponteiro dá uma volta só**: quando chega ao topo, ela vai embora;
  - uma **luz sai do bit chip até a fera**, que passa a parecer um holograma;
  - no ataque especial a bey solta uma **aura grande e agressiva** por 4 s, fica 35% mais rápida e 30% mais forte (`ESPECIAL`), e a fera cresce 55%;
  - no Engine Gear cada peça da bey **brilha na própria cor**;
  - o vídeo da fera sempre passa: se o navegador recusar o som, passa mudo.
- Consequências: os cards e as fotos ficam só no PC do usuário; sem eles o painel usa a arte do projeto. Fera nova: `npm run art:cards:feras -- <fera> && npm run art:cards`.

## D-136: a fera bit sai em espírito e o ataque especial tem vídeo próprio, um por fera

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; muda o uso de L1 + R1 da D-043)
- Contexto: no app a defesa é uma esfera verde e o ataque do avatar abre uma cena própria. O usuário quer as duas coisas com as nossas feras.
- Decisão:
  - a defesa aparece como uma **esfera verde** em volta da bey, e estilhaça quando quebra;
  - L1 + R1 com a barra cheia: a **fera bit aparece em cima da bey, em espírito**, e fica enquanto o reforço durar. L1 + R1 de novo, com ela fora: o **ataque especial**, uma vez por fera invocada;
  - o ataque especial pausa a luta e passa um **mini vídeo**: surge um cenário, a fera vem andando, para e ruge. Na volta para a batalha aparece o **nome do golpe usado no anime** e o golpe sai;
  - são **11 vídeos, um por fera, não por bey**. O nome do golpe muda conforme a bey e é escrito pelo jogo, não gravado no vídeo.
- Consequências: os vídeos mostram as feras fiéis ao anime, então ficam só no PC do usuário, como os modelos delas (D-095); sem o vídeo, o jogo usa uma cena curta com a arte do projeto.

## D-135: batalha em 3D no estilo do app Beyblade Burst, com lançamento automático

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; substitui o ritmo da D-049 e a mira da D-080, e aplica à simulação o tamanho de arena da D-126)
- Decisão:
  - a batalha é em 3D, com as beys 3D do projeto e a câmera, os efeitos e o painel no estilo do app; a diferença é que aqui **o jogador controla o movimento da bey**;
  - antes de lançar, cada um escolhe só **Reto ou Inclinado**. Com os dois prontos, o 3, 2, 1, Let it rip corre sozinho e **todas as beys saem no giro máximo**: o controle do jogador começa na batalha;
  - cada jogador escolhe o aparelho: automático, **teclado** ou DualShock 4;
  - a simulação passa a usar a mesma arena dos modelos 3D (raio de 850 mm, tigela rasa); sem WebGL, vale o desenho 2D.
- Consequências: velocidades, dano e pontas foram recalibrados para a arena nova (`npm run playtest`). O fluxo completo está em `docs/jogo/BATALHA_3D.md`.

## D-134: entrada em 3D na partida, cenários vivos e a Arena Champions no jogo

- Data: 2026-12-26
- Status: Aceita (o usuário pediu "faça o que julgar necessário para lapidar e melhorar tudo"; continua a D-129 e a D-132)
- Decisão:
  - a entrada da partida acontece no cenário 3D: a câmera mostra cada blader chegando pelo seu lado, abre para o lugar com o placar, os dois encaixam a bey na marca e entra o VS. Dura cerca de 8 s e qualquer botão pula;
  - sem cenário 3D (estádios do GBA), sem modelo de um dos dois, ou se falhar ou passar de 15 s carregando, vale a entrada 2D da D-052;
  - a passada é medida no clipe de cada modelo, para o pé de apoio não escorregar;
  - torcida, água e cascata se mexem; com movimento reduzido, tudo fica parado e os bladers já estão na marca;
  - a Arena Champions entra na escolha e no sorteio, **sem vantagem para ninguém**, e a última luta do Arcade é sempre nela;
  - em GPU lenta a cena perde resolução, não quadros.
- Consequências: a batalha em si continuava na arena 2D, até a D-135.

## D-133: seleção no estilo do Street Fighter 6, com cards do Gemini e fotos das beys 3D

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; continua a D-023 e troca a "foto do lugar" da D-050 e a bey de topo do carrossel)
- Contexto: o usuário quer a escolha dos bladers familiar para quem conhece o Street Fighter, com a imagem do blader no card, uma paisagem para reconhecer cada arena e a bey 3D no quadro da escolha da bey.
- Decisão:
  - grade centrada em linhas de 3, 4 e 4, blader de corpo inteiro em 3D de cada lado, lado do P1 vermelho e do P2 azul separados por diagonais, e uma placa com nome, bey, tipo e atributos. O card escolhido fica marcado depois de travar;
  - **card do blader em 3:4** e **paisagem da arena em 4:3**, ilustrados no Gemini a partir de fotos dos nossos modelos 3D; **bey em 1:1**, foto do modelo 3D com fundo transparente;
  - as imagens são renomeadas pelo slug e viram **WebP sem perdas**, na resolução original;
  - ficam só no PC do usuário (`assets-usuario/cards/` e `public/cards/`), como os retratos (D-033). Sem elas, a tela usa a arte de antes.
- Consequências: esteira em `PROCESSOS.md`. Modelo que mudar muito pede card novo; bey nova pede foto (`npm run art:cards:beys -- <slug>`).

## D-132: Arena Champions e placar em todas as arenas 3D

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; continua a D-129)
- Contexto: o usuário pediu o cenário do maior torneio, "aquele que a arena é vermelha", com o nome Arena Champions, e um placar nas arenas com os dois bladers da batalha e os pontos deles.
- Decisão:
  - `arena-champions` é a final do Mundial do V-Force (ep. 49 a 51): prato vermelho metálico, palco verde e, de cada lado, a plataforma e a passarela por onde o blader chega;
  - toda arena 3D tem um placar no ambiente: o telão, onde o anime tem um, ou um painel no estilo do lugar;
  - o placar mostra nome, retrato e rodadas vencidas de cada um, o P1 à esquerda, com os mesmos dados da partida (`state.wins`, melhor de 3).
- Consequências: o placar funciona na prévia e fica pronto para a batalha, que ainda usa a arena 2D. A Arena Champions só existe em 3D: para entrar no sorteio do jogo falta a regra e o cenário 2D.

## D-131: a folha corrigida das nove cabeças é o mínimo do elenco; cabelo liso e olho sem sombra

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; muda os fios da D-123 e a sobrancelha do Robert da D-128)
- Contexto: o usuário mandou a folha das nove cabeças corrigidas e disse que espera, no mínimo, "exatamente desse jeito". Pediu também a roupa feita por cima do corpo pronto, sem mexer nele, e commits em partes.
- Decisão: a folha é o alvo do rosto e do cabelo, também onde difere do anime (o Robert tem sobrancelha fina). Para todos: cabelo em tons lisos com um brilho só, sem fios riscados; olho desenhado, que não recebe luz nem sombra; orelha com traço dentro; boca em uma linha só; sobrancelha que afina para dentro e pode terminar em duas pontas.
- Consequências: o cabelo do Tyson também fica liso, porque o sombreado é um só (o modelo dele não mudou). Compare sempre no mesmo enquadramento (`npm run art:fotos -- <pasta> <slug>=cabeca`) e confira a roupa pondo o contorno do corpo nu sobre o vestido (`<slug>=corpo`).

## D-130: beys uma por uma, com commit e push de cada, e pesquisa em toda a web

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; ajusta a D-093 no commit)
- Contexto: 28 das 45 beys jogáveis têm modelo 3D. O usuário pediu para pesquisar também nas imagens da web e em outros sites, e para não esperar o lote terminar para salvar.
- Decisão:
  - a pesquisa não se limita à Beyblade Wiki: vale a busca de imagens e qualquer site que ajude;
  - quem trabalha sozinho faz uma bey por vez, com commit e push ao terminar cada uma, e só volta ao usuário quando todas estiverem prontas;
  - com várias sessões em paralelo, continua a D-093: a sessão que coordena faz os commits.
- Consequências: regras e lista das que faltam em [`BEYS_3D.md`](../personagens-3d/BEYS_3D.md). Em 2026-12-26 o usuário pediu de novo as que faltavam e as 17 foram feitas, uma por commit; falta a nota dele.

## D-129: cenários em 3D fiéis ao anime, fechados em volta e com o lugar de cada blader

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; continua a D-127)
- Contexto: o usuário pediu o ambiente em volta da arena, a partir de prints do anime, sem etapa de aprovação: os prints dizem se está certo. Vendo a primeira versão, gostou das torres da China, porque a arquibancada fecha o lugar, e disse que os outros "está na cara que está incompleto".
- Decisão:
  - cada cenário é esboçado a partir dos prints e só depois gerado, com o estádio no estilo do episódio e o lugar em volta;
  - o lugar fecha em todas as direções: para onde a câmera virar, há algo para ver;
  - todas as arenas têm a cruz e os dois círculos no piso, em cor que se destaca, para o jogador saber onde é o meio;
  - há dois lugares principais, um para cada blader, frente a frente, com o caminho livre desde a entrada (`entrada_N`, `blader_N`): por ele os personagens vão andar até o estádio;
  - a prévia troca de cenário e tem câmera livre com mouse, touchpad e teclado.
- Consequências: esboços em [`ESBOCOS_CENARIOS_3D.md`](../jogo/ESBOCOS_CENARIOS_3D.md) e como gerar em [`CENARIOS.md`](../jogo/CENARIOS.md). Os prints ficam fora do projeto. Falta animar a caminhada e usar as arenas na batalha.

## D-128: a roupa fica sobre o corpo e nunca o deforma; olhos na distância do Tyson

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; reforça a D-124)
- Contexto: com a roupa, a coxa do Brooklyn "virou um palito" e a panturrilha engordou. `calca.largura` abaixo de 1 puxava a perna junto com o pano (coxa do Robert: 211 mm nua, 154 mm vestida). O usuário deu o Tyson como 100% pronto e apontou nos outros olhos muito afastados e sobrancelhas fora do lugar.
- Decisão: nenhum ponto da roupa fica para dentro do corpo aprovado (`caimento.sobre_o_corpo`), e largura abaixo de 1 só significa calça justa. O Tyson é a régua do rosto: espaço entre os olhos perto de 0,65 da largura de um olho.
- Consequências: roupa que precisa de menos volume se resolve no pano, nunca na perna. Correção de rosto segue a esteira: medir todos, folha com as referências, imagem corrigida pelo Gemini, prévia (`--rascunho`) de todos em paralelo e só então a geração final (`docs/projeto/PROCESSOS.md`).

## D-127: arena cinza padrão em 3D, base de todos os cenários

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: cada cenário vai ter a sua arena em 3D. O usuário quer primeiro uma só, toda cinza, para depois copiar e dar uma aparência a cada cenário.
- Decisão: `prototipo`, modelado no Blender por script com as medidas da D-126 e as 3 saídas da simulação. Cada parte é um objeto com material próprio (piso, círculos, linhas, parede, saídas, borda, base). Nenhum cenário é feito antes de o usuário aprovar a base.
- Consequências: `npm run art:arenas3d`, prévia em `/design-system/arenas-3d` e passo a passo em [`CENARIOS.md`](../jogo/CENARIOS.md#arena-base-em-3d-d-127). A batalha ainda usa a arena antiga.

## D-126: arena com o tamanho e a inclinação do app Beyblade Burst

- Data: 2026-12-26
- Status: Aceita (pedido do usuário); medidas em rascunho, ainda não aplicadas no jogo
- Contexto: o estilo de batalha vai ficar parecido com o do app. O usuário quer a arena do jogo, não a do brinquedo, que é muito menor que a do app e a dos animes.
- Decisão: proporção entre arena e bey e ângulos medidos em vídeo do app: cerca de 37 beys de diâmetro, tigela parabólica, 23° na borda. Tabela em [`BEY_BEHAVIOR.md`](../jogo/BEY_BEHAVIOR.md#medidas-da-arena-do-app-burst-d-126).
- Consequências: ao aplicar, substitui o raio de 450 mm e o perfil de borda íngreme da D-028; pede recalibrar velocidade, dano e saída (`npm run playtest`) e uma câmera que acompanhe as beys.

## D-125: o detalhe pequeno faz o personagem; pode ficar caricato

- Data: 2026-12-26
- Status: Aceita (pedido do usuário; ajusta a D-122)
- Contexto: numa imagem do Tala, o usuário mostrou que as duas mechas da frente nascem juntas, em ponta, no meio da testa, sobem cada uma para um lado, soltas do cabelo, dobram e caem até perto do pescoço; e que a sobrancelha passa por cima do cabelo e o traço preto do olho é pontudo.
- Decisão: antes de ajustar, olhar o personagem em mais de um ângulo e listar esses detalhes. O rosto pode ficar caricato, desde que pareça com o anime.
- Consequências: sobrancelha por baixo do cabelo (D-122) continua o padrão; quem é desenhado com ela por cima usa `rosto.sobrancelha_sobre`. Mecha em arco usa um ponto de controle em `cabelo.mechas`.

## D-124: selo de pronto por etapa; com o corpo pronto, só a roupa se ajusta

- Data: 2026-12-26
- Status: Aceita (pedido do usuário)
- Contexto: "quando tiver com o badge pronto aquele personagem, não mexeríamos mais nele, assim evitamos de sempre voltar a remodelar um personagem". No mesmo dia o usuário deu os dez corpos do elenco por prontos.
- Decisão: a ficha guarda `selos` com três etapas: **corpo** (`altura`, `corpo`, `porte`, `estilo`), **rosto** (`cranio`, `rosto`, `cabelo`) e **roupa** (`traje`, `roupa`, `cores`). Cada selo trava a sua parte (`scripts/lib/selos.js`); com os três, o personagem está pronto e o gerador não refaz o modelo.
- Consequências:
  - **só o usuário dá ou tira um selo** (`npm run selo -- <slug> <corpo|rosto|roupa|tudo> [--tirar]`); nota de avaliação não dá selo;
  - ao vestir, a roupa se ajusta ao corpo, nunca o corpo à roupa. Do corpo pronto, só o rosto ainda pode mudar (maxilar, queixo), para ficar mais parecido;
  - `elenco.mjs mudar` e `ajustar:rosto --gravar` recusam mudança em parte com selo; os selos aparecem em `/design-system/personagens-3d`;
  - o avaliador é o ChatGPT (página ou `codex` no terminal) e, quando o limite dele acaba, o Gemini.

## D-123: de duas a três versões realistas fixas por personagem, salvas no projeto

- Data: 2026-12-26
- Status: Aceita (substitui a D-116)
- Contexto: o usuário quer lapidar por imagens realistas feitas por fãs, ricas em detalhe, que mostram melhor o penteado do que o anime, e quer mandar ao Gemini **sempre a mesma**, para a resposta ser consistente. Cada rodada usava uma imagem diferente.
- Decisão: cada personagem tem de duas a três versões realistas diferentes ("para mais perspectiva"), escolhidas uma vez e salvas em `temp/personagem-a-desenvolver-3D/referencias-realistas/` como `<slug>-1`, `-2` e `-3`, com autor e endereço em `FONTES.md`. O painel `<slug>.jpg` junta as versões lado a lado: é ele a referência final de toda rodada, com duas imagens do nosso modelo, e a pergunta pede os pontos de melhoria.
- Consequências:
  - vale o que as versões têm em comum; o que só uma tem é gosto do autor;
  - forma das mechas, volume e detalhe vêm delas; roupa, peças e cores continuam as do G-Revolution, e a pergunta diz o que não copiar;
  - a pasta fica fora do git: é obra de fã, só para estudo, nunca textura. Foto de cosplay não serve, porque é de pessoa real;
  - sem realista na web, salva-se a melhor arte do anime e o `FONTES.md` diz isso.

## D-122: a cabeça é construída em camadas: pele, sobrancelha, cabelo

- Data: 2026-12-26
- Status: Aceita
- Contexto: "em alguns personagens a sobrancelha é tão grande que passa por cima do cabelo, pense a construção 3D também em camadas". A sobrancelha ficava 1 cm à frente da pele, e a raiz das mechas mais perto dela que isso. Medido no corpo: Tala 14% da sobrancelha sobre o cabelo, Ray 5%, os outros 0.
- Decisão: cada parte tem a sua camada, de dentro para fora: pele, olho e marcas, sobrancelha, cabelo, acessório. Uma parte nunca atravessa a camada de fora, nem quando a expressão a move. Vale também para a roupa.
- Consequências: `medir:rosto` mostra quanto da sobrancelha passa sobre o cabelo (`sobrancelhaSobreCabelo`), com teste. No gerador, `sob_o_cabelo` põe a sobrancelha atrás da mecha que a cobre e rente à pele perto dela; o boneco `prova-cabeca` reproduz o defeito (7,8% antes, 0,6% depois).

## D-121: corpo de todos, depois rosto e cabelo, depois roupa; o que foi aprovado vira a base

- Data: 2026-12-26
- Status: Aceita (complementa a D-115 e a D-119)
- Contexto: "os corpos estão ficando excelentes"; terminados os corpos, o foco é rosto e cabelo fiéis, e por fim a roupa. "Sempre documente estes padrões bons, corretos e certos, para, se for criar outro personagem, fazer de uma base validada e terminar 5 vezes mais rápido."
- Decisão: a ordem é corpo, rosto e cabelo, roupa, com todos os personagens em cada etapa. Todo padrão aprovado entra na hora em `base-3d.json` e na receita de `docs/personagens-3d/BOAS_PRATICAS_3D.md`.
- Consequências: `art:novo` abre a ficha com o corpo aprovado no Tyson e um rosto de anime (antes, o corpo antigo). `rosto.repouso` dá a cada um a expressão de descanso.

## D-120: tudo o que o usuário pede vai para os documentos e para todos os terminais

- Data: 2026-12-26
- Status: Aceita (reforça a D-062 e a D-090)
- Contexto: "tudo o que eu mandar sempre deve atualizar todos os documentos e terminais, sempre, nunca esqueça disso".
- Decisão: todo pedido, correção ou aprovação do usuário entra nos documentos atingidos no mesmo commit **e** é avisado por mensagem às outras sessões ativas a que interessa, na hora, sem ele repassar.
- Consequências: passo fixo no fim de todo pedido em `docs/projeto/PROCESSOS.md` e regra em `docs/projeto/EQUIPE.md`.

## D-119: corpo padrão aprovado no Tyson; nuca reta, costas abertas e ombro com parte de trás

- Data: 2026-12-26
- Status: Aceita (complementa a D-115 e a D-117)
- Contexto: o usuário viu um caroço atrás do pescoço que o Gemini não apontou, mandou uma foto de costas como referência de anatomia, pediu volume no deltoide posterior e no trapézio, aprovou as pernas ("ficaram perfeitas") e, depois da lapidação, o braço. Deu **nota 9 ao Tyson sem a camisa**.
- Decisão:
  - o corpo do gerador é o padrão de todos: **não mexer mais nas pernas nem no braço**; o que muda daqui em diante é a característica de cada personagem, na ficha;
  - a nuca sobe das costas ao crânio em uma linha só;
  - as costas abrem da cintura até a axila, o trapézio desce do pescoço ao ombro e o deltoide posterior fica **atrás** do ombro, nunca na lateral;
  - o Gemini também mede: distância entre os olhos, dos olhos ao nariz e à boca, do nariz à boca, em números (`docs/personagens-3d/BOAS_PRATICAS_3D.md`).
- Consequências: campo `porte.costas`; a prova do gerador mede quatro corpos sem roupa; enquadramento `braco` na prévia.

## D-118: a forma se acerta por medida e em rascunho

- Data: 2026-12-26
- Status: Aceita (complementa a D-117)
- Contexto: o usuário achou os ajustes lentos e difíceis e pediu pesquisa de boas práticas. O tempo ia em exportar animação e pintar textura para mudar só a forma, e em tentar números um a um com nota a cada vez.
- Decisão: `npm run art:personagens3d -- <slug> --rascunho` para acertar a forma; `npm run ajustar:rosto -- <slug> [--gravar]` acha os números do rosto a partir das medidas do anime; a régua ganhou as proporções do corpo. Pesquisa, fontes e ordem de trabalho em `docs/personagens-3d/BOAS_PRATICAS_3D.md`.
- Consequências: nada de dependência nova. `cranio.nariz_sobe` separa o nariz da boca. VRoid tem caminho no Linux, ao contrário do que a D-117 dizia, mas não compensa.

## D-117: distorção do rosto se mede com régua de desenho; ferramenta melhor pode entrar

- Data: 2026-12-26
- Status: Aceita (complementa a D-111 e a D-116)
- Contexto: o usuário pediu para usar ferramentas melhores sempre que derem mais rapidez, qualidade e consistência, e para achar distorções do rosto com termos de desenho (terços, espaço que cada parte ocupa). O Gemini deu a mesma nota a rostos diferentes (Ray 5,5 duas vezes, Tala 7,2 quatro vezes) e pedidos que se contradizem.
- Decisão:
  - `npm run medir:rosto -- <slug> [--corpo]` lê o `.glb` e mostra linha dos olhos, nariz, boca, terços, largura de um olho, espaço entre os olhos, boca, maxilar e queixo, contra o anime e contra o cânone (Loomis e cinco olhos);
  - a medida vem **antes** da nota: primeiro o rosto fica dentro da folga do anime, depois vai ao Gemini;
  - o cânone é a pessoa média e só informa; quem manda é o desenho do personagem. A medida do anime entra em `scripts/blender/rosto-referencia.json` só com arte de frente e queixo à mostra; sem ela, não se inventa número;
  - ferramenta nova entra sem pedir licença ao usuário quando resolve um defeito medido, roda neste PC e a licença permite; justifique em `docs/tecnico/SECURITY.md`.
- Ferramentas avaliadas: VRoid Studio (licença permite, mas não achamos versão para Linux nem uso por comando), CharMorph (corpo realista, o MPFB já faz isso), Cloth Lab (livre, a avaliar na etapa da roupa), detector de rosto de anime `hysts/anime-face-detector` (MIT, mas mede imagem; no modelo a leitura direta é exata). Gerador de 3D por imagem rodando aqui: descartado, o PC só tem GPU integrada.
- Consequências: a posição dos olhos deixou de ser fixa (`rosto.olho_x`). No Ray a boca estava a 82% do caminho entre os olhos e o queixo (62% no anime) e os olhos a meio olho de distância (quase um no anime).

## D-116: a imagem de referência das análises passa a ser o 3D realista

- Data: 2026-12-26
- Status: Substituída pela D-123 (mudou a D-110: o realista deixa de ser só a segunda etapa)
- Contexto: o usuário quer validar os erros com detalhes mais precisos e saber ajustar melhor.
- Decisão: a partir de agora, a referência enviada ao Gemini é uma imagem 3D realista do personagem (modelo de fã, estátua ou figura), com duas do nosso modelo.
- Consequências:
  - as imagens saem da aba Imagens do Google: "beyblade <nome> 3D render character";
  - penteado, peças e cores são os do G-Revolution: a pergunta diz ao Gemini o que a referência tem de diferente dele e não deve ser copiado;
  - personagem sem 3D realista na web usa a imagem do anime, e o resumo da nota diz isso.

## D-115: corpo primeiro, sem roupa; a roupa é uma peça separada por cima

- Data: 2026-12-26
- Status: Aceita
- Contexto: o quadríceps do Brooklyn estava fino e, com a roupa, não dava para saber se o erro era do corpo ou do pano. Hoje a roupa é a própria pele do corpo, pintada e inflada, então os defeitos se misturam.
- Decisão, em duas etapas por personagem:
  1. **corpo:** gerar só corpo, rosto e cabelo, de short branco simples, com músculos suaves desenhados por sombra, e validar no Gemini até a nota 8 ou mais;
  2. **roupa:** só então lapidar as peças, separadas, vestidas sobre o corpo aprovado. A pele não pode atravessar a roupa; se atravessar, o ajuste é na roupa.
- Consequências:
  - `npm run art:personagens3d -- <slug> --corpo` gera a etapa 1 na pasta `corpos`, fora do git, sem mexer no modelo com roupa;
  - short solto e poses neutras, sem detalhe íntimo: os personagens são adolescentes;
  - na ficha, `porte.coxa` e `porte.panturrilha` engrossam a perna (1 é o padrão);
  - corpo aprovado não muda na etapa da roupa: defeito novo é da roupa;
  - a nota 9 da D-104 continua valendo para o personagem completo.

## D-114: mais detalhe e textura nos personagens, mais perto do realista

- Data: 2026-12-26
- Status: Aceita (completa a D-110; o orçamento de 95 mil triângulos e 1024 px da D-083 vale até a medição abaixo)
- Contexto: o usuário pediu personagens mais detalhados, com mais textura e trabalho mais preciso, para o realismo se assemelhar mais às referências.
- Decisão: cada personagem ganha detalhe próprio nas peças: trama do tecido, costuras, bainhas, espessura da borda, dobras onde a peça puxa, mechas mais finas em camadas, relevo de luva, cinto e tênis. Rosto, cores e penteado continuam os do anime.
- Consequências:
  - toda pergunta ao Gemini pede também que detalhes e texturas faltam;
  - se o detalhe não couber no orçamento, medir antes de aumentar: dois personagens na batalha a 60 quadros por segundo em GPU integrada. Só então mudar `ORCAMENTO_3D`, uma vez, para todos.

## D-113: a boca abre menos, principalmente no grito

- Data: 2026-12-26
- Status: Aceita
- Contexto: no grito a mandíbula girava 15 graus, na alegria 11 e na fala até 12. O usuário achou a boca aberta demais.
- Decisão: nenhuma expressão passa de 9 graus. Grito 9, alegria 7, sorriso 5, fala 5, bravo 5 e esforço 4.
- Consequências:
  - os números ficam só em `src/content/expressoes.js` e valem para todos os personagens, sem gerar o modelo de novo;
  - cada terminal confere o seu personagem no grito e na alegria; se a boca ainda parecer grande, ajuste `rosto.boca` (largura) e `rosto.dentes` na ficha, nunca o limite;
  - um teste trava o limite (`tests/expressoes.test.js`).

## D-112: guia do navegador sem uso se fecha na hora

- Data: 2026-12-26
- Status: Aceita
- Contexto: faltava memória para o Blender. O Chrome usava cerca de 3 GB, com guias paradas de prévia 3D, referência e análise abertas por vários terminais.
- Decisão: toda sessão fecha as guias do navegador que não vai usar, para sobrar RAM para o render.
- Consequências:
  - antes de gerar um modelo e ao terminar uma conferência ou análise, feche as suas guias; abra de novo quando precisar;
  - feche só as que você abriu: as do usuário e as de outra sessão ficam.

## D-111: cabeça menor e um rosto próprio para cada personagem

- Data: 2026-12-26
- Status: Aceita (muda os valores de `cabecas` usados até aqui no elenco)
- Contexto: o usuário achou a cabeça grande demais para o corpo. Medido a olho no Ray realista da D-110: do queixo ao calcanhar cabem cerca de 6,2 rostos (da faixa ao queixo), contra 5,35 no nosso; os ombros têm 2,1 larguras de rosto, contra 1,7. A nossa cabeça estava uns 15% grande.
- Decisão: reduzir a cabeça em relação ao corpo e ajustar, em cada personagem, maxilar, bochecha, formato do crânio e do rosto, comparando com a referência. Nenhum rosto é cópia do outro.
- Consequências:
  - partida: multiplicar `cranio.cabecas` por cerca de 1,15 e conferir com a referência de cada um (criança como o Daichi continua com cabeça maior que adolescente);
  - toda pergunta ao Gemini pede também: rostos do queixo ao calcanhar, ombros em larguras de rosto, maxilar, bochecha, crânio, queixo e formato do rosto, com medida.

## D-110: depois do anime, o 3D realista de fã lapida o personagem

- Data: 2026-12-26
- Status: Aceita (completa a D-100, a D-106 e a D-108)
- Contexto: o usuário mostrou um [Ray em 3D realista feito por fã](https://youssefayman115.artstation.com/projects/NxRxmg). Nele dá para entender mechas, bandana e dentes, que o desenho do anime não mostra.
- Decisão: duas etapas por personagem. Primeiro, fiel ao anime, até a maior parte estar igual. Depois, pesquisar na web modelos 3D realistas feitos por fãs e enviar ao Gemini um deles com o nosso modelo, para lapidar a modelagem. O resultado deve ficar **muito fiel** a essas imagens realistas em volume e acabamento: caimento e dobras da roupa, tamanho dos braços, músculos, mechas, dentes e acessórios.
- Consequências:
  - a análise da etapa realista também leva três imagens: uma realista e duas do nosso modelo;
  - quais peças, cores e penteado o personagem usa vem do anime do G-Revolution; como cada peça cai e que volume o corpo tem vem do realista;
  - valide com o Gemini a cada rodada de ajuste, não só no fim, e documente o que mudou;
  - a imagem é só referência: não vira textura nem entra no git.

## D-109: o Ravi saiu do projeto; só o elenco do anime é trabalhado

- Data: 2026-12-26
- Status: Aceita (encerra o piloto da D-064 e da D-100)
- Contexto: o usuário mandou apagar o Ravi Torrente, que não está no jogo, e mexer só nos personagens padrões.
- Decisão: ficha, modelo e emblema do Ravi apagados. Só os dez do G-Revolution recebem trabalho.
- Consequências:
  - o corpo e o crânio aprovados ficaram em `scripts/blender/base-3d.json`, de onde sai a ficha de um personagem novo;
  - os testes que só rodavam no Ravi rodam no boneco `prova-base`; `npm run art:prova` gera três bonecos;
  - `public/3d/personagens/` fica vazia no git, então o CI não confere mais nenhum modelo: quem mexe em `scripts/blender/` precisa rodar a prova.

## D-108: no limite do ChatGPT, a análise volta para o Gemini

- Data: 2026-12-26
- Status: Aceita (completa a D-106)
- Contexto: a conta gratuita do ChatGPT limita os anexos por dia, e o elenco parava à espera.
- Decisão: enquanto o ChatGPT estiver no limite, a análise e os ajustes seguem pelo Gemini, em todos os terminais. Quando o limite volta, o ChatGPT é de novo o avaliador.
- Consequências: mesma pergunta, mesmas três imagens (uma arte, duas do nosso modelo), conversa nova e meta de 9 ou mais. Toda nota é anotada com o nome de quem avaliou, porque as duas escalas não se comparam.

## D-107: a costura da cava fica na divisa da cor da manga

- Data: 2026-12-26
- Status: Aceita (muda o lugar da cava de D-096)
- Contexto: o usuário mostrou, na camisa do Max, que a costura corria uns 3 cm para dentro do tronco; o lugar certo é onde a manga verde encontra o tronco amarelo.
- Decisão: costura e troca de cor usam o mesmo plano, `plano_da_cava` em `figurino.py`, sobre a junta do ombro. Vale para todos os personagens, também nas camisas de uma cor só.
- Consequências: a costura do ombro termina nessa linha; o teste mede a distância entre a costura e a divisa.

## D-106: a nota de fidelidade passa a ser do ChatGPT

- Data: 2026-12-26
- Status: Aceita (troca o avaliador de D-098, D-101, D-103 e D-104; o card 3:4 continua no Gemini)
- Contexto: o usuário pediu para usar o ChatGPT no lugar do Gemini na análise, em todos os terminais, e atenção ao que é anexado: uma das análises foi enviada com duas artes da internet e nenhuma foto do modelo.
- Decisão: a análise e a nota de cada personagem são do ChatGPT, em conversa temporária nova a cada rodada, com a mesma pergunta. Pronto continua sendo 9 ou mais.
- Consequências:
  - toda análise leva exatamente três imagens: **uma** arte do personagem e **duas** do nosso modelo (corpo e rosto), conferidas nas miniaturas antes de enviar;
  - notas dadas pelo Gemini não contam para o 9 e não se comparam com as novas;
  - a conta gratuita do ChatGPT limita os anexos por dia. No limite, o envio parece dar certo, mas a miniatura não aparece: sem as três miniaturas, a nota não vale;
  - guia, fichas e esteira atualizados.

## D-105: até três vagas de Blender entre os terminais

- Data: 2026-12-26
- Status: Aceita
- Contexto: o usuário pediu mais filas no Blender para render mais; cada geração usa de 1 a 2 GB.
- Decisão: `scripts/lib/vez.js` abre até três vagas, por ordem de chegada. A segunda e a terceira só abrem com pelo menos 2 GB livres e 25 s depois da última.
- Consequências: cada geração otimiza só o próprio personagem; regra travada em `tests/vez.test.js`.

## D-104: personagem pronto só com nota 9 de fidelidade, um de cada vez

- Data: 2026-12-26
- Status: Aceita (muda a nota de D-101 e D-103, que era acima de 8)
- Contexto: o usuário quer o elenco mais perto do anime e pediu para terminar um personagem antes de começar o outro.
- Decisão: um personagem do elenco só está pronto com nota **9 ou mais** de fidelidade na aparência, dada pelo Gemini com a foto do G-Revolution anexada. A ordem é a do elenco: Tyson, Kai, Ray, Max e assim por diante. O Ravi, boneco de teste, não recebe mais trabalho.
- Consequências:
  - `elenco.mjs`, o guia e as fichas de `temp/` usam o 9;
  - a fila do Blender é por ordem de chegada e abre um Blender só com pouca memória livre (`scripts/lib/vez.js`).

## D-103: um terminal por personagem do elenco, com o guia em `temp/`

- Data: 2026-12-26
- Status: Aceita
- Contexto: o usuário vai abrir os terminais e dizer só o número do personagem; cada um segue sozinho.
- Decisão: `temp/personagem-a-desenvolver-3D/` tem o guia (`LEIA-ME.md`), um arquivo por personagem (1 a 10) e `elenco.mjs`, que grava a ficha com trava e guarda as notas. Um personagem só é "pronto" com nota acima de 8 do Gemini, dada com a foto de referência anexada.
- Consequências: `/temp` fica fora do git, como as fichas e os modelos do elenco (D-085).
- Correção do usuário no mesmo dia: terminal que não quiser fazer um personagem diz isso em uma linha e para. Nunca oferece personagem original no lugar nem pede exceção à D-100.

## D-102: as faces das feras bit ficam para um ajuste fino depois

- Data: 2026-12-26
- Status: Aceita (pendência da D-099)
- Contexto: o usuário viu as feras realistas e disse que as faces ainda não estão muito reais, mas que "são ajustes finos, então não precisa fazer agora".
- Decisão: as 11 feras ficam como estão; depois, ajustar **só as faces**, sem refazer corpo, asas, pelo nem texturas. Lista de partida em `docs/personagens-3d/FERAS_3D.md`.

## D-101: o Gemini manda na lapidação, até a nota passar de 8, e o personagem 3D volta ao sombreado de anime

- Data: 2026-12-26
- Status: Aceita
- Contexto: em conversa nova, o Gemini deu 5,2 de 10 ao Ravi e pediu primeiro sombra em 2 ou 3 tons com contorno, rosto mais jovem e pose com mais vida. O usuário decidiu: "faça sempre o que o gemini pedir. depois de regerar, nova chat e pergunte novamente" e "até a nota ser maior que 8".
- Decisão:
  - todo ponto do Gemini é aplicado; depois de gerar, abre-se **outra conversa** e repete-se **a mesma pergunta**, sem contar a nota anterior nem o que mudou, para a nota não ser induzida; para quando ela passa de 8;
  - pele, cabelo e pano usam três tons com borda firme, traço de 1,7 ponto de tela na cor escurecida da peça, faixa de brilho no cabelo e luz de recorte (`src/render/anime.js`); lançador, bey e metal continuam com material físico;
  - rosto com maxilar e maçãs mais leves, sorriso de lado em repouso e olhadas rápidas; comemoração com o quadril caído e um braço mais alto; lançamento com o tronco mais à frente; linhas de tensão na camisa.
- Consequências: substitui a D-070 no material e no contorno (a sombra projetada continua). As regras de forma da D-097 e da D-098 continuam valendo: as dobras novas só entram, sem alargar a lateral.

## D-100: os terminais lapidam o elenco do G-Revolution; o Ravi é só modelo de teste

- Data: 2026-12-26
- Status: Aceita; recusa a D-091 e tira o limite "só originais" da D-098
- Contexto: a IA abriu cinco terminais para personagens inventados por ela. O usuário corrigiu: os terminais são para melhorar Tyson, Kai e os demais, o Ravi serviu só para achar pontos de ajuste e não entra no jogo, e o jogo é de Beyblade G-Revolution.
- Decisão:
  - o elenco 3D é o do G-Revolution, para uso pessoal, com ficha e modelos fora do git (D-085);
  - o ciclo do Gemini vale para o elenco e compara com o visual do personagem no G-Revolution; nenhuma imagem de terceiros vira textura ou entra no repositório;
  - **fidelidade, não melhoria genérica (pedido do usuário, para não esquecer em hipótese nenhuma):** cada terminal busca na web fotos do personagem no G-Revolution, põe a foto ao lado do nosso modelo e lista o que difere: rosto, cabelo, corpo, roupa, cores. A pergunta ao Gemini leva a foto e o modelo e pede as diferenças e a nota de semelhança, até passar de 8. As fotos ficam fora do repositório;
  - um terminal por personagem, cinco por vez; **uma geração por vez** entre todos (`scripts/lib/vez.js`): o PC já ficou sem memória com vários Blenders juntos;
  - cada sessão mexe só na ficha do seu personagem; o gerador, a prova, os docs e os commits ficam com a sessão que coordena;
  - os cinco personagens inventados saíram do projeto. O Ravi continua como piloto dos testes do gerador, fora do elenco jogável.

## D-099: feras bit realistas, com pelo, escama e pena de verdade

- Data: 2026-12-25
- Status: Aceita (muda a aparência padrão e o orçamento da D-095)
- Contexto: com as 11 feras esculpidas, o usuário pediu: "quero as feras bits com muito mais qualidade, realismo e muito mais detalhes e texturas melhores".
- Decisão:
  - a forma continua fiel ao anime (D-095), mas a aparência padrão passa a ser a **realista**; anime e espírito continuam como opção;
  - pele em 4096 com cor, relevo, rugosidade e sombra das dobras; pelo em volume, crescido no visualizador a partir da direção e do comprimento gravados no modelo; pena, crina, chifre, metal, carne e íris com textura própria, desenhada por código;
  - orçamento das feras: 170 mil triângulos e 4096 de textura (as beys continuam em 75 mil e 2048).
- Consequências: o pelo desenha a pele 26 vezes. Serve para uma fera por vez na tela; na batalha, com duas, é preciso reduzir as camadas.

## D-098: revisão de defeitos pelo Gemini é etapa padrão

- Data: 2026-12-25
- Status: Aceita; o limite aos originais caiu com a D-100
- Contexto: o usuário pediu para documentar como padrão o ciclo de mandar o modelo ao Gemini, receber os defeitos e corrigir, com frentes em paralelo para poupar tempo. Pediu também que o Gemini pesquisasse o personagem do anime na web e criticasse o que não está fiel.
- Decisão:
  - todo personagem original passa pelo ciclo de `docs/projeto/PROCESSOS.md`, seção "Revisão pelo Gemini";
  - o defeito que o usuário aponta vale mais que uma aprovação do Gemini: ele aprovou um peitoral errado e só viu o erro com a vista 3/4 de perto e a pergunta certa;
  - **personagem original é comparado com a ficha dele.** A busca do personagem do anime na web, para aumentar a fidelidade, não é feita: os dez seguem fora deste trabalho (D-091, ainda sem aceite do usuário);
  - em paralelo vão personagens diferentes, um por sessão. O gerador (`scripts/blender/*.py`) tem um dono por vez, porque muda todos.

## D-097: proporção medida contra a referência e revisão pelo Gemini

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário apontou braço com bíceps saltado e cotovelo fino, volume do peito na altura do fígado, costas em barril e manga estrangulada. Pediu que o Gemini revisasse as vistas do personagem.
- Decisão (vale para todo personagem original, no gerador):
  - braço quase uniforme: cotovelo de 0,88 a 1,08 do antebraço e bíceps de 0,95 a 1,18;
  - o meio do antebraço **nunca** é mais estreito que o pulso, visto de frente ou de lado;
  - o ponto mais saliente do peito fica no alto, logo abaixo do ombro, e dali a camisa desce reta até a barra;
  - o peito é uma placa larga e plana até 10 cm abaixo do ombro, sem ponto único nem sulco no meio (lia como peito feminino no 3/4);
  - a lateral é uma linha só da axila à barra, perto do quadril, com o tronco a no máximo 83% da largura das juntas dos ombros;
  - de perfil, o queixo fica 11 a 24 mm atrás da testa;
  - costas retas, sem alargar no meio;
  - manga curta com uma largura só, do ombro à barra.
- Revisão: quando a sessão achar que está pronto, manda ao Gemini frente, três quartos, lado e costas de corpo inteiro, perguntando de corpo **e** de roupa. Só personagem original, sem o menu da página na captura. Se o Gemini contrariar a referência do usuário, vale a medida da referência.

## D-096: costuras do molde na roupa

- Data: 2026-12-25
- Status: Aceita
- Contexto: as costuras não batiam com as de uma camisa real; a cava corria por cima do peito.
- Decisão: quatro costuras que se encontram, como no desenho plano de uma camiseta: ombro (do pescoço à ponta), cava (da ponta, curvando para dentro, até a axila), lateral (da axila à barra) e a de baixo da manga. Código em `costuras_do_molde`. O ombro fica fora do tronco, na linha da lateral da camisa.

## D-095: feras bit em 3D, fiéis ao anime no PC do usuário

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário pediu todas as feras bit em 3D, uma por uma, validadas no localhost, numa aba própria como a dos personagens e a das beys. Ao ver a primeira, feita do desenho simplificado do projeto, pediu: "a fera bit deve ser fiel a dos animes".
- Decisão:
  - as 11 feras são esculpidas por código no Blender seguindo a fera do anime e do bit chip;
  - o repositório é público e a figura é de terceiros, então a escultura fiel fica **só no PC do usuário**, fora do git, como a arte dos chips (D-092): `scripts/blender/feras/local/` e `public/3d/feras-local/`. O kit, a prévia e a versão do desenho próprio são versionados, e a prévia prefere a fiel quando ela existe;
  - prévia em `/design-system/feras-3d`, com aparência de anime (dois tons e contorno), realista e de espírito; as três prévias ganham abas entre si;
  - orçamento de 75 mil triângulos e textura de 2048, como as beys.
- Consequências: esteira e estado em [`FERAS_3D.md`](../personagens-3d/FERAS_3D.md). Entrar na batalha no lugar da arte 2D é um passo seguinte.

## D-094: roupa cai como molde de costura, não como pele

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário achou o caimento da camisa marcado demais, com o peito em "duas bolinhas" e o ombro sem volume em cima. A camisa nascia da pele empurrada para fora e copiava cada relevo.
- Decisão:
  - camisa fechada apoia no ombro, no peito e nas escápulas e desce em linha até a barra (`corte`, em `caimento.py`), com 5 a 15 cm de folga na volta;
  - dobras esculpidas e sombra de músculo quase somem no pano;
  - peitoral em leque, do esterno e da clavícula até o braço, por baixo do deltoide; ombro com topo;
  - `cranio.bochecha` (0 magra, 1 cheia) é separada do maxilar;
  - faixa de cor é cortada depois do caimento.
  - a sombra do pano é larga e difusa: base do peito quase reta até a lateral do tronco, linha do meio e cintura poucos milímetros para dentro (`sombra_do_pano`).
- Consequências: vale para todos os personagens originais, pelo gerador. Substitui a barra justa no quadril da D-081.

## D-091: elenco original no lugar das recriações em 3D

- Data: 2026-12-25
- Status: Recusada pelo usuário (D-100); vale a D-085
- Contexto: aproximar os modelos dos personagens do anime é recriar personagem protegido, mesmo só no PC.
- Decisão: a IA não refina nem gera mais esses modelos. O elenco 3D passa a ser original, com nome, forma e cores próprios, feito pela mesma esteira a partir do Ravi. Os modelos locais que já existem ficam onde estão, fora do git.
- Consequências: pedidos de estilo (rosto fino, franja, olho amendoado, roupa solta) valem para os originais.

## D-090: sessões do Claude em terminais diferentes sabem umas das outras

- Data: 2026-12-25
- Status: Aceita
- Contexto: com três terminais abertos na mesma pasta, dois receberam pedidos que levavam à mesma rota (`/design-system/beys-3d`), e a repetição só não aconteceu porque o arquivo foi notado a tempo. O usuário pediu que os contextos saibam que trabalham juntos.
- Decisão:
  - hooks em `.claude/settings.json` mantêm um quadro em `.git/equipe/` e mostram a cada sessão as outras, o pedido e os arquivos de cada uma;
  - o quadro avisa e nunca bloqueia: a divisão é combinada por mensagem, por arquivo;
  - as regras ficam em [`EQUIPE.md`](EQUIPE.md).
- Consequências: `scripts/equipe.js` com teste do caso real em `tests/equipe.test.js`. Os números D-087 a D-089 estão reservados por outras sessões.

## D-089: corpo de atleta, rosto que se expressa, partes soltas e derrota

- Data: 2026-12-25
- Status: Aceita
- Contexto: pedidos do usuário vendo as folhas: peito alto sem volume, ombro colado no tronco, pulso fino, rosto quadrado, testa à mostra, boca parada, jaqueta aberta que mexe como camisa, falta de pose para mostrar a bey e de versão de derrota.
- Decisão:
  - corpo: ombro 1,0 a 1,12, pulso com pelo menos 19 mm de raio, braço no ponto de "3 meses de treino" (deltoide redondo, bíceps e tríceps com perto de 90% da largura do ombro), músculo desenhado por sombra; continua adolescente;
  - rosto: maxilar mais alto, queixo fino, olho amendoado e franja sobre a testa, com vãos para os olhos;
  - expressões, molas de cabelo e pano, vento e roupa surrada rodam no jogo, por cima de qualquer clipe; todo clipe tem uma expressão;
  - clipes novos: `mostrar`/`mostrando` (braço esticado, topo da bey para o adversário) e `derrota`/`derrotado` (cai num joelho, bravo e sem fôlego).
- Consequências: o teste do corpo magro mudou de faixa. Detalhes em [`ANIMACAO.md`](../personagens-3d/ANIMACAO.md).

## D-087: figurino por peças na ficha

- Data: 2026-12-25
- Status: Aceita
- Contexto: cada personagem precisa de roupa diferente sem mudar o gerador.
- Decisão: `figurino.py` monta gola, abertura, cachecol, trança, cintas, faixas e barras a partir de `traje` na ficha. Faixa e barra são recortadas na malha do pano, não coladas por cima. O gerador faz três personagens ao mesmo tempo.

## D-093: beys feitas em paralelo por sessões do Claude e do Codex

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário pediu todas as beys, com várias sendo feitas ao mesmo tempo em terminais do Claude e do Codex.
- Decisão:
  - uma fila (`npm run beys:fila`) entrega uma bey por sessão; o gerador usa uma trava e roda um Blender por vez;
  - cada sessão mexe só nos arquivos da sua bey; uma sessão coordena, confere contra as fotos e faz os commits;
  - a sessão que coordena abre, acompanha e cobra as outras; o usuário não opera os terminais. O Codex roda por ela em segundo plano (`codex exec`, preso à pasta do projeto), e as sessões do Claude no modo de permissão padrão;
  - fidelidade: primeiro o brinquedo real, depois o anime; só o detalhe que não aparece em nenhum dos dois é completado, pelo mais provável, e anotado na ficha. Vale para as que só existem no anime (Falborg 2, Galeon 2 EG): todas as beys entram.
- Consequências: o que é comum fica em `comum.py` e cada bey tem ficha, geometria e adesivos próprios. Regras em [`BEYS_3D.md`](../personagens-3d/BEYS_3D.md).

## D-092: arte original da fera bit nos chips, só no PC do usuário

- Data: 2026-12-25
- Status: Aceita; abre exceção na D-088 e na regra "nenhuma imagem de terceiros vira textura"
- Contexto: o usuário pediu a imagem exata da fera bit de cada bey, 100% fiel, com a qualidade melhorada.
- Decisão:
  - a arte do adesivo real é recortada das fotos da pesquisa e ampliada com Real-ESRGAN por `npm run art:feras-bit`;
  - original (`assets-usuario/`) e resultado (`public/3d/chips/`) ficam **fora do git**, como a ROM (D-007) e os retratos (D-033);
  - o modelo versionado continua com o desenho próprio; a arte local entra por cima ao carregar.
- Consequências: outra máquina, ou o repositório público, mostra o desenho próprio. Detalhes em [`BEYS_3D.md`](../personagens-3d/BEYS_3D.md).

## D-088: beys reais em 3D, peça por peça, a partir de fotos medidas

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário quer as beys fiéis em proporção, tamanho, cor e detalhe, com todas as peças separadas, acabamento do anime e efeitos de faísca, vento e luz.
- Decisão:
  - contornos traçados sobre a foto de cada peça, com a escala tirada do peso do disco; piloto: Dragoon G;
  - cada peça é um objeto do modelo, já na posição de montagem;
  - dois acabamentos, brinquedo e anime, e efeitos de giro no render;
  - letreiros e desenhos dos adesivos são feitos por nós;
  - a prévia fica em `/design-system/beys-3d`.
- Consequências: orçamento próprio de 75 mil triângulos e textura de 2048. Esteira em [`BEYS_3D.md`](../personagens-3d/BEYS_3D.md).

## D-086: `docs/` em subpastas e `memory-ai/` com a memória da IA

- Data: 2026-12-25
- Status: Aceita
- Contexto: a documentação vai crescer, e o usuário quer que, depois de um `/clear`, a IA recupere todo o conhecimento de criação de personagens.
- Decisão:
  - `docs/` se divide em `projeto/`, `jogo/`, `tecnico/`, `arte/`, `personagens-3d/` e `referencias/`, com índice em [`docs/README.md`](../README.md);
  - [`memory-ai/`](../../memory-ai/README.md) guarda o que se aprendeu fazendo: preferências do usuário, esteira, ficha, receitas, armadilhas e estado. É lida no começo de toda tarefa de personagem e atualizada no mesmo commit;
  - uma skill para outros projetos só depois de a esteira estar provada com mais personagens.
- Consequências: o teste `every doc is listed in CLAUDE.md` percorre as subpastas.

## D-085: personagens do anime em 3D, só no PC do usuário

- Data: 2026-12-25
- Status: Aceita; substitui a parte "só originais" da D-064
- Contexto: com o Ravi pronto como modelo, o usuário pediu o Tyson e depois o resto do elenco pela mesma esteira.
- Decisão:
  - os personagens do elenco são feitos pelo mesmo gerador, a partir do estudo de imagens de referência, para o uso pessoal da D-007;
  - como o repositório é público, a ficha (`personagens-3d.local.json`) e os modelos (`public/3d/elenco/`) ficam **fora do git**, como a ROM (D-007) e os retratos (D-033);
  - nenhuma imagem de terceiros vira textura, e não se usa logotipo de marca;
  - personagens originais, como o Ravi, continuam versionados em `public/3d/personagens/`.
- Consequências: o jogo lê os dois índices. Em outra máquina, o elenco se perde se a ficha local não for copiada: ela é o arquivo a guardar.

## D-084: personagem é dado; o gerador é provado em dois corpos diferentes

- Data: 2026-12-25
- Status: Aceita
- Contexto: cabelo, gola, faixa, emblema, listras e mangas do Ravi estavam escritos no código. O segundo personagem sairia vestido de Ravi.
- Decisão:
  - tudo o que varia fica na ficha (`cabelo`, `traje`, `bey`, `cores`), com estilos de cabelo em `cabelos.py`;
  - `npm run art:novo` abre a ficha com valores neutros, e `checarFicha` recusa ficha incompleta antes de abrir o Blender;
  - `npm run art:prova` gera um boneco de 1,46 m e outro de 1,74 m, com outro crânio, cabelo e bey, e roda neles todos os testes do modelo;
  - as folhas de conferência (`FOLHAS`) mostram as mesmas fotos de todo personagem na prévia.
- Consequências: a prova achou quatro erros que só não apareciam no Ravi (punhos do `assistindo`, barra dentro da bermuda, mão fora do quadro e limites de teste em metros).

## D-083: lançador e bey em superfície dura, com quina viva e profundidade

- Data: 2026-12-25
- Status: Aceita; o orçamento da D-071 vai a 95 mil triângulos por modelo
- Contexto: o usuário apontou que lançador e bey estavam arredondados e sem detalhe, e pediu quinas, partes fundas e textura peça por peça.
- Decisão:
  - `mecanica.py` traz as ferramentas de superfície dura: aresta viva acima de 24°, chanfros, engrenagens, placas com recorte real e relevo polar;
  - o lançador ganha poço com roda dentada, janelas com engrenagens, cremalheira, bolsos com vigas por baixo, parafusos rebaixados e boca com fenda;
  - a bey (`bey.py`) tem três camadas: lâminas em gancho com janelas e fio de metal, disco dentado e ponteira. O número e a forma das lâminas vêm da ficha;
  - plástico com grão e riscos, cabo antiderrapante e metal escovado, com reflexo próprio no render.
- Consequências: os 15 mil triângulos a mais são só dessas peças. O desempenho em GPU integrada continua sem medição.

## D-082: base do lançamento com o joelho no chão, e articulações nos limites do corpo

- Data: 2026-12-25
- Status: Aceita (pedido do usuário); substitui a base larga e agachada da D-079 e os "pés que não saem do lugar" da D-074
- Contexto: o usuário viu que o joelho de trás dobrava para o lado ("quebrou a perna do cara"), pediu para pesquisar a anatomia e descreveu a pose, com a [foto de uma passada](https://w7academia.com.br/wp-content/uploads/2024/09/passada-a-importancia-do-exercicio-e-alternativas-para-um-treino-completo.png).
- Decisão:
  - perna da frente com o pé inteiro no chão, canela reta para cima, joelho a 90° e coxa na altura do quadril;
  - perna de trás com a coxa descendo um pouco para trás, **joelho e canela no chão** e o pé na ponta, com a **sola virada para trás**;
  - o tênis **dobra nos dedos** junto com o pé;
  - o braço do lançador encaixa a bey dobrado, perto do corpo, e **depois estica** e fica esticado até o fim do lançamento;
  - joelho e cotovelo são **dobradiças**: só dobram para o lado certo. Quem gira a palma é o antebraço. Os limites estão em [`ANATOMIA.md`](../personagens-3d/ANATOMIA.md);
  - os dedos **pousam por fora do cabo** do lançador (`pegada`), nunca dentro dele, e o mindinho tem cerca de 80% do anelar.
- Consequências: `afundo`, `dobradica`, `pernas_plantadas` e `braco` em `scripts/blender/personagem.py`. Um teste confere **todas as articulações, em todos os quadros, de todos os clipes**.

## D-081: tênis justo no tornozelo e camisa reta na cintura

- Data: 2026-12-25
- Status: Aceita (pedido do usuário); completa a D-077 e substitui a cintura justa da D-073
- Contexto: vista de cima, a boca do tênis cabia mais de uma canela (2 cm de sobra de cada lado). E a camisa apertava a cintura: 20,7 cm sobre uma barra de 26,7 cm.
- Decisão:
  - a boca é cortada na medida da perna (`medida`), o cabedal fecha sobre o tornozelo e um **rolo acolchoado** (`acolchoado`) preenche o que sobra, encostado na perna em toda a volta;
  - a camisa **cai reta**: cintura com largura parecida com a da barra (`CORTE_CAMISA`).

## D-080: lançamento básico de Burst, com ripcord, efeitos, roupa que balança e ângulo reto ou inclinado

- Data: 2026-12-25
- Status: Aceita (pedido do usuário); substitui o cordão da D-068 e da D-076
- Contexto: o usuário pediu o lançamento **padrão** da 1ª temporada de Burst (não os especiais, com pulo e giro), só com o ripcord, com faíscas e luz, roupa que se mexe e uma postura nova para assistir.
- Decisão:
  - **ripcord** é uma régua dentada e rígida: desliza para fora, sai inteira e fica na mão que puxou. Nenhuma linha sai do lançador;
  - **efeitos** no momento da saída: clarão, anéis, raios na cor do jogador e faíscas (`src/render/efeito-lancamento.js`). Com movimento reduzido, não aparecem;
  - **assistir**: punhos fechados na frente do peito, corpo inclinado para a arena;
  - **roupa**: ossos nas barras da camisa e da bermuda, movidos por molas já gravadas nos clipes (`scripts/blender/pano.py`). Com a coxa levantada, a barra da camisa sobe e se apoia nela;
  - **ângulo**: só o lançador muda, o corpo é o mesmo. **Reto**, paralelo ao chão, a bey cai chapada e gira pela parte de fora. **Inclinado**, com o bico para baixo, ela segue a rampa e vai para o centro. A inclinação é de **18°** (o usuário pediu entre 15° e 20°).
- Consequências: regras e números em [`LAUNCH.md`](../jogo/LAUNCH.md); tempos em [`ANIMACAO.md`](../personagens-3d/ANIMACAO.md).

## D-079: lançador na mão esquerda, puxada com a direita

- Data: 2026-12-25
- Status: Aceita (pedido do usuário); inverte as mãos da D-068, da D-074 e da D-076. A base agachada foi substituída pela D-082
- Decisão: o lançador e o estojo ficam no braço esquerdo, e a mão direita pega a bey e puxa. No script, os clipes são escritos com o lançador na direita e espelhados ao gravar (`chave(..., espelha=True)`).

## D-078: enquadramentos por peça na prévia dos personagens 3D

- Data: 2026-12-25
- Status: Aceita (pedido do usuário)
- Decisão: além de corpo e rosto, a prévia tem camisa, estojo, lançador, bey, bermuda e tênis (`ENQUADRAMENTOS` em `src/content/personagens-3d.js`). A câmera mira os ossos da peça e **segue a animação**; cada peça abre na vista em que aparece melhor.
- Consequências: o quadro é da câmera, e não mais um canvas três vezes maior. Peça nova = uma linha na tabela. As telas do jogo continuam em `corpo`, mas podem usar os outros.

## D-077: tênis casual construído por seções, com medidas de tênis reais

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário achou o sapato triangular e pediu para mapear fotos de tênis casuais da Adidas (sozinhos e calçados, em vários ângulos).
- Medido nas fotos (Samba, Gazelle, Stan Smith e Grand Court, vistas no navegador), em relação ao comprimento: sola baixa e reta; biqueira baixa e redonda; parte mais larga a 1/3 da ponta, com cerca de 40%; arco mais fino; calcanhar oval; rampa só no cadarço; boca que desce no tornozelo e sobe atrás.
- Decisão: `tenis` gera o cabedal por seções ao longo do pé (`Forma`, tabelas `TENIS_*`), com biqueira, ilhoseiras, língua, cadarço cruzado com laço, forro e reforço no calcanhar. Antes eram anéis empilhados até o tornozelo, uma pirâmide.
- Desenho **próprio** (D-064): a lateral leva a onda do Ravi. Nada de três listras, logotipo ou foto da marca.
- Consequências: para caber nos 80 mil triângulos, a parte da bermuda sempre coberta pela camisa é apagada.

## D-076: lançador reto, segurado com a palma para baixo e puxado pelo lado

- Data: 2026-12-25
- Status: Aceita, com o cordão substituído pela D-080 e as mãos invertidas pela D-079; substitui a forma do lançador da D-061 e a pegada da D-069 (o punho fechado continua)
- Contexto: o usuário mandou a [foto de um lançador](https://i.ytimg.com/vi/Oi6zIM1lRiE/maxresdefault.jpg) e apontou que ele é reto, sem o cabo a 90° que fizemos.
- Decisão:
  - o lançador é uma **barra**: a mão fecha na ponta de trás, a bey fica sob a outra, e o cordão sai por essa ponta;
  - a palma fica **para baixo**, com os dedos por baixo do cabo, e o lançador fica **paralelo ao corpo**, na frente do peito;
  - a outra mão puxa a alça **pelo lado**, num arco em volta do ombro que termina atrás (D-074);
  - o visual segue a foto: chassi colorido embaixo, moldura escura, capa clara, hexágono e trava lateral. Desenho próprio, sem logotipo.
- Consequências: vale para todos os personagens, só com as cores próprias. Parado e andando, o lançador aponta para a frente; na comemoração, para cima.

## D-075: braço em repouso com o cotovelo para fora e a mão junto ao quadril

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário apontou que, parado, o cotovelo ficava colado no corpo e o antebraço abria para fora.
- Decisão: `braco_solto` calcula o braço pela anatomia: cotovelo afastado das costelas e apontando para trás, antebraço à frente e levemente para dentro, palma voltada para a coxa. Vale em `parado`, `andando` e no início de `preparo` e `comemorando`.
- Fonte: em pé e relaxado, as palmas se voltam para o corpo ([Radiopaedia](https://radiopaedia.org/articles/anatomical-position)); o ângulo de 5 a 15° do antebraço para fora só vale com a palma para a frente ([MedlinePlus](https://medlineplus.gov/ency/article/002316.htm)).

## D-074: lançamento com o corpo inteiro

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário pediu para estudar os lançamentos do anime (Shu Kurenai, 1ª temporada de Burst): não é só o braço que puxa.
- Observado nos vídeos: o corpo se fecha sobre o lançador; na puxada o tronco gira e se inclina, o braço que puxa termina esticado **atrás e acima**, o do lançador vai **para baixo e à frente**, com pernas abertas e joelhos dobrados; a pose é segurada. A [wiki](https://beyblade.fandom.com/wiki/Crux_Boost) descreve os braços formando um "X" (lido pelo resumo da busca).
- Decisão: `lancar` carrega (6 quadros), gira quadril, coluna e ombro em sequência (cerca de 50° no peito e 18° no quadril), solta a bey no quadro 11, no fim da descida do lançador, segura a pose até o 34 e relaxa. A cabeça continua olhando para a arena. Usamos os princípios do movimento, não a pose de assinatura do personagem (D-064).
- Consequências: os pés ficam plantados por cinemática inversa (`pernas_plantadas`), também em `pronto`, `assistindo`, `comemorando` e `festejando`. Antes, o pé da frente flutuava 6 cm na pose de lançamento. O clipe passa de 48 para 54 quadros.

## D-073: caimento da roupa por simulação de tecido

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário mostrou fotos de camiseta e bermuda no corpo e pediu o caimento pela física, com regiões mais largas e outras mais justas.
- Decisão: `scripts/blender/caimento.py` veste o personagem com o simulador de tecido do Blender. O corpo sustenta, a gravidade puxa e a rigidez à dobra define o tamanho das pregas: a camisa (malha) é mole, a bermuda (sarja) é mais pesada e rígida.
  - a simulação roda num **molde** com pontos a cada 12 mm, e a malha fina acompanha; direto nela, o tecido amassava como papel;
  - a camisa tem folga no busto e na manga e é mais justa na cintura (`CORTE_CAMISA`, `SOBRA_MANGA`); passa lisa por cima do peito e das escápulas, sem marcar o corpo;
  - a camisa desce até o quadril e a bainha fica justa nele, a 6 mm do que está embaixo (`QUEDA_CAMISA`, `_justar_barra`);
  - a bermuda aperta no cós e desce reta; as barras dobradas são mais rígidas;
  - costas em V, com as asas abaixo do braço, a lombar levemente para dentro e o sulco da coluna quase invisível sob o tecido.
- Consequências: a simulação acontece só ao gerar o modelo; no jogo não custa nada, e o tecido não balança com o movimento. A folga da bermuda (`folga.calca`) cai de 0,5 para 0,2.
- Fontes: caimento como equilíbrio entre peso e rigidez à dobra ([Plus Maths](https://plus.maths.org/comment/3159)); parâmetros de tecido ([PMC8584912](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8584912/), [manual do Blender](https://docs.blender.org/manual/en/dev/physics/cloth/settings/physical_properties.html)).

## D-072: comemoração com os braços em V, mãos bombando e pulinhos

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário mostrou uma foto de pódio e apontou que o braço erguido estava colado na cabeça e a pose final, congelada.
- Decisão: `comemorando` agacha, pula e abre os dois braços em V, com o lançador erguido como troféu e a outra mão aberta; emenda em `festejando`, em laço, com pulos baixos e leves e as mãos descendo e subindo, cada uma no seu tempo. As mãos ficam a mais de 28 cm do centro da cabeça.
- Consequências: a bacia passa a ter animação de posição (`pelvis`), usada para agachar e pular. A câmera recua para 4,9 m nesses clipes. O golpe de um braço só, anterior, sai.

## D-071: corpo com volume de músculo e orçamento de 80 mil triângulos

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário pediu para o corpo a mesma ideia do crânio: regiões que saltam e que afundam, como na anatomia (o antebraço é mais grosso logo abaixo do cotovelo do que no cotovelo e no pulso), com mais detalhe, textura e sombra.
- Decisão:
  - `musculos` (`scripts/blender/detalhe.py`) dá volume por posição no osso e lado do membro: antebraço, deltoide, bíceps, tríceps, coxa, joelho, panturrilha, escápulas e coluna. O personagem continua magro: o volume aparece no antebraço e na perna, e a roupa solta mostra só parte dele;
  - o tecido ganha malha mais fina e dobras mais fundas na axila, no cotovelo, na cintura e no gancho. Sai o alisamento de normais, que era do sombreamento em faixas e apagava as dobras;
  - o orçamento sobe de 60 para **80 mil triângulos** por personagem.
- Consequências: substitui o orçamento da D-067. Medido em 2026-12-25 com **dois** personagens de 75,7 mil triângulos lado a lado em Intel integrada (Arrow Lake): 16,7 ms por quadro (mediana) e 17,6 ms no percentil 95. Falta medir em máquina mais fraca e na tela de batalha.

## D-070: personagem 3D com luz e sombra reais, sem traço preto

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário pediu mais textura e detalhe (o cabelo por fios é o exemplo), linhas pretas bem mais suaves, aparência mais 3D e sombra que crie profundidade.
- Decisão:
  - material físico (`MeshStandardMaterial`) com rugosidade por peça, no lugar do sombreamento em faixas;
  - **sombra projetada** da luz principal (franja no rosto, queixo no pescoço, braço no corpo e no chão), luz de céu e chão, recorte por trás e reflexo suave do ambiente;
  - o traço `#0d1226` sai do personagem 3D: fica uma borda de 0,9 mm na cor escurecida da própria peça. O filete na cor do jogador continua, mais fino;
  - cabelo com textura e relevo de fios de cerca de 1 mm e fios soltos de geometria em cada mecha.
- Consequências: substitui, só no personagem 3D, o sombreamento em degradê curto da D-066 e o contorno escuro da D-022; retratos, menus e arena não mudam. Medido em 2026-12-25 na prévia, com um personagem, em Intel integrada (Arrow Lake): 16,7 ms por quadro (mediana) e 17,5 ms no percentil 95, ou seja, 60 quadros por segundo. Falta medir com dois personagens na tela.

## D-069: lançador e cordão são segurados com o punho fechado

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário mandou uma foto de alguém lançando e apontou que as mãos ficam em punho fechado. As do Ravi estavam meio abertas, com o polegar solto e o anel só encostado nos dedos.
- Decisão:
  - a mão do lançador fecha os quatro dedos no cabo, com o polegar por cima, em todas as animações;
  - a mão da puxada fecha o punho com o anel **em volta do indicador**, e o pulso se alinha ao cordão durante a puxada;
  - a bey é levada com os dedos fechados em volta dela, passando perto do peito, longe da mão do lançador;
  - as mãos ficam quase sem simplificação de malha (~4,8 mil triângulos), e os dedos são 22% mais grossos (`estilo.dedo`).
- Consequências: vale para todo personagem gerado, porque a pose é calculada do esqueleto (`fechar_maos`, `polegar_no_punho`, `gancho`). O Ravi vai a 59,7 mil triângulos, **no limite** dos 60 mil da D-067: detalhe novo exige cortar em outro lugar. Teste: `the hands hold the launcher and the ring in closed fists`.

## D-068: a bey viaja num estojo no braço do lançador, e o cordão é puxado na largada

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário pediu que ninguém ande com a bey na mão. Ela fica num estojo pequeno no braço, é tirada na hora da batalha e encaixada no lançador. Pediu também a animação de puxar o cordão.
- Decisão:
  - o estojo fica **sempre no braço oposto ao da mão que pega a bey**, ou seja, no braço do lançador (direito): a mão não alcança um estojo preso no próprio braço;
  - `preparo` (2,3 s): estica o braço do lançador, abre o estojo, tira a bey, encaixa por baixo, gira para travar e segura a alça. `pronto` mantém a pose na contagem;
  - `lancar` (1,6 s): recuo curto, puxada reta e rápida, o cordão estica, a bey se solta, cai e quica girando, e o cordão recolhe. Segue para `assistindo`, em laço;
  - a ideia do estojo é comum no gênero; a forma, as cores e o emblema de ondas são próprios do Ravi.
- Consequências: substitui, na D-065, a bey na mão esquerda e o "falta a puxada". Ossos novos: `estojo_tampa` e `cordao`. A bey fica a 72% do tamanho dentro do estojo e volta a 100% na mão. `lancar` e `assistindo` por enquanto só aparecem na prévia: a tela de batalha ainda não tem personagem 3D.

## D-067: camadas de detalhe e orçamento de 60 mil triângulos

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário achou o personagem liso e sem textura e pediu muito mais detalhe.
- Decisão: `scripts/blender/detalhe.py` soma quatro camadas: relevo do tecido (cor e mapa de normal), dobras esculpidas, sombra por vértice (oclusão, vincos, rubor, raiz do cabelo) e pespontos. O orçamento sobe de 24 para **60 mil triângulos** por personagem.
- Consequências: substitui o orçamento da D-064. O `.glb` do Ravi foi de cerca de 0,6 para 2,5 MB. **O desempenho em GPU integrada ainda não foi medido**; se faltar quadro, o primeiro corte é nas mechas.

## D-066: o turnaround aprovado é a referência do Ravi, com nota mínima 9

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário mandou imagens de frente, lado, costas e perfil de como o Ravi deve ficar, e pediu para avaliar, dar nota e ajustar até chegar a 9 ou mais.
- Decisão: cada rodada compara o modelo com o turnaround, lado a lado e no mesmo tamanho. As imagens ficam fora do repositório e não viram textura. A sombra passa de 2 tons para um degradê curto. Correções de anatomia pedidas: a mandíbula desce da orelha e dobra embaixo, na altura da boca, com o volume do maxilar para fora formando a quina vista de frente; toda junção é arredondada, como carne e pele sobre o osso, sem quina nem ponta; o pescoço é largo (cerca de 70% do rosto); crânio e pescoço se ligam numa curva só, sem linha extra, e o cabelo raspado desce em diagonal até uma ponta suave na nuca.
- Correção de anatomia do nariz (pedida depois): o dorso começa ao lado dos olhos, abaixo da sobrancelha, e desce reto até a ponta; nariz que só aparece abaixo dos olhos vira caroço.
- Correções de volume da cabeça (pedidas depois): o crânio é mais cheio acima da orelha, curva para dentro e acaba na altura do lóbulo, acima da linha do maxilar; o olho fica dentro da órbita, atrás da sobrancelha e da testa; o rosto não é plano: maçãs, boca e queixo saltam, bochechas e têmporas afundam.
- Consequências: vale a nota do usuário. Mandíbula, nuca, nariz, olhos e bochechas têm teste de regressão.

## D-065: ritual do lançamento: uma mão no lançador, a outra encaixa a bey e pega o cordão

- Data: 2026-12-25
- Status: Aceita, com a posição da bey e a puxada substituídas pela D-068
- Contexto: o usuário apontou que, com o lançador numa mão, a bey deve estar na outra, e descreveu a sequência.
- Decisão: a bey fica na mão esquerda parado e andando. No clipe `preparo` (2,2 s), o braço do lançador vai à frente e fica firme, a esquerda encaixa a bey por baixo, gira para travar, desce e segura a alça do cordão; `pronto` mantém essa pose na contagem. Toca ao travar a escolha e ao chegar ao prato.
- Consequências: a bey tem osso próprio (`bey`). O braço do lançador chega a 84% do comprimento, e não 100%, porque a outra mão precisa alcançar a parte de baixo. Pesquisa: guias e regras confirmam bey presa antes da contagem, lançador nivelado, puxada reta e soltura no fim da contagem ([guia](https://grandavehousing.calpoly.edu/news/beyblade-x-mastering-the-ripcord), [regras da WBO](https://cdn.shopify.com/s/files/1/1704/1809/files/wborules.pdf)); a posição dos braços é a pedida pelo usuário. Falta a puxada do cordão na largada.

## D-064: personagens 3D originais, com crânio em proporção real; piloto Ravi Torrente

- Data: 2026-12-25
- Status: Aceita, com o orçamento substituído pela D-067 e o "só originais" pela D-085
- Contexto: o piloto 3D copiava um personagem de terceiros (D-059). O usuário pediu crânio com proporção documentada, pescoço, mais detalhe, mechas e textura, e aprovou trocar o piloto por um personagem original.
- Decisão:
  - os personagens 3D são **originais**; o piloto é o **Ravi Torrente** (ficha em [`PERSONAGENS.md`](../jogo/PERSONAGENS.md)), e o modelo anterior saiu do jogo;
  - o crânio sai de `scripts/blender/proporcoes.json`: médias do NIST (1977) para meninos de 13,5 a 14,5 anos, índice cefálico e índice facial de Martin e Saller. Cada personagem escolhe um tipo; o anime só encurta o rosto (`rosto`) e aumenta a cabeça (`cabecas`);
  - texturas próprias, pintadas por código no gerador;
  - o orçamento sobe de 15 para **24 mil triângulos** por personagem, por causa das mechas;
  - a aparência é validada no Chrome do usuário, em `/design-system/personagens-3d`, a cada rodada.
- Consequências: substitui o piloto da D-059. O Ravi ainda não está no elenco jogável: faltam bey, retrato e falas próprios. Até lá a seleção usa os retratos 2D. O desempenho com 24 mil triângulos ainda não foi medido em GPU integrada.

## D-063: animação e luz seguem os 12 princípios e a luz de três pontos

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário pediu para pesquisar o manual de animação feito dentro da Disney e aplicar sempre as regras de movimento, luz e sombra.
- Decisão: [`ANIMACAO.md`](../personagens-3d/ANIMACAO.md) é a referência. Movimento segue os 12 princípios de Frank Thomas e Ollie Johnston; luz segue os três pontos (principal, preenchimento e recorte), porque os princípios não trazem regra técnica de luz.
- Consequências: toda animação ou cena 3D passa pela lista de conferência antes de ser dada como pronta. Os valores de luz ficam em `LUZ` (`src/content/personagens-3d.js`), com teste.

## D-062: documentação sempre atual e processos mapeados em esteiras

- Data: 2026-12-25
- Status: Aceita
- Contexto: o usuário pediu que todo comando dado atualize a documentação e que os processos sejam mapeados, para criar mais rápido com a mesma qualidade.
- Decisão: todo pedido atualiza os docs atingidos no mesmo commit, e toda criação que se repete tem uma esteira em [`PROCESSOS.md`](PROCESSOS.md). O card do personagem segue a esteira 3:4 com o Gemini, definida pelo usuário.
- Consequências: `tests/docs.test.js` falha se um doc ficar fora da lista do `CLAUDE.md`, se um doc listado não existir ou se um comando `npm run` citado não estiver no `package.json`. O teste não garante que o texto esteja certo: isso continua na revisão.

## D-061: um lançador padrão para todos os personagens, mudando só as cores

- Data: 2026-12-25
- Status: Aceita, com a forma do lançador substituída pela D-076
- Contexto: o usuário pediu um lançador de cordão único para todos os personagens, ajustando apenas as cores, e indicou como referência um modelo do Cults3D ("Beyblade X Custom Winder Launcher"). A página recusou a leitura automática (403) e a licença não foi confirmada.
- Decisão: o lançador é uma peça de **desenho próprio**, em `scripts/blender/lancador.py` (corpo hexagonal, cabo inclinado, cordão dentado com alça, 688 triângulos). Cada personagem define só as cores `lancador` (corpo) e `lancador_detalhe` (detalhes e alça). O arquivo do Cults3D não foi baixado nem copiado.
- Consequências: falta ligar a peça ao gerador de personagens (`personagem.py`), que ainda usa o lançador simples. Prévia: `blender -b --python scripts/blender/lancador.py -- saida.png "#corpo" "#detalhe"`.

## D-060: todo personagem 3D é comparado com a imagem de referência

- Data: 2026-12-25
- Status: Aceita (pedido do usuário)
- Decisão: a cada mudança no modelo, comparar o resultado com a arte oficial, **encontrar os principais pontos que destoam** e corrigir, antes de dar por pronto. Repetir em rodadas, com nota de 0 a 10, **até passar de 8**; a nota que vale é a do usuário. O passo a passo está em `docs/arte/ART.md`.
- Motivo: o Tyson foi dado como pronto cedo demais várias vezes (corpo forte, roupa colada, rosto realista, boné cortado pela câmera); a comparação teria mostrado isso antes.

## D-059: personagens 3D gerados por script no Blender, primeiro na seleção e na entrada

- Data: 2026-12-25
- Status: Aceita (em andamento)
- Contexto: o usuário pediu para começar a reestruturar os personagens em 3D e escolheu de onde vêm os modelos, onde aparecem primeiro e o piloto.
- Decisão:
  - os modelos são **gerados por script Python no Blender sem tela**: corpo e esqueleto do MPFB (D-057), mais cabelo, roupa e cores do README de cada personagem, em estilo anime; o script fica versionado e o usuário pode ajustar à mão depois;
  - aparecem primeiro na **seleção de personagem** (no lugar do retrato) e na **entrada na arena** (no lugar dos sprites do GBA, D-052); arena e batalha em 3D ficam para depois (D-006);
  - **piloto: Tyson**, para acertar o fluxo antes dos outros 9.
- Consequências:
  - `scripts/blender/personagem.py` + `personagens-3d.json` (cores e corpo de cada um) geram o modelo; `npm run art:personagens3d` acha o Blender, gera e otimiza (`art:3d`), que também escreve `public/3d/personagens/index.json`. O `.glb` otimizado é versionado (arte própria CC0, e o CI não tem Blender); a saída intermediária em `assets/3d/` não;
  - no jogo, `src/render/personagem-3d.js` (Three.js imperativo: sombreamento em 3 faixas, contorno `#0d1226` por casca invertida, luz de cima à esquerda e de recorte na cor do jogador) e `src/components/game/personagem-3d.jsx` (cai na arte 2D sem modelo ou sem WebGL); a lógica pura (animação por etapa, fase do passo pela distância, virada) em `src/content/personagens-3d.js`;
  - Tyson v1 (10 756 triângulos) foi reprovado pelo usuário ("está ruim o Tyson"): corpo de adolescente realista, cabeça pequena, roupa colada. A **v2 foi conferida com a arte oficial do G-Rev** (Beyblade Wiki, `File:TysonGRev.jpeg`): 1,55 m (12–13 anos, a idade da dublagem no G-Rev; a wiki não dá altura nem peso oficiais), corpo magro, cabeça 1,28× (proporção de anime, ~5,5 cabeças), pernas um pouco mais longas, pés e mãos maiores; boné azul com a parte de trás vermelha, cabelo volumoso com pontas para os lados e para trás, franja até os olhos e rabo longo; olhos vinho (cor do V-Force e G-Rev); jaqueta vermelha curta com gola branca grande e manga dobrada até o cotovelo; camiseta amarela solta até o quadril; luva azul sem dedos; jeans azul-acinzentado largo; lançador na mão direita. 11 436 triângulos, 273 KB;
  - v3, de novo pelo usuário ("a roupa está colada no corpo e ele está parecendo forte demais"): o corpo do MPFB ia atlético (`proportions` 1,0 é o "ideal" musculoso; agora 0,5, `muscle` 0,1, `weight` 0,3) e a roupa só inflava ao longo da normal, copiando cada músculo. Agora a roupa **cai como pano**: em volta de cada osso a seção se aproxima de um tubo (raio puxado para o maior do trecho, `roupa.folga` por peça) e é suavizada; o lado de dentro (virilha, axila) fica no corpo para os tubos não se cruzarem. Travado em teste (`tests/personagens-3d.test.js`). Depois ("peitos grandes igual mulher", "deixa a camisa descolada"): o tubo em volta do tronco arredondava o peitoral e marcava a cintura; agora a camiseta e a jaqueta **caem reto do peito** (`cair`: em cada ângulo, nunca mais perto do corpo do que acima; `pendurar`: frente lisa, sem sulco entre os peitorais);
  - v4 ("o rosto não está fiel, tem muito erro"): **cabeça própria** no lugar da realista do MakeHuman, com o rosto desenhado na superfície, cabelo em poucas mechas grandes, tênis como peça própria e o lançador apontado para a frente. "Até agora esse foi o melhor Tyson" (usuário). A câmera cortava o topo da cabeça: o enquadramento (`ENQUADRAMENTO`) agora é conferido em teste contra o `.glb`;
  - v5, rodadas de comparação da D-060: cabeça maior (~4,7 cabeças), cores medidas na arte (cabelo azul-petróleo, jaqueta carmim, camiseta amarelo-claro), boné visível, gola vermelha com forro branco, barras soltas (`barra_solta`), dobras no jeans (`dobras`), boca aberta, lançador pequeno com a bey, mãos fechadas e braços por cinemática inversa (`mirar`). Achado: na entrada ele **deslizava parado**, porque `setFase` pausa o relógio e a transição de `parado` para `andando` nunca terminava; corrigido e travado em teste;
  - v6 ("tem muito para melhorar", "o tronco está muito largo; é um atleta de atletismo do ensino médio, com pouco músculo"): **biotipo do Tyson = corredor de colegial**, com ombro e tronco estreitos, cintura ~1,1× a largura da cabeça (na arte, 1,07×; estava em 1,3×) e pernas longas; o tubo da roupa no tronco virou elipse, porque o círculo fazia um barril. Render em **dois tons limpos** (base e sombra) com normais suavizadas na roupa (`alisar_normais`), mechas claras no cabelo e filete na cor do jogador só em volta da silhueta. Achados: luz por trás com material em faixas tinge a frente inteira; duas cascas com o mesmo texto de `onBeforeCompile` dividem o programa no three se não tiverem `customProgramCacheKey`;
  - **Posição final = pose de lançamento do anime** (pedido do usuário): animação `pronto` (pernas abertas, joelhos dobrados, tronco para a frente, lançador apontado na altura do peito com a outra mão na corda). É a pose ao travar na seleção e ao chegar à borda do prato na entrada; `comemorando` fica para a vitória;
  - achados: o MPFB cria em decímetros com escala 0,1 no objeto (o contorno sumia; a escala é aplicada antes de exportar) e limpar os materiais depois de gravar a malha zera o material das faces;
  - o jogo 2D continua funcionando; sem o `.glb` de um personagem, a tela cai no retrato e nos sprites de hoje. Testes em `tests/personagens-3d.test.js`, `tests/modelos-3d.test.js` e `tests/blender.test.js`.

## D-058: bibliotecas 3D (`three`, `@pixiv/three-vrm`, glTF Transform) e `npm run art:3d`

- Data: 2026-12-25
- Status: Aceita
- Contexto: depois da D-057, o usuário perguntou se havia bibliotecas para ajudar com os modelos 3D na stack web e pediu para instalar as recomendadas.
- Decisão:
  - **`three`** (motor 3D do render futuro, D-006) e **`@pixiv/three-vrm`** (carrega modelos VRM do VRoid, caso ele seja escolhido como substituto do Ready Player Me), como dependências do jogo; ficam paradas até o render 3D começar;
  - **glTF Transform** (`@gltf-transform/core`, `extensions`, `functions`) e **`meshoptimizer`**, como dependências de desenvolvimento, no script `npm run art:3d` (`scripts/otimizar-3d.js`): lê `assets/3d/<categoria>/<slug>/<slug>.glb`, remove o repetido e o que não é usado, simplifica só o que passar de 15 mil triângulos, reduz as texturas a 1024 px em WebP (com o `sharp` que já existia) e comprime a malha com meshopt, gravando em `public/3d/<categoria>/<slug>.glb`; sai com erro se algo continuar fora do orçamento;
  - **sem a CLI** `@gltf-transform/cli`: ela trouxe 3 vulnerabilidades moderadas pelo parser de linha de comando (`caporal` → `glob` → `minimatch`); as bibliotecas fazem o mesmo sem elas;
  - **sem `@react-three/fiber`**: o 3D continua num renderer imperativo que só lê o estado da simulação, como o `ArenaRenderer` (ARCHITECTURE §2).
- Consequências: testes em `tests/modelos-3d.test.js` (arquivos planejados, orçamento, simplificação só acima do limite, compressão meshopt). Verificado de ponta a ponta: um modelo de 28 800 triângulos (522 KB) saiu com 14 249 (48 KB) e o `GLTFLoader` do Three.js, com o `MeshoptDecoder` e o plugin VRM, leu o resultado. Justificativas em [`SECURITY.md`](../tecnico/SECURITY.md#dependências); fluxo em [`ART.md`](../arte/ART.md#otimizar-para-o-jogo-npm-run-art3d).

## D-057: MakeHuman (MPFB2 no Blender) para os corpos 3D; Ready Player Me descartado

- Data: 2026-12-25
- Status: Aceita (substituto do Ready Player Me em aberto)
- Contexto: o usuário pediu para instalar o **MakeHuman** (gerador paramétrico de corpos humanos, livre) e o **Ready Player Me** (SDK de criador de avatares 3D para Unity, Unreal e Web/Three.js) e documentar os dois, lembrando que a stack é web (Electron + Next.js, D-004; render 3D futuro, D-006). Na pesquisa, o Ready Player Me foi comprado pela Netflix (19/12/2025) e a plataforma pública, com o criador, as APIs e os SDKs, foi desligada em 31/01/2026; o SDK de Unity está arquivado.
- Decisão:
  - **MakeHuman pela versão atual, o add-on MPFB2 do Blender**, escolhido pelo usuário. É **ferramenta de arte**, instalada na máquina e fora do repositório e do `package.json`: o jogo nunca carrega o MakeHuman, só os modelos exportados dele. O Blender exporta `.glb` (glTF 2.0), o formato que o Three.js carrega (`GLTFLoader`);
  - licença: código do MakeHuman AGPL e do MPFB GPL, o que não afeta o jogo (não distribuímos nem ligamos o código deles); os **assets e os modelos exportados são CC0**, então podem ir para o git e para o `.exe` como arte própria (D-008);
  - **Ready Player Me fica fora**: não há mais o que instalar. O usuário pediu a pesquisa de um substituto que sirva à stack web; a comparação está em [`ART.md`](../personagens-3d/PERSONAGENS_3D.md) e a escolha vira decisão própria.
- Consequências: passo a passo, regras dos modelos e a comparação em [`ART.md`](../personagens-3d/PERSONAGENS_3D.md); a ferramenta e o motivo de não ser dependência em [`SECURITY.md`](../tecnico/SECURITY.md#ferramentas-de-arte-fora-do-packagejson). Nada muda no jogo 2D até o render 3D (D-006) começar.

## D-056: cenários com marcos de cada lugar e o nome na tela

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário achou os cenários simples demais: "nunca sei em que cenário realmente estou".
- Decisão: cada cenário ganhou marcos que o identificam de relance, desenhados em código e grandes o bastante para aparecer nas bordas: piscina (deck com espreguiçadeiras, escada de inox, trampolim, raias, boias), parque (lago com cachoeira e patos, caminho em volta, bancos, postes, árvores), terraço (caixa d'água, saídas de ar, antena, a cidade lá embaixo, vento), BB Shop (prateleiras com caixas de beys, balcão com caixa registradora, tapete), becos de Hong Kong (paredes de tijolo com letreiros de neon, lanternas, caixotes, poças), torres da China (telhado de telhas com cumeeiras e beirais dourados, lanternas, o vazio nos cantos), lago Baikal (rachaduras, margem com neve e pinheiros), prato de gelo da final (rinque, arquibancada com plateia), praia (mar com espuma, guarda-sol, toalha, coqueiro, pegadas) e BEGA (telões, anel de LED, refletores, plateia). Sobra mais chão em volta do prato (margem 80 → 130 mm) e, nos primeiros 3,5 s da partida, o canvas mostra o nome do lugar, o episódio e a regra.
- Consequências: `src/render/cenario-fundo.js` e `drawTitulo` em `src/render/arena-renderer.js`; a miniatura da escolha do estádio e a entrada na arena (D-050) passam a mostrar os mesmos marcos.

## D-055: playlists de música por tela, sem repetir a mesma faixa

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu que a mesma música não se repita sempre: playlist de batalha com mais de uma faixa, playlist da escolha de personagens etc., e que a abertura também possa tocar na batalha.
- Decisão: `src/audio/playlist.js` (puro) define as playlists por contexto — `inicio` (abre com a abertura), `menus`, `selecao`, `batalha` (com a abertura) e `decisiva` (abre com o tema tenso) — e `proximaFaixa` sorteia a próxima sem repetir a anterior. `src/audio/music.js` toca uma faixa por vez, sem laço: quando acaba, toca a próxima da mesma playlist; arquivo faltando pula para a próxima. A casca escolhe o contexto pela tela; a batalha troca para `decisiva` no 1 a 1. Substitui o laço de uma faixa só da D-030/D-038.
- Consequências: testes em `tests/playlist.test.js`; mapa das faixas em [`AUDIO.md`](../arte/AUDIO.md#músicas-de-fundo-d-030).

## D-053: giro como vida, lado do golpe, pisão, inclinação e Engine Gear

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu (pela outra sessão), pensando em física: a batalha durar mais, com o giro como barra de vida (o tempo gasta pouco e os choques gastam mais); a força do impacto depender do giro, do peso e da aceleração; golpe pelas costas tirar mais e de frente menos, dividido entre os dois; golpe pulando em cima empurrar para longe e desequilibrar; a bey ter uma inclinação que define o movimento; e o Engine Gear recuperar 40% do giro (60% na ataque), demorar a recarregar e, depois de usado, o giro gastar um pouco mais rápido.
- Decisão:
  - **giro como vida:** perda à toa 0,011 → 0,006 por segundo (parada, a bey dura 2 a 3 minutos); o choque é o que mais gasta;
  - **força do golpe:** o dano que uma bey causa escala com a parte da massa dela no choque e, em 25%, com o giro dela; a velocidade (aceleração da investida) já entra no impacto. Com peso maior no giro, o playtest mostrou bola de neve: quem perdia giro primeiro batia cada vez mais fraco e perdia sempre;
  - **lado do golpe (`HIT_ANGLE`):** pelas costas (o alvo já andava para longe de quem bate) até +60%; de frente até −30%, e o dano das duas se aproxima da média. Medido com as velocidades de antes do empurrão (o teste achou que medir depois invertia o lado);
  - **pisão (`STOMP`):** cair do pulo em cima da outra empurra pela massa de quem cai, tira giro e inclina muito o eixo dela; contra o escudo, conta como uma pancada forte;
  - **inclinação (`TILT`):** cada bey tem um desvio do eixo, somado à inclinação da rampa. A ponta rola de lado em relação a essa inclinação, no sentido do giro (sem desvio, é a órbita de sempre; com desvio, a bey vai para onde foi empurrada). Choques e pisões inclinam na direção do empurrão; o giro endireita o eixo (efeito giroscópico, mais rápido com mais giro); inclinada, a bey perde tração e a borda raspa e gasta giro;
  - **Engine Gear (`ENGINE_GEAR`):** +40% de giro (+60% na ataque), recarga de 30 s e, até o fim da rodada, perda de giro ×1,3;
  - recalibrado pelo playtest: dano por impacto `0,00007/S`; crítico ×6,2. Medido (20 partidas): ataque afobada 0% contra a defesa, precisa 35%; espelho 45%; rodada com investidas ~24 s (antes ~19 s); CPU × CPU ~35 a 45 s.
- Consequências: testes em `tests/fisica-giro.test.js` (Engine Gear e recarga, gasto maior depois, giro dura parado, costas × frente na mesma aproximação, pisão, inclinação que move e endireita). O playtest passou a alternar quem fica defasado no espelho, e `playtest` e `cpu:duelo` aceitam `TUNE` para testar valores sem mexer no código.

## D-052: entrada na arena mais realista e seleção com bey e arena aleatórias

- Data: 2026-10-25
- Status: Aceita (usa a D-047 e a D-050)
- Contexto: o usuário pediu a animação dos personagens indo para o estádio mais realista e reclamou que aparecia só um círculo, com os personagens parando em cima da arena e não ao lado. Também pediu a "foto do lugar" na escolha do estádio e a bey aleatória na seleção.
- Decisão:
  - **entrada** (`src/game/walk-in.js`, pura, e `walk-in.jsx`):
    - o estádio de verdade (`desenharEstadio`, D-050) deitado em perspectiva;
    - os dois entram pelas laterais andando de lado com os quadros do GBA (P1 espelhado, porque os quadros olham para a esquerda) e **freiam** até parar ao lado do prato, virados para ele;
    - o quadro da caminhada segue a **distância andada**, não o relógio, então o pé não escorrega; um pulinho no meio do passo e uma sombra no chão; a câmera recua devagar;
    - no fim, os retratos (PS1 "bravo" ou o retrato do jogo) cruzam a tela com o VS. São ~4,8 s no total;
  - **arena aleatória** sorteada na própria seleção, entre os cenários do anime, para a entrada mostrar o mesmo lugar da batalha; só fica `aleatoria` se não houver cenário na lista;
  - **miniaturas da escolha de arena** com o mesmo desenho do estádio (chão do lugar + prato), um canvas por card;
  - **bey aleatória**: última opção do carrossel de quem tem mais de uma bey ("?", "Sorteia uma das N"); vai como `b=aleatoria` e a batalha sorteia (D-047).
- Consequências: `walkInFrame` (caminhada de costas) sai de `src/content/gba.js`; testes em `tests/walk-in.test.js` e `tests/select-state.test.js`.

## D-051: CPU que raciocina e CPU × CPU por comando

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu que a CPU raciocine (ataque, defenda, ative o Engine Gear e a fera bit, escolha como se mover) e que dê para pôr duas CPUs para batalhar só por comando, para testar e mapear o comportamento e os pontos de melhoria.
- Decisão: `src/sim/ai.js` (`createCpu({ slot, nivel, seed })`), pura e determinística, com sorteio próprio: a cada olhada escolhe uma intenção (fera, Engine Gear, defender, esquivar, carregar/investir, rondar ou segurar o centro), registrada com o motivo em `log`; níveis 1 a 5 mudam reação, precisão no estalo, mira, ousadia, defesa e lançamento. A batalha usa a CPU no P2 em 1 × CPU e arcade (`cpuNivel`, padrão 3); no treino o P2 é um boneco. `npm run cpu:duelo` joga CPU × CPU sem tela e imprime o relatório com pontos de melhoria. Achado no caminho: o loop da batalha apagava as bordas de todos os comandos nos ticks extras do frame, o que perderia o aperto do lançamento da CPU; agora só as do controle.
- Consequências: [`IA.md`](../jogo/IA.md) (raciocínio, níveis, medições, pontos de melhoria); testes em `tests/ai.test.js` (determinismo, lançamento, usa ataque/defesa/fera/Engine Gear, nível alto solta mais no estalo, defende a investida).

## D-050: estádio de verdade para a entrada na arena e a escolha do estádio

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário reclamou que na entrada na arena aparece só um círculo, e não a arena de verdade (com o fundo da tigela), e pediu a "foto do lugar" na escolha do estádio em vez da cor.
- Decisão: `src/render/estadio-preview.js` exporta `desenharEstadio(canvas, cenario)`, que desenha parado, com o mesmo render da batalha, o chão do cenário e o prato (tigela funda, curvas de nível, parede, bolsos). A "foto" de cada lugar é esse desenho próprio (nenhum quadro do anime). A entrada na arena e a grade de estádios são telas da outra sessão, que passam a usar a função e põem os personagens nas laterais do prato.
- Consequências: `ArenaRenderer.desenharParado()` (sem beys).

## D-048: encostar já dá dano, faísca e empurra; escudo gasta no contato

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu (pela outra sessão) que as beys, só de relar, já tirem giro, soltem faísca e empurrem a outra, e que com o escudo levantado o contato também o gaste.
- Decisão: quando as beys se sobrepõem sem velocidade de aproximação (raspão), o atrito das bordas girando tira giro de cada uma (`rubDamage` × giro médio, por tempo de contato), empurra uma para longe da outra pelo giro (`rubPush`, dividido pela massa) e solta o evento `contato` (faísca pequena, sem som nem vibração, no máximo a cada 0,08 s). Choque abaixo do limiar de "hit" também solta `contato`. Com o escudo levantado, o raspão gasta a vida dele por tempo (`SHIELD.contactWear`, 18% por segundo encostado) e qualquer pancada tira no mínimo 6% de `perHit`; a regra de duas pancadas fortes da D-042 continua.
- Consequências: testes em `tests/critico.test.js` (raspão tira giro, afasta e solta faísca; escudo gasta encostado). Playtest dentro do esperado.

## D-049: lançamento no ritmo, estilo Beyblade Burst app

- Data: 2026-10-25
- Status: Substituída por D-135; era: Aceita (implementada em 2026-10-25: `src/sim/launch.js`; ver LAUNCH.md)
- Contexto: o usuário pediu para trazer o lançamento do Beyblade Burst app ("acertar o local exato no clique e ir aumentando a energia final"), pesquisado na web e documentado.
- Decisão: mira do ponto de entrada na contagem; 10 batidas com um anel que se fecha sobre a bey e janela que estreita (±110 → ±45 ms); Perfeito +10%, Bom +6%; **8 Perfeitos = Lançamento Perfeito** com giro 1,1 (acima do máximo, como no app); erros entortam o lançamento; o lançamento antecipado do GBA solta na hora sem energia; ripcord e lançador dão efeitos pequenos para o lançamento não decidir a partida. Detalhes, contrato com o sim e fontes em [`LAUNCH.md`](../jogo/LAUNCH.md).
- Consequências: substitui a barra em triângulo de um aperto (`src/sim/match.js`); testes listados em LAUNCH.md.

## D-047: bey aleatória na seleção

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu a opção "aleatório" também na escolha das beys.
- Decisão: `b1`/`b2` aceitam `aleatoria`; a página da batalha sorteia uma das beys **do próprio personagem** (`src/content/sorteio.js`, `sortearBey`), no servidor, para a bey não mudar entre o HTML e a hidratação. A opção "Aleatória" no carrossel de beys é da tela de seleção (outra sessão), que só precisa mandar `b1=aleatoria`.
- Consequências: testes em `tests/sorteio.test.js`.

## D-046: retratos do G-Revolution da wiki para quem não está no PS1

- Data: 2026-10-25
- Status: Aceita (completa a D-033 e a D-040)
- Contexto: depois dos retratos do PS1 (D-040), Tala, Bryan, Brooklyn, Lee e Robert continuavam com o retrato próprio. O usuário pediu para buscar na web a aparência deles e trazê-la para todos ficarem com a aparência real.
- Decisão:
  - `scripts/retratos-wiki.js` (`npm run art:wiki`) baixa pela API da Beyblade Wiki a arte do G-Revolution de cada um: arte oficial do Lee, do Tala e do Bryan; wallpaper oficial do Brooklyn; um quadro do anime do Robert (a wiki não tem arte oficial dele no G-Rev). Recorta o busto em 4:5, tira o fundo e amplia para 512×640;
  - fundo: preenchimento a partir das bordas, por cor parecida (fundo branco) ou por teste de cor (fundo estampado azul do Brooklyn, parede verde do Robert), parado pelo contorno escuro do anime;
  - **raster embutido em vez de vetor:** traçar imagens tão pequenas (160–340 px) deu 2–4 MB de ruído por retrato. O PNG ampliado com Lanczos vai dentro de um `retrato.svg` (~0,4–0,6 MB), então o caminho `retrato(slug)` não muda;
  - como na D-033, tudo fica em `assets-usuario/` (fora do git) e o `sync-art` põe o retrato no lugar do próprio; apagar `assets-usuario/personagens/vetor/<slug>.svg` volta ao retrato próprio.
- Consequências: o recorte e o fundo de cada um estão em `RETRATOS_WIKI` (versionado, só nomes de arquivo e números). Robert sai de um quadro do anime, com resto de parede no canto; trocar por arte oficial quando aparecer. Passo a passo em [`ART.md`](../arte/ART.md#retratos-do-g-revolution-da-wiki-d-046).

## D-045: sem burst; só vitória por giro e por ring out

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário lembrou que neste jogo (era Bakuten Shoot) não existe burst: só vitória por resistência e por tirar da arena.
- Decisão: a simulação não tem mais burst (estado, chance por impacto e finalização); a rodada acaba por **parada** (giro), **decisão** (mais giro quando o tempo acaba), **fora** (ring out) ou empate. Sem o burst, o playtest mostrou que o ring out tinha ficado impossível: ao baixar o ritmo (D-041), a velocidade de saída não acompanhou e a da borda ficou acima do teto de velocidade. As duas foram escaladas na mesma proporção (bolso 260 → 200, borda 650 → 500, ×S). Contra a defesa no centro (fisicamente difícil de tirar: subir da metade da tigela até a borda pede ~1,6 m/s), o crítico vence tirando giro: ×4 no alvo e quem acerta sente 40% do choque.
- Consequências: medido (20 partidas): ataque afobada 0% contra a defesa, precisa 55%. Testes: o de finalizações não aceita mais `burst`; nos testes, "tirar a outra bey do palco" usa o estado `out`. A API ainda aceita `burst` no histórico, para não invalidar partidas antigas.

## D-044: sem barra de abas; o jogo ocupa a tela inteira

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu para tirar o cabeçalho com Início, Personagens e Batalha no topo, que fazia o jogo parecer um site.
- Decisão: a casca (`game-shell.jsx`) não tem mais cabeçalho nem a troca de aba por L1/R1 (Q/E); o jogo ocupa a janela inteira (`h-dvh`) e cada tela tem a própria navegação de jogo: ✕ avança, ○ volta, Options pausa (a pausa da batalha sai para a seleção). A casca guarda só a abertura e a música de cada tela. As telas que descontavam a altura da barra (`calc(100dvh - 3.5rem)`) passaram a `h-dvh`, inclusive as da outra sessão (só essa classe). As skills instaladas não têm nada específico de jogo para isto; a regra veio do D-022 (nada de "cara de app").
- Consequências: substitui a parte de abas da D-025 (`dev:all` continua abrindo o jogo no Electron).

## D-043: playtest automático e empurrão do choque limitado pela física

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu um md para eu testar o jogo jogando e achar falhas básicas, sempre pensando em física e em como as coisas deveriam se comportar.
- Decisão:
  - [`PLAYTEST.md`](../jogo/PLAYTEST.md) com os princípios de física (momento, energia, gravidade na tigela, atrito, giro, tipos, colisão) e o roteiro do playtest na tela; `npm run playtest` (`scripts/playtest.js`) joga partidas com jogadores roteirizados (`nada`, `afobado`, `preciso`), confere invariantes a cada tick (NaN, fora da arena, giro fora de 0–1, velocidade absurda, beys atravessadas) e expectativas de equilíbrio por tipo e por cenário;
  - o primeiro playtest achou um erro de física: o crítico multiplicava o empurrão inteiro e jogava a defesa a ~3,5 m/s, mais rápido do que o ataque chegou. O empurrão de cada bey agora é limitado pela parte do impulso que cabe a ela (conservação do momento) mais um empurrão normal do giro; no crítico, o giro no ponto certo rende até 1,6× essa parte (`CRITICAL.pushShare`). Para o crítico continuar valendo sem inventar energia, ele tira mais giro do alvo (×3) e quem acerta sente metade do choque (`CRITICAL.selfDamage`);
  - medido depois (20 partidas): ataque afobada vence a defesa em 5%, a precisa (quadro a quadro) em 40%; parada, 0%.
- Consequências: o evento `hit` leva o empurrão de cada bey (`empurrao`); regressão em `tests/critico.test.js`, confirmada falhando sem a correção. Rodar o playtest depois de mexer em física ou regras.

## D-042: escudo com vida, que segura o desgaste e quebra como vidro

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu que, ao bater numa bey de escudo levantado, só quem atacou sofra o desgaste; que o escudo tenha vida, aguente duas pancadas e quebre com animação de vidro e som; e que recarregue quando não usado, bem devagar. Também pediu que toda correção ganhe teste de regressão (registrado no `CLAUDE.md`).
- Decisão:
  - com ○ segurado e o escudo inteiro, a bey que defende **não perde giro no choque**; quem bateu perde normalmente;
  - o escudo tem vida 0–1 (`SHIELD`): cada pancada tira até 0,5 pela força (forte = `strongImpact` ou mais), então **duas pancadas fortes quebram**; um crítico tira em dobro e quebra sozinho; choque fraco só arranha;
  - quebrado, ele cai na hora e não levanta até recarregar 25%; fora de uso, recarrega 3% por segundo (~33 s do zero ao cheio);
  - visual: o hexágono fica mais transparente e racha conforme perde vida; ao quebrar, 18 cacos de vidro saem girando com um clarão e o aviso entra depois deles; som de vidro sintetizado (`src/audio/sfx.js`, ruído agudo + tilintar); painel com a barra "Escudo".
- Consequências: testes em `tests/critico.test.js` (sem desgaste com escudo, quebra na segunda pancada, não levanta quebrado, recarrega).

## D-041: ritmo mais lento, giro gasto nos choques e golpe crítico difícil

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário achou a batalha rápida demais e notou que a ataque tinha 0% de chance contra a defesa. Pediu golpes críticos, feitos de maneira exata (ponto e momento do choque), para a ataque poder vencer a defesa só com jogo muito bom; e que, depois de atacar, a bey que volta a correr em volta gaste pouco giro, com os choques sendo o maior desgaste.
- Decisão:
  - **ritmo:** `maxSpeed` 650 → 500 e investida 430 → 360 (×S); perda de giro parada 0,018 → 0,011 por segundo, investida 0,03 → 0,01; o choque vira o maior gasto (força do impacto + atrito de contato `contactDamage`); burst só acima de 450 (×S) de impacto;
  - **crítico (`CRITICAL`):** soltar ✕ até 0,08 s depois do estalo da carga cheia arma a investida perfeita por 0,35 s. Ela só vira crítico se o choque for **de frente** (a no máximo ~12° da linha entre os centros) e no **ponto certo**, empurrando o alvo para a borda (de dentro para fora). No crítico, o recuo do tipo e a defesa segurada do alvo quase não protegem (recuo ×2,4 com piso em 1) e o dano de giro é ×2,4; quem acerta recua pela metade. Aparece "Crítico!", com faíscas, vibração e câmera lenta curta;
  - medido com duelos automáticos (Dragoon G × Draciel G, 30 partidas): investindo sem soltar no estalo, a ataque vence 0 a 3%; soltando sempre no estalo e só de perto, cerca de 50%. Rodada com investidas ~20 s (antes ~12 s); sem investir, ~60 s.
- Consequências: testes em `tests/critico.test.js` (crítico só no estalo, de frente e para fora) e o de mira reescrito em `tests/sim.test.js` (`aimAt` exportado). O painel de comandos explica o crítico.

## D-040: retratos e feras bit do jogo de PS1 no jogo, ampliados com Scale4x

- Data: 2026-10-25
- Status: Aceita (é a primeira peça do PS1 que entra no jogo, como previa a D-031)
- Contexto: o usuário pediu para usar os retratos do PS1 (Bey Battle Tournament 2) na seleção, com qualidade melhor (vetorizados ou aprimorados), e fazer o mesmo com as feras bit. A descompressão ECD foi resolvida e o disco tem retratos de meio-corpo com expressões (`BCHR`, 128×128) e feras bit em arte do anime (`BSJEF`, 256×128).
- Decisão:
  - os retratos do PS1 substituem o retrato vetorial na seleção dos personagens que existem nele (Tyson, Kai, Ray, Max, Daichi), com expressões: normal parado, comemorando ao travar a escolha; os demais continuam com o retrato próprio;
  - as feras bit do PS1 aparecem atrás do personagem ao travar a escolha (Dragoon, Dranzer, Draciel, Driger);
  - qualidade: **Scale2x aplicado duas vezes (4×)**, algoritmo próprio para pixel art (bordas lisas sem borrar). A vetorização foi testada e ficou mais serrilhada e pesada (~340 KB por retrato), então fica de fora;
  - como na D-007, o material do PS1 **não entra no git**: é gerado em `public/ps1/` por `scripts/build-ps1-assets.js` a partir do disco extraído; sem ele, o jogo cai na arte própria.
- Consequências: mapeamento em `src/content/ps1.js` (índices, versionado). Substitui em parte a D-008 só para esses retratos e feras, no uso pessoal; antes de qualquer distribuição, voltam a ser arte própria.

## D-039: cenários clássicos do anime como estádios, sorteados no início

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu os cenários clássicos do anime (a piscina pública, o parque etc.) dentro do jogo, mapeados e, no início, sorteados.
- Decisão:
  - mapa de 26 lugares, com episódio, quem batalhou, descrição de cima, paleta sugerida e regra, em [`CENARIOS.md`](../jogo/CENARIOS.md). A lembrança da piscina foi corrigida: é no G-Revolution, ep. 3, com o Daichi; a boia é ideia do jogo, não do anime;
  - primeira leva de **10 cenários** em `src/content/cenarios.js` (módulo puro, também lido pela seleção): piscina pública, parque do lago, terraço dos Blade Sharks, BB Shop, becos de Hong Kong, torres da China, lago Baikal, prato de gelo da final, praia de treino e estádio da BEGA;
  - cada um tem **regras** que a simulação aplica (`createMatch({ regras })`): `atrito` (gelo 0,4; areia 1,8), `ringOut: false` (parede alta ou grade), `saida` (sair mais fácil, ex.: torres 0,7), `vento` (terraço) e `giro` (frio drena mais), e um **tema** que o render desenha uma vez em cache: o chão do lugar em volta do prato (`src/render/cenario-fundo.js`), as cores da tigela e da parede, a boia da piscina e as grades da BEGA;
  - contrato da arena: `arena=<slug>` | `rom-0…rom-5` (tigela com a imagem do estádio do GBA, sem regra) | ausente ou `aleatoria` → sorteio entre os cenários do anime, de novo a cada partida. O painel mostra o lugar, o episódio e a regra;
  - toda a arte é própria e desenhada em código; nenhum quadro do anime é usado.
- Consequências: testes em `tests/cenarios.test.js` (catálogo, resolução da arena, gelo × areia, parede alta, vento, frio). Os outros 16 lugares do mapa entram em levas seguintes.

## D-038: abertura do G-Revolution em vídeo e a música dela na tela inicial

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário mandou a abertura do anime em vídeo (MP4) para ser a abertura do jogo e o MP3 só com a música, como opção.
- Decisão: o vídeo fica em `public/video/abertura.mp4` e a música em `public/audio/musica/abertura.mp3`, **fora do git** como as outras faixas (D-030). Ao abrir o jogo pela tela inicial, o vídeo toca em tela cheia **uma vez por sessão** (`sessionStorage`); ✕ / F / Enter, ○ ou Esc pulam. A tela inicial só monta depois, para o mesmo botão não confirmar as duas coisas. Sem o arquivo, ou se o navegador recusar tocar, a abertura some sem erro. A tela inicial passa a tocar a música da abertura; a faixa de fundo #2 (`inicio`) fica para as outras telas de menu (modos, arcade).
- Consequências: `src/components/game/intro-video.jsx`; mapa das faixas em [`AUDIO.md`](../arte/AUDIO.md#músicas-de-fundo-d-030).

## D-037: ROM de DS (Metal Fusion) como referência de design de combate

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário mandou a ROM de DS *Beyblade: Metal Fusion* para engenharia reversa da gameplay (controles, estilo de combate), avisando que as beys e personagens desse jogo não entram no nosso.
- Decisão: a ROM é só referência de **design de combate**. `scripts/extract-nds.js` (com `scripts/lib/nitrofs.js`: cabeçalho, FNT/FAT, overlays, NARC, LZ10/LZ11) extrai para `../nds-metal-fusion/`, fora do repositório, e recusa saída dentro dele; nada da ROM vai para o git (mesmas regras da D-007 e da D-031). Não se extrai arte, beys nem personagens.
- Consequências: achados em [`NDS_METAL_FUSION.md`](../referencias/NDS_METAL_FUSION.md). O combate de lá é todo na caneta (deslizar = investida com rastro de fogo, tocar = pulo, tocar na própria bey = defesa, segurar = recuperar giro e equilíbrio), com medidor SPIRIT em barras e pontos por tipo de vitória; as ideias para o DualShock 4 estão no fim do doc e cada uma entra por decisão própria.

## D-036: choques que afastam pela força, investida mirada e a fera bit que sai

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu choques mais realistas (as beys se afastam um pouco, mais quanto mais forte o impacto, com faísca), que o ataque carregado vá na direção da outra bey ("está jogando em qualquer lugar") e que o especial faça a fera bit brilhar e aparecer em cima, com a bey "pegando fogo" e um brilho mostrando que a fera saiu. Pela outra sessão, também pediu a fera em 3D, todos os atributos subindo por um tempo limitado e voltando depois.
- Decisão:
  - **choque:** o recuo do giro passa a crescer com o impacto (0,3× a 2,5× do valor base); medido, a distância 20 ticks depois vai de ~100 mm num toque a ~330 mm numa pancada; faíscas mais numerosas e um clarão no ponto do choque proporcional à força, com velocidade limitada para não saírem da arena;
  - **investida:** ao soltar ✕ ela sempre mira na outra bey, antecipando onde ela vai estar (até 0,35 s); o direcional só corrige a mira em até ±25°; a velocidade da investida troca a direção em vez de se somar à da órbita;
  - **fera bit:** L1 + R1 com a barra cheia solta a fera por `FERA.seconds` (8 s): ataque, defesa, peso, resistência a KO, velocidade (incluindo o teto do tipo da D-032) e stamina ×`FERA.boost` (1,25); o golpe próprio do tipo continua por cima. Não acumula: com a fera fora, L1 + R1 não invoca de novo. Ao acabar, o evento `feraEnd` avisa e os valores voltam;
  - **visual:** clarão com raios na cor da fera (a coluna de luz vista de cima) e câmera lenta de 0,9 s só no relógio do loop (a simulação segue determinística); a arte `invocacao.svg` sai da bey em pseudo-3D (CSS `perspective` + `rotateX`/`scale`, só transform e opacity) e fica translúcida acompanhando a bey; a bey ganha línguas de fogo na cor da fera e o chip brilha; o painel mostra a contagem e "+25%". Com movimento reduzido não há câmera lenta, raios nem animação 3D.
- Consequências: testes em `tests/sim.test.js` (mira com o direcional para trás, afastamento maior na pancada, fera com tempo e sem acumular). Em desenvolvimento, `window.__batalha` expõe o estado para os scripts de verificação.

## D-035: modos na batalha (versus, CPU, arcade e treino)

- Data: 2026-10-25
- Status: Aceita
- Contexto: a outra sessão montou os modos Arcade e Treino (D-005) e combinou o contrato com a batalha.
- Decisão: `/batalha` aceita `modo=versus|cpu|arcade|treino`, `etapa=<0..20>` (0 = primeira luta) e `cpuNivel=<1..5>` (valores fora disso caem no padrão; `cpu=2` continua valendo e equivale a `modo=cpu`). Fora do versus o P2 é da máquina (neutro até existir a IA, que vai ler `cpuNivel`). **Arcade:** o resultado mostra só "Continuar", que vai para `/arcade?etapa=<n>&resultado=vitoria|derrota`; a pausa volta para o arcade. **Treino:** `createMatch({ treino: true })` tira o relógio, não conta pontos e o boneco (P2) não perde giro; a pausa tem "Reiniciar" (L1 / R, porque ✕ já é confirmar).
- Consequências: teste em `tests/sim.test.js`; as telas `/modos` e `/arcade` são da outra sessão.

## D-034: `dev:all` fecha quem estiver na porta e abre de novo

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu que todo `pnpm run dev:all` feche o que estiver na porta e a abra de novo, em vez de parar com "porta em uso".
- Decisão: antes de subir o jogo (5000) e a landing (3000), o `scripts/dev-all.js` acha quem escuta na porta (`netstat -ano` + `tasklist` no Windows, `lsof` fora dele), encerra a árvore do processo e espera a porta liberar. A porta nunca é trocada. **Exceção:** processo do Docker (`com.docker*`, `wslrelay`, `vpnkit`) não é derrubado, porque levaria junto todos os contêineres do usuário; o script avisa qual porta é de contêiner e segue (a landing não sobe; o jogo para).
- Consequências: rodar `dev:all` de novo fecha a janela e o servidor anteriores. Hoje a 3000 é de um contêiner do usuário (`talentum-local-1`), então a landing continua sem subir até ele ser parado.

## D-032: movimento no estilo do app da Burst, com teto de velocidade por tipo

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário (via a outra sessão) pediu o movimento mais parecido com o do app da Beyblade Burst, a bey "ainda acelera muito" e cada tipo deve ter teto de velocidade (ataque a mais rápida), mas uma pancada forte ainda tem que jogar para fora.
- Decisão:
  - a força **própria** (rampa, ponta, comando) não leva a bey acima do teto do tipo, em fração de `PHYSICS.maxSpeed`: ataque 1,00, equilíbrio 0,80, defesa 0,65, resistência 0,50 (`TYPES.*.cap`). Acima do teto ela pode mudar de direção, não ganhar velocidade;
  - o que um **choque**, a investida ou o especial dão acima do teto não é cortado: o excesso decai com meia-vida de 0,25 s (`MOTION.excessHalfLife`), então a pancada ainda chega à borda e aos bolsos;
  - o **comando guia** em vez de dirigir: 45% vira empurrão (com teto na tração da ponta) e o resto curva a trajetória sem ganhar velocidade, em arco.
- Consequências: medido em `tests/sim-bowl.test.js` (ordem das velocidades máximas por tipo, excesso que decai sem corte imediato, ring out por pancada). A ataque agora corre em órbita larga pela borda em vez de cruzar o centro. Ainda falta a investida "sobe na borda e mergulha no oponente" do app.

## D-033: retratos do G-Revolution vetorizados de imagens do usuário

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu os personagens com a aparência real do G-Revolution, a partir de imagens do anime vetorizadas. A ROM do GBA não tem retratos (só bonecos 16×32; levantado pela outra sessão).
- Decisão: o usuário escolhe e salva as imagens em `assets-usuario/personagens/<slug>.*`; `scripts/vetorizar-retratos.js` (sharp para quantizar com paleta exata e alfa binário, imagetracerjs para traçar em 2×) gera o SVG 512×640, e o `sync-art` usa esse vetor no lugar do retrato próprio. O projeto não baixa frames do anime. Tudo em `assets-usuario/` fica fora do git, como a ROM (D-007).
- Consequências: `imagetracerjs` e `sharp` como dependências de desenvolvimento; passo a passo em [`ART.md`](../arte/ART.md#retratos-do-anime-vetorizados-d-033). D-032 fica reservada para a física do movimento (em andamento).

## D-031: jogo de PS1 como segunda referência, extraído fora do repositório

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário trouxe *Bakuten Shoot Beyblade 2002: Bey Battle Tournament 2* (PS1, Japão, SLPM-87130), cujas funcionalidades estão mais próximas da proposta final, e pediu para começar a engenharia reversa "separado, sem afetar os jogos", convertendo e guardando primeiro e extraindo aos poucos depois.
- Decisão:
  - o disco (BIN/CUE) é convertido e extraído por `scripts/extract-ps1.js` para **`../ps1-bbt2/`, fora do repositório** (ISO, arquivos e `manifest.json`); o script recusa uma saída dentro do repositório;
  - nada do PS1 entra no jogo por enquanto; cada coisa aproveitada vem depois, em atualizações próprias, com decisão registrada;
  - as mesmas regras da D-007 valem: o disco e tudo o que sair dele nunca vão para o git.
- Consequências: código do extrator e testes (ISO sintética) no repositório; mapa do disco e próximos passos em [`PS1.md`](../referencias/PS1.md). O jogo de PS1 é 3D, então é a referência natural para a refatoração 3D (D-006).

## D-030: músicas de fundo baixadas pelo usuário, fora do git

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário baixou quatro faixas "unreleased" do Beyblade (duas de fundo e duas versões do tema de batalha) e pediu que fossem renomeadas e usadas por contexto.
- Decisão: as faixas ficam em `public/audio/musica/` com nomes por contexto (`menu-inicio`, `menu-selecao`, `batalha`, `batalha-decisiva`), **nunca no git**, como a ROM (D-007): são gravações com direitos autorais, só para uso pessoal. `src/audio/music.js` toca uma por vez, em laço, e a falta de um arquivo deixa a tela em silêncio, sem erro. As cópias repetidas do download foram ignoradas (mesmo hash).
- Consequências: mapa das faixas em [`AUDIO.md`](../arte/AUDIO.md#músicas-de-fundo-d-030). Um build para distribuir não pode levar essas faixas.

## D-029: arena e beys com volume, no estilo do estádio da Burst

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário achou o estilo "mais criança, mais flat" e pediu algo mais realista e fiel ao anime; a [`BEY_BEHAVIOR.md`](../jogo/BEY_BEHAVIOR.md) pede a arena com as cores do estádio da Burst.
- Decisão: na **batalha**, a regra "flat, sem brilho nem degradê" da D-022 deixa de valer para o canvas. A arena ganha tigela de plástico azul translúcido (clara no fundo, saturada na borda), curvas de nível calculadas de `bowlHeight`, linhas radiais, círculo central, tornado ridge claro, parede com luz de cima à esquerda, oclusão e bolsos escuros. As beys ganham sombra que se afasta com a altura na rampa e no pulo, escala leve pela altura, borrão de giro, rastro da velocidade e faíscas aditivas. Para continuar leve na GPU integrada, todo degradê e desfoque é desenhado **uma vez** em canvas de cache; por frame só há `drawImage`, arcos e linhas. Com movimento reduzido, não há rastro nem borrão. Menus e HUD continuam na D-022.
- Consequências: tudo isso fica em `src/render/arena-renderer.js`; a simulação não muda. Substitui em parte a D-022 (só o canvas da batalha).

## D-028: física da tigela funda e comportamento pela ponta

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu que cada tipo de bey se comporte como no brinquedo (ataque rápido que para antes; resistência sempre puxada para o centro; defesa girando num círculo pequeno em volta do centro) e notou que a bey "corria como se a arena fosse plana". A especificação está em [`BEY_BEHAVIOR.md`](../jogo/BEY_BEHAVIOR.md).
- Decisão:
  - a tigela é **funda** (perfil `h(r)` parabólico com borda íngreme, profundidade 0,2·R, período de pêndulo ~2,1 s): a gravidade na rampa substitui o empurrão constante do protótipo;
  - a **ponta** (de `calculo.ponta` no catálogo) define o movimento: empurrão lateral na rampa, impulso para frente, tração máxima e atrito; o tipo só cobre massa, recuo e *life after death* na equalização de giro; o comando do jogador inclina a bey e é limitado pela tração da ponta;
  - atrito estático para bey parada; perda de giro cresce com o peso e a tração da ponta;
  - arena com **raio de 450 mm (~20:1)**, beys no tamanho real, velocidades escaladas por um fator único.
- Consequências: o comportamento é medido em `tests/sim-bowl.test.js` (energia, pêndulo, raio por ponta, ordem de parada ataque → equilíbrio → defesa → resistência). Upper attack e Gyro EG da especificação ainda não estão implementados. Substitui o raio de 360 mm da D-026.

## D-027: brilho de carga do ataque e da defesa

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu que, ao segurar ✕, a bey brilhe para medir a força do rush, e que a defesa tenha outro estilo de brilho, na cor de defesa.
- Decisão: **ataque** com halo laranja (token `ataque`) que cresce e pulsa mais rápido com a carga, anel serrilhado girando que fecha na carga cheia e um "estalo" (anel que se expande uma vez, com vibração) quando enche; **defesa** com escudo hexagonal ciano (token `defesa`), sólido e parado, mais grosso conforme firma. Forma e movimento diferentes, não só a cor; halo pré-renderizado (sem `shadowBlur`); com movimento reduzido nada gira, pulsa nem se expande.
- Consequências: tokens `ataque` e `defesa` em `design-system/tokens.json`; evento `chargeFull` na simulação.

## D-026: regras da batalha do protótipo (melhor de 3, arena 16:1)

- Data: 2026-10-25
- Status: Proposta (aguardando confirmação do usuário); implementada para o protótipo M1
- Contexto: o usuário pediu para já batalhar dentro do Electron. O placar é decisão de design ([`GAME_FLOW.md`](../jogo/GAME_FLOW.md#finais-e-regras)), e o usuário achou a arena pequena (proporção do brinquedo, ~9:1).
- Decisão: partida em **melhor de 3 rodadas**, como num jogo de luta (D-005); cada rodada termina em **Parada** (spin finish), **Fora** (ring out) ou **Burst**; aos 60 s vence quem tem mais giro (**Decisão**); empate não pontua. Arena com **raio de 360 mm** (~16:1, como o GBA), beys no tamanho real, velocidades e limiares escalados ×1,8 para o ritmo não mudar. Especiais genéricos por tipo de bey até os efeitos de cada fera (M3).
- Consequências: `src/sim/constants.js` concentra os números (calibração no M1/M3); `tests/sim.test.js` cobre lançamento, colisão, finais, desempate e determinismo. Combos depois de um "HIT!" (D-024) ainda não existem.

## D-025: jogo na 5000, landing na 3000 e `pnpm run dev:all`

- Data: 2026-10-25
- Status: Aceita (substitui a regra de porta única do `CLAUDE.md`)
- Contexto: o usuário pediu o jogo na porta 5000, a landing na 3000 e um comando `pnpm run dev:all` que abra a janela do Electron com o jogo e as abas Início, Personagens e Batalha. Na primeira execução a janela abriu a landing: um preview antigo dela continuava escutando a 5000 em IPv6.
- Decisão:
  - **jogo** (Express + Next, `server.js`) sempre em `127.0.0.1:5000`; **landing** (`site/`) sempre na **3000**; nenhuma das duas cai para outra porta se a sua estiver ocupada;
  - `pnpm run dev:all` (= `node scripts/dev-all.js`) copia a arte, tenta subir o PostgreSQL, inicia jogo e landing e só abre o Electron quando a 5000 responde com o cabeçalho `X-Beyblade-App: jogo`; fechar a janela encerra tudo;
  - o projeto continua **instalado pelo npm** (`package-lock.json`); o pnpm só roda scripts (`verifyDepsBeforeRun: false` em `pnpm-workspace.yaml`), porque a instalação automática dele antes do `run` tentou converter o `node_modules` e falhou com arquivos em uso.
- Consequências: a landing não sobe quando a 3000 está ocupada (nesta máquina, por um container de outro projeto); o jogo segue normalmente. Abas trocam por L1/R1 (Q/E no teclado) só fora da batalha, onde L1/R1 são pulo e esquiva (D-024).

## D-024: controles da batalha iguais aos do jogo de GBA

- Data: 2026-10-25
- Status: Aceita (substitui o "mapeamento padrão das ações, proposta inicial" do `CONTROLLERS.md`)
- Contexto: as FAQs na web se contradizem sobre os botões do jogo de GBA; os textos de dica da própria ROM definem os comandos. O usuário escolheu manter os comandos do GBA adaptados ao DualShock 4.
- Decisão: ✕ ataca e ○ defende (segurar carrega), L1 pula, R1 esquiva, L1+R1 segurados soltam a fera bit, ✕+○ segurados ativam o Engine Gear, combos com direcional + ✕ depois de um "HIT!", ✕ com timing no lançamento e Options para pausar e para o P2 entrar.
- Consequências: as ações por jogador passam a ser `attack`, `defend`, `jump`, `dodge`, `launch`, `pause` e as direções; as combinações saem delas. `src/validate.js` (`ACTIONS`) e os testes mudam quando o input for implementado. Tabela em [`CONTROLLERS.md`](../tecnico/CONTROLLERS.md#mapeamento-padrão-das-ações).

## D-023: fluxo de partida estilo Street Fighter, entrada do 2º jogador e entrada na arena

- Data: 2026-10-25
- Status: Aceita (detalha a D-005; os modos dela continuam valendo)
- Contexto: o usuário detalhou como a partida começa: tela com todos os personagens, escolha da bey do personagem, entrada do 2º jogador pelo Start, escolha da arena e a animação dos personagens andando até a arena, como no jogo de GBA. A jogabilidade (beys, lançadores, ripcords) vem do jogo de GBA.
- Decisão:
  - **Seleção de personagem** com todos os personagens disponíveis e uma opção **Aleatório** junto com eles;
  - depois do personagem, **seleção da beyblade daquele personagem**;
  - **2º jogador:** se alguém apertar **Options (Start)** num segundo controle durante a seleção (ou a tecla de Start do P2 no teclado, D-015), abre o cursor do **Player 2**. Se ninguém apertar, a mesma pessoa escolhe em seguida o personagem (e a bey) da **CPU**;
  - depois dos personagens, **seleção da arena** (estádio);
  - antes da batalha, **animação de entrada**: os personagens escolhidos andam até a arena; em seguida vêm o lançamento e a batalha;
  - **jogabilidade com dados do jogo de GBA** (D-007): beys e peças com seus stats, lançadores e ripcords, controles e regras de batalha confirmados na ROM. Detalhes em [`GAME_FLOW.md`](../jogo/GAME_FLOW.md).
- Consequências: a máquina de estados das telas ([`ARCHITECTURE.md`](../tecnico/ARCHITECTURE.md#5-modelo-de-entidades-ecs-leve)) ganha `stageSelect` e `walkIn` entre `beySelect` e `launch`, e a seleção precisa tratar a entrada do P2 a qualquer momento antes de confirmar. Respostas do usuário: Aleatório sorteia só o personagem; sem P2, o P1 escolhe personagem e bey da CPU; elenco com os 10 personagens do roster; o P2 entra a qualquer momento da seleção.

## D-022: direção visual "Abertura do Anime" e shadcn/ui no jogo

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu um design system e uma rota para ele, validados com as skills taste, impeccable e Emil Kowalski, e o shadcn/ui como biblioteca de componentes do jogo. Nas perguntas, ele escolheu a sensação "abertura do anime" e marcou como errado: cara de app/dashboard, infantil demais, pesado no notebook e fugir da 1ª geração. Na página de decisão do impeccable (sorteio: transmissão do torneio BBA), ele escolheu a alternativa "Abertura do Anime".
- Decisão:
  - toda tela do jogo é um quadro da abertura de Bakuten Shoot: o **campo da fera bit** do personagem toma a área inteira, com linhas de velocidade de borda dura, nome em cartela de título (Dela Gothic One) e VS amarelo inclinado;
  - **shadcn/ui** (base Radix, estilo `radix-nova`, JavaScript) para os componentes de interface, ajustados aos tokens: cantos retos, foco amarelo de 4px (o cursor de quem joga no controle), pressão em `scale(0.97)`, sem desfoque nem `transition-all`;
  - componentes do jogo em `src/components/game/` e a galeria viva em `/design-system`.
- Consequências: os tokens seguem a fonte única da D-018. O Express em `server.js` repassa ao Next tudo o que não é `/api`, para o jogo e a API ficarem juntos na porta 5000 até a D-013 ser confirmada. A arte própria (D-008) é copiada de `pesquisa-bakuten/` para `public/art/` por `scripts/sync-art.js` (gerado, fora do git). Detalhes em [`DESIGN_SYSTEM.md`](../arte/DESIGN_SYSTEM.md#componentes-do-jogo).

## D-021: ripcords catalogados junto com os lançadores

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu para lembrar dos ripcords. No brinquedo, a corda dentada é uma peça própria (curta, longa, de lançador de corda, de Engine Gear, com pegador diferente); no jogo de GBA, lançador e ripcord são itens separados (4 de cada), com durabilidade que cai a cada batalha.
- Decisão: cada ripcord vira uma ficha em `pesquisa-bakuten/lancadores/ripcords/<slug>/` (medidas, nº de dentes, comprimento, material, sentido, compatibilidade com lançadores, atributos de lançamento e arte gerada). Cada lançador indica os ripcords compatíveis, e cada personagem/bey aponta para o ripcord que usa no anime quando a fonte disser.
- Consequências: no mini-game de lançamento, a força vem do lançador e o comprimento/dentes do ripcord definem quanto spin a puxada entrega (ver [`BEYBLADES.md`](../jogo/BEYBLADES.md)).

## D-020: modelos físicos reais como referência das artes da landing

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário rejeitou a aparência dos sprites simplificados e pediu beyblades reais, vetorizadas, com detalhes e nitidez.
- Decisão: substituir as quatro matrizes por traçados em curvas de fotografias dos brinquedos clássicos, preservando peças, cores e adesivos. Guardar as fontes e sua procedência localmente. Não embutir raster em SVG nem inventar detalhe ausente na referência. Entregar WebP responsivo para evitar o peso dos vetores detalhados no navegador; manter os SVGs completos. Regenerar a animação em 1152 × 648 com as mesmas artes.
- Consequências: o pipeline usa VTracer apenas em desenvolvimento, verifica checksums e produz máscaras vetoriais de transparência. Créditos deixam de atribuir essas artes como originais do catálogo. Os direitos das fotos permanecem com seus titulares. Giro por scroll, pausa, movimento reduzido, duas fontes e paleta 60/30/10 continuam definidos por D-019 e D-018.

## D-019: hero vetorial com giro na rolagem e demonstrações animadas

- Data: 2026-10-25
- Status: Substituída por D-020 quanto às fontes das artes; comportamento de movimento mantido
- Contexto: o usuário pediu uma hero mais visual, com uma beyblade girando ao rolar, ícones e imagens animadas de melhor qualidade.
- Decisão: usar a arte própria da Dragoon S em SVG na hero, com rotação vinculada à rolagem; substituir a imagem da seção de controles por uma demonstração de batalha em WebP animado gerado dos SVGs, também usado na etapa Batalha. Manter as duas fontes e a paleta 60/30/10.
- Consequências: a hero não perde resolução ao ampliar; a demonstração tem poster e pausa, respeita movimento reduzido e não roda fora da tela. As ilustrações e sua origem ficam creditadas em `site/public/beyblades/README.md` e na página de créditos. Não são capturas de gameplay.

## D-018: design unificado, duas fontes e proporção 60/30/10

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu a refatoração da landing com Taste, Impeccable e Emil Kowalski, unificando o design system durante o processo e seguindo o princípio de menos é mais.
- Decisão: usar Dela Gothic One e Barlow; tinta azul profunda como base (60%), superfícies azuis de apoio (30%) e amarelo de ação (10%). As cores das feras ficam no conteúdo de identidade. Tokens comuns em `design-system/tokens.json`, com CSS gerado para jogo e landing. Animações da landing disparam na rolagem, uma vez por bloco, respeitando movimento reduzido.
- Consequências: `docs/arte/DESIGN_SYSTEM.md` documenta o contrato; testes detectam divergências entre as saídas. `site/` continua independente para o build na Vercel. Pesquisa e backend em andamento não entram nesta refatoração.

## D-016: landing page pública em Next.js, com download do `.exe` pelo GitHub Releases

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu uma landing page em português com um botão que baixa o instalador do jogo, usando Next.js, imagens da web e as skills de design instaladas.
- Decisão:
  - a landing é um **app Next.js separado em `site/`** (não é o app do jogo da D-013), com **export estático** (`output: 'export'`), publicado na **Vercel** (Root Directory = `site`);
  - o botão principal baixa o **instalador `.exe` para Windows** (D-004) pelo link fixo `https://github.com/luizfelipe-pacifico/beyblade/releases/latest/download/BeybladeArena-Setup.exe`. O instalador fica **anexado às GitHub Releases, nunca commitado** (o GitHub recusa arquivos acima de 100 MB);
  - enquanto não houver release, o botão continua ativo e a página avisa que o jogo está **em desenvolvimento**, mostrando o estágio atual do [`ROADMAP.md`](ROADMAP.md);
  - **público principal:** amigos e conhecidos que recebem o link;
  - **imagens do anime** (*Beyblade*, Bakuten Shoot) podem ser usadas na landing, por decisão do usuário (substitui a proposta inicial de usar só imagens livres). Fonte e créditos ficam em `site/CREDITS.md`;
  - a página é **`noindex`** (meta `robots` + cabeçalho `X-Robots-Tag` na Vercel): não aparece em buscadores e só é acessada por quem recebe o link;
  - **contato público** pelas Issues do GitHub (sem e-mail exposto).
- Consequências: o `noindex` reduz a exposição, mas não muda os direitos autorais: o detentor ainda pode pedir remoção à Vercel/GitHub. Por isso o nome "Beyblade" e as imagens do anime vêm com aviso de **projeto de fã, sem fins lucrativos e não afiliado à Takara Tomy, Hasbro, Nelvana ou d-rights**. A página não coleta dados (sem analytics, cookies ou formulários), o que mantém a política de privacidade simples. O instalador não pode conter material extraído da ROM (D-007): só arte própria (D-008). Detalhes em [`site/README.md`](../../site/README.md).

## D-017: licença MIT para o código

- Data: 2026-10-25
- Status: Aceita
- Contexto: o projeto vai ter download público e precisava de uma licença definida.
- Decisão: código sob **licença MIT** (`LICENSE` na raiz). A licença cobre só o código e a arte própria; marcas, personagens e nomes da franquia Beyblade pertencem aos donos e não são licenciados.
- Consequências: `LICENSE`, `README.md` e a página de termos deixam claro o que a MIT cobre e o que não cobre. Imagens de terceiros seguem as próprias licenças, listadas em `site/CREDITS.md`.

## D-015: jogo completo pelo teclado quando não há controle

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu que quem não tiver controle consiga jogar com o teclado do computador. A D-001 já previa o teclado como fallback, mas sem definir até onde.
- Decisão:
  - **tudo** é jogável pelo teclado, não só a batalha: menus, seleção de personagem e bey, lançamento, pausa e tela de Controles;
  - **dois jogadores no mesmo teclado**, com blocos de teclas separados (P1 à esquerda, P2 à direita), e também **misto** (um no DualShock 4, outro no teclado);
  - sem controle na porta do jogador, o teclado dele fica ativo automaticamente e a interface mostra as teclas em vez dos símbolos do PS4; com controle, os dois funcionam ao mesmo tempo;
  - teclas remapeáveis na tela de Controles e salvas no banco, como os botões do controle. Mapeamento padrão em [`CONTROLLERS.md`](../tecnico/CONTROLLERS.md#teclado).
- Consequências: o input converte teclado e gamepad no mesmo `InputFrame` ([`ARCHITECTURE.md`](../tecnico/ARCHITECTURE.md#6-input)), então a simulação não sabe de onde veio o comando. Teclados de notebook têm limite de teclas simultâneas (*ghosting*), por isso o layout padrão evita juntar as teclas dos dois jogadores na mesma região. Os testes de input cobrem o teclado, e "pronto" exige testar com teclado também.

## D-014: PostgreSQL só no desenvolvimento; SQLite no `.exe`

- Data: 2026-10-25
- Status: Aceita
- Contexto: D-012 deixava o `.exe` dependente do Docker Desktop para salvar dados (risco registrado em [`DATABASE.md`](../tecnico/DATABASE.md#risco-conhecido) e no [`ROADMAP.md`](ROADMAP.md)). O usuário definiu o papel de cada banco.
- Decisão:
  - **PostgreSQL no Docker** é usado só no desenvolvimento e nos testes em `localhost`;
  - o **`.exe` empacotado usa SQLite**: um arquivo local na pasta de dados do usuário (`app.getPath('userData')`), sem Docker nem serviço externo.
- Consequências:
  - substitui em parte a D-012, que vale só para o ambiente de desenvolvimento;
  - o schema do Prisma tem um `provider` fixo, então os dois bancos exigem **um schema e um client por provider** (ex.: `prisma/schema.prisma` para PostgreSQL e um schema SQLite gerado a partir dele), com migrações separadas. O adapter SQLite do Prisma 7 e o jeito de compilar o driver nativo para o Electron ainda precisam ser escolhidos e registrados;
  - o código de acesso a dados (`src/db.js`) não pode usar recurso exclusivo do PostgreSQL (tipos, `$queryRaw` com SQL específico), para funcionar nos dois;
  - os testes precisam cobrir as queries também no SQLite, que é o banco que o jogador usa de verdade.

## D-013: Next.js serve interface e API na porta 5000, dentro do Electron

- Data: 2026-10-25
- Status: Proposta (aguardando confirmação do usuário)
- Contexto: com D-004 (Electron + Next.js) e D-012 (PostgreSQL), falta definir quem fala com o banco. O `server.js` com Express é da stack original e duplicaria o servidor do Next.
- Decisão: o servidor do Next.js (App Router) roda em `127.0.0.1:5000` e expõe a API em *route handlers* (`app/api/**/route.js`), que usam `src/validate.js` e o Prisma. O processo principal do Electron sobe esse servidor (`next dev -p 5000` em dev, saída `standalone` no build) e abre a janela nele. O renderer não tem acesso a Node (`contextIsolation`, `sandbox`); tudo passa pela API HTTP local.
- Consequências: o Express em `server.js` é **transitório** e sai quando as rotas forem migradas (marco M0 do [`ROADMAP.md`](ROADMAP.md)). Detalhes em [`ARCHITECTURE.md`](../tecnico/ARCHITECTURE.md).

## D-012: banco PostgreSQL em container Docker

- Data: 2026-10-25
- Status: Aceita, restrita ao desenvolvimento pela D-014
- Contexto: o usuário pediu o banco rodando em container Docker. O SQLite é um arquivo embutido no processo e não roda como serviço, então foi preciso escolher um banco cliente-servidor. Opções apresentadas: PostgreSQL no Docker, manter SQLite sem Docker, ou SQLite agora e Postgres depois. O usuário escolheu PostgreSQL no Docker.
- Decisão: **PostgreSQL 18** (`postgres:18-alpine`) via `docker-compose.yml`, publicado só em `127.0.0.1:5434` (5432/5433 já estavam ocupadas na máquina), volume nomeado `pgdata`, healthcheck com `pg_isready` e credenciais no `.env` (fora do git).
- Consequências: substitui o "SQLite nativo via `node:sqlite`" da stack original e define a persistência que a D-004 deixou em aberto. O Docker Desktop precisa estar rodando para o jogo salvar dados (`npm run db:up`); isso entra como risco para o `.exe` no [`ROADMAP.md`](ROADMAP.md). Schema, migrações e operação em [`DATABASE.md`](../tecnico/DATABASE.md).

## D-011: Prisma como ORM

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu um ORM. Opções apresentadas: Drizzle ou Prisma. O usuário escolheu Prisma.
- Decisão: **Prisma ORM 7** (`prisma`, `@prisma/client`) com o driver adapter `@prisma/adapter-pg` (`pg`). Generator `prisma-client`, com client gerado em `src/generated/prisma/` (fora do git, regerado no `postinstall`). Configuração em `prisma7.config.ts`, que carrega o `.env` com `process.loadEnvFile()` (nativo, sem `dotenv`). Migrações versionadas em `prisma/migrations/`.
- Consequências: substitui o "sem ORM" e as migrações por `PRAGMA user_version` da stack original. O Prisma 8 ainda está em release candidate e só será adotado quando sair estável, com nova entrada aqui. SQL manual só via `$queryRaw` com template literal (parametrizado), nunca `$queryRawUnsafe`.

## D-010: lançadores fazem parte do catálogo

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário pediu os lançadores junto com as beyblades; o fluxo de D-005 tem uma etapa de lançamento.
- Decisão: cada lançador usado no anime (e os modelos de brinquedo da época) vira uma ficha em `pesquisa-bakuten/lancadores/` com medidas, material, sentido de rotação, atributos (força, RPM, precisão, controle) e arte própria. Cada personagem aponta para o lançador que usa.
- Consequências: a fase de lançamento do jogo usa os atributos do lançador junto com os da beyblade (ver [`BEYBLADES.md`](../jogo/BEYBLADES.md)).

## D-009: atributos calculados a partir das peças

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário quer atributos base (velocidade, força etc.) mapeados como os criadores pensaram, para cada peça e para a bey completa.
- Decisão: cada peça tem medidas físicas (mm, g), material, os stats oficiais Ataque/Defesa/Stamina (wiki/Takara) e, quando extraídos, os valores do jogo de GBA (D-007). Os atributos da bey são **calculados** dessas peças por fórmulas documentadas em [`BEYBLADES.md`](../jogo/BEYBLADES.md) e implementadas em `src/beyblade/stats.js` (com testes). Um ajuste separado (`ajuste_anime`) representa o desempenho exagerado do anime.
- Consequências: os atributos escritos à mão na primeira pesquisa passam a ser só referência; o valor de jogo é o calculado. Mudou peça → recalcula com `npm run build:research`.

## D-008: arte e som próprios gerados a partir dos dados

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário quer imagens padronizadas e de qualidade bem superior às baixadas da wiki (que são de terceiros, de tamanhos e ângulos variados e, em parte, bloqueadas pelo CDN), além de feras bit animadas com som para aparecer em cima da beyblade.
- Decisão:
  - peças, beys montadas, vistas explodidas e lançadores são **SVG gerados por script** a partir dos parâmetros de forma de cada peça (`scripts/build-research.js`), com padrão único de ângulo, escala (mm) e iluminação;
  - feras bit e retratos de personagens são **SVG vetoriais originais**, com animações CSS (idle, invocação, ataque) seguindo [`ART.md`](../arte/ART.md);
  - sons das feras e da batalha são **sintetizados** a partir de receitas JSON (`scripts/synth.js`, ver [`AUDIO.md`](../arte/AUDIO.md));
  - fotos da wiki ficam só como referência, em subpastas `referencia/`.
- Consequências: esses assets são próprios e podem ir para o git (diferente do material extraído da ROM em D-007). A extração de sprites da ROM continua possível, mas não é a fonte desses assets.

## D-007: ROM de GBA como referência e fonte inicial de assets

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário quer recriar a batalha do *Beyblade G-Revolution* (GBA, Atari/Hasbro, 2003) e usar o jogo original como base, ajustando depois. É um projeto pessoal, sem comercialização, para rodar só no PC dele.
- Decisão:
  - a ROM `Beyblade G-Revolution (USA).gba` (código `BB2E`, SHA-1 `a89f7b4eb77dc986022201db51a676451ba7c5e4`) é a referência de engenharia reversa: regras, números, fluxo de telas e dados de peças;
  - **inicialmente**, sprites, retratos e sons podem ser **extraídos da ROM** para uso no jogo; depois serão ajustados ou trocados aos poucos;
  - a ROM e tudo o que for extraído dela **nunca entram no git** (ficam fora do repositório ou em pasta no `.gitignore`).
- Consequências: substitui em parte a regra de assets de [`BEST_PRACTICES.md`](BEST_PRACTICES.md#13-assets-e-direitos-autorais) para este uso pessoal; o build/exe não deve ser distribuído. Descobertas da engenharia reversa vão em [`REVERSE_ENGINEERING.md`](../referencias/REVERSE_ENGINEERING.md).

## D-006: batalha em 2D agora, refatoração para 3D depois

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário quer começar em 2D e depois refatorar tudo para 3D.
- Decisão: a primeira versão é 2D com arena vista de cima (canvas). Tudo é documentado pensando na migração para 3D.
- Consequências: a simulação (física, regras, IA, input) fica totalmente separada da renderização e trabalha em unidades do mundo (não em pixels), para que o renderer 2D possa ser trocado por um 3D sem reescrever a lógica. Valores calibrados e limitações do 2D vão para os docs do assunto.

## D-005: formato de luta estilo Street Fighter e modos de jogo

- Data: 2026-10-25
- Status: Aceita
- Contexto: não vamos replicar a história do jogo de GBA; o foco é a batalha.
- Decisão:
  - fluxo: **seleção de personagem** (todos disponíveis desde o início: Tyson, Kai, Ray, Max, Daichi etc.) → **seleção da beyblade** daquele personagem → **lançamento** → **batalha na arena**;
  - modos da primeira versão: **1 vs 1 local**, **1 vs CPU**, **Arcade** (sequência de CPUs até um chefe) e **Treino**;
  - todo o controle pelo DualShock 4 (D-001), incluindo menus e lançamento.
- Consequências: personagens e beyblades vêm da pesquisa em `pesquisa-bakuten/` (perfis de IA já descritos lá); a IA da CPU usa o perfil de cada personagem.

## D-004: jogo como executável Windows (Electron + Next.js)

- Data: 2026-10-25
- Status: Aceita
- Contexto: o usuário quer jogar por um `.exe` no Windows em vez de um emulador de `.gba`.
- Decisão: frontend em **Next.js** rodando dentro do **Electron**, empacotado como `.exe` para Windows. Em desenvolvimento, o servidor continua na porta 5000 (`CLAUDE.md`).
- Consequências: substitui o "frontend estático em `public/`" da stack original. A forma de persistência no app empacotado (banco, API) ainda precisa ser definida e registrada.

## D-003: testes automáticos antes de todo push

- Data: 2026-10-25
- Status: Aceita
- Contexto: queremos que nada quebrado chegue ao GitHub e que bugs corrigidos não voltem.
- Decisão: suíte com `node:test` (`npm test`), hook `pre-push` versionado em `.githooks/` que bloqueia o push se algum teste falhar, e regra de teste de regressão para todo bug corrigido.
- Consequências: o hook é ativado por `git config core.hooksPath .githooks` (feito automaticamente pelo script `prepare` no `npm install`). Nunca usar `git push --no-verify` para pular os testes. Detalhes em [`BEST_PRACTICES.md`](BEST_PRACTICES.md#10-testes).

## D-002: documentação contínua em Markdown

- Data: 2026-10-25
- Status: Aceita
- Contexto: o projeto é desenvolvido com apoio de IA, que não guarda memória entre sessões; o contexto precisa estar nos arquivos.
- Decisão: toda decisão, requisito e descoberta é registrada em `docs/` durante o trabalho, e os docs são relidos no início de cada tarefa.
- Consequências: regra no `CLAUDE.md`; este arquivo existe para isso.

## D-001: controle principal é o DualShock 4 (PS4)

- Data: 2026-10-25
- Status: Aceita
- Contexto: o jogo é para dois jogadores locais com controle. Precisamos de um controle de referência para mapeamentos padrão, textos da interface e testes.
- Decisão: o jogo é projetado e testado primeiro com **dois controles DualShock 4 (PS4)**. O teclado continua como fallback e outros controles devem funcionar via remapeamento, mas não são a referência.
- Consequências:
  - mapeamento padrão dos botões baseado no layout do DualShock 4 (ver [`CONTROLLERS.md`](../tecnico/CONTROLLERS.md));
  - interface mostra os símbolos do PS4 (✕ ○ □ △, L1/R1, L2/R2, Options);
  - toda funcionalidade de input é testada com DualShock 4 antes de ser dada como pronta.
