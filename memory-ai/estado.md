# Estado: onde paramos

Atualizado em 2026-12-27. Reescreva a cada tarefa; o histórico fica no git.

## Pronto

- **27/12, noite** (D-266 a D-268): instalador do Windows (`npm run empacotar`, testado no Wine e no workflow `instalador.yml`), "Aprender a jogar" com seis lições e landing com capturas do jogo. Falta: o usuário publicar a primeira versão (tag `v1.0.0`, `docs/projeto/CI.md`) e a opinião dele sobre a D-265 e o tutorial.
- **27/12, noite** (D-265): depois do primeiro teste do usuário com o DualShock 4: ritmo ajustável, segurar ✕ ataca, freio assistido, duelo com tempo e explicação, dicas do aparelho em uso. Falta: a opinião do usuário e um tutorial jogável curto (pedido pelas duas IAs). O banco de desenvolvimento recusa a senha do `.env` e nada está sendo gravado
- **27/12, noite** (D-264): a ponta muda no modelo 3D de dez beys, com animação e o quadro de baixo (`docs/personagens-3d/BEYS_3D.md`, "Peças que se mexem"). Falta: ver as trocas em vídeo do brinquedo e jogar com dois DualShock 4.
- **27/12, noite** (D-263): Estádio Ayers Rock, com relevo no prato (`piso()` e `alturaDaRocha`). Ver o episódio antes de confiar na ficha.
- **27/12, noite** (D-261, D-262): bey firmada responde ao golpe que prende, Coliseu do Enrique com paredão (Gemini 7,5) e a câmera da vitória de volta (era `NaN` em toda arena). Reproduza o fim da partida depois de mexer em `batalha-3d.js`: ninguém via a tela quebrada porque as lutas gravadas paravam antes.
- **27/12, tarde** (D-252, D-255 a D-260): arena 50% maior, duelo no céu, resíduo dos elementos, impacto sóbrio, 11 vídeos regravados (Gemini 7,3; a meta é 8), trilho na BEGA e redemoinho na China, padrão do adversário. Falta: pendências dos vídeos no ROADMAP, nota externa das D-255 a D-257, som ouvido por alguém e duas pessoas jogando.

- **Mecanismo de cada bey** (D-254, `docs/jogo/MECANISMOS.md`): dados em `src/content/mecanismos.js`, regras em `src/sim/mecanismos.js`. Falta: ver vídeos de unboxing (nenhum foi assistido) e DualShock 4 de verdade.

- **Noite da D-202** (D-203 a D-245): feras com esqueleto, duelo das feras, modo supremo, fases da luta com última chance, zona de choque antes das feras, vídeos com salto e uma forma própria para cada golpe principal. Demandas abertas em `docs/jogo/OBSERVACOES.md`. Falta: DualShock 4 de verdade.
- **Gerador por dados** (D-084), prova em dois corpos, folhas de conferência, lançador e bey em superfície dura (D-083).

- **Física das aulas** (D-145, `docs/jogo/ESCOLA_DE_BLADERS.md`): aplicada em `src/sim/match.js`. Falta: regras 5, 7, 10 a 13 e 15, e perguntar sobre o lançamento fraco (14).
- **Poderes das feras e acelerar** (D-147 a D-149, `docs/jogo/PODERES.md`): 11 poderes em `src/sim/poderes.js` e `src/render/poderes-3d.js`, R2 acelera. Em andamento: D-151 a D-155
- **Telas em 3D** (D-165, `docs/arte/DESIGN_SYSTEM.md`): título, menu, regras e resultado usam a cena da batalha. Falta: ver num DualShock 4 e em 1280×720 de verdade
- **Golpes por comando e menus** (D-143, D-144, `docs/jogo/GOLPES.md`, `GAME_FLOW.md`): L2 segurado + analógico direito, combos, lista de golpes, título, menu principal, pausa e configurações. Falta: DualShock 4 de verdade
- **Batalha em 3D** (D-135 a D-141, `docs/jogo/BATALHA_3D.md`): câmera, efeitos, fera em holograma, 11 vídeos, aura do especial, embalo por traçado, upper e smash pelo anel, planos de câmera, lançamento automático e escolha do aparelho. Falta: dois DualShock 4 de verdade, medir sem o Blender rodando. Comandos: `/design-system/testar-controles`.
- **Telas no padrão dos jogos de Bakuten** (D-146, `docs/referencias/JOGOS_BAKUTEN.md`): moldura dos menus, contagem com olhos, ficha e painel. Conferido em 1298 × 883; a seleção também em 1280 × 720. Falta: a nota do usuário
- **Carregamentos** (D-150, `docs/arte/CARREGAMENTO.md`): tela cheia com a bey girando e dicas, chip, esqueleto, `loading.js` e `error.js`. Conferido no Chrome da seleção à batalha. Falta: a nota do usuário e uma máquina lenta
- **Regras, três beys e treino** (D-162 a D-164, `docs/jogo/GAME_FLOW.md`): conferidos no Chrome com teclado. Falta: duas pessoas com DualShock 4 na escolha em segredo
- **Estratégia** (D-142, `docs/jogo/ESTRATEGIA.md`): leituras, fôlego, golpe manjado, planos de câmera por jogada (`src/game/planos.js`) e `npm run estrategia`. Mexeu em número de combate: rode a prova. Falta: duas pessoas jogando

