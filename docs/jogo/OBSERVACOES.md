# Observações das batalhas

Arquivo gerado pelo observador (D-158): ele assiste a partidas de CPU × CPU do começo ao fim e abre demandas para quem programa. As fotos ficam em `temp/assistir/<p1>-<p2>/`, fora do git.

## Rodada de observação 1 (2026-12-26)

### Partidas

| # | P1 × P2 | Arena | Vencedor | Duração | Como foi vista |
| --- | --- | --- | --- | --- | --- |
| 1 | Kai (Dranzer G) × Max (Draciel G) | Becos de Hong Kong | Max, 1 × 2 | 3 rodadas de 184, 138 e 165 s de jogo | `npm run assistir`, nível 4 |
| 2 | Tyson (Dragoon G) × Tala (Wolborg 4) | Lago Baikal | Tyson, 2 × 1 | 3 rodadas de 196, 191 e 169 s de jogo | Aba do Chrome, nível 4 |
| 3 | Ray (Driger G) × Brooklyn (Zeus) | Topo das torres da China | Ray, 2 × 1 | 3 rodadas de 81, 176 e 115 s de jogo, aproximadas | Aba do Chrome, nível 4 |
| 4 | Daichi (Gaia Dragoon G) × Bryan (Falborg 2) | Piscina pública | Daichi, 2 × 1 | 3 rodadas de 69, 89 e 122 s de jogo, aproximadas | Aba do Chrome, nível 4 |

As três rodadas da partida 1 acabaram por parada. Nenhuma saída da arena.

Na partida 2 as duas primeiras rodadas acabaram com a bey fora e a terceira por parada. O código estava sendo editado, então a página recarregou antes de a partida valer; depois disso a aba ignorou as recargas e ela foi vista do começo ao fim.

### Conferência do fluxo

Fotos da partida 1, em `temp/assistir/kai-hiwatari-max-tate/`.

| Item | Partida 1 | Prova |
| --- | --- | --- |
| Contagem com olhos e número | ✅ | `055`, `057`, `080` |
| Bey só aparece ao ser lançada | ❌ | `057` e `081`: bey verde parada no ar, atrás da arena, ainda no "1" |
| Bladers assistindo depois de lançar | ✅ Max de pé, punhos na frente | `031`, `094` |
| As duas beys no quadro | ✅ na maior parte | `011`, `060`, `096` |
| Textos sem sobrepor | ❌ | `020`, `017`, `031`, `059` |
| Vídeo do especial | ✅ seis especiais | `017`, `065`, `066`, `068` |
| Técnicas das feras | ✅ 16 no total, dos dois lados | `diario.txt` |
| Disputa de força sem mandar apertar nem contar | ✅ | `008`, `009`, `029` |
| Fim da rodada, placar e próxima rodada | ✅ | `051` a `055` |
| Vencedor comemora e perdedor faz a derrota, visíveis | ❌ nenhum dos dois aparece | `103`, `105`, `106`, `108`, `109` |
| Tela final com opções | ✅ Revanche e Trocar personagens | `103` |
| Console limpo | ❌ 19 avisos de chave repetida | `diario.txt`, aos 654,9 s |
| Desenhos por segundo (indício) | ✅ de 48 a 60, com uma parada de 173 s | `diario.txt` |

A parada de 173 s (de 156 a 329 s) foi da máquina, não do jogo, ao que tudo indica: carga em 150, memória cheia, e o processo de vídeo do Chrome do usuário também caiu às 21:22:33. Não foi medido o que causou.

Fotos da partida 2, em `temp/assistir/chrome/`.

| Item | Partida 2 | Prova |
| --- | --- | --- |
| Batalha com as duas beys no quadro | ✅ | `t2-27`, `t2-28` |
| Momento da saída da arena | ❌ nas duas vezes só aparece a parede de gelo | `t2-23`, `t2-24`, `t2-32` |
| Queda por parada | ✅ a que perdeu tomba e a outra segue girando | `t2-40`, `t2-41` |
| Rodada com o nome e a cor de quem venceu | ✅ corrigido durante a observação | `t2-26`, `t2-37` |
| Derrota do Tala: abaixa a cabeça e cai de joelhos | ✅ | `t2-43`, `t2-44`, `t2-45` |
| Comemoração do Tyson, braços para cima, ao lado do painel | ✅ | `t2-46` a `t2-49` |
| Os dois lados atacam | ✅ 140 investidas do Tyson e 150 do Tala nas duas primeiras rodadas | diário da página |
| Desenhos por segundo | ✅ mínimo 29, mediana 60 | medido a cada segundo |

