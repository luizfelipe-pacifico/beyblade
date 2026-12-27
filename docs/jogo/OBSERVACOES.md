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
| O-9 | média | estratégia | A CPU insiste: 141 avisos de golpe manjado, 103 só do Max | partida toda | Fazer a CPU trocar de jogada quando for lida (a CPU mudou durante a partida: conferir na próxima) | aberta |
| O-10 | média | estratégia | 8 das 15 disputas de força empataram, com toques como 9 × 9 e 10 × 10 | `diario.txt` | CPU de mesmo nível toca no mesmo ritmo: sortear mais o ritmo ou premiar quem percebe primeiro | aberta |
| O-11 | média | estratégia | Os giros caem quase juntos nas três rodadas; na 1ª os dois marcam 0 no painel e ainda há um vencedor | `049`, `050` | Mostrar por que o vencedor venceu (repetir o último choque ou dizer quem caiu primeiro) | aberta |
| O-12 | média | ideia | Dranzer e Draciel ficaram juntas em campo nas três rodadas, com fogo em cima da água, e nenhuma reação entre elementos saiu no diário (D-157) | `023`, `024`, `094` | Vapor onde o fogo toca a água. No começo da observação nenhum código emitia `reacao` | parece feita: Driger × Zeus reagiu na partida 3; falta ver fogo × água |
| O-13 | baixa | estratégia | Nenhuma bey montou na outra na partida inteira (6 pisões) | `diario.txt` | Conferir se a CPU segura o direcional ao cair | feita ou variava: montou nas partidas 2 e 3 |
| O-14 | baixa | erro | 19 avisos do React de duas chaves iguais, todos no mesmo instante do especial | `diario.txt`, 654,9 s | Suposição: ids feitos com `performance.now()` para dois avisos no mesmo momento. Usar um contador | aberta |
| O-15 | baixa | visual | Só o rosto ou as pernas dos bladers entram no quadro, cortados pelo painel | `002`, `014`, `026` | Quando o blader entrar no plano, mostrar da cintura para cima | aberta |
| O-16 | alta | erro | Quando a bey sai da arena, a câmera mostra só a parede: ninguém vê a bey voar nem cair, e é a melhor hora da luta | `t2-23`, `t2-24`, `t2-32` | Repetiu em 5 das 5 saídas fotografadas (também `t3-61`, `t3-62`, `t4-105` a `t4-109`). Filmar a saída de cima ou do lado de fora, com a bey e a borda no quadro, e impedir a câmera de entrar na parede | feita no código: a câmera filma de cima, por dentro; falta ver na tela |
| O-17 | alta | visual | Dragoon e Wolborg têm quase a mesma cor (`#7fe9ff` e `#9ff4ff`): no gelo, as duas feras viram um borrão só | `t2-09`, `t2-22`, `t2-31` | Afastar as cores (Dragoon mais azul, por exemplo) e escurecer o contorno em piso claro | em parte: Dragoon ficou mais azul |
| O-18 | média | visual | Dragoon G e Wolborg 4 são cinza e giram iguais; só o anel do piso diz quem é quem | `t2-27`, `t2-41` | Anel mais forte, ou um filete da cor do jogador na bey | aberta |
| O-19 | média | visual | "MANJADO!" fica sobre o nome da técnica e às vezes sobre outro aviso, com as duas frases misturadas | `t2-06`, `t2-09`, `t2-10`, `t2-12` | Um aviso por vez: o novo tira o antigo na hora | aberta |
| O-20 | média | estratégia | A partida continua com muito golpe manjado: 84 do Tyson e 97 do Tala em duas rodadas, para 140 e 150 investidas | diário da página | Mostrar o aviso só quando o jogador humano for lido, e fazer a CPU variar mais | aberta |
| O-21 | média | estratégia | A hora da fera varia demais: aos 80 s de rodada em Tyson × Tala, aos 17 s em Ray × Brooklyn, e também em Daichi × Bryan, com as duas feras a 0,4 s uma da outra | `t2-12`, `t3-53`, `t3-54`, `t4-98`, `t4-99` | Aproximar os dois casos: cedo demais tira o clímax, tarde demais deixa o começo parado | aberta |
| O-22 | alta | visual | No Estádio BEGA, com a fera em campo, a câmera sai para fora da grade e as barras tapam a luta, inclusive na hora de mirar o Voo de Fogo | `j-83`, `j-84`, `j-86`, `j-87` | Esconder ou deixar transparente a grade entre a câmera e as beys | feita: a grade entre a lente e a luta some |
| O-23 | alta | ideia | A técnica do acelerador é o golpe mais forte e a luta não conta que ela existe. O gesto só está na Lista de golpes, dentro da pausa | `j-83`, `j-87` | Na primeira vez que a fera entra, uma linha junto do nome dela: "Solte o direcional e segure V" | aberta |
| O-24 | alta | estratégia | Não dá para parar no centro: com o direcional solto e V apertado, a Dragoon escorregou até a borda e o furacão gigante não carregou | `j-93`, `j-94` | Frear a bey quando a fera está em campo, o direcional está solto e ela está perto do centro | aberta, conferir com a D-176 |
| O-25 | média | visual | Na folha de golpes (Espaço), "Virada" cobre o nome do golpe da fera, e o motivo diz "Falta barra da fera" com a fera em campo | `j-87` | Subir a folha e trocar o motivo por "Espere a barra encher de novo" | aberta |
| O-26 | média | visual | "Engine Gear pronto" não mostra as teclas; a fera mostra "R + T" | `j-83` | Mostrar "F + G" ao lado | aberta |
| O-27 | média | estratégia | Desde a mudança na física, 7 das 9 rodadas das partidas 2, 3 e 4 acabaram com a bey fora, três delas com quem perdeu ainda acima de 0,25 de giro (0,57, 0,41 e 0,29) | diário da página, `t3-63` | Conferir no `npm run estrategia` quantas rodadas ainda acabam por parada | aberta |
| O-28 | média | estratégia | As técnicas "Fôlego!" e "Smash!" saem várias vezes seguidas no fim da rodada: 5 "Fôlego!" do Brooklyn em 28 s, e 12 "Smash!" dos dois em 42 s na partida 4 | `t3-68`, `t3-69`, `t4-110` | Espera maior entre duas iguais, ou perder força ao repetir, como as investidas | em parte: 7 s entre golpes iguais da CPU |
| O-29 | baixa | visual | Na cena da derrota, a cabeça dos bladers altos fica cortada até eles se abaixarem | `t2-43`, `t3-77` | Enquadrar pela altura do blader | aberta |
| O-30 | baixa | visual | O anel do vencedor aparece, mas a oval do resultado cobre metade da bey dele | `t2-36`, `t3-71`, `t3-73` | Baixar a mira da câmera ou subir a oval | aberta |
| O-31 | baixa | visual | "VENCEU NA FORÇA!" aparece grande quando quem venceu foi o oponente | `j-82` | Pôr o nome no título: "Max venceu na força!" | aberta |
| O-32 | média | visual | "GAIA DRAGOON (STRATA DRAGOON)!" ocupa duas linhas e a largura toda da tela, bem na entrada da fera | `t4-99` | Só "GAIA DRAGOON!" na faixa | aberta |
| O-33 | média | estratégia | Quando as duas feras entram juntas, os especiais saem logo depois (1,4 s em um caso) e viram dois vídeos seguidos | `t4-99` a `t4-102` | Pedir alguns segundos de fera em campo antes do especial | aberta |
| O-34 | baixa | visual | No placar da arena o Bryan tem cabelo lilás; o modelo 3D e o retrato têm cabelo cinza | `t4-98`, `t4-116` | Usar o mesmo retrato nos dois | aberta |