## Em andamento

- **Castigos dos golpes** (D-253, `docs/jogo/GOLPES.md`): 14 efeitos na rival, vistos em vídeo, com regra, desenho, câmera e CPU. Segunda versão do desenho: vítima por cima do efeito, marca no piso, vento legível em piso branco; terceira versão com desfecho visível e penumbra: ChatGPT 8,1, Gemini 6,2. Quarta versão (27/12): os seis golpes que faltavam foram vistos em vídeo; o fogo arremessa e o tombo vira a rival no ar. O `art:castigos` agora aplica o empurrão inicial: antes a foto mostrava a bey parada, e foi isso que o Gemini criticou (5,6). Erupção, garras e penas subiam de 2 a 6 cm e agora passam de 11. Notas da quarta versão: ChatGPT não avaliou o conjunto (só aceitou a primeira folha, de antes das correções: 7,0 em seis golpes); Gemini 5,5 em foto e 5,2 em vídeo, mas ele nega subidas que a simulação mede (217 mm), então a nota 8 não foi atingida e o próximo juiz deve ser o usuário jogando. Quem lê o outro vence 73% (1920 partidas). Truque para ver um episódio inteiro: desenhar 80 quadros do vídeo num canvas por cima da página.

- **27/12, pedidos do usuário acordado, nesta ordem:** músicas, Biblioteca, comentarista e som em rock (prontos, D-246 a D-250); telão com bladers 3D, placar e tempo; efeitos adultos no lugar dos de gibi; vídeos das feras com nota do Gemini acima de 8; arenas maiores, com trilho e ciclone; mais estratégia e virada. O jogo é para adultos: sóbrio, e quem joga melhor vira.

- **Elenco do G-Revolution em paralelo** (D-100): cinco terminais por vez, um personagem cada, comparando com foto da web para ficar **fiel ao anime**. Ordem: Tyson, Kai, Ray, Max, Daichi; depois Lee, Tala, Bryan, Brooklyn, Robert.
- **Nunca** inventar personagem nem recusar a fidelidade: o usuário recusou a D-091. O Ravi foi apagado (D-109); só o elenco do anime recebe trabalho.

- **Beys reais em 3D** (D-088, `docs/personagens-3d/BEYS_3D.md`): as 45 jogáveis têm modelo; as 17 últimas (2026-12-26) esperam a nota do usuário. Arte original dos 39 chips só no PC do usuário (D-092). As beys com `.glb` lutam em 3D sozinhas (D-135). Falborg veio de arte, GBA e anime, porque nunca saiu como brinquedo.
- **Feras bit em 3D** (D-095, D-099, `docs/personagens-3d/FERAS_3D.md`): as 11 refeitas no kit realista, fiéis só no PC do usuário; falta só o ajuste fino das faces, para depois (D-102). Em seguida, entrar na batalha com menos camadas de pelo.

- **26/12, elenco pronto (D-139):** o usuário deu os três selos aos dez personagens. **Não gerar nenhum de novo** sem ele tirar o selo. O que segue abaixo sobre o elenco é histórico.
- **26/12, noite (D-124, D-125, D-128):** **Tyson com os três selos, pronto: não gerar de novo.** Os outros nove têm só o selo do corpo. Uma sessão cuida dos nove. Feito: olhos aproximados, sobrancelhas, mechas do Tala, roupa sempre por fora do corpo, cintas presas à coxa. O Gemini gerou a folha corrigida dos nove rostos, usada como alvo (em `temp/`, fora do git). Os nove foram regerados com a linha do cabelo cortada no traço, brilho em V, sobrancelha sem sombra e casacos longos inteiros atrás. Depois: cava do Daichi em anel inteiro, laço do Lee sem fiapos, argolas e fivela do Bryan. Resta na roupa: casaco do Lee amassado ajoelhado.

- **Arenas em 3D** (D-126, D-127, D-129, `docs/jogo/CENARIOS.md`): base cinza, os dez cenários e a Arena Champions (final do Mundial do V-Force, D-132) prontos, com placar que lê `state.wins`, a entrada dos bladers já na partida (D-134), a cruz e os círculos no piso, o lugar fechado em volta, os postos dos bladers e prévia de câmera livre. A batalha já acontece nelas (D-135).

## Falta