Na partida 3 as três rodadas acabaram com a bey fora. Fotos `t3-50` a `t3-79`, na mesma pasta.

| Item | Partida 3 | Prova |
| --- | --- | --- |
| Go Shoot e queda das beys | ✅ | `t3-50` a `t3-52` |
| Vídeo do especial | ✅ | `t3-55`, `t3-75` |
| Técnicas das duas feras | ✅ 7 do Ray e 15 do Brooklyn | `t3-56`, `t3-58` |
| Reação entre elementos (Relâmpago no escuro) | ✅ apareceu nesta partida | `t3-57` e o diário |
| Momento da saída da arena | ❌ a bey some atrás da borda | `t3-61`, `t3-62` |
| Derrota do Brooklyn | ✅ de pé no começo, com a roupa suja; a cabeça sai cortada. O resto da queda não foi fotografado | `t3-77` |
| Comemoração do Ray e tela final | ✅ | `t3-78`, `t3-79` |
| Os dois lados atacam | ✅ mas desigual: 80 do Ray e 133 do Brooklyn | diário da página |
| Desenhos por segundo | ✅ mínimo 53, mediana 60 | medido a cada segundo |

Na partida 4 as duas primeiras rodadas acabaram com a bey fora e a terceira por parada. Fotos `t4-96` a `t4-117`.

| Item | Partida 4 | Prova |
| --- | --- | --- |
| Contagem | ✅ | `t4-96` |
| Bey só aparece ao ser lançada | ❌ a de Bryan já está no ar, longe do lançador, com o "1" na tela | `t4-97` |
| Vídeo do especial | ✅ | `t4-100`, `t4-101` |
| Técnicas e reação (Vento de poeira) | ✅ | diário da página |
| Momento da saída da arena | ❌ o pé do blader ou a borda enchem a tela | `t4-105`, `t4-106`, `t4-108`, `t4-109` |
| Derrota do Bryan: sujo e de joelhos | ✅ | `t4-114` a `t4-116` |
| Comemoração do Daichi e tela final | ✅ | `t4-117` |
| Os dois lados atacam | ✅ 69 do Daichi e 82 do Bryan até a metade da 3ª rodada | diário da página |
| Desenhos por segundo | ✅ mínimo 47, mediana 60 | medido a cada segundo |

A comemoração e a derrota não dividem o quadro: vem primeiro quem perdeu, depois quem venceu ao lado do painel.

### Jogando como pessoa

Teclado, P1. Fotos `j-80` a `j-95`. Quem jogou foi um roteiro simples, então o resultado das lutas não mede equilíbrio.

- **Só correr atrás e apertar F perde feio** (Kai × Max, nível 3): em 100 s, giro de 0,17 contra 0,87. É bom sinal: repetir é punido.
- **Voo de Fogo (Dranzer):** soltar o direcional e segurar V por 1,5 s funciona, e acertou. Tirou 0,03 de giro.
- **Olho do Furacão (Dragoon):** sai se o direcional der a volta em cerca de 0,7 s (levou 3,5 s). Com volta de 1,3 s não saiu em 6 s. A tela não diz qual é a velocidade.
- **Furacão gigante (Dragoon no centro):** não saiu. A bey chega ao centro com embalo, passa direto e, com o direcional solto e V apertado, foi parar a 739 mm do centro. As regras dele mudaram durante o teste (D-176).
- **Engine Gear:** F + G funcionou, de 0,14 para 0,27. O painel diz "pronto", mas não diz as teclas.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Quando | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-1 | alta | erro | No fim da partida só há o painel "MAX VENCE!" sobre a arena escura. A câmera roda perto do piso. Nem a comemoração nem a derrota aparecem | `103` a `109` | Levar a câmera aos dois bladers por uns 4 s antes de abrir o painel, e pôr o painel de lado, sem escurecer tudo | feita |
| O-2 | alta | erro | Uma bey verde pequena aparece no ar, atrás da arena, com o "1" ainda na tela e o cordão já puxado | `057`, `081`, `t4-97` | Soltar a bey junto com o Go Shoot, não antes. Suposição: o cordão é puxado na contagem e a bey voa antes da hora | aberta |
| O-3 | alta | visual | A barra de comandos cobre o nome ao lado da fera: "Fera em campo" vira "Fera em", "Blazing Gigs" vira "Blazing" | `031`, `023`, `017` | Estreitar a barra ou subir o nome. Em CPU × CPU, esconder a barra | feita |
| O-4 | média | visual | A faixa amarela (CRÍTICO, ESCUDO QUEBROU, ENGINE GEAR, nome da fera) cobre as beys no momento da pancada | `007`, `047`, `059`, `090` | Levar para baixo do relógio, como já foi feito com o aviso da jogada (D-142) | feita: o aviso amarelo subiu para baixo do relógio |
| O-5 | média | visual | "APAROU!" aparece em cima do nome da técnica ("MARÉ!") | `020` | Uma fila só para os textos de cima, ou uma linha para cada | aberta |
| O-6 | média | visual | O texto "SEM FÔLEGO! Recue para o meio e respire" continua na tela com a bey já parada e o resultado aberto; "INTERROMPEU!" também | `049`, `050`, `100`, `102` | Limpar os avisos quando a rodada acaba | aberta |
| O-7 | média | visual | A oval do resultado mostra o rosto do vencedor com "RODADA PERDIDA", e usa azul para vitória do P1, que é o lado vermelho | `051`, `075` | Contra a CPU, dizer "Max venceu a rodada" ou mostrar o rosto de quem perdeu; usar a cor do vencedor | feita |
| O-8 | média | visual | Com a fera em campo as beys ficam minúsculas, cobertas por ela, e a cabeça da fera sai do quadro atrás do relógio | `018`, `071`, `031` | Fera mais transparente perto das beys, e câmera que não corte a cabeça | aberta |
| O-9 | média | estratégia | A CPU insiste: 141 avisos de golpe manjado, 103 só do Max | partida toda | Fazer a CPU trocar de jogada quando for lida (a CPU mudou durante a partida: conferir na próxima) | aberta: continua na rodada 2, até 64 avisos para cada 100 investidas (ver O-37) |
| O-10 | média | estratégia | 8 das 15 disputas de força empataram, com toques como 9 × 9 e 10 × 10 | `diario.txt` | CPU de mesmo nível toca no mesmo ritmo: sortear mais o ritmo ou premiar quem percebe primeiro | aberta |
| O-11 | média | estratégia | Os giros caem quase juntos nas três rodadas; na 1ª os dois marcam 0 no painel e ainda há um vencedor | `049`, `050` | Mostrar por que o vencedor venceu (repetir o último choque ou dizer quem caiu primeiro) | aberta |
| O-12 | média | ideia | Dranzer e Draciel ficaram juntas em campo nas três rodadas, com fogo em cima da água, e nenhuma reação entre elementos saiu no diário (D-157) | `023`, `024`, `094` | Vapor onde o fogo toca a água. No começo da observação nenhum código emitia `reacao` | parece feita: Driger × Zeus reagiu na partida 3; falta ver fogo × água |
| O-13 | baixa | estratégia | Nenhuma bey montou na outra na partida inteira (6 pisões) | `diario.txt` | Conferir se a CPU segura o direcional ao cair | feita ou variava: montou nas partidas 2 e 3 |
| O-14 | baixa | erro | 19 avisos do React de duas chaves iguais, todos no mesmo instante do especial | `diario.txt`, 654,9 s | Suposição: ids feitos com `performance.now()` para dois avisos no mesmo momento. Usar um contador | aberta |
| O-15 | baixa | visual | Só o rosto ou as pernas dos bladers entram no quadro, cortados pelo painel | `002`, `014`, `026` | Quando o blader entrar no plano, mostrar da cintura para cima | aberta |
| O-16 | alta | erro | Quando a bey sai da arena, a câmera mostra só a parede: ninguém vê a bey voar nem cair, e é a melhor hora da luta | `t2-23`, `t2-24`, `t2-32` | Repetiu em 5 das 5 saídas fotografadas (também `t3-61`, `t3-62`, `t4-105` a `t4-109`). Filmar a saída de cima ou do lado de fora, com a bey e a borda no quadro, e impedir a câmera de entrar na parede | **reaberta** (ver O-35): melhor, a borda entra no quadro, mas a bey vira um ponto e some |
| O-17 | alta | visual | Dragoon e Wolborg têm quase a mesma cor (`#7fe9ff` e `#9ff4ff`): no gelo, as duas feras viram um borrão só | `t2-09`, `t2-22`, `t2-31` | Afastar as cores (Dragoon mais azul, por exemplo) e escurecer o contorno em piso claro | em parte: Dragoon ficou mais azul |
| O-18 | média | visual | Dragoon G e Wolborg 4 são cinza e giram iguais; só o anel do piso diz quem é quem | `t2-27`, `t2-41` | Anel mais forte, ou um filete da cor do jogador na bey | aberta |
| O-19 | média | visual | "MANJADO!" fica sobre o nome da técnica e às vezes sobre outro aviso, com as duas frases misturadas | `t2-06`, `t2-09`, `t2-10`, `t2-12` | Um aviso por vez: o novo tira o antigo na hora | aberta: visto de novo, "NO VAZIO!" sobre "ESCUDO QUEBROU!" (ver O-38) |
| O-20 | média | estratégia | A partida continua com muito golpe manjado: 84 do Tyson e 97 do Tala em duas rodadas, para 140 e 150 investidas | diário da página | Mostrar o aviso só quando o jogador humano for lido, e fazer a CPU variar mais | aberta: ver O-37 |
| O-21 | média | estratégia | A hora da fera varia demais: aos 80 s de rodada em Tyson × Tala, aos 17 s em Ray × Brooklyn, e também em Daichi × Bryan, com as duas feras a 0,4 s uma da outra | `t2-12`, `t3-53`, `t3-54`, `t4-98`, `t4-99` | Aproximar os dois casos: cedo demais tira o clímax, tarde demais deixa o começo parado | aberta: na rodada 2 a primeira fera entrou de 46 a 156 s |
| O-22 | alta | visual | No Estádio BEGA, com a fera em campo, a câmera sai para fora da grade e as barras tapam a luta, inclusive na hora de mirar o Voo de Fogo | `j-83`, `j-84`, `j-86`, `j-87` | Esconder ou deixar transparente a grade entre a câmera e as beys | feita: a grade entre a lente e a luta some |
| O-23 | alta | ideia | A técnica do acelerador é o golpe mais forte e a luta não conta que ela existe. O gesto só está na Lista de golpes, dentro da pausa | `j-83`, `j-87` | Na primeira vez que a fera entra, uma linha junto do nome dela: "Solte o direcional e segure V" | aberta |
| O-24 | alta | estratégia | Não dá para parar no centro: com o direcional solto e V apertado, a Dragoon escorregou até a borda e o furacão gigante não carregou | `j-93`, `j-94` | Frear a bey quando a fera está em campo, o direcional está solto e ela está perto do centro | aberta, conferir com a D-176 |
| O-25 | média | visual | Na folha de golpes (Espaço), "Virada" cobre o nome do golpe da fera, e o motivo diz "Falta barra da fera" com a fera em campo | `j-87` | Subir a folha e trocar o motivo por "Espere a barra encher de novo" | aberta |
| O-26 | média | visual | "Engine Gear pronto" não mostra as teclas; a fera mostra "R + T" | `j-83` | Mostrar "F + G" ao lado | aberta |
| O-27 | média | estratégia | Desde a mudança na física, 7 das 9 rodadas das partidas 2, 3 e 4 acabaram com a bey fora, três delas com quem perdeu ainda acima de 0,25 de giro (0,57, 0,41 e 0,29) | diário da página, `t3-63` | Conferir no `npm run estrategia` quantas rodadas ainda acabam por parada | aberta: na rodada 2, 4 de 5 rodadas acabaram fora, uma delas empatada em giro (0,35 × 0,33) |
| O-28 | média | estratégia | As técnicas "Fôlego!" e "Smash!" saem várias vezes seguidas no fim da rodada: 5 "Fôlego!" do Brooklyn em 28 s, e 12 "Smash!" dos dois em 42 s na partida 4 | `t3-68`, `t3-69`, `t4-110` | Espera maior entre duas iguais, ou perder força ao repetir, como as investidas | em parte: 7 s entre golpes iguais da CPU |
| O-29 | baixa | visual | Na cena da derrota, a cabeça dos bladers altos fica cortada até eles se abaixarem | `t2-43`, `t3-77` | Enquadrar pela altura do blader | aberta: visto de novo com o Kai |
| O-30 | baixa | visual | O anel do vencedor aparece, mas a oval do resultado cobre metade da bey dele | `t2-36`, `t3-71`, `t3-73` | Baixar a mira da câmera ou subir a oval | aberta |
| O-31 | baixa | visual | "VENCEU NA FORÇA!" aparece grande quando quem venceu foi o oponente | `j-82` | Pôr o nome no título: "Max venceu na força!" | aberta |
| O-32 | média | visual | "GAIA DRAGOON (STRATA DRAGOON)!" ocupa duas linhas e a largura toda da tela, bem na entrada da fera | `t4-99` | Só "GAIA DRAGOON!" na faixa | aberta |
| O-33 | média | estratégia | Quando as duas feras entram juntas, os especiais saem logo depois (1,4 s em um caso) e viram dois vídeos seguidos | `t4-99` a `t4-102` | Pedir alguns segundos de fera em campo antes do especial | aberta: nas 8 vezes medidas na rodada 2 o especial saiu de 1 a 6 s depois da fera (ver O-39) |
| O-34 | baixa | visual | No placar da arena o Bryan tem cabelo lilás; o modelo 3D e o retrato têm cabelo cinza | `t4-98`, `t4-116` | Usar o mesmo retrato nos dois | aberta |