- **Noite de 26 para 27/12 (D-202):** ciclo contínuo de melhoria das batalhas, sem perguntar. Fila: feras com movimento de verdade, feras brigando, modo supremo, ataques do anime. O que o olheiro vê está em `docs/jogo/OBSERVACOES.md`.
- **Notebook:** Core Ultra 5 225H. Rodar teste pesado em poucos núcleos e com pausa acima de 86 °C; fechar abas sem uso.

- **27/12, duelo das feras e modo supremo** (D-204, D-205): `src/sim/duelo.js`, `src/sim/suprema.js`, `src/render/feras-solidas.js`. Vistos no Chrome com Dragoon e Dranzer; faltam as outras feras, duas pessoas e o DualShock 4.
- **26/12, poderes e câmera** (D-173 a D-184): dez poderes por fera com ou sem a fera, fusões, elementos grandes, câmera perto, giro de 16 mil e rodada de 8 min. Prontos na simulação e na tela. Falta testar com o DualShock 4, medir na GPU integrada e recriar os melhores feitos do anime (D-170).
- **Arena 35% maior** (D-185): `ESCALA_ARENA`. Raios e velocidades da simulação continuam nas medidas do app; no desenho use `MM` de `src/content/arenas-3d.js`, nunca 0,001.
- **Ataques do anime** (D-180, `docs/referencias/ATAQUES_NO_ANIME.md`): pesquisa visual pronta, com medidas e cores; falta criar os efeitos, começando pela Galaxy Storm.
- **Só batalhas** (D-160): sem história nem carreira. O usuário vai escolher o que trazer de `docs/referencias/COMPARATIVO_JOGOS.md`.

- Seleção estilo Street Fighter 6 (D-133) pronta: 10 cards 3:4, 11 paisagens 4:3 e as fotos das beys 3D. Bey 3D nova: `npm run art:cards:beys -- <slug> && npm run art:cards`. Falta testar com o DualShock 4.
- Medir na GPU integrada, no Electron e com o DualShock 4.
- Cachecol, trança e jaqueta aberta: molas testadas só com números; nenhum original usa ainda para ver na tela.
- Barra da camisa ainda amassa um pouco sobre a coxa levantada no lançamento.
- Skill para outros projetos, quando a esteira estiver provada com mais personagens (D-086).
- Pergunta sem resposta: dar volume ao olho, mantendo o tamanho de anime? Recomendação: sim.

- **Etapa do corpo (D-115), em andamento desde 26/12:** só corpo, rosto e cabelo, de short branco, com `--corpo`; prévia em `/design-system/personagens-3d?slug=<slug>&folha=corpo&etapa=corpo`. Roupa pausada até a nota 8. A roupa como peça separada sobre o corpo **ainda não existe**: hoje ela é a pele inflada; só o short já é separado.
- **Tyson sem camisa: nota 9 do usuário (26/12, D-119).** Pernas e braços do gerador aprovados e iguais para todos: não mexer. Agora cada terminal lapida a característica do seu personagem; depois, roupa como peça separada.
- **Avaliação no Gemini, referência realista (D-116):** Ray no corpo: 5,3, 6,8, 6,7 e 6,7 (última: corpo 7,0, rosto 5,5, cabelo 7,5). O rosto foi corrigido pela régua (D-117) no Ray, no Tyson, no Kai e no Max; o Ray ficou na folga do anime e recebeu 6,7 de novo (rosto 5,8), com pedido contrário ao da rodada anterior (queixo menor em vez de maior). Tyson, Kai e Max ainda sem nota do corpo. **Em aberto com o usuário:** o critério para aprovar o corpo. Com roupa: Tyson 6,8, Brooklyn 6,8. Só Tyson, Kai, Ray e Max têm 3D realista na web.
- **Avaliador do elenco: ChatGPT (D-106)**, no lugar do Gemini. Tyson em andamento: melhor nota válida 7,4; o modelo atual (cabeça maior, tufo mais lateral, gola alta, manga curta de forro branco) ainda está sem nota, porque a conta chegou ao limite de anexos em 2026-12-26. No limite do ChatGPT, a análise volta para o Gemini (D-108). Corrigidos depois disso: retalhos da jaqueta no pescoço (`recortar`), manchas na camiseta (tom chapado em `anime.js`) e risco na bochecha com a boca aberta (casca da pele recuada). A costura da cava foi para a divisa da manga em todos (D-107).
- **Prova do gerador** (`npm run art:prova`): o boneco `prova-baixa` leva as opções novas (`gomos`, `punho_vira`, `dentes`, `boca`). Costura que passa da manga para o tronco estica como fio com o braço no alto: `traco` já a corta ali. A simulação de pano varia entre gerações: rode a prova umas três vezes antes de dizer que um teste de costura ou de pano passa.
- **26/12, D-121 e D-122:** ordem corpo, rosto e cabelo, roupa. Kai e Max com medidas do anime, mechas maiores e expressão própria; falta a nota do Gemini dos dois. Sobrancelha sob o cabelo e garganta sem borda solta já estão no gerador, para todos.