## Rodada de observação 2 (2026-12-26, noite)

Vista em aba do Chrome, `auto=1`, nível 4. Mediu-se o estado a cada 0,5 s e o diário da página. O código mudou durante a observação, e isso serviu de comparação: a mesma dupla foi vista antes e depois de o poder passar a custar barra (D-186), e as duas últimas já com o domínio por tipo (D-189). As provas são o relógio da tela e o diário; não há fotos em disco.

### Partidas

| # | P1 × P2 | Versão | O que foi visto |
| --- | --- | --- | --- |
| 5 | Tyson × Kai, Lago Baikal | poder sem custo | 1ª rodada inteira (152 s, Kai fora) e 70 s da 2ª |
| 6 | Tyson × Kai, Arena Champions | poder custa 30% da barra | partida inteira, Tyson 2 × 0: 317 s por parada e 314 s com Kai fora |
| 7 | Ray × Max, arena sorteada | custo + domínio | 1ª rodada (284 s, Ray fora) |
| 8 | Kai × Ray, arena sorteada | custo + domínio | 1ª rodada (244 s, Ray fora) |

### Medidas por rodada inteira

| Medida | 5 | 6 (1ª) | 6 (2ª) | 7 | 8 |
| --- | --- | --- | --- | --- | --- |
| Poderes por minuto, P1 / P2 | 9,1 / 8,3 | 0,2 / 0,9 | 0,6 / 0,6 | 3,8 / 4,0 | 2,7 / 4,4 |
| Tempo com algum poder na arena | 66% | 5% | 9% | 40% | 34% |
| Tempo com fera de alguém | 34% | 11% | 9% | 21% | 24% |
| Fera entra aos (P1 / P2) | 95 / 82 s | 149 s / nunca | nunca / 156 s | 46 / 93 s | 87 / 61 s |
| Especial depois da fera | 5 / 1 s | 4 s | 5 s | 5 / 2 s | 6 / 5 s |
| Investidas por minuto, P1 / P2 | 21 / 23 | 24 / 22 | 23 / 20 | 25 / 26 | 22 / 22 |
| Avisos de golpe manjado, P1 / P2 | 31 / 9 | 81 / 27 | 77 / 17 | 73 / 71 | 20 / 51 |

Os desenhos por segundo tiveram mediana de 60 nas partidas 5 e 6 (58 na 2ª rodada) e de 28 a 42 nas 7 e 8. **Não dá para culpar o jogo**: outra tarefa ocupava vários núcleos na partida 7 (carga 19).

### O que funcionou

- **O custo do poder resolveu o excesso**: de 17 poderes por minuto, somando os dois, para cerca de 1. As beys passaram a ser vistas quase o tempo todo.
- **Final da partida 6**: Tyson venceu com 530 de giro contra 0, as duas beys coladas e a de Kai tombando de perto. Foi o melhor momento da noite.
- **Furacão invertido** (relógio 304): a câmera abre, o cone ocupa a arena, pedras voam e os dois bladers são erguidos do chão. É o padrão a seguir nos outros golpes principais.
- **Câmera perto** (D-181): distância mediana de 0,55 a 0,67; só abre além de 1 em 5% a 19% do tempo.
- **Fim da partida**: Kai sujo, Tyson comemorando ao lado do painel, sem cobrir ninguém.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-35 | alta | erro | Na saída da arena a bey é um ponto no começo e logo some: sobra chão ou borda vazia até o "VENCE!" | 4 de 4 saídas: partida 5 (relógio 295), 6 (166), 7 (196), 8 (237) | Seguir a bey de perto por 1 s, em câmera lenta, e só então abrir até ela cair do lado de fora | **aberta depois da correção**: repetiu nas 4 saídas fotografadas da rodada 3; na última, já com o código das 23:27 (Ray × Kai, Arena Champions, relógio 357), a borda ocupa a tela e a bey é um ponto ao longe |
| O-36 | alta | estratégia | O domínio devolveu parte do excesso: enche a barra tão rápido que a fera do Ray entrou aos 46 s e o primeiro poder saiu aos 5 s | partidas 7 e 8 na tabela acima, contra 149 e 156 s na 6 | O domínio dar fôlego e força, e pouca barra. Meta: 1ª fera depois de 90 s e 2 a 3 poderes por minuto somando os dois | em parte: na rodada 3 a 1ª fera veio de 84 a 98 s (59 s na primeira página), mas os poderes ainda somam de 5 a 8 por minuto |
| O-37 | alta | estratégia | O excesso mudou de lugar: agora é a investida que sai sem parar, uma a cada 2,5 s de cada lado, e com mais avisos de manjado do que a metade das investidas em seis dos dez casos | linhas de investida e de manjado acima | Investida manjada custar mais fôlego, e a CPU, ao ser lida, trocar por guarda, volta ou espera de 3 a 4 s | aberta: igual na rodada 3, de 22 a 31 investidas por minuto de cada lado |
| O-38 | média | visual | Ainda há dois avisos no mesmo lugar: a caixa escura (Em cheio, No vazio, Aparou, Choque) cobre a faixa amarela (Escudo quebrou, Pelas costas, Embalo cheio, nome da fera) | partida 6 (relógio 205), 7 (396), 5 (365: tapa "DRANZER!") | Uma fila só, com prioridade: fera, escudo, costas, embalo, choque. Aviso menor não entra com um maior na tela | quase feita: nas 4 últimas partidas da rodada 3 a medição não achou texto grande sobreposto; sobra a faixa da fera (ver O-46) |
| O-39 | alta | estratégia | Quem chama a fera solta o especial logo em seguida, sempre: são dois vídeos ou cortes quase colados e nenhuma espera | de 1 a 6 s nas 8 vezes medidas | A CPU guardar o especial para a brecha ou para o fim da fera; ou o especial ficar mais forte quanto mais a fera luta antes | em parte: na rodada 3 o especial veio de 2 a 19 s depois da fera, com mediana de 6 s |
| O-40 | média | estratégia | Sem fera e com 1 poder por minuto, os primeiros 150 s da partida 6 ficaram parecidos: volta, choque, "Em cheio", volta | 1 poder em 150 s, dos dois lados juntos | Não voltar aos poderes: variar o choque comum (ver "Para exagerar"). O ponto certo está entre a partida 6 e a 7 | aberta |
| O-41 | média | visual | Na arena vermelha o fogo da Dranzer e o anel vermelho do P1 quase somem no piso; na verde, a Draciel verde também | partida 6 (relógio 418 e 322), 7 (460) | Escurecer o piso em volta do poder e dar contorno claro ao anel e à bey | aberta: de novo na Arena Champions, com o anel do P1 |
| O-42 | média | visual | A entrada da fera não mostra a fera: só um brilho sobre a bey, as pernas transparentes ao fundo e a faixa amarela | partida 6 (relógio 331), 5 (365) | Um corte curto de baixo para cima, da bey até a cabeça da fera, e depois voltar para perto | em parte: agora a câmera abre e o céu rasga ou a água sobe (D-196); falta o rosto da fera (ver O-46) |
| O-43 | baixa | visual | As quatro barras de cada lado não têm nome, e agora há mais duas etiquetas embaixo (tipo e Engine Gear) | todas as partidas | Um ícone por barra, e a etiqueta do tipo só ao mudar de domínio | aberta |

### Para exagerar

1. **Choque que cresce com a luta.** No começo, faísca pequena. Quando os dois giros passam de meio para baixo, cada choque ganha onda de poeira, piso marcado e um quadro parado. A luta sem fera fica maior sem gastar poder.
2. **Último suspiro.** Com as duas beys abaixo de 1.000 de giro, o som da torcida some, fica só o zumbido das beys, a câmera desce ao piso e o tempo anda a 60%. O final 530 × 0 da partida 6 pedia isso.
3. **Saída em três cortes.** O choque, a bey passando rente à lente, a bey fincando no chão aos pés do dono, com a reação do rosto dele.
4. **Fera pronta e guardada.** Com a barra cheia e sem chamar, os olhos do bit chip acendem, o blader aperta o punho e a sombra da fera aparece no piso. Poupar vira ameaça visível para o outro.
5. **Marcas que ficam.** Onde o golpe principal caiu, a arena guarda a cicatriz até o fim da rodada: gelo rachado, piso queimado, poça.
6. **Levar os bladers no golpe.** O que o furacão invertido faz com os dois serve para as outras feras: fogo que joga o cachecol do Kai para trás, onda que molha, trovão que os faz cobrir o rosto.

## Rodada de observação 3 (2026-12-26, 23h10 às 23h35)

Mesmo jeito de medir da rodada 2, em aba do Chrome, `auto=1`, nível 4. Foco: a chegada da fera (D-196), o golpe principal gigante (D-194) e o ambiente que ele deixa (D-198).

### Partidas

| # | P1 × P2 | O que foi visto |
| --- | --- | --- |
| 9 | Max × Tyson, terraço | 130 s da 1ª rodada, ainda sem o ambiente |
| 10 | Max × Tyson, Arena Champions | 1ª rodada inteira: 292 s, Tyson fora |
| 11 | Kai × Max, Lago Baikal | 98 s da 1ª rodada, até o fim do ambiente da Dranzer |
| 12 | Tala × Bryan, piscina | 1ª rodada inteira: 153 s, Bryan fora |
| 13 | Ray × Kai, Torres da China | partida inteira, Kai 2 × 0: 69 e 235 s, Ray fora nas duas |
| 14 | Ray × Kai, Arena Champions | só o fim da 1ª e boa parte da 2ª rodada, para conferir a saída da arena: Kai fora nas duas, a 2ª com 42% de giro. Fora da tabela de medidas |

### Medidas por rodada inteira

| Medida | 10 | 12 | 13 (1ª) | 13 (2ª) |
| --- | --- | --- | --- | --- |
| Poderes por minuto, P1 / P2 | 2,9 / 1,8 | 2,0 / 2,8 | 5,2 / 2,6 | 2,8 / 2,5 |
| Tempo com algum poder na arena | 29% | 33% | 38% | 28% |
| Tempo com fera de alguém | 32% | 38% | 0% | 35% |
| Fera entra aos (P1 / P2) | 231 / 85 e 203 s | 125 / 86 s | nenhuma | 98 e 192 / 117 s |
| Especial depois da fera | 2 / 5 e 6 s | 19 / 6 s | nenhum | 13 e 6 / 8 s |
| Investidas por minuto, P1 / P2 | 24 / 22 | 22 / 26 | 31 / 30 | 25 / 22 |
| Avisos de golpe manjado, P1 / P2 | 79 / 65 | 41 / 40 | 19 / 6 | 59 / 22 |
| Desenhos por segundo, mediana | 60 | 48 | 60 | 60 |

### O ambiente do golpe principal se entende?

**Não pelo texto; em parte pela imagem.** O nome e a explicação ("Chão em brasa", "Era do gelo") saem no mesmo instante do vídeo do especial e somem 2,6 s depois. O vídeo segue por mais uns 4 s. Medido em 6 de 6 casos: quando a luta volta, o texto já sumiu.

| Ambiente | Dá para entender vendo? | Atrapalha a visão? | Giro perdido em 9 s: dono / outro |
| --- | --- | --- | --- |
| Mar revolto (Draciel) | Sim: o piso vira água e espuma, e quem bate é jogado longe | Pouco no fim; no começo o corpo da Draciel cobre metade da tela | não medido inteiro |
| Olho do tornado (Dragoon) | Em parte: funis e pedras, mas não se vê que o outro está sendo levado | **Sim**: a Draciel fica do tamanho de um ponto e a Dragoon some no próprio brilho | não medido inteiro |
| Chão em brasa (Dranzer) | Pouco: o piso fica só alaranjado e a parede parece madeira listrada | Pouco | 0,10 / ganhou 0,05 |
| Vento cortante (Falborg) | Pouco: riscos brancos | Não | 0,00 / 0,04 |
| Era do gelo (Wolborg) | Em parte: estacas em volta, mas o piso continua verde | Não | terminou com o outro fora |
| Tempestade (Driger) | Pouco: raios em volta da arena, longe do alvo | O funil verde cobre um lado da arena | 0,06 / 0,06 e 0,00 / ganhou 0,04 |

Os números de giro são de um caso cada (dois na Tempestade) e incluem choques e Engine Gear: indicam, não provam.

### O que funcionou

- **Chegada da fera**: o céu rasgado da Dragoon (partida 9, relógio 355), a coluna de água da Draciel com os dois bladers em volta (10, relógio 248) e os raios da Driger por trás do Ray (13, relógio 381). Foi a maior melhora desde a rodada 2.
- **Funil do golpe principal** com pedras voando e bladers erguidos, em cinco feras diferentes.
- **Mar revolto** é o melhor ambiente: muda o piso, tem um centro claro e pune quem insiste.
- **Avisos**: quase não se cobrem mais.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-44 | alta | erro | O aviso do ambiente fica escondido atrás do vídeo: quem joga nunca lê o que mudou nem como responder | 6 de 6 casos: texto some 4,2 a 4,3 s antes de o vídeo acabar | Mostrar ao voltar para a luta, com a resposta (`sai`) para quem sofre: "Não pare de correr!" | aberta |
| O-45 | alta | visual | Não há sinal de que o ambiente está ativo, de quem é e quando acaba | partidas 10 a 13 | A borda da arena acende na cor do dono e apaga em volta, como relógio de 9 s. Ícone pequeno no painel de quem sofre | aberta |
| O-46 | alta | visual | O nome cobre o melhor quadro: "DRAGOON!" tapa o rasgo no céu, e a faixa do golpe ("GALAXY STORM!", "BLAZING GIGS!", "STROBLITZ ATTACK!") atravessa o funil de lado a lado | 9 (relógio 355 e 350), 11 (389), 12 (388) | Nome embaixo, no terço inferior, menor e por 1 s, ou só depois do primeiro impacto | aberta |
| O-47 | alta | visual | No ambiente da Dragoon a câmera volta aberta e as beys quase somem | 10 (relógio 387 a 382) | Voltar para perto em até 1 s depois do funil, e baixar o brilho na bey dona | aberta |
| O-48 | média | estratégia | A Tempestade não acerta ninguém: o raio só pega quem anda devagar, e a CPU nunca para | 9 raios, 0 acertos na partida 13 | Raio marcado no piso onde o outro vai estar, com 0,6 s para mudar de rumo (o código mudou às 23:28: conferir) | aberta |
| O-49 | média | visual | A parede de fogo da Dranzer parece madeira ou panqueca: faixas lisas, sem língua de fogo nem brilho | 11 (relógio 389 e 386) | Bordas rasgadas subindo, miolo claro, fumaça escura no topo, e o piso com rachaduras acesas | aberta |
| O-50 | média | estratégia | Todas as 4 rodadas inteiras acabaram fora, e o Ray caiu com 71% de giro aos 69 s, antes de qualquer fera | tabela de medidas, e mais as 2 da partida 14; com a rodada 2, 10 de 11 | Acima de 50% de giro, a borda devolver a bey tonta em vez de deixar sair, salvo golpe principal | aberta |
| O-51 | média | estratégia | O Bryan, na frente (0,60 × 0,55), esquivou para fora da arena sozinho durante a Era do gelo | partida 12: esquiva 3 quadros antes da saída | A CPU não esquivar na direção da borda, ainda mais no gelo | aberta |
| O-52 | baixa | visual | Uma bey fica embaixo do painel ou do relógio quando se afasta | 9 (relógio 472, Dragoon sob o painel do Tyson; 403, sob o relógio) | A câmera tratar a faixa de cima como fora do quadro | aberta |

### Para exagerar

1. **O piso vira o elemento.** O Mar revolto já faz. Gelo: a arena toda fica branca e racha a cada choque. Brasa: rachaduras acesas que pulsam. Tempestade: o piso molhado reflete os raios.
2. **A bey de quem sofre mostra que sofre.** Geada no gelo, fumaça na brasa, faíscas na tempestade, água espirrando no mar. Explica a regra sem texto.
3. **Contra-ataque da Draciel em grande.** Quem bate no centro é lançado numa coluna de água, com a câmera acompanhando a bey no ar por meio segundo.
4. **Fim do ambiente com estouro.** Aos 9 s o céu fecha, a água escoa pela borda ou o gelo se quebra de uma vez, com 1 s de silêncio antes de a luta voltar.
5. **O outro blader reage.** Tyson segura o boné no vento, Kai cobre o rosto do raio, Bryan escorrega no gelo.
6. **Ambiente contra ambiente.** Quando um engole o outro (a regra já existe), as duas paredes se chocam no meio antes de uma vencer.
