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
| O-6 | média | visual | O texto "SEM FÔLEGO! Recue para o meio e respire" continua na tela com a bey já parada e o resultado aberto; "INTERROMPEU!" também | `049`, `050`, `100`, `102` | Limpar os avisos quando a rodada acaba | feita, a conferir |
| O-7 | média | visual | A oval do resultado mostra o rosto do vencedor com "RODADA PERDIDA", e usa azul para vitória do P1, que é o lado vermelho | `051`, `075` | Contra a CPU, dizer "Max venceu a rodada" ou mostrar o rosto de quem perdeu; usar a cor do vencedor | feita |
| O-8 | média | visual | Com a fera em campo as beys ficam minúsculas, cobertas por ela, e a cabeça da fera sai do quadro atrás do relógio | `018`, `071`, `031` | Fera mais transparente perto das beys, e câmera que não corte a cabeça | aberta |
| O-9 | média | estratégia | A CPU insiste: 141 avisos de golpe manjado, 103 só do Max | partida toda | Fazer a CPU trocar de jogada quando for lida (a CPU mudou durante a partida: conferir na próxima) | aberta: continua na rodada 2, até 64 avisos para cada 100 investidas (ver O-37) |
| O-10 | média | estratégia | 8 das 15 disputas de força empataram, com toques como 9 × 9 e 10 × 10 | `diario.txt` | CPU de mesmo nível toca no mesmo ritmo: sortear mais o ritmo ou premiar quem percebe primeiro | **feita** (D-236): de 35% a 42% de empates para cerca de 20% |
| O-11 | média | estratégia | Os giros caem quase juntos nas três rodadas; na 1ª os dois marcam 0 no painel e ainda há um vencedor | `049`, `050` | Mostrar por que o vencedor venceu (repetir o último choque ou dizer quem caiu primeiro) | **feita** (D-232) |
| O-12 | média | ideia | Dranzer e Draciel ficaram juntas em campo nas três rodadas, com fogo em cima da água, e nenhuma reação entre elementos saiu no diário (D-157) | `023`, `024`, `094` | Vapor onde o fogo toca a água. No começo da observação nenhum código emitia `reacao` | parece feita: Driger × Zeus reagiu na partida 3; falta ver fogo × água |
| O-13 | baixa | estratégia | Nenhuma bey montou na outra na partida inteira (6 pisões) | `diario.txt` | Conferir se a CPU segura o direcional ao cair | feita ou variava: montou nas partidas 2 e 3 |
| O-14 | baixa | erro | 19 avisos do React de duas chaves iguais, todos no mesmo instante do especial | `diario.txt`, 654,9 s | Suposição: ids feitos com `performance.now()` para dois avisos no mesmo momento. Usar um contador | corrigida antes: os avisos já usam contador |
| O-15 | baixa | visual | Só o rosto ou as pernas dos bladers entram no quadro, cortados pelo painel | `002`, `014`, `026` | Quando o blader entrar no plano, mostrar da cintura para cima | aberta |
| O-16 | alta | erro | Quando a bey sai da arena, a câmera mostra só a parede: ninguém vê a bey voar nem cair, e é a melhor hora da luta | `t2-23`, `t2-24`, `t2-32` | Repetiu em 5 das 5 saídas fotografadas (também `t3-61`, `t3-62`, `t4-105` a `t4-109`). Filmar a saída de cima ou do lado de fora, com a bey e a borda no quadro, e impedir a câmera de entrar na parede | **reaberta** (ver O-35): melhor, a borda entra no quadro, mas a bey vira um ponto e some |
| O-17 | alta | visual | Dragoon e Wolborg têm quase a mesma cor (`#7fe9ff` e `#9ff4ff`): no gelo, as duas feras viram um borrão só | `t2-09`, `t2-22`, `t2-31` | Afastar as cores (Dragoon mais azul, por exemplo) e escurecer o contorno em piso claro | em parte: Dragoon ficou mais azul |
| O-18 | média | visual | Dragoon G e Wolborg 4 são cinza e giram iguais; só o anel do piso diz quem é quem | `t2-27`, `t2-41` | Anel mais forte, ou um filete da cor do jogador na bey | **feita** (D-231): anel com contorno branco e borda escura |
| O-19 | média | visual | "MANJADO!" fica sobre o nome da técnica e às vezes sobre outro aviso, com as duas frases misturadas | `t2-06`, `t2-09`, `t2-10`, `t2-12` | Um aviso por vez: o novo tira o antigo na hora | aberta: visto de novo, "NO VAZIO!" sobre "ESCUDO QUEBROU!" (ver O-38) |
| O-20 | média | estratégia | A partida continua com muito golpe manjado: 84 do Tyson e 97 do Tala em duas rodadas, para 140 e 150 investidas | diário da página | Mostrar o aviso só quando o jogador humano for lido, e fazer a CPU variar mais | aberta: ver O-37 |
| O-21 | média | estratégia | A hora da fera varia demais: aos 80 s de rodada em Tyson × Tala, aos 17 s em Ray × Brooklyn, e também em Daichi × Bryan, com as duas feras a 0,4 s uma da outra | `t2-12`, `t3-53`, `t3-54`, `t4-98`, `t4-99` | Aproximar os dois casos: cedo demais tira o clímax, tarde demais deixa o começo parado | aberta: na rodada 2 a primeira fera entrou de 46 a 156 s |
| O-22 | alta | visual | No Estádio BEGA, com a fera em campo, a câmera sai para fora da grade e as barras tapam a luta, inclusive na hora de mirar o Voo de Fogo | `j-83`, `j-84`, `j-86`, `j-87` | Esconder ou deixar transparente a grade entre a câmera e as beys | feita: a grade entre a lente e a luta some |
| O-23 | alta | ideia | A técnica do acelerador é o golpe mais forte e a luta não conta que ela existe. O gesto só está na Lista de golpes, dentro da pausa | `j-83`, `j-87` | Na primeira vez que a fera entra, uma linha junto do nome dela: "Solte o direcional e segure V" | **feita** (D-231): o painel da fera diz o nome e o gesto até a técnica sair pela primeira vez na rodada |
| O-24 | alta | estratégia | Não dá para parar no centro: com o direcional solto e V apertado, a Dragoon escorregou até a borda e o furacão gigante não carregou | `j-93`, `j-94` | Frear a bey quando a fera está em campo, o direcional está solto e ela está perto do centro | **feita** (D-237): vale na metade de dentro da arena Rodada 17: o furacão gigante saiu duas vezes, natural, na partida 72 (5,0 e 5,4 s). |
| O-25 | média | visual | Na folha de golpes (Espaço), "Virada" cobre o nome do golpe da fera, e o motivo diz "Falta barra da fera" com a fera em campo | `j-87` | Subir a folha e trocar o motivo por "Espere a barra encher de novo" | motivo corrigido ("Espere a barra encher"); a posição da folha segue aberta |
| O-26 | média | visual | "Engine Gear pronto" não mostra as teclas; a fera mostra "R + T" | `j-83` | Mostrar "F + G" ao lado | feita: "pronto: F + G" |
| O-27 | média | estratégia | Desde a mudança na física, 7 das 9 rodadas das partidas 2, 3 e 4 acabaram com a bey fora, três delas com quem perdeu ainda acima de 0,25 de giro (0,57, 0,41 e 0,29) | diário da página, `t3-63` | Conferir no `npm run estrategia` quantas rodadas ainda acabam por parada | aberta: na rodada 2, 4 de 5 rodadas acabaram fora, uma delas empatada em giro (0,35 × 0,33) |
| O-28 | média | estratégia | As técnicas "Fôlego!" e "Smash!" saem várias vezes seguidas no fim da rodada: 5 "Fôlego!" do Brooklyn em 28 s, e 12 "Smash!" dos dois em 42 s na partida 4 | `t3-68`, `t3-69`, `t4-110` | Espera maior entre duas iguais, ou perder força ao repetir, como as investidas | em parte: 7 s entre golpes iguais da CPU |
| O-29 | baixa | visual | Na cena da derrota, a cabeça dos bladers altos fica cortada até eles se abaixarem | `t2-43`, `t3-77` | Enquadrar pela altura do blader | aberta: visto de novo com o Kai |
| O-30 | baixa | visual | O anel do vencedor aparece, mas a oval do resultado cobre metade da bey dele | `t2-36`, `t3-71`, `t3-73` | Baixar a mira da câmera ou subir a oval | aberta |
| O-31 | baixa | visual | "VENCEU NA FORÇA!" aparece grande quando quem venceu foi o oponente | `j-82` | Pôr o nome no título: "Max venceu na força!" | feita: "Max venceu na força!" |
| O-32 | média | visual | "GAIA DRAGOON (STRATA DRAGOON)!" ocupa duas linhas e a largura toda da tela, bem na entrada da fera | `t4-99` | Só "GAIA DRAGOON!" na faixa | **feita** (D-234) |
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
| O-35 | alta | erro | Na saída da arena a bey é um ponto no começo e logo some: sobra chão ou borda vazia até o "VENCE!" | 4 de 4 saídas: partida 5 (relógio 295), 6 (166), 7 (196), 8 (237) | Seguir a bey de perto por 1 s, em câmera lenta, e só então abrir até ela cair do lado de fora | em parte: na partida 18 a câmera pega a bey caindo e o aro dela no chão; nas 15 e 16 só apareceram borda, neve e a perna do blader |
| O-36 | alta | estratégia | O domínio devolveu parte do excesso: enche a barra tão rápido que a fera do Ray entrou aos 46 s e o primeiro poder saiu aos 5 s | partidas 7 e 8 na tabela acima, contra 149 e 156 s na 6 | O domínio dar fôlego e força, e pouca barra. Meta: 1ª fera depois de 90 s e 2 a 3 poderes por minuto somando os dois | em parte: na rodada 3 a 1ª fera veio de 84 a 98 s (59 s na primeira página), mas os poderes ainda somam de 5 a 8 por minuto |
| O-37 | alta | estratégia | O excesso mudou de lugar: agora é a investida que sai sem parar, uma a cada 2,5 s de cada lado, e com mais avisos de manjado do que a metade das investidas em seis dos dez casos | linhas de investida e de manjado acima | Investida manjada custar mais fôlego, e a CPU, ao ser lida, trocar por guarda, volta ou espera de 3 a 4 s | feita (D-209): 16% de investidas manjadas |
| O-38 | média | visual | Ainda há dois avisos no mesmo lugar: a caixa escura (Em cheio, No vazio, Aparou, Choque) cobre a faixa amarela (Escudo quebrou, Pelas costas, Embalo cheio, nome da fera) | partida 6 (relógio 205), 7 (396), 5 (365: tapa "DRANZER!") | Uma fila só, com prioridade: fera, escudo, costas, embalo, choque. Aviso menor não entra com um maior na tela | quase feita: nas 4 últimas partidas da rodada 3 a medição não achou texto grande sobreposto; sobra a faixa da fera (ver O-46) |
| O-39 | alta | estratégia | Quem chama a fera solta o especial logo em seguida, sempre: são dois vídeos ou cortes quase colados e nenhuma espera | de 1 a 6 s nas 8 vezes medidas | A CPU guardar o especial para a brecha ou para o fim da fera; ou o especial ficar mais forte quanto mais a fera luta antes | aberta: na rodada 4 o golpe principal veio de 1 a 8 s depois da fera, em 10 casos, com mediana de 4,5 s |
| O-40 | média | estratégia | Sem fera e com 1 poder por minuto, os primeiros 150 s da partida 6 ficaram parecidos: volta, choque, "Em cheio", volta | 1 poder em 150 s, dos dois lados juntos | Não voltar aos poderes: variar o choque comum (ver "Para exagerar"). O ponto certo está entre a partida 6 e a 7 | aberta |
| O-41 | média | visual | Na arena vermelha o fogo da Dranzer e o anel vermelho do P1 quase somem no piso; na verde, a Draciel verde também | partida 6 (relógio 418 e 322), 7 (460) | Escurecer o piso em volta do poder e dar contorno claro ao anel e à bey | anel do P1 **feito** (D-231); a Draciel verde no piso verde segue aberta |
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
| O-44 | alta | erro | O aviso do ambiente fica escondido atrás do vídeo: quem joga nunca lê o que mudou nem como responder | 6 de 6 casos: texto some 4,2 a 4,3 s antes de o vídeo acabar | Mostrar ao voltar para a luta, com a resposta (`sai`) para quem sofre: "Não pare de correr!" | **feita**: na partida 17 o aviso aparece ao voltar do vídeo e fica cerca de 2,5 s, com a resposta ("Lee: mudar de lugar antes do trovão") |
| O-45 | alta | visual | Não há sinal de que o ambiente está ativo, de quem é e quando acaba | partidas 10 a 13 | A borda da arena acende na cor do dono e apaga em volta, como relógio de 9 s. Ícone pequeno no painel de quem sofre | feita, mas não se entende: o anel some no gelo e ninguém liga ele ao dono. Continua na O-102 |
| O-46 | alta | visual | O nome cobre o melhor quadro: "DRAGOON!" tapa o rasgo no céu, e a faixa do golpe ("GALAXY STORM!", "BLAZING GIGS!", "STROBLITZ ATTACK!") atravessa o funil de lado a lado | 9 (relógio 355 e 350), 11 (389), 12 (388) | Nome embaixo, no terço inferior, menor e por 1 s, ou só depois do primeiro impacto | em parte: o nome do golpe principal foi para o terço de baixo e ficou bom; o nome da fera e o da fusão enorme seguem em cima da cena |
| O-47 | alta | visual | No ambiente da Dragoon a câmera volta aberta e as beys quase somem | 10 (relógio 387 a 382) | Voltar para perto em até 1 s depois do funil, e baixar o brilho na bey dona | resolvida: depois da tomada aberta as beys voltam a 58 px (medido em 27/12) |
| O-48 | média | estratégia | A Tempestade não acerta ninguém: o raio só pega quem anda devagar, e a CPU nunca para | 9 raios, 0 acertos na partida 13 | Raio marcado no piso onde o outro vai estar, com 0,6 s para mudar de rumo (o código mudou às 23:28: conferir) | sem prova: na rodada 4 houve Tempestade na partida 17, mas a medição não separou o raio dos outros golpes |
| O-49 | média | visual | A parede de fogo da Dranzer parece madeira ou panqueca: faixas lisas, sem língua de fogo nem brilho | 11 (relógio 389 e 386) | Bordas rasgadas subindo, miolo claro, fumaça escura no topo, e o piso com rachaduras acesas | em parte: a parede baixa de fogo ganhou línguas e ficou boa (partida 20, relógio 365 e 265); o funil do golpe principal ainda tem faixas lisas de madeira envernizada (396) |
| O-50 | média | estratégia | Todas as 4 rodadas inteiras acabaram fora, e o Ray caiu com 71% de giro aos 69 s, antes de qualquer fera | tabela de medidas, e mais as 2 da partida 14; com a rodada 2, 10 de 11 | Acima de 50% de giro, a borda devolver a bey tonta em vez de deixar sair, salvo golpe principal | aberta: na rodada 4, 3 de 3 rodadas inteiras acabaram fora, e o Daichi caiu na frente, com 0,63 × 0,50 |
| O-51 | média | estratégia | O Bryan, na frente (0,60 × 0,55), esquivou para fora da arena sozinho durante a Era do gelo | partida 12: esquiva 3 quadros antes da saída | A CPU não esquivar na direção da borda, ainda mais no gelo | feita, a conferir |
| O-52 | baixa | visual | Uma bey fica embaixo do painel ou do relógio quando se afasta | 9 (relógio 472, Dragoon sob o painel do Tyson; 403, sob o relógio) | A câmera tratar a faixa de cima como fora do quadro | aberta |

### Para exagerar

1. **O piso vira o elemento.** O Mar revolto já faz. Gelo: a arena toda fica branca e racha a cada choque. Brasa: rachaduras acesas que pulsam. Tempestade: o piso molhado reflete os raios.
2. **A bey de quem sofre mostra que sofre.** Geada no gelo, fumaça na brasa, faíscas na tempestade, água espirrando no mar. Explica a regra sem texto.
3. **Contra-ataque da Draciel em grande.** Quem bate no centro é lançado numa coluna de água, com a câmera acompanhando a bey no ar por meio segundo.
4. **Fim do ambiente com estouro.** Aos 9 s o céu fecha, a água escoa pela borda ou o gelo se quebra de uma vez, com 1 s de silêncio antes de a luta voltar.
5. **O outro blader reage.** Tyson segura o boné no vento, Kai cobre o rosto do raio, Bryan escorrega no gelo.
6. **Ambiente contra ambiente.** Quando um engole o outro (a regra já existe), as duas paredes se chocam no meio antes de uma vencer.

## Rodada de observação 4 (2026-12-26, 23h39, a 2026-12-27, 0h03)

Mesmo jeito de medir, `auto=1`, nível 4. Foco: fera longa, misturas e fusão enorme (D-201) e o corpo das feras. O corpo com ossos (D-203) entrou às 23:52: as partidas 15 a 17 são de antes, a 18 é de depois. Entre partidas a aba fica em `/icon-512.png`, porque a extensão do Chrome não aceita `about:blank`.

| Partida | Quem | Arena | Fim |
| --- | --- | --- | --- |
| 15 | Daichi × Brooklyn | Torres da China | 1ª rodada: Daichi fora aos 142 s, com 0,63 × 0,50 |
| 16 | Lee × Robert | Lago Baikal | 1ª rodada: Lee fora aos 124 s, com 0,22 × 0,64; 2ª não assistida até o fim |
| 17 | Ray × Lee | Praia de treino | 1ª rodada passou de 216 s, não assistida até o fim |
| 18 | Daichi × Robert | Arena Champions | 1ª rodada: Robert fora aos 151 s, com 0,47 × 0,16 |

### Medidas

| Medida | Resultado |
| --- | --- |
| 1ª fera da rodada | de 52 a 78 s, em 5 rodadas (a meta da O-36 é depois de 90 s) |
| Tempo da fera em campo | de 62 a 70 s nas 6 que terminaram, e não 90 s: cada poder gasta 4 s dela |
| Rodada com alguma fera em campo | de 57 a 62% nas partidas medidas |
| Da fera ao golpe principal | de 1 a 8 s, mediana de 4,5 s, em 10 casos |
| Poderes por minuto, cada lado | de 1,9 a 4,4 |
| Misturas pequenas | de 10 a 13 por minuto |
| Fusões enormes | 9, em 4 partidas |
| Giro perdido nos 9 s depois da fusão enorme | os dois lados perderam nas 9; média de 8 pontos no P1 e 5 no P2 |
| Saídas da arena | 1 por rodada: 3 de 3 rodadas acabaram assim |

O giro perdido depois da fusão inclui as batidas comuns do mesmo intervalo. Mostra que ninguém sai ileso, não quanto a fusão tira sozinha.

### Respostas às quatro perguntas

1. **Misturas pequenas:** não poluem, mas quase não se veem. A "Fenda" é uma mancha marrom em piso bege; no gelo, "Penas negras" é um risco lilás claro. Somem em menos de 1 s e não têm nome, então não ensinam nada.
2. **Fusão enorme:** entende-se que algo grande aconteceu, e a frase ajuda. Não se entende que é a soma dos dois: a tela fica de uma cor só (roxa na 16 e no começo da 18, verde na 17). Na 17 vieram vídeo, fusão e outro vídeo em 4,3 s de luta.
3. **Fera longa:** cansa quando as duas estão em campo. De perto, vira um véu de cor com pernas transparentes em cima das beys. Com uma só, funciona.
4. **Saídas:** uma por rodada, sempre a que decide.

### O corpo das feras

Antes dos ossos, nas partidas 16 e 17, Driger e Galeon ficaram de 75 a 86% do tempo sem golpe nem rugido, só flutuando. Asas só batiam no rasante, e a tomada de fôlego antes do rugido nunca era usada na luta. Depois, na partida 18, só 2 a 3% parado. Sobrou o contrário: correm em 96% do tempo, então o movimento não tem pausa nem contraste.

O maior problema agora é a câmera. Na partida 18 a cabeça da fera esteve no quadro em 42% do tempo (Gaia Dragoon) e 36% (Griffolyon), e só 4 de cada 10 golpes tiveram a cabeça na tela. E, quando a câmera abre, a fera é menor que o tronco de um blader.

Visto na folha de `/design-system/feras-movimento`, em quadros parados e de lado; falta ver cada uma em luta, menos Gaia Dragoon e Griffolyon.

| Fera | O que já se mexe bem | O que ainda parece duro | Melhor momento de cada movimento |
| --- | --- | --- | --- |
| Driger | Galope, bote com salto, cauda | As asas douradas não mexem em nada; guarda e apanhar quase não se notam | Galope na investida; bote no Smash; rugido ao entrar e ao vencer uma disputa |
| Galeon | Galope, bote alto | A juba vai em bloco; guarda e apanhar somem | Agacha enquanto carrega; bote no choque forte; rugido com a juba aberta ao encher o embalo |
| Wolborg | Uivo para o céu, bote longo, patas | Asas de cristal paradas; guarda pequena | Uivo ao criar o gelo; bote no contra-ataque; anda baixo enquanto espera |
| Zeus | Empina, abre as asas, galopa: o mais vivo | Apanhar é fraco | Empina na chegada; patas da frente no Smash; asas fechadas na guarda |
| Dragoon | Cauda em volta do corpo, soco aberto | Pernas plantadas no chão; o rugido quase só mexe os braços | Cauda quando bate pelas costas; soco no choque; corpo em onda ao correr |
| Gaia Dragoon | Asas abertas no soco, giro de cauda | Pernas penduradas; o rugido fecha o corpo em vez de abrir | Cauda na borda; pisão ao criar o Terremoto; asas à frente na guarda |
| Draciel | Soco e bote com o braço | Tronco e casco em bloco; na guarda não se vê a cabeça entrar no casco | Entrar no casco na guarda; sair com soco no contra-ataque; pisão no centro |
| Dranzer | Rasante com garras, chute no ar, asas | Apanhar é fraco; rugido parecido com a parada | Rasante na investida; asas batendo forte ao acelerar; mergulho no golpe principal |
| Black Dranzer | O mesmo da Dranzer | Os gestos são iguais aos da Dranzer: falta personalidade | Plana sem bater asas e ataca de repente, só com as garras |
| Falborg | Rasante, chute, asas que envolvem o corpo | Apanhar é fraco | Rasante cruzando a arena na investida; asas fechadas na guarda |
| Griffolyon | Rasante, patada com asas abertas, casulo de asas | Apanhar é fraco | Casulo no Escudo de plumas; patada no choque; rasante ao fugir da borda |

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-53 | alta | visual | A fera se mexe, mas a câmera mostra só as pernas: o melhor golpe dela acontece fora do quadro | partida 18: cabeça na tela em 36 a 42% do tempo e em 4 de cada 10 golpes; 17 (relógio 359), 18 (392) | No golpe de fera em choque forte, corte de 0,6 a 0,8 s de lado e baixo, com as duas inteiras. No resto, fera menor e atrás da bey | feita no duelo (cabeças na tela em 94 a 100% do tempo) e no supremo (93%). Fora deles, nas partidas 19 e 20, a cabeça ficou na tela de 16 a 55% do tempo |
| O-54 | alta | visual | Quando a câmera abre, a fera é menor que o tronco de um blader e some dentro do funil | 16 (427 e 402), 17 (413), 18 (410, 409 e 399) | Na chegada e no golpe principal, fera com 2 a 3 vezes a altura do blader | feita (D-221), conferida em folha de quadros |
| O-55 | alta | visual | As duas feras não brigam entre si: cada uma bate olhando para a frente, e de perto viram duas cores transparentes misturadas | 17 (362 e 359), 18 (392) | Golpe em par: uma ataca e a outra apara, desvia ou cai para trás. Na disputa de força, se agarram. Contorno mais firme em quem ataca | **feita** e conferida: três duelos, sem uma fera atravessar a outra. No supremo ainda se atravessam (ver O-65) |
| O-56 | alta | estratégia | Vídeo, fusão enorme e outro vídeo saem quase juntos | 17: golpe do Ray, fusão 3,4 s depois e golpe do Lee 0,9 s depois dela | Depois de uma fusão enorme, 8 a 10 s sem golpe principal. Quem já viu o vídeo na rodada vê a versão curta | em parte: a fusão enorme já espera, mas na partida 27 os dois golpes principais saíram com 0,6 s entre eles (ver O-73) |
| O-57 | média | visual | A fusão enorme tem uma cor só: não se vê o elemento de cada um | 16 (369), 17 (376), 18 (395) | Metade da arena de cada cor por 0,5 s, as duas ondas se chocam no meio e só então nasce a mistura | **feita** e conferida: metade de cada cor, do lado certo (43, 44 e 45) |
| O-58 | média | visual | As misturas pequenas não se notam e não dizem o que fizeram | 15 (1ª batida), 16 (472 e 455) | Menos e mais claras: só em choque forte, com contorno e um sinal curto na bey atingida. Em batida fraca, só faísca de duas cores | em parte: menores sem fera e maiores com as duas. Em toda batida, porque o usuário pediu (D-201) |
| O-59 | média | visual | A fera corre o tempo todo, então correr não quer dizer nada | partida 18: 96 e 97% do tempo | Correr só na investida e na aceleração. Fora disso, andar baixo, rondar e encarar | feita |
| O-60 | média | visual | Apanhar quase não se nota em nenhuma fera | folha de movimento, linha "Apanha" | Corpo inteiro para trás, cabeça virada pelo golpe, 0,3 s de pausa e volta. Mais forte em choque forte | feita: o dobro do movimento; conferir |
| O-61 | média | estratégia | A fera fica cerca de 65 s, e não 90 s, porque cada poder gasta 4 s dela | 6 de 6 feras, de 62 a 70 s | Decidir: ou é a regra e a tela avisa o gasto, ou o poder com fera custa outra coisa. Pela vista cansada, eu manteria perto de 60 s | feita: o usuário pediu a fera longa (D-201), então o poder passou a custar 1,5 s |
| O-62 | baixa | visual | Asas do Driger e do Wolborg paradas em todos os gestos | folha de movimento | Tremer com a corrida e abrir no rugido | feita (D-213): ossos nas duas, abrem no rugido |

### Para exagerar

1. **Duelo das feras na disputa de força.** As beys travam, a câmera sobe, e as duas feras se agarram acima delas. Quem vence joga a outra no chão, e a arena treme.
2. **Rugido que empurra o ar.** No embalo cheio, Driger ou Galeon ruge, e uma onda joga poeira, água ou neve para fora, balançando o cabelo do outro blader.
3. **Bote por cima da arena.** No Smash, a fera salta de um lado ao outro, enorme, com meio segundo em câmera lenta, e cai em cima da rival.
4. **Fusão com as duas bocas abertas.** As feras soltam o elemento uma na outra, os jatos se encontram no meio, e do encontro nasce a fusão.
5. **A fera sente a derrota.** Na saída da arena, ela tenta segurar a bey com a pata ou a garra, não alcança e se desfaz em luz.

### O que funcionou

- O aviso do ambiente com a resposta certa, depois do vídeo.
- O nome do golpe principal no terço de baixo ("KING OF DARKNESS!", "GATLING CLAW!").
- A chegada do Griffolyon, com o céu rasgado, e o corpo novo das feras.
- A queda da bey na partida 18.

## Rodada de observação 5 (2026-12-27, 0h26 às 0h48)

Foco: duelo das feras (D-204) e modo supremo (D-205). `auto=1`, nível 4. As partidas 19 a 21 são naturais. Nas 22 a 24 a barra foi enchida pelo console da página; nas 22 e 23 o laço também foi dado, e na 24 a espera entre duelos foi zerada. Elas servem para ver o desenho e contar golpes do supremo, não para medir ritmo nem equilíbrio.

| Partida | Quem | Arena | O que houve |
| --- | --- | --- | --- |
| 19 | Kai (Black Dranzer) × Bryan (Falborg 2) | Terraço Blade Sharks | 1 duelo e 1 supremo do Bryan; Kai fora aos 170 s, com 0,17 × 0,66 |
| 20 | Tala (Wolborg 4) × Kai (Dranzer G) | Arena Champions | Nenhum duelo e nenhum supremo em 240 s; não vista até o fim |
| 21 | Ray × Max | Torres da China | 1 duelo, laço do Ray sem uso; Ray fora aos 191 s, com 0,37 × 0,34 |
| 22 (forçada) | Daichi × Brooklyn | Arena Champions | 2 supremos, o segundo visto só no começo |
| 23 (forçada) | Lee × Max | Lago Baikal | 2 supremos, o segundo quase até o fim |
| 24 (forçada) | Ray × Lee | Praia de treino | 1 duelo e 1 supremo |

### Medidas

| Medida | Resultado |
| --- | --- |
| Duração do duelo | de 4,6 a 4,7 s nos 3, sempre com três trocas |
| Cabeças na tela no duelo | 94 a 100% do tempo |
| Menor distância entre as feras no duelo | de 0,77 a 0,95 m; nas fotos, nenhuma atravessou a outra |
| Trocas em que os dois fizeram o mesmo | 4 de 9; em 2 delas houve ponto mesmo assim, pela força, e em 2 ninguém levou |
| Duração do supremo | de 9,3 a 11 s nos 4 vistos inteiros |
| Golpes do supremo que pegaram | 9 de 22 (41%); por supremo, de 1 em 4 a 3 em 4 |
| Onda da chegada que pegou | 4 de 6 |
| Giro que a vítima perdeu durante o supremo | de 13 a 21 pontos nos 4 vistos inteiros, somando tudo o que aconteceu junto |
| Reação de quem foge (tirou tempo da fera) | 5 vezes em 6 supremos |
| Golpe principal de alguém no meio do supremo | 4 de 6 |
| Marca no chão dentro do quadro | 100% das medições, mas nem sempre visível |

### Respostas

1. **O duelo se entende?** Sim, é o melhor momento do jogo hoje. As duas aparecem inteiras, de lado, e o painel acende quem ganhou. Falta o porquê: com "Ataque" dos dois lados, um acende sem explicação, e "Defesa" contra "Defesa" apaga os dois sem dizer "Empate" e sem movimento.
2. **Feras inteiras, sem se atravessar?** No duelo, sim. No supremo, não: o espírito do outro passa por dentro da fera sólida.
3. **A câmera entra e sai bem?** No duelo, sim. No supremo ela gira depressa demais e põe um blader de costas na frente da luta. Em 2 s de luta, o Max apareceu à esquerda, no meio e à direita (partida 23, relógio 449 a 447).
4. **O supremo é justo para quem foge?** Pelos números, sim: 6 de cada 10 golpes erram. O problema é a soma: na partida 19 vieram duelo, supremo, golpe principal, ambiente, funil e fusão em 10,9 s de luta. Só durante o supremo, de 11 s, o Kai caiu de 0,54 para 0,33 de giro.
5. **A marca se vê em toda arena?** Não. Boa no gelo e no verde. Quase invisível no piso vermelho da Champions. Coberta pelo funil na 19, pelo corpo da fera e pelos bladers na 23. Bege e piscina não foram vistas.
6. **O que cansa?** A câmera girando no supremo, e tudo junto depois do duelo.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-63 | alta | erro | Com água no piso, a fera perto da câmera vira um buraco: a silhueta mostra o piso bege no lugar da água | 21 (relógio 367, 346, 345 e 316) | Parece ser a malha só de profundidade da fera, em `fera-viva.js`, que continua tapando a água quando a fera some de perto. Desligar essa malha quando a fera está quase transparente | **feita** e conferida: nenhum buraco nas fotos com água em estadio-bega, piscina-publica e torres-da-china |
| O-64 | alta | estratégia | Golpe principal, com vídeo e funil, sai no meio do supremo e esconde a fera sólida | 4 de 6 supremos; partida 19 (362 a 359), 23 (470) | Durante o supremo, nenhum golpe principal nem fusão enorme, dos dois lados. A O-56 cobre a fusão, não este caso | **feita** e conferida: nenhum golpe principal dentro dos 2 supremos naturais (partidas 26 e 27) |
| O-65 | alta | visual | No supremo a câmera gira depressa, um blader tapa a luta e as feras se atravessam | 22 (472), 23 (475 e 449 a 447) | Câmera de um lado só, com giro bem lento; blader na frente some ou sai do quadro; o espírito do outro fica menor e afastado | em parte: na piscina e na Champions a fera ficou inteira no quadro; nas torres-da-china a câmera entrou na pedra (ver O-76) |
| O-66 | alta | visual | A marca do golpe some no piso vermelho e atrás da fera, dos bladers e do funil | 22 (475), 19 (362), 23 (475) | Aro branco com contorno escuro, miolo da cor da fera, desenhado por cima de tudo | **feita** e conferida no vermelho (Champions), no verde (piscina) e nas torres-da-china: o aro branco aparece em todas |
| O-67 | alta | estratégia | Quem ganhou o laço pode não usar: o Ray venceu o duelo e perdeu a rodada 45 s depois, sem soltar o supremo | 21: laço no relógio 337, saída no 293, com "Supremo pronto" aceso no 316 | A CPU soltar em até 5 s, ou guardar para virar o jogo. O laço não sumir junto com a fera | em parte: o Lee soltou o primeiro supremo 0,2 s depois do duelo; no segundo laço ficou 15 s com "Supremo pronto", gastou o golpe principal e a rodada acabou (partida 27) |
| O-68 | média | visual | O nome do poder cobre o painel do duelo, justo na hora de escolher | 19 (relógio 370 a 368: "EXPLOSÃO NEGRA!" e "FUMAÇA FRIA!") | Nenhum nome de poder durante o duelo, e poder já solto congela até acabar | feita |
| O-69 | média | visual | O zero do placar parece a letra O: lê-se "KAIO" e "O BRYAN" | 19 (370 a 368), 24 (470 a 468) | Três marcas que acendem no lugar do número | **feita** e conferida: losangos no lugar do número |
| O-70 | média | visual | O empate do duelo não acontece: as feras ficam paradas e os dois nomes apagam | 24 (469 e 468) | Mostrar "Empate!" e um gesto: cabeçada, garras travadas ou as duas rondando. Quando a força decide, escrever "Mais giro" ou "Mais fôlego" | feita |
| O-71 | baixa | estratégia | O duelo pode não vir nunca, mesmo com partida longa | 20: nenhum em 240 s | Se as duas feras já lutam há 15 s sem duelo, aceitar um choque mais fraco | feita: depois de 15 s, choque mais fraco |
| O-72 | baixa | visual | O dono do duelo no fundo é um blader só, bem no meio das duas feras | 24 (470 a 468) | Um blader de cada lado, atrás da sua fera, como na partida 19 | feita, a conferir |

### Para exagerar

1. **Trocas com consequência no corpo.** A defesa segura a pata da outra e a derruba. A esquiva passa por baixo e morde por trás. O ataque joga a outra contra a borda, que racha.
2. **Terceira troca decisiva.** Com 1 a 1, a luz apaga, só as feras ficam acesas, e o último golpe sai em câmera lenta.
3. **Chegada do supremo.** A sombra da fera cresce no piso por 1 s antes de ela cair, e a arena afunda e volta.
4. **Fuga heroica.** Quem escapa de três golpes seguidos do supremo ganha um contra-ataque: a bey sobe pela pata e acerta a cabeça da fera.
5. **Fim do supremo.** A fera olha para o seu blader, ruge e se desfaz em luz para dentro da bey.

### O que funcionou

- O duelo do tigre com o leão (partida 24) e o das duas aves (19): tamanho, pose, cor e leitura.
- A fera sólida na arena: Galeon e Driger impressionam.
- A esquiva que vence a defesa: o Falborg passa para o outro lado, e se entende sem texto.
- A parede baixa de fogo da Dranzer.

## Rodada de observação 6 (2026-12-27, 1h às 1h20)

Foco: fases da luta, última chance e plano das feras (D-206), vídeos novos do especial, e conferência das O-63 a O-71. `auto=1`, nível 4. As partidas 25 a 27 são naturais, vistas por uma rodada inteira cada (a 25 sem os primeiros 55 s na medição). Na 28 a barra e o laço foram dados pelo console, em três arenas, só para ver o desenho do supremo.

| Partida | Quem | Arena | O que houve |
| --- | --- | --- | --- |
| 25 | Tyson × Brooklyn | torres-da-china | 6 vídeos. Os dois tiveram última chance: Brooklyn falhou, Tyson virou. Brooklyn venceu por saída |
| 26 | Max × Bryan | estadio-bega | 5 vídeos. Supremo do Max no fim. Nenhuma última chance. Max venceu por giro |
| 27 | Lee × Daichi | becos-hong-kong | 2 duelos, 1 supremo, 3 vídeos. Daichi teve a última chance e falhou. Lee venceu por saída |
| 28 (forçada) | Ray e Max | arena-champions, piscina-publica, torres-da-china | Supremo e água em três pisos |

### Medições

| O que | Partida 25 | Partida 26 | Partida 27 |
| --- | --- | --- | --- |
| Fase 1 e fase 2, em segundos de luta | 92 e 149 | 80 e 183 | 82 e 111 |
| Fim da rodada, em segundos de luta | 236 | 234 | 137 |
| Vídeos do especial (7,1 s cada) | 6 | 5 | 3 |
| Luta entre um vídeo e o seguinte, em segundos | 24,8; 14,1; 16; 14,8; 16 | 16,5; 14,9; 15,5; 14,8 | 0,6; 39,7 |
| Parte do tempo tomada por vídeo, do primeiro ao último | 33% | 37% | 34% |
| Maior trecho seguido sem controle | 7,1 s | 7,1 s | 14,1 s (dois vídeos com 0,6 s no meio) |
| Duelos, em segundos | nenhum | nenhum | 3,7 e 3,8 |
| Maior trecho com a própria bey fora do quadro, sem contar vídeo | 1,2 s | 1,3 s | menos de 0,9 s |
| Plano `feras`: vezes e tempo somado | 1 (1,0 s) | 2 (1,9 s) | 2 (1,1 s) |
| Última chance: abriu, virou | 2, 1 | 0, 0 | 1, 0 |

"Fora do quadro" olha só a posição na tela. Não conta a bey coberta por fera, funil, pedra ou estrela de choque, que acontece mais. A medição da bey vale para os dois lados.

### Respostas

1. **As fases se percebem sem ler?** Pelas fotos, não. Três segundos depois da primeira fase, nada diz que algo mudou, nem no estádio claro nem no beco escuro. O ambiente das feras muda a luz muito mais do que a fase, e as brasas se perdem entre os brilhos. A segunda fase se entende pelo aviso "Reta final!". Na 26, um vídeo entrou 0,3 s depois dela e engoliu o aviso. A música eu não ouço, então não avalio.
2. **A última chance se entende?** O texto é claro e o pulso vermelho se vê no beco escuro. Mas o jogador 1 já tem um aro vermelho o tempo todo, então nele o pulso se confunde. Nas duas aberturas que fotografei, o aviso saiu embaixo de outro letreiro, e numa delas a câmera mostrava só pedra. **É justa?** Com 3 aberturas a amostra é pequena: 1 virada, e quem virou perdeu mesmo assim, 48 s depois. Não decidiu a partida sozinha.
3. **Vídeos:** notas abaixo. O pior: em 4 feras a cena termina vazia.
4. **O-63, O-65 e O-66:** água e marca resolvidas nas três arenas. A câmera do supremo ainda entra na pedra das torres-da-china.
5. **O plano `feras` ajuda ou atrapalha?** É raro e curto, não atrapalha pelo tempo. Na foto que peguei (partida 25, relógio 356) o desenho não ajuda: as cabeças ficam cobertas pelo blader e pelo placar, e as beys somem no choque. Quem tira o jogador da luta é o vídeo, não este plano.

### Vídeos do especial

Vistos em quadros parados de 0,8 a 6,8 s, sem som e sem movimento.

| Fera | Nota | O que falta |
| --- | --- | --- |
| Driger | 8,5 | Melhor caminhada e rugido. No salto a cabeça sai do quadro e o fim é só barriga e garra |
| Griffolyon | 8 | Cabeça e garra juntas no golpe. Falta avançar mais na lente |
| Galeon | 7,5 | Pata preta ótima, mas o último quadro é uma mancha preta. Falta o focinho |
| Draciel | 7,5 | Sempre bem enquadrado. O braço tapa a cara no fim, e a boca abre pouco |
| Dragoon | 7,5 | Cabeça e garra no quadro. Não salta na lente, fica longe |
| Gaia Dragoon | 7 | Asas lindas e cara visível até o fim. A garra é pequena e quase não avança |
| Falborg | 6 | Boa cara até 6,4 s. Depois só penas, e a cena fica vazia |
| Dranzer | 6 | Asas lindas. Cabeça pequena, sem bico nem garra, e a cena fica vazia |
| Black Dranzer | 5,5 | Igual à Dranzer, com os mesmos gestos, e a cena fica vazia |
| Wolborg | 5,5 | Ruge para o céu, então a cara não aparece. O fim é peito e asa |
| Zeus | 5 | Ótimo de asas abertas. O golpe é um borrão de asa, e a cena fica vazia |

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-73 | alta | estratégia | Dois vídeos seguidos: 14,1 s sem controle, com 0,6 s de luta no meio | 27: golpes nos ticks 5880 e 5916, 6 s depois do supremo | Provável causa: o fim do supremo, em `suprema.js`, dá a mesma espera aos dois. Dar esperas diferentes e exigir pelo menos 10 s de luta entre dois vídeos, de qualquer lado | **feita** e conferida: em 5 partidas, o menor intervalo entre dois vídeos foi de 13,6 s de luta |
| O-74 | alta | estratégia | Do primeiro ao último vídeo, um terço do tempo é vídeo: um a cada 15 s de luta | 25 (6 vídeos), 26 (5), 27 (3) | Vídeo inteiro só na primeira vez de cada fera na rodada; depois, versão de 1,5 a 2 s com o golpe. Continua a O-56 | espera o usuário: a D-147 pede o vídeo inteiro, sempre (D-208) |
| O-75 | alta | erro | Em Dranzer, Black Dranzer, Falborg e Zeus a fera atravessa a lente e o vídeo termina no cenário vazio | Quadros de 6,7 e 6,8 s dos quatro vídeos | Parar a fera com o bico ou a garra na lente e segurar até o clarão, ou adiantar o clarão para 6,6 s | **feita** e conferida: as 11 terminam com a fera e a cara no quadro |
| O-76 | alta | erro | A câmera entra na pedra: a tela fica marrom, sem bey nem fera | torres-da-china: 25 (relógio 319, na última chance) e 28 (478, no supremo) | A câmera não passar das pedras e torres do cenário, ou esconder o que estiver entre ela e a arena | **feita** e conferida na rodada 8, pela O-81 |
| O-77 | alta | visual | A primeira fase não se percebe, e a segunda só pelo texto | 25 (384), 26 (397), 27 (395) | Um instante marcado: a luz cai por 0,5 s, a borda acende em volta e a plateia levanta. Depois, borda acesa até o fim da rodada | feita (D-209), a conferir |
| O-78 | média | visual | "Última chance!" e "Reta final!" saem embaixo de outro letreiro ou logo antes de um vídeo | 25 (319), 27 (357), 26 (vídeo 0,3 s depois) | Esses dois avisos têm preferência: os outros esperam, e nenhum vídeo começa por 1,7 s | **feita** e conferida na rodada 8: "Reta final!" ficou inteira na tela (partida 38) |
| O-79 | média | visual | O pulso vermelho da última chance se confunde com o aro vermelho do jogador 1 | Aro do jogador 1 em todas as partidas | Pulso branco e dourado, ou batida de coração também na barra de giro | feita: pulso branco e dourado |
| O-80 | média | visual | No plano `feras`, blader e placar cobrem as cabeças, e o choque cobre as beys | 25 (356) | Câmera mais baixa e afastada, blader do fundo escondido, cabeças abaixo do placar | feita, a conferir |

### Para exagerar

1. **Arena que esquenta de verdade.** Na reta final a borda fica em brasa, o piso racha devagar e cada choque solta lava das rachaduras.
2. **Batida de coração.** Na última chance o som abafa, a tela pulsa com a bey e a virada estoura tudo de volta com um rugido da fera.
3. **A lente quebra.** No fim do vídeo a garra ou o bico bate na tela, o vidro racha, e a rachadura fica por 1 s quando a luta volta.

### O que funcionou

- O supremo limpo: sem golpe principal no meio, a fera sólida manda na cena.
- A marca no chão, que agora se vê em qualquer piso.
- A água sem buraco, com Draciel azul de pé nela.
- O painel do duelo com losangos, sem letras confusas.
- O texto da última chance, que diz o que fazer.

## Rodada de observação 7 (2026-12-27, 1h26 às 1h50)

Foco: forma de cada golpe principal (D-207), D-208, fases da luta, torres-da-china, vídeos regravados e a luta antes da primeira fera. `auto=1`, nível 4, tudo natural. Só a 29 foi vista até o fim da rodada; as outras parei depois de ver os golpes.

| Partida | Quem | Arena | O que houve |
| --- | --- | --- | --- |
| 29 | Robert × Tala | torres-da-china | Tala venceu por saída aos 146 s de luta, com 3 vídeos e 1 duelo |
| 30 | Daichi × Bryan | praia-de-treino | 5 vídeos, vista até 133 s |
| 31 | Kai (Black Dranzer) × Lee | bb-shop | 2 vídeos e um supremo, vista até 111 s |
| 32 | Ray × Max | parque-lago-cachoeira | 4 vídeos e uma última chance, vista até 195 s |
| 33 | Tyson × Brooklyn | torres-da-china | 4 vídeos e uma última chance, vista até 146 s |
| 34 | Robert × Kai (Dranzer) | estadio-bega | 2 vídeos, vista até 131 s |

### Medições

| O que | Valor |
| --- | --- |
| Investidas nos primeiros 80 s, somando os dois lados | 417 em 6 partidas, cerca de 70 por partida |
| Investidas que saíram "Manjado!" | 217 de 417 (52%); por partida, de 19% (31) a 66% (32) |
| Primeiro golpe principal, em segundos de luta | 72 a 99 |
| Fase 1 e fase 2, em segundos de luta | 79 a 101; 108 a 148 |
| Luta entre um vídeo e o seguinte | de 13,6 s para cima |
| As duas beys tapadas pelo cenário ou pela borda da arena, com a luta valendo (partidas 30 a 34) | 240 de 2.905 medições (8%) |
| Maior trecho com as duas tapadas | 3,0 s, logo depois do vídeo (34) |

### Respostas

1. **A forma diz de quem é o golpe?** Em 9 das 11, sim. Falham Falborg e Zeus. Notas abaixo. Tapar a bey: na câmera aberta que vem depois do vídeo, a borda da arena esconde as beys por 1 a 3 s com a luta valendo, nas cinco partidas medidas. Além disso, as colunas de Dragoon, Griffolyon e Black Dranzer são largas como a arena e cobrem o que está dentro.
2. **As fases se percebem?** Melhorou. A borda laranja se vê quando a câmera está perto e a borda entra no quadro (29, relógio 370; 33, relógio 340). A queda de luz eu não percebi em nenhuma foto. Nas duas trocas que fotografei na hora (33), a tela mostrava só pedra ou um letreiro com ventania. A fase quase sempre troca junto de um golpe principal: 0,05 s antes do vídeo na 29 e 0,6 s antes na 30.
3. **Torres-da-china:** a câmera ainda entra na pedra (29, relógio 396 e 372; 33, relógio 379). E algo aparece cortado: na 29, relógio 374, uma placa marrom enorme atravessa a tela.
4. **Vídeos:** muito melhores, notas abaixo.
5. **Os primeiros 80 s:** descrição abaixo.

### Forma dos golpes principais

| Fera | Nota | O que se vê | O que falta para parecer o anime |
| --- | --- | --- | --- |
| Galeon | 9 | Galhos pretos de borda magenta, únicos no jogo | Céu escurecer mais |
| Driger | 9 | Feixe branco e verde que fura o céu, com domo | As garras no chão quase não aparecem |
| Dragoon | 8,5 | Funil azul que abre no alto, com pedras | Fitas de vento saindo da bey antes do funil |
| Dranzer | 8,5 | Asas de fogo altas, atrás da arena | As nove penas em sol somem na borda; asas de cor chapada, sem chama |
| Wolborg | 8,5 | Duas alas de cristais e flocos grandes | Os flocos se confundem com estrelas |
| Gaia Dragoon | 7,5 | Vulcão com lava e lajes | O vulcão é da altura de um blader. Precisa de 2 a 3 vezes isso, e pedras menos redondas |
| Black Dranzer | 7 | Coluna reta com anel rosa | Sai roxa, não preta. As feras roubadas são pedaços coloridos soltos, não se leem como feras |
| Draciel | 7 | Parede de água com espuma | Parece um aquário: faixas iguais e espuma em bolas. No anime é uma onda curva e aberta |
| Griffolyon | 7 | Funil lilás com anéis | De longe é o funil da Dragoon em outra cor; as farpas mal aparecem |
| Falborg | 4,5 | Riscos finos na diagonal | Somem contra o céu claro. Precisa de lâminas largas e escuras, com corte no chão |
| Zeus | 4 | Raios e pedras voando para cima | O buraco negro não aparece no quadro. É o que faria o golpe ser dele |

### Vídeos regravados

Vistos em quadros parados de 0,8 a 6,8 s, sem som.

| Fera | Antes | Agora | O que falta |
| --- | --- | --- | --- |
| Driger | 8,5 | 9 | Nada urgente: cara e pata juntas na lente |
| Galeon | 7,5 | 9 | Cabeça cortada no plano dos pés (2,3 s) |
| Falborg | 6 | 8,5 | Cabeça cortada em 2,3 s |
| Griffolyon | 8 | 8 | Avançar mais na lente |
| Dranzer | 6 | 8 | Bico aberto ou garra no golpe |
| Black Dranzer | 5,5 | 7,5 | Gestos iguais aos da Dranzer |
| Dragoon | 7,5 | 7,5 | Mãos na frente do focinho; não salta |
| Gaia Dragoon | 7 | 7,5 | Garra pequena no golpe |
| Draciel | 7,5 | 7 | Em 6,8 s o braço tapa a cara inteira |
| Wolborg | 5,5 | 7 | A cara já aparece no fim, mas some no branco do clarão |
| Zeus | 5 | 7 | Escuro no escuro: a cara se perde, falta luz na borda |

### Os primeiros 80 s, a cada 10 s (partida 29, Robert)

| Segundos | O que ele fez | O que faltou |
| --- | --- | --- |
| 0 a 10 | 4 investidas, 1 esmagamento, 1 punição | 7,3 s sem nenhum lance forte |
| 10 a 20 | 4 investidas (2 manjadas), 1 poder, 1 esquiva, 1 pulo | Nada muda na arena |
| 20 a 30 | 3 investidas (2 manjadas), 2 esmagamentos, 1 golpe por trás | 6,6 s sem lance forte |
| 30 a 40 | 6 investidas (3 manjadas), 2 esmagamentos, 1 esquiva | É o trecho mais cheio, e parece igual ao anterior |
| 40 a 50 | 4 investidas (2 manjadas), 1 esquiva, 1 pulo | Dois vazios de 9 s seguidos |
| 50 a 60 | 4 investidas (1 manjada), 1 esquiva, 1 pulo | Nenhum poder há 40 s |
| 60 a 70 | 4 investidas (3 manjadas), 1 esquiva, 1 pulo; cansou | 5,7 s sem lance forte |
| 70 a 80 | 3 investidas (2 manjadas), 1 esmagamento, chama a fera e solta 5 poderes de uma vez | Tudo o que faltou chega junto |

"Lance forte" é choque, esmagamento, leitura, punição, crítico, esquiva, disputa ou poder que acerta. Nesta partida, os vazios de mais de 3 s somam cerca de 60 dos 80 s. Nas 30 e 34, cerca de 40 s. O giro dos dois cai junto, com até 0,06 de diferença aos 78 s, então ninguém parece estar ganhando.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-81 | alta | erro | A câmera ainda entra na pedra das torres-da-china, e uma placa cortada atravessa a tela | 29 (396, 374, 372), 33 (379); a pedra tapou as beys por 1 e 1,3 s na 33 | Testar o caminho da lente até as beys e esconder, ou deixar transparente, toda pedra e torre no meio. Só cortar o que está perto não basta | **feita** e conferida: nenhuma foto com pedra na frente nas torres-da-china, no parque-lago-cachoeira e no becos-hong-kong |
| O-82 | alta | estratégia | Primeiros 80 s iguais: investida atrás de investida, metade manjada, e nada muda no lugar | 217 de 417 investidas manjadas; vazios de até 9,3 s (29) | Um acontecimento perto de 25 e de 50 s: a arena reage, um poder fica pronto ou uma disputa é garantida. E a CPU variar depois do primeiro "Manjado!" | feita (D-209), a conferir |
| O-83 | alta | visual | A troca de fase cai em cima do golpe principal e ninguém vê; o vídeo corta a "Reta final!" | 29 (0,05 s antes do vídeo), 30 (0,6 s), 33 (379) | A fase espera a tela limpa: sem vídeo, sem câmera aberta. E nenhum golpe principal por 1,7 s depois dela | **feita** e conferida: a fase ficou a 3,7 s ou mais do vídeo seguinte. A queda de luz continua sem aparecer nas fotos |
| O-84 | alta | visual | Zeus sem buraco negro no quadro e Falborg com riscos que somem | 33 (366, 365 e 336), 30 (392) | Zeus: esfera preta grande com aro claro, logo acima da arena, abaixo do placar. Falborg: lâminas largas com contorno escuro e marca no chão | **feita** e conferida: Zeus com buraco negro grande no quadro, Falborg com lâminas largas |
| O-85 | alta | visual | Depois do vídeo, a câmera aberta fica baixa e a borda esconde as beys por 1 a 3 s com a luta valendo | 34 (3 s), 32 (2,3 s), 33 (2,3 s), 31 (381) | Subir a câmera até ver o piso, ou segurar a luta parada até ela voltar | **feita** e conferida: as duas beys tapadas em 1,4% das medições, contra 8% na rodada 7 |
| O-86 | média | visual | Griffolyon é o funil da Dragoon em lilás, e a coluna da Black Dranzer sai roxa | 34 (380), 31 (379) | Griffolyon: penas enormes girando no lugar da parede do funil. Black Dranzer: coluna preta de verdade e silhuetas das feras nas fitas | **feita** e conferida: penas enormes no Griffolyon (39 e 42) e coluna preta na Black Dranzer (40) |
| O-87 | baixa | visual | Vulcão da Gaia Dragoon baixo, e água da Draciel com cara de aquário | 30 (407), 32 (317) | Vulcão com 2 a 3 vezes a altura do blader; onda curva, aberta de um lado, com crista irregular | **feita** e conferida: vulcão alto (41) e onda em arco (40 e 41). Na 39 o vulcão não apareceu: O-96 |

### Para exagerar

1. **Zeus apaga o céu.** Tudo escurece, o buraco negro engole a luz da plateia e as pedras das torres se soltam e voam para dentro.
2. **Falborg corta o cenário.** Cada lâmina deixa um risco no fundo por 1 s, e um pedaço do cenário escorrega como se tivesse sido fatiado.
3. **Prévia da fera.** Aos 40 s a sombra da fera passa pelo piso e o chip pisca: o jogador sente que ela vem.

### O que funcionou

- Galeon e Driger: dá para saber de quem é em meio segundo.
- Os vídeos novos: nenhum termina vazio, e a cara aparece no golpe.
- A espera entre dois vídeos: não houve mais vídeo colado em vídeo.
- "Última chance!" agora aparece sozinha e se lê.

## Rodada de observação 8 (2026-12-27, 2h17 às 2h33)

Foco: zona de choque (D-209) e conferência das O-81 a O-85. `auto=1`, nível 4, tudo natural. Cada partida foi vista do começo até 113 a 135 s de luta, sem chegar ao fim da rodada.

| Partida | Quem | Arena | Zonas acesas | Tomadas |
| --- | --- | --- | --- | --- |
| 35 | Robert × Tala | torres-da-china | 4 | 1 (Robert) |
| 36 | Brooklyn × Bryan | torres-da-china | 5 | 2 (uma de cada) |
| 37 | Ray × Daichi | parque-lago-cachoeira | 4 | 0 |
| 38 | Lee × Max | becos-hong-kong | 4 | 2 (Lee) |

Uma tentativa antes da 35 parou aos 46 s com "ticksDaCheia is not defined", em `src/sim/ai.js`. Era um arquivo salvo pela metade por outra sessão: o nome já não existe no código e o erro não voltou. A CPU que varia o golpe foi salva às 2h19, com a 35 começando; as 36 a 38 já são com ela.

### Medições

| O que | Rodada 7 | Rodada 8 |
| --- | --- | --- |
| Investidas nos primeiros 80 s, por partida | 70 | 62 |
| Investidas "Manjado!" | 52% (217 de 417) | 51% (126 de 246); por partida, de 43% a 56% |
| Soma dos vazios de mais de 3 s nos primeiros 80 s | cerca de 60, 40 e 40 s | cerca de 60 s nas quatro |
| Maior vazio | 9,3 s | 14,5 s (37) |
| As duas beys tapadas pelo cenário ou pela borda | 8% | 1,4% (27 de 1.906) |

| Zona de choque | Valor |
| --- | --- |
| Tomadas | 5 de 17 (29%) |
| Tempo aceso, somado | 120 s |
| Tempo de cada bey dentro do círculo aceso | 12%, em média. O círculo é 7% do piso |
| As duas dentro ao mesmo tempo | 2,4 s de 120 s (2%) |
| Meio do círculo dentro do quadro | de 82% a 100% do tempo, por zona |
| Distância média da câmera às beys, com e sem zona | 0,78 a 0,93 m e 0,70 a 0,99 m |
| Alguma bey fora do quadro, com e sem zona | 0,6 a 3,1% e 0,4 a 1,5% |

### Respostas

1. **A zona se entende em um segundo?** Metade. Que há um lugar importante, sim: o círculo dourado com borda escura se vê no bege, no cinza e no beco escuro. O que fazer ali, não: sem ler, parece um lugar para ficar em cima, e ficar não rende nada. Quem tomou se entende bem, pela explosão na cor do lado. Quando ninguém toma, o círculo só some.
2. **A câmera perde bey ou fica longe?** Não. A distância é a mesma com e sem zona. Só na 36 a bey saiu do quadro um pouco mais (3,1% contra 1,4%). Às vezes o círculo fica perto demais da lente e aparece cortado (37, relógio 468).
3. **As CPUs disputam o círculo?** Pouco. Cada uma passa 12% do tempo dentro, quase o que daria andando ao acaso, e as duas juntas só 2%. A mesmice dos 80 s não quebrou: vazios e "Manjado!" iguais. A zona marca momentos bons quando alguém toma, mas isso foi 5 vezes em 4 partidas.
4. **O-81 a O-85:** resolvidas O-81, O-83, O-84 e O-85. A O-82 está em parte.

### Os primeiros 80 s, a cada 10 s (partida 35, Robert)

Mesmo par e mesma arena da tabela da rodada 7.

| Segundos | O que ele fez | A zona |
| --- | --- | --- |
| 0 a 10 | 3 investidas (1 manjada), 1 esmagamento, 1 pulo | Avisa aos 9 s |
| 10 a 20 | 5 investidas (2 manjadas), 2 esmagamentos | Robert toma |
| 20 a 30 | 5 investidas (4 manjadas), 2 esmagamentos, 2 pulos | Acende; ninguém toma |
| 30 a 40 | 3 investidas, 1 pulo | Apaga; vazio de 10,1 s |
| 40 a 50 | 4 investidas (2 manjadas), 2 pulos | Acende; ninguém toma |
| 50 a 60 | 3 investidas (2 manjadas), 1 esquiva, 2 pulos, 1 esmagamento; cansou | Apaga; vazio de 7,4 s |
| 60 a 70 | 5 investidas (5 manjadas), 1 esquiva; chama a fera e solta 8 poderes | Acende; a fera apaga |
| 70 a 80 | 2 investidas (1 manjada) e o golpe principal | Sem zona |

Antes foram 32 investidas e 16 manjadas; agora, 30 e 17. A fera dele chegou uns 10 s mais cedo.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-88 | alta | estratégia | As CPUs quase não disputam a zona: as duas juntas dentro só 2% do tempo aceso | 35 a 38: 5 tomadas em 17 | Círculo aceso vira o alvo principal das duas: uma entra, a outra vem bater. Investida de fora para dentro sempre mirando nele | **feita** e conferida: 8 zonas tomadas nos primeiros 80 s de 4 partidas; as duas se encontram no círculo 3 a 4 vezes. Continua na O-93 |
| O-89 | alta | estratégia | Os primeiros 80 s seguem com metade das investidas manjadas e vazios de até 14,5 s | 126 de 246 manjadas; 37 (de 67 a 81 s) e 38 (13,4 s) | Se passarem 5 s sem lance forte, as CPUs vão uma na outra. Depois de um "Manjado!", a próxima jogada não pode ser a mesma | em parte: "Manjado!" caiu de 51% para 19%; os vazios seguem. Continua na O-94 |
| O-90 | média | visual | Sem ler, não se sabe que é preciso acertar o outro ali dentro; o texto diz "vale o dobro", mas o prêmio é fôlego e barra da fera | 35 a 38; `src/sim/zona.js` | Desenhar duas beys se chocando no meio do círculo, e o texto dizer o prêmio: "Acerte aqui: a fera vem antes" | **feita** e conferida: a estrela no meio diz que ali se bate |
| O-91 | média | visual | Zona que ninguém toma some sem consequência | 12 de 17 | O círculo racha o piso ou estoura e empurra quem estiver perto. A seguinte nasce maior e vale mais | feita (D-209); a volta maior não foi fotografada, a conferir |
| O-92 | média | visual | Na chegada da fera, o blader de costas tapa a arena inteira | 35 (relógio 345, Tala) | Esconder quem está entre a lente e a arena, como já foi feito com a pedra | feita, a conferir: não voltou em 4 partidas, mas só 3 chegadas foram fotografadas |

### Para exagerar

**A zona vira um ringue.** Quando as duas entram, sobe um muro de luz por 3 s, a plateia grita, o resto da arena escurece e a câmera desce até o piso. Só uma sai: a pancada que decide joga a outra através do muro, que estilhaça na cor de quem ganhou.

### O que funcionou

- O buraco negro do Zeus: nota 9, contra 4 na rodada 7. É dele, sem dúvida nenhuma.
- As lâminas do Falborg: 7,5, contra 4,5. Falta só a marca do corte no chão.
- A câmera aberta: arena inteira, os dois bladers e o golpe, sem pedra na frente.
- A explosão da zona na cor de quem tomou.

## Rodada de observação 9 (2026-12-27, 3h17 às 3h38)

Foco: ringue da zona de choque e as quatro formas novas (O-86, O-87). `auto=1`, nível 4, tudo natural.

| Partida | Quem | Arena | Luta vista | Ringues até 80 s | Decididos no ringue |
| --- | --- | --- | --- | --- | --- |
| 39 | Robert × Daichi | estadio-bega | 158 s | 3 | 1 |
| 40 | Max × Kai (Black Dranzer) | bb-shop | 224 s | 4 | 2 |
| 41 | Daichi × Max | arena-champions | 126 s | 3 | 2 |
| 42 | Robert × Tala | torres-da-china | 156 s, até o fim da rodada | 4 | 2 |

A 42 acabou com o Robert jogado para fora no golpe supremo do Tala. A 40 recarregou sozinha aos 224 s, porque outra sessão salvou código, e perdi as medições dela depois dos 100 s. O código mudou no meio da rodada: o conserto da O-92 entrou às 3h25, depois da 39, e a D-210 antes da 42.

### Medições

| Primeiros 80 s | Rodada 7 | Rodada 8 | Rodada 9 |
| --- | --- | --- | --- |
| Investidas, por partida | 70 | 62 | 56 |
| Investidas "Manjado!" | 52% | 51% | 19% (43 de 224); por partida, de 14% a 33% |
| Soma dos vazios de mais de 3 s | cerca de 60, 40 e 40 s | cerca de 60 s | 37 s (39, só até os 69 s), 63, 49 e 58 s |
| Maior vazio | 9,3 s | 14,5 s | 8,4 s (42) |
| As duas beys tapadas, na partida medida | 8% | 1,4% | 3,6% (59 de 1.627); só a 39 deu 6,6% |

| Ringue, primeiros 80 s | Valor |
| --- | --- |
| Total | 14 em 4 partidas (3,5 por partida); o primeiro entre 12 e 15 s de luta |
| Decididos | 7 de 14 |
| Tempo até decidir | 6 dos 7 em menos de meio segundo; o outro em 2,6 s |
| Sem ninguém tomar | 7, quase todos com 2,5 a 2,9 s de muro. Um da 40 mediu 5 s, e não sei por quê |
| Beys no quadro com o muro fechado | de 93% a 100% do tempo |
| Queda do brilho da tela ao fechar | 17% em média, de 2% a 31% |

### Respostas

1. **O ringue se entende e dá emoção?** Entende-se: muro, círculo dourado e estrela dizem "é aqui, e é batendo". Emoção, só metade. Ou ele acaba no instante em que fecha, ou fica 3 s de pé e nada acontece. Não cansa pela quantidade, mas cansa repetir a mesma faixa 3 ou 4 vezes em 80 s quando metade não dá em nada.
2. **Primeiros 80 s:** o golpe repetido foi resolvido. Os vazios, não: continuam perto de 50 a 60 s somados.
3. **Notas das formas:** onda da Draciel 9 (antes 7); vulcão da Gaia Dragoon 9 onde apareceu (antes 7,5), mas faltou na 39; coluna da Black Dranzer 8,5 (antes 7); penas do Griffolyon 8,5 (antes 7).
4. **A queda de luz se vê?** Pela medida, sim: na troca de fase o brilho da tela cai 38% (39), 36% (41) e 55% (42), e na reta final 31% e 25%. Não consegui foto do instante. No ringue é fraca: na 42 caiu só 2% no primeiro.
5. **O-92:** não aconteceu. O medidor procura um blader entre a lente e as beys por 0,4 s ou mais e deu zero nas quatro, inclusive na 39, que ainda era do código antigo. Então isso não prova o conserto. O que tapou a chegada foi outra coisa: na 39, aos 68 s, a parede do estadio-bega cobriu as duas beys por 2,5 s (O-95).

### Os primeiros 80 s, a cada 10 s (partida 42, Robert)

Mesmo par e mesma arena das tabelas das rodadas 7 e 8.

| Segundos | O que ele fez | A zona |
| --- | --- | --- |
| 0 a 10 | 4 investidas, 2 esmagamentos, 1 esquiva, 1 pulo | Avisa aos 9 s |
| 10 a 20 | 3 investidas (2 manjadas), 2 esmagamentos, 1 pulo, 1 poder | Ringue aos 14 s; ninguém toma |
| 20 a 30 | 6 investidas (3 manjadas), 1 esmagamento, 3 pulos, 1 poder | Vazio de 8,4 s, começado aos 16 s |
| 30 a 40 | 2 investidas, 2 esmagamentos; cansou | Ringue: Robert toma na hora |
| 40 a 50 | 3 investidas (1 manjada) | Vazio de 7,2 s |
| 50 a 60 | 2 investidas (1 manjada), 1 esmagamento | Ringue: Tala toma na hora |
| 60 a 70 | 4 investidas, 3 esmagamentos, 1 pulo | Ringue aos 66 s; ninguém toma |
| 70 a 80 | 2 investidas (2 manjadas), 2 pulos, 1 poder; chama a fera | Troca de fase |

Total: 26 investidas e 9 manjadas. Eram 32 e 16 na rodada 7, e 30 e 17 na rodada 8.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-93 | alta | estratégia | O ringue ou acaba no instante em que fecha, ou dura 3 s sem ninguém acertar | 14 ringues: 6 decididos em menos de 0,5 s, 7 sem dono | A pancada que fecha o muro não decide. Dar 0,5 s para as duas se armarem, e as CPUs se atacarem enquanto ele estiver de pé | **feita** (D-211) e conferida: 22 de 23 ringues com dono, nenhum em menos de meio segundo |
| O-94 | alta | estratégia | Continuam os vazios: cerca de 50 a 60 s dos primeiros 80 s sem lance forte | 40 (63 s), 42 (58 s, um deles de 8,4 s) | Depois de 5 s sem lance forte, uma CPU ataca e a outra responde, fora da zona também. Continua a O-89 | feita (D-212), a conferir |
| O-95 | alta | visual | Na chegada da fera, a parede da arena enche a tela e ninguém vê beys nem fera | 39 (relógio 412): 2,5 s, no estadio-bega | A câmera da chegada precisa testar a parede da arena, como faz com a pedra, e subir se ela tapar | **feita** e conferida: na 47, a chegada no estadio-bega mostra arena, fera e bladers |
| O-96 | média | visual | O vulcão da Gaia Dragoon não apareceu; só pó e colunas marrons quase transparentes | 39 (392 e 391), estadio-bega; na 41 (383) está perfeito | Ver se ele nasce fora do quadro conforme o lado de quem golpeia. Pôr sempre do lado oposto à câmera aberta | **feita** e conferida: nos 4 golpes da 49 a forma ficou cheia por 4 s (foto em 279). Com as duas feras, a fusão a apaga depois de 3,4 s: O-103 |
| O-97 | média | visual | A faixa "RINGUE!" aparece com o círculo fora do quadro ou apagado, e a arena quase não escurece | 41 (438); brilho caiu 2% e 6% na 42, 4% na 41 | Câmera com o círculo inteiro no quadro no primeiro meio segundo. Escurecer só o lado de fora do muro, com força | **feita** e conferida: o brilho cai 31% em média ao fechar o ringue, contra 17% |

### Para exagerar

**O muro fecha sobre as duas.** Se ninguém acerta em 1,5 s, o ringue começa a encolher, com faíscas onde a bey raspa nele, até sobrar espaço só para uma. As duas são empurradas uma contra a outra e a pancada sai de qualquer jeito. A perdedora atravessa o muro, que estilhaça na cor de quem ganhou.

### O que funcionou

- A onda da Draciel: crista branca, listras e espuma, lida de longe na bb-shop e na arena-champions.
- O vulcão da 41, mais alto que o placar, com lava descendo.
- A CPU parou de repetir golpe gasto.
- A estrela no meio do círculo.

Detalhe pequeno: em volta da coluna preta da Black Dranzer voam losangos verdes, amarelos e rosas que parecem confete (40, relógio 382). Em preto e roxo ficaria mais ameaçador.

## Rodada de observação 10 (2026-12-27, 4h40 às 5h08)

Foco: consertos da D-211 e da D-210. `auto=1`, nível 4.

| Partida | Quem | Arena | Visto |
| --- | --- | --- | --- |
| 43 | Brooklyn × Lee | becos-hong-kong | Partida inteira, 2 a 0 para o Brooklyn. A rodada 2 acabou com 2% de giro contra 0 |
| 44 | Kai × Tala | lago-baikal | 197 s da rodada 1 |
| 45 | Ray × Bryan | prato-de-gelo-final | Rodada decisiva inteira; Ray vence jogando o Bryan para fora |
| 46 | Tyson × Bryan | piscina-publica | Rodada 1 (Tyson, aos 56 s) e parte da 2 |
| 47 | Robert × Daichi | estadio-bega | 90 s, para conferir a O-95 e a O-96 |

Dois cuidados ao ler:

- **A rodada decisiva da 45 foi forçada.** A 43 acabou em 2 a 0, então comecei a 45 em 1 a 1, mudando o placar só na memória da minha aba. A luta foi natural. O placar da arena mostrou 0 a 0 por causa disso, e não é defeito.
- **O conserto da O-94 estava sendo escrito.** `src/sim/ai.js` mudou por volta das 4h40 e de novo às 4h50, sem commit. As partidas da tela já misturam esse código. Por isso medi os vazios também sem tela, com o código do último commit e com o que estava na pasta às 5h04.

### Respostas

1. **O ringue emociona do começo ao fim?** Quase: nota 8. Foram 23 ringues acompanhados até o desfecho, e 22 tiveram dono (eram 7 de 14). Duraram de 0,6 a 4,2 s, 2,2 s em média, e 12 passaram de 1,8 s, quando o muro começa a encolher. O fim é ótimo: explosão e círculo cheio na cor de quem venceu. O meio ainda é fraco: na foto da 47 (464), já encolhendo, ele só passou de dourado para laranja. Não consegui foto dele vermelho.
2. **Vazios:** ver abaixo.
3. **Última chance e rodada decisiva:** o fim da 45 foi o melhor momento da noite. Ray abriu a última chance, veio a reta final 4 s depois, com a tela quase preta, e 2 s mais tarde ele jogou o Bryan para fora. Mas a última chance se perde quando cai no meio de fera ou golpe principal (43 e 44). O começo da rodada decisiva parece uma rodada comum. O som eu não ouço, então o coração fica sem nota.
4. **A fusão enorme se lê?** Sim, nota 9. Fogo do lado do Kai e gelo do lado do Tala (44, 403), roxo e rosa na 43 (361), verde e branco na 45 (363).
5. **O que mais incomoda hoje?** Com as duas feras em campo, as beys somem numa névoa clara (O-98).

**O-45, o relógio do ambiente:** não se entende. No gelo o anel é claro sobre claro, e nada liga o anel ao dono.

### Os vazios dos primeiros 80 s

Na tela: 63 s (43), 57 s (44), 57 s (45) e 59 s (47); na 46, 35 s em 56 s de rodada. O maior foi de 10,6 s (47). "Manjado!" ficou em 16% (41 de 254).

Sem tela, 24 partidas de nível 4 em 6 duplas e arenas:

| O que | Último commit | Conserto em andamento |
| --- | --- | --- |
| Soma dos vazios, por partida | 55 s | 54 s |
| Vazios por partida, e tamanho médio | 9,8 de 5,7 s | 11,2 de 4,8 s |
| Maior | 13,1 s | 12,8 s |
| Investidas com pancada forte | 52% | 58% |
| Investidas que erram | 28% | 24% |
| Investidas que passam sem tocar | 19% | 17% |

O que as CPUs faziam nos vazios, no último commit:

- **Quase metade do tempo (47%) nenhuma das duas ia atrás da outra.** Eram pares de andar, respirar e embalar. Os maiores: andar com andar (14%), andar com respirar (14%), respirar com respirar (8%).
- **Não é cansaço.** O fôlego médio era 65%, e só em 6% do tempo alguma estava cansada.
- **Elas atacam e não acontece nada.** Mais da metade das investidas da partida (30 de 52) cai dentro dos vazios, junto com uns 25 toques fracos.
- **A distância média era 50 cm**, mais da metade do raio da arena.

O conserto encurta cada vazio, mas cria mais deles e a soma não muda. Uma causa provável: a busca só começa depois de 2,6 s de silêncio (`SILENCIO.espera`), e ainda falta chegar lá. Assim quase todo vazio passa de 3 s.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-98 | alta | visual | Com as duas feras e o ambiente no ar, as beys somem numa névoa clara | 44 (381), 46 (351), 43 (331) | Névoa e feras quase transparentes em volta das duas beys, e contorno na cor do jogador sempre por cima | **feita** e conferida: os anéis se leem com as duas feras (50, relógio 382). No choque ainda somem |
| O-99 | alta | erro | A luz do sol fica negativa quando as quedas se somam: chega a -0,3 | 45 (troca de fase e reta final), 46 (relógio perto de 402); `luz` em `src/render/batalha-3d.js` | Não deixar `luz` descer de uns 0,12. O escuro da reta final é bonito; só não pode passar de zero | **feita** e conferida: em 6 quedas de luz (54 e 55), a menor foi 0,40. O código tem piso de 0,14 |
| O-100 | alta | estratégia | Os vazios ficam mais curtos, mas a soma não cai | 55 s contra 54 s em 24 partidas | Baixar a espera para 1,2 a 1,5 s; não deixar as duas respirarem ou andarem ao mesmo tempo; e o toque fraco virar disputa ou faísca forte em vez de nada. Continua a O-94 | **feita** (D-212) e conferida: vazios acima de 5 s, de 5 para 3 por partida, sem grudar |
| O-101 | média | visual | A última chance abre no meio de fera ou golpe principal, e ninguém percebe | 43 (331), 44 (339) | Esperar a tela limpa, como a troca de fase já faz, e pôr um sinal grande preso à bey: feixe dourado que encolhe em 8 s | **feita** e conferida: faixa e feixe dourado se leem na hora (51, relógio 326). A duração virou a O-104 |
| O-102 | média | visual | O começo da rodada decisiva parece uma rodada comum, e o relógio do ambiente não se lê | 45 (479); 44 (354 e 337) | Rodada decisiva: apagar as luzes antes do lançamento e acender só a arena. Relógio: anel escuro por baixo, e o rosto do dono em miniatura na ponta | **feita** e conferida: a tarja da arena se entende (52, 54, 55); a rodada decisiva fica 0,3 mais escura (54, com o placar posto em 1 a 1 por mim) |

### Para exagerar

**A última pancada em silêncio.** Na rodada decisiva, com as duas abaixo de 10% de giro, some toda a luz menos um foco em cada bey, a câmera desce ao piso e o tempo cai pela metade. Quem parar primeiro tomba devagar, e só então a plateia explode. A 43 acabou com 2% contra 0 e passou como um choque qualquer.

### O que funcionou

- A fusão em duas metades.
- O fim do ringue, cheio na cor de quem venceu.
- A chegada da fera no estadio-bega.
- A reta final quase preta da 45.

## Rodada de observação 11 (2026-12-27, 5h38 às 5h58)

Foco: ritmo depois da D-212, leitura das beys, última chance (O-101) e movimento das feras. `auto=1`, nível 4, tudo natural.

| Partida | Quem | Arena | Visto |
| --- | --- | --- | --- |
| 48 | Brooklyn × Bryan | torres-da-china | Rodada 1, 137 s: Brooklyn jogado para fora |
| 49 | Daichi × Tala | estadio-bega | Rodada 1, 210 s: Tala parou |
| 50 | Ray × Robert | parque-lago-cachoeira | Partida inteira: Robert, 2 a 0 |
| 51 | Brooklyn × Max | terraco-blade-sharks | 182 s da rodada 1 |

Os movimentos novos das feras (D-213) entraram às 5h45, entre a 49 e a 50. O aviso "Issues" no canto das fotos vem dos meus medidores, não do jogo.

### Ritmo, nos primeiros 80 s

| Partida | Lances fortes | Vazios acima de 5 s | Maior | Respiros de 1 a 3 s | Tempo encostadas |
| --- | --- | --- | --- | --- | --- |
| 48 | 32 | 4 (25 s) | 7,7 s | 7 | 4% |
| 49 | 40 | 3 (16 s) | 5,4 s | 12 | 4% |
| 50, só 55 s | 22 | 4 (26 s) | 8,4 s | 3 | 2% |
| 51 | 57 | 1 (5 s) | 5,1 s | 25 | 12% |

Na rodada 10 eram 5 vazios acima de 5 s por partida, com 33 s somados. Agora são 3, com 18 s.

### Respostas

1. **Ritmo:** melhorou, e há respiro. Não está apressada: a 51, a mais cheia, foi a melhor de ver. As beys não grudam: o maior tempo encostadas foi de 2 s. A 50, de duas beys de ataque, ainda começa vazia.
2. **As beys se leem com as duas feras em campo?** Sim, na maior parte: nota 7. O anel na cor do jogador fica por cima da névoa (50, relógio 382). Somem no instante do choque, dentro da luz das duas feras (50, relógio 385).
3. **A última chance se percebe?** Agora sim: nota 9 na 51 (326), com faixa, texto para os dois lados e feixe dourado na bey certa. Na 50 (358) ela abriu junto com a reta final e com as duas feras em campo; vi a faixa, mas não o feixe, e 2 s depois entrou o vídeo do outro.
4. **Nota da partida inteira como espetáculo (50): 7,5.** Para subir 1 ponto falta surpresa. Foram 9 golpes principais, e todos seguiram a mesma ordem: vídeo, forma grande por 3,4 s, fusão enorme. Na rodada 1 vinha um a cada 15 s, quase no relógio.
5. **Fera com movimentos mais pobres: Zeus.** Parado, só a asa vive: pernas, cauda e pescoço quase não saem do lugar (51, relógio 396 e 367). Depois dele, o rugido das aves, da Draciel e dos dois dragões, em que a cabeça mal se mexe.

### Movimento das 11 feras

Contas feitas com o código das 5h53, sem tela. "Parada" é quanto cada parte anda por segundo, em % da altura da fera. "Rugido" é quanto a cabeça sai do lugar, também em % da altura. O Galeon dá números altos demais em tudo, e desconfio da altura dele na conta.

| Fera | Pernas | Pescoço | Cauda | Asa | Rugido |
| --- | --- | --- | --- | --- | --- |
| Zeus | 1 | 4 | 3 | 24 | 55 |
| Draciel | 0 | 7 | 9 | não tem | 14 |
| Dragoon | 3 | 8 | 19 | não tem | 7 |
| Gaia Dragoon | 2 | 7 | 6 | 32 | 9 |
| Griffolyon | 1 | 7 | 16 | 39 | 12 |
| Dranzer | 6 | 9 | 11 | 45 | 8 |
| Black Dranzer | 6 | 10 | 11 | 52 | 8 |
| Falborg | 7 | 11 | 7 | 60 | 11 |
| Driger | 2 | 14 | 18 | 12 | 33 |
| Wolborg | 2 | 20 | 18 | 15 | 46 |
| Galeon | 6 | 30 | 49 | não tem | 75 |

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-103 | alta | estratégia | Com as duas feras em campo, todo golpe principal vira fusão enorme 3,4 s depois, sempre igual | 50: 9 de 9, com exatos 203 ticks de diferença; na rodada 1, um golpe a cada 15 s | Fusão enorme só uma vez por rodada, no segundo golpe. Nos outros, a forma grande vive até o fim, ou a outra fera responde e a quebra | **feita** (D-216) e conferida: umas 2 fusões enormes por rodada nas partidas 56 a 60; eram 5 e 3 na 55. O que sobrou está na O-115 |
| O-104 | alta | erro | A última chance pode ficar aberta por quase um minuto: o relógio dela para em cada golpe principal e fusão | 50, rodada 2: abriu no tick 15749 e só acabou no 18907, 52 s depois; `src/sim/virada.js` | Pôr um limite total de uns 15 s, ou descontar metade enquanto a tela não está limpa | **feita** (D-216) e conferida: na 55 abriu no tick 8279 e fechou no 9179, 15 s certos |
| O-105 | média | estratégia | Quem apanha pode passar a rodada inteira sem chamar a fera | 49: Tala, 210 s, nenhuma; 51: Max, 182 s, nenhuma. Na 48, Brooklyn ficou uns 54 s com a barra cheia | Encher a barra também ao apanhar e ao defender, para a fera vir ao menos uma vez até uns 120 s. E a CPU de resistência não guardar a barra cheia por mais de 10 s | feita em parte: na 59, Brooklyn perdia feio e passou 154 s sem chamar a fera, até a página recarregar. Sem tela, a D-216 mediu 6% das rodadas |
| O-106 | média | visual | Com as duas feras em campo, a câmera baixa mostra só patas; as cabeças ficam fora do quadro | 50 (385 e 358), 51 (367) | De vez em quando, afastar e baixar a câmera até as duas cabeças caberem, abaixo do placar | feita (D-218), conferida em folha de quadros |
| O-107 | média | visual | Zeus quase parado da cintura para baixo, e rugido fraco em 7 das 11 feras | Tabela acima; 51 (396 e 367) | Zeus: trocar o peso entre as patas, cauda chicoteando, pescoço virando para o oponente. Aves, Draciel e dragões: pescoço recolhe e se lança para a frente, com o peito junto | feita (D-216), conferida em parte: as pernas do Zeus mudam de pose nas fotos dos dois duelos da 62. O rugido continua sem medida |

### Para exagerar

**A fera ferida.** Depois de levar um golpe principal, a fera fica marcada até o fim da rodada: uma asa caída, mancando, o brilho falhando. Na última chance do blader, ela se levanta de uma vez e ruge com a tela inteira tremendo. Assim cada golpe deixa história, e a virada tem rosto.

### O que funcionou

- O feixe dourado da última chance.
- O painel com o dono da arena e o nome do ambiente.
- A tela do Zeus na 51 (396): asas abertas, piso escuro e raios. É o melhor quadro de fera em campo até agora.
- O vulcão da Gaia Dragoon, de volta no estadio-bega.

## Rodada de observação 12 (2026-12-27, 6h05 às 6h33)

Foco: duelo coreografado (D-215), manias das feras (D-213) e tarja da arena (D-214). `auto=1`, nível 4.

| Partida | Quem | Arena | Visto |
| --- | --- | --- | --- |
| 52 | Tyson × Kai | praia-de-treino | Partida inteira, natural: Tyson, 2 a 0 |
| 53 | Bryan × Daichi | piscina-publica | Rodada 1 natural: Bryan jogado na piscina. Na rodada 2 forcei um duelo |
| 54 | Kai × Bryan | prato-de-gelo-final | Uma rodada, com o placar posto em 1 a 1 e um duelo forçado: Bryan jogado para fora |
| 55 | Daichi × Tyson | lago-baikal | Partida inteira, natural: Tyson, 2 a 0 |

Forçado quer dizer: na minha aba, escolhi os pares de golpes para fotografar todos. Não ouço o som; comparei a hora em que ele é chamado com a distância entre as feras. O aviso "Issues" vem dos meus medidores.

### O duelo, par por par

Distância é a menor entre os ossos das duas feras na hora da pancada; cada fera tem 84 cm. Até uns 15 cm, na foto, elas se tocam.

| Par | Na hora da pancada | Parece briga? |
| --- | --- | --- |
| Ataque × ataque | 0 a 14 cm | Sim, o melhor: as duas aves se agarram, rolam e se soltam (54) |
| Defesa × defesa | 5 a 10 cm | Sim: peso contra peso |
| Defesa × ataque, a defesa vence | 5 a 25 cm | A resposta, sim. O bloqueio, não: a pancada para de 16 a 49 cm antes do escudo, sem som nem tremor |
| Esquiva × defesa | 12 a 31 cm | Quase: a volta por trás se lê |
| Esquiva × ataque, o ataque vence | 22 a 27 cm | Não: quem apanha cai sem ser tocado (52 e 53) |
| Esquiva × esquiva, empate | 38 cm | Não: ninguém bate, e mesmo assim saem clarão, som e tremor (53) |

### Respostas

1. **O duelo parece briga de bichos?** Agora sim: nota 7,5. Os dois últimos pares da tabela ainda parecem falsos. Som e tremor saem no contato de quem vence, mas falta o do bloqueio.
2. **As manias aparecem?** Pouco. Na 55 começaram 58; só 7 foram até o fim, 32 pararam antes de um terço, e só 1 passou da metade com a cabeça da fera na tela na maior parte do tempo. As que vi combinam com o bicho, mas em luta ninguém nota.
3. **A tarja da arena se entende?** Sim: nota 9. Nome do dono, nome do ambiente e a barra que esvazia bastam. Só a faixa amarela da fusão encosta nela do lado direito (55, relógio 392).
4. **O que mais cansa?** Na 55, a mesma "Tempestade de areia" nasceu 14 vezes em duas rodadas, 8 delas enormes, e houve 8 golpes principais, 4 de cada lado, cada um com o seu vídeo inteiro.
5. **Nota de espetáculo (partida inteira, 55): 7,5.** O duelo subiu de nível, mas é raro. Para subir 1 ponto: um duelo em toda rodada com as duas feras em campo, e menos repetição de vídeo e de fusão.

### Quanto aparece o duelo

Contas sem tela, 30 rodadas com o código das 6h33: 18 duelos. Em 14 rodadas as duas feras ficaram mais de 10 s juntas em campo e não houve nenhum. O motivo é que o duelo não pode começar com ambiente ou fusão aberta, e isso ocupa 80% do tempo das duas feras juntas (45% e 35%).

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-108 | alta | estratégia | O duelo, a melhor cena nova, quase não acontece | 14 de 30 rodadas sem duelo; 55, rodada 1: 189 s sem nenhum; `podeDuelar` em `src/sim/duelo.js` | Deixar o choque forte abrir o duelo mesmo com ambiente aberto, com o relógio do ambiente parado. Ou garantir um por rodada, no primeiro choque depois do fim da fusão | **feita** (D-217) e conferida: 8 duelos em 7 rodadas com as duas feras (56, 57, 58 e 60) |
| O-109 | alta | visual | Em esquiva × ataque, quem apanha cai sem ser tocado; em esquiva × esquiva empatado há clarão, som e tremor sem golpe | 52 e 53, tabela acima; `encenar` em `src/render/coreografia.js` | Ataque que pega a esquiva: avançar uns 15 cm a mais e seguir o arco da outra. Esquiva empatada: sem pancada, só o vento e as duas se encarando | **feita** (D-217) e conferida: esquiva × esquiva com vencedor chegou a 7 cm na 62 (natural) e a 25 cm na 64 (forçada) |
| O-110 | média | visual | O ataque para no escudo sem som, sem tremor e longe dele | 52: 27 e 49 cm em 0,32 da cena; só há um `dueloPancada` por troca, o da resposta | Um evento de bloqueio em 0,32, com som de escudo, faísca e tremor curto, e o golpe chegando até a guarda | **feita** (D-217) e conferida: o golpe chega a 5 cm (56) e a 14 cm (60) da guarda, e o evento de bloqueio sai |
| O-111 | média | visual | As manias quase nunca terminam nem são vistas | 55: 7 de 58 completas | Manias de 1,2 s em luta, e a mesma recomeça em vez de pular para a próxima. Guardar a longa para quando a câmera mostra a fera inteira: chegada, fim do duelo e fim da rodada | **feita** (D-217) e conferida: 34% das manias terminam (eram 12%) e 21% são bem vistas (eram 2%) |
| O-112 | média | visual | No prato-de-gelo-final, a neve perto da câmera vira quadrados brancos, e os pinheiros tapam a fera da direita no duelo | 54 (471, 424, 379, 374 e fotos do duelo); `neve` em `src/render/arena-3d.js` | Floco redondo e apagado perto da lente. No duelo, esconder o que estiver entre a câmera e as feras | **feita** (D-217) e conferida na 62: nenhum pinheiro tapou os dois duelos no prato-de-gelo-final |

### Para exagerar

**O duelo que quebra a arena.** Quando duas feras escolhem ataque no mesmo instante, a pancada racha o piso embaixo delas, o ambiente aberto estoura em pedaços e tudo fica em silêncio por meio segundo, só com as duas agarradas em silhueta. Quem vence a queda fica com a arena.

### O que funcionou

- Ataque × ataque entre Dranzer e Falborg: a melhor briga de feras até agora.
- Duelo que emenda no modo supremo (55, relógio 364): a vitória da Gaia Dragoon virou a cena seguinte.
- Bryan caindo na piscina dentro do tornado (53, relógio 364).
- A tarja da arena e a última chance de 15 s.

## Rodada de observação 13 (2026-12-27, 7h56 às 8h33)

Foco: conferir a D-216 e a D-217, com a página recarregada antes de cada partida. `auto=1`, nível 4.

| Partida | Quem | Arena | Visto |
| --- | --- | --- | --- |
| 56 | Brooklyn (Zeus) × Lee (Galeon) | becos-hong-kong | Partida inteira, natural: Brooklyn, 2 a 0 |
| 57 | Robert (Griffolyon) × Kai (Black Dranzer) | arena-champions | Rodada 1 (Robert) e 140 s da rodada 2, natural |
| 58 | Bryan (Falborg) × Lee (Galeon) | bb-shop | Rodada 1 (Lee) e 150 s da rodada 2, natural |
| 59 | Robert (Griffolyon) × Brooklyn (Zeus) | terraco-blade-sharks | 154 s da rodada 1, natural. A página recarregou com código novo de outra sessão |
| 60 | Kai (Black Dranzer) × Bryan (Falborg) | terraco-blade-sharks | Rodada 1 natural (Kai). Na rodada 2 forcei um duelo e uma fera ferida |

### Visto na tela, natural

1. **O duelo aparece?** Sim: 8 duelos em 7 rodadas com as duas feras em campo. Anima, principalmente quando emenda no modo supremo (58, relógio 387). Ainda não cansa, mas metade deles é morna: em 4 dos 8 ninguém atacou, e um acabou em "Empate de feras" sem nenhuma pancada (57, relógio 365). Das 20 trocas, só 6 tiveram ataque.
2. **O bloqueio convence?** Sim: o golpe chega ao escudo (56 e 60).
3. **A fera ferida se nota?** Quase nada. Ela fica inteira na tela em 46% do tempo em que está marcada, mas a asa caída some na silhueta roxa e nos efeitos. E em 7 de 7 rodadas as duas feras acabaram feridas: a marca não diz mais quem está pior.
4. **O levantar com rugido?** Só houve uma virada natural (56, tick 8760), e não tenho foto dela.
5. **As manias se veem?** Bem mais. De 188 que começaram, 64 terminaram e 39 passaram da metade com a cabeça na tela na maior parte do tempo.
6. **As fusões se repetem?** Menos: de 3 a 5 por rodada, umas 2 enormes. Na 55 eram 8 e 6. O que incomoda agora é a hora: em 3 dos 8 duelos a fusão enorme veio menos de 1 s depois do fim.
7. **Nota de espetáculo: 8.** Para passar disso: tela limpa nos momentos grandes (O-113 a O-115) e mais ataque no duelo.

### Medido sem tela

Uma simulação de 30 rodadas, com o código das 7h53: 27 duelos; faltou em 2 das rodadas com mais de 10 s de duas feras. De 69 trocas, 26 tiveram ataque (38%); antes da D-217 eram 22 de 45 (49%).

### Forçado por mim, na 60

- **Ataque × esquiva, com o ataque vencendo:** agora toca, a 5 e a 2 cm. Convence.
- **Esquiva × esquiva com vencedor:** a pancada sai a 18 cm. Na 58, natural, foi a 47 cm.
- **Ferida e levantar:** marquei e levantei o Black Dranzer com a fera na tela. A asa cai pouco. Quando ela se levantou, a câmera já estava embaixo, só na bey: o rugido ficou fora do quadro.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-113 | alta | visual | Os galhos pretos e rosa do golpe principal do Galeon passam na frente da câmera e tapam a tela toda | 58 (348 e 390); `galho` em `src/render/assinatura-3d.js` | Usar a mesma regra da pedra: o que chega perto da lente encolhe ou some. Só o lado de trás da arena fica com galhos altos | **feita** (D-222) e conferida: 14 fotos do golpe do Galeon (61 e 63), nenhuma com galho tapando a luta |
| O-114 | alta | visual | O duelo fica tapado: borda alta, coluna do ambiente no meio das feras, braço do blader na frente | 58 (perto de 346: a borda rosa esconde da cintura para baixo); 57 (perto de 391: coluna roxa entre as duas); 60 (forçado: antebraço no canto) | No duelo, abaixar a coluna e as peças do ambiente, subir a câmera conforme a altura da borda e esconder o blader que estiver do lado da lente | **feita** (D-222) e conferida no bb-shop (61): as duas feras inteiras por cima da borda. Nas torres-da-china a lente entra na pedra: O-118 |
| O-115 | alta | visual | A fusão enorme nasce logo depois do duelo e engole a vitória dele | 24, 46 e 56 ticks depois do fim do duelo (56 e 57) | Uns 3 s de respiro depois do duelo antes de qualquer fusão enorme, para ler quem venceu e ver o supremo | **feita** (D-222) e conferida: nos 7 duelos (61 a 64), nenhuma fusão enorme nos 3 s seguintes; a mais próxima veio 10 s depois |
| O-116 | média | estratégia | Metade dos duelos não tem nenhum ataque | 4 de 8 (57 e 58); 38% das trocas sem tela | Duas trocas seguidas sem ataque: a última vira ataque × ataque obrigatório. Ou a defesa repetida cansa e perde força no empate | **feita** (D-222) e conferida: 9 de 18 trocas com ataque na tela e 44 de 80 sem tela; eram 6 de 20 e 38% |
| O-117 | média | visual | A fera ferida e o levantar não são notados | 56, 57, 58 e 60: as duas feridas em 7 de 7 rodadas; levantar fora do quadro | Marcar só quem levou o último golpe. Ferida com brilho falhando, além da asa. Na virada, 0,8 s de câmera na fera se levantando | feita (D-222), conferida em parte: nenhum momento com as duas feridas. O plano da fera se levantando não apareceu: O-122 |

### Também vi

- Nas tomadas abertas os bladers às vezes aparecem trocados: o painel da esquerda é do Kai, mas quem está à esquerda na arena é o Bryan (60, relógio 403; o mesmo na 57).
- Zeus, Galeon e Black Dranzer são roxos como o ambiente deles. Na 56 (360) e na 57 (385) é difícil saber de quem é cada fera.

### Para exagerar

**O último ataque.** No duelo empatado em 1 a 1, a arena apaga, o som some e as duas feras correm uma para a outra em câmera lenta, obrigadas a atacar. Quem perde é jogado contra a borda e racha a arena; quem vence ruge com o blader pegando fogo atrás.

### O que funcionou

- Duelo que vira modo supremo (58).
- O par ataque × esquiva corrigido e o bloqueio.
- A chegada do Black Dranzer e do Falborg no mundo deles.
- O chão rachado, que guarda a história da rodada (58 e 60).

## Rodada de observação 14 (2026-12-27, 9h09 às 9h55)

CPU nível 4 contra CPU nível 4. Nota: **7,5**. Quase tudo o que foi corrigido melhorou de verdade, mas um duelo inteiro foi filmado de dentro de uma pedra.

| Partida | Quem | Arena | Visto |
| --- | --- | --- | --- |
| 61 | Bryan (Falborg) × Lee (Galeon) | bb-shop | Lee fez 1 a 0; parei na rodada 2. Dois duelos |
| 62 | Brooklyn (Zeus) × Ray (Driger) | prato-de-gelo-final | Ray fez 1 a 0; parei na rodada 2, com 851 MB livres. Dois duelos |
| 63 | Lee (Galeon) × Tala (Wolborg) | torres-da-china | Lee venceu por 2 a 0. Dois duelos |
| 64 | Robert (Griffolyon) × Daichi (Gaia Dragoon) | estadio-bega | Daichi fez 1 a 0; a página recomeçou sozinha na rodada 2, perto do relógio 406. Um duelo |

O código mudou no meio: a 61 rodou com a D-222, a 62 já com a D-223, a 63 e a 64 com os commits seguintes.

### Visto na tela, natural

- **Galhos do Galeon:** 14 fotos em duas partidas, nenhuma com a luta tapada.
- **Duelo com a tela limpa:** nos 7 duelos, colunas e poderes estavam escondidos 75 ticks depois do começo e tinham voltado 75 ticks depois do fim.
- **Lente dentro da pedra:** no primeiro duelo da 63 (tick 7142), as 8 fotos mostram só rocha escura e faíscas. Nenhuma fera aparece. No segundo duelo da mesma partida, visto de outro lado, está tudo certo.
- **Fusão depois do duelo:** nenhuma enorme nos 3 s seguintes. As mais próximas vieram 10 s (64) e 25 s (62) depois.
- **Trocas:** 9 de 18 com ataque. Um duelo dos 7 não teve nenhum: o primeiro da 62.
- **Feridas:** nenhum tick com as duas feridas, até onde li cada partida.
- **Última chance:** 3 viradas, nenhuma com a fera já em campo. O plano da fera se levantando não apareceu.
- **Jogador 1 à esquerda:** nas 17 tomadas abertas do golpe principal que medi. No fim da rodada 1 da 63 (tick 8106) ele ficou à direita.
- **Cortes:** o corte sozinho não incomoda. O que incomoda é sair da tomada aberta e voltar logo (O-119).
- **Fera grande no golpe principal:** Galeon ficou ótimo. Falborg e Gaia Dragoon quase não se veem (O-121).
- **Tudo ou nada (D-223):** aconteceu uma vez, no segundo duelo da 63. A lente chega perto e o Galeon sai do quadro (O-120).
- **Manias:** 132 começaram, 46 terminaram (35%) e 15 foram bem vistas (11%; eram 21%).

### Medido sem tela

- 30 rodadas, 30 duelos, 80 trocas: 44 com ataque (55%; eram 38%). Só 1 esquiva × esquiva. O código da simulação estava sendo mudado por outra sessão nessa hora.
- Espaço livre para a lente, em 48 direções a partir do meio do prato. Nas torres-da-china, 15 de 48 (31%) têm pedra a uns 2 m ou menos, onde a lente do duelo fica. Nas outras cinco medidas, nenhuma: becos-hong-kong (a mais apertada, 2,1 m), terraco-blade-sharks, parque-lago-cachoeira, prato-de-gelo-final e estadio-bega.

### Forçado por mim

- Um duelo na 64, depois que a página recomeçou: esquiva × esquiva com vencedor chegou a 25 cm e ataque × esquiva a 3 cm. As fotos saíram pretas, então só valem as distâncias.
- Tentei forçar o plano da fera se levantando na 62 e na 64 e não consegui: não houve momento livre com a fera em campo.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-118 | Alta | Câmera | Nas torres-da-china, o duelo inteiro pode ser filmado de dentro da pedra: tela marrom, sem feras | 63, tick 7142 a 7354, 8 fotos; 15 de 48 direções com pedra a uns 2 m | O duelo usa a linha das beys e não procura lado livre. `livreAte` nunca devolve menos de 1,9 m, então a lente continua dentro da rocha. Girar a linha do duelo até um lado livre antes de as feras entrarem, com teste para as 48 direções em todas as arenas | **feita** (D-229) Conferida na rodada 16: no duelo da partida 69, nas torres, as duas feras inteiras nas 24 fotos, nenhuma dentro da rocha. |
| O-119 | Média | Câmera | No golpe principal, a câmera sai da tomada aberta e volta para ela em menos de 1 s, por causa da fusão enorme | 61, ticks 6392, 6553, 6594 e 6721: 4 saltos em 5,5 s; 64, saltos em 5180 e 5338 com fusão em 5176 | Se uma fusão enorme começar durante a tomada aberta ou até 1 s depois, ficar nela até a fusão acabar | **feita** (D-229). Conferida na 68: nas 3 vezes em que a fusão enorme veio até 4 s depois do golpe, a câmera ficou na tomada aberta |
| O-120 | Média | Câmera | No tudo ou nada, a lente chega perto e a cabeça do Galeon sai por cima quando ele salta | 63, terceira troca do segundo duelo, 4 de 8 fotos. Um caso só | Aproximar só durante a escolha e abrir de novo no salto, ou olhar mais para cima com feras altas | **feita** (D-230). Conferida na 68: as duas feras cabem no quadro nos dois tudo ou nada |
| O-121 | Média | Visual | Na tomada aberta, a fera clara ou da cor do próprio golpe some, mesmo três vezes maior | Falborg na 61 (ticks 5015 e 7339); Gaia Dragoon na 64 (5972 e 8465), atrás do vulcão | Menos transparência e contorno escuro só nesse plano, e a fera na frente do efeito | **feita** (D-230), conferida na tela com Falborg e Gaia Dragoon. Wolborg também ficou claro (67). Griffolyon rosa ainda se perde entre as próprias penas (68, tick 14948) |
| O-122 | Média | Drama | O plano novo da fera se levantando não aparece: na última chance, a fera não está em campo | 3 de 3 viradas: 61 (5930), 63 (19188) e 64 (9803). Na 63 a fera foi chamada 45 ticks depois | Na última chance, chamar a fera junto, ou guardar o plano por 2 s e usá-lo quando ela terminar de nascer | **feita** (D-230), falta ver em partida natural: chamada até 5 s depois da virada, a fera chega rugindo; a chegada já tem câmera própria |

### Também vi

- A câmera normal da luta ainda mostra muita parede com as beys na borda do bb-shop: cerca de um terço da imagem (61, relógio 359 e ticks 5955 a 5990). `sobreABorda` não vale para ela.
- Na 64 (relógio 406), a coluna marrom do Gaia Dragoon tapou a maior parte da tela.
- Um pedaço do blader ainda aparece no canto do duelo: Lee na 61 e na 63, Ray na 62. Não tapa as feras.

### Para exagerar

**A torre cai (feita na D-233).** Nas torres-da-china, a fera que perde a troca decisiva bate numa coluna de pedra. A coluna racha de baixo para cima, tomba devagar atrás do prato e levanta poeira na tela. A pedra que hoje atrapalha a câmera vira o melhor momento da arena, e o toco quebrado fica até o fim da partida.

### O que funcionou

- O duelo limpo: dá para ler quem ataca e quem defende.
- Zeus × Driger no gelo, com os dois inteiros no quadro (62).
- Griffolyon sólido no modo supremo (64, relógio 356).
- Galeon enorme na tomada aberta (63, relógio 394).

## Rodada de observação 15 (2026-12-27, 10h05 às 10h47)

CPU nível 4 contra CPU nível 4. Nota de espetáculo: **8,5**. A terceira rodada sozinha fica em 7: começa forte e depois esvazia.

| Partida | Quem | Arena | Visto |
| --- | --- | --- | --- |
| 65 | Tyson (Dragoon) × Ray (Driger) | arena-champions | Tyson venceu por 2 a 0. A primeira tentativa travou (veja a O-127) e recomecei |
| 66 | Bryan (Falborg) × Tala (Wolborg) | piscina-publica | Interrompida na rodada 1: a página recomeçou com o código novo |
| 67 | Bryan (Falborg) × Tala (Wolborg) | piscina-publica | Tala venceu por 2 a 0 |
| 68 | Brooklyn (Zeus) × Robert (Griffolyon) | lago-baikal | Robert venceu por 2 a 1. Três rodadas naturais |

Não medi a câmera das torres-da-china, como combinado.

### Visto na tela, natural

- **Hélice dupla (D-225):** é a melhor cena nova. Os dois elementos se distinguem e o lugar escuro ajuda. Só incomoda quando a câmera volta para a luta (O-126).
- **Tornados da Dragoon (D-226):** aparecem em 4 fotos de 6, entre 1,3 e 2 s depois do golpe. Leem-se como cobras em volta do funil e não tapam as beys, porque só existem no plano aberto.
- **Marcas na lente (D-228):** no golpe da própria fera, garra, corte e geada não atrapalham: saem na tomada aberta, onde ninguém dirige pela imagem da bey. A geada deixa o centro livre e o corte é fino. O problema é a marca voltar no golpe da outra fera (O-123).
- **Tudo ou nada (D-223):** 5 vezes em 3 partidas. O escuro, o painel vermelho e as duas feras acesas funcionam sempre.
- **Zeus apagando a arena (D-224):** excelente. Asas negras, raios e o buraco negro se leem na hora. O buraco negro tapa parte do corpo da Zeus.

### As três rodadas da 68

| Rodada | Barra | Primeira fera | Ordem das cenas (segundos) | Fim |
| --- | --- | --- | --- | --- |
| 1 | 0 | 58 s | golpe 67, duelo 85, supremo 89, golpe 110, fusão 113, golpe 122, fusão 131 | Robert |
| 2 | 40% | 41 s | golpe 52, golpe 69, fusão 72, golpe 82, duelo 89, supremo 98, golpe 112, fusão 119 | 171 s, Brooklyn, fora do prato |
| 3 | 75% | 22 s | golpe 31, fusão 35, golpe 44, duelo 51, supremo 59, golpe 81, golpe 92, golpe 157, fusão 199, supremo 203, golpe 217, fusão 222 | 224 s, Robert, por giro |

**Resposta:** o começo de cada rodada parece diferente, e isso melhorou. O miolo, não: são as mesmas cenas, mais cedo. A terceira ainda cansa, por dois motivos:

- Ela gasta quase tudo no primeiro minuto e meio. Entre 92 e 157 s não houve nenhuma cena grande.
- A mesma fusão, "Penas no escuro", apareceu 7 vezes na partida, sempre com a mesma hélice.

### Medido sem tela

60 rodadas de cada tipo, seis beys, com barra e placar postos por mim no começo:

| Rodada | Primeiro golpe | Primeira fusão enorme | Primeiro duelo | Maior tempo sem cena grande | Começo mais comum |
| --- | --- | --- | --- | --- | --- |
| 1 | 72 s | 104 s | 106 s | 34 s | golpe, golpe, fusão, golpe: 14 de 60 |
| 2 | 49 s | 65 s | 69 s | 50 s | golpe, fusão, golpe, duelo: 15 de 60 |
| 3 | 26 s | 31 s | 44 s | 60 s | golpe, fusão, golpe, duelo: 22 de 60 |

Os tempos são medianas. Golpe e fusão logo no começo, seguidos de duelo ou golpe, abrem 37 das 60 rodadas decisivas: a terceira é a **menos** variada das três.

### Forçado por mim

Nada na tela. Só a barra e o placar das simulações acima.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| O-123 | Alta | Erro visual | A garra verde do Driger rasga a tela no golpe da Dragoon, e o corte da Falborg no golpe da Wolborg | 8 de 8 golpes em que a arena mudou de fera, na 65 (ticks 6608, 8428, 15846, 18086) e na 67 (8199, 14008, 16662, 24748). No 18086 foi na câmera da luta, por cima das beys | `marca` só é limpa em outro momento da partida. O vídeo do especial tira o desenho da tela e, quando acaba, ele volta e a animação toca de novo. Limpar `marca` quando ela terminar (1,7 s; geada, 2,8 s) e quando o vídeo começar | **feita** (D-234) Rodada 16: a marca da garra do Driger saiu duas vezes na partida 70, sem cor trocada aparente. |
| O-124 | Alta | Ritmo | A rodada decisiva gasta as cenas cedo e depois esvazia; a mesma fusão se repete | 68: 65 s sem cena grande na rodada 3 e 7 fusões iguais na partida. Sem tela: maior vazio de 34, 50 e 60 s nas rodadas 1, 2 e 3 | Na decisiva, guardar a fusão enorme para a reta final, uma só, e abrir com o duelo. Nas outras, no máximo uma fusão enorme por rodada | **feita** (D-234) Rodada 16: sem tela o maior vazio da decisiva caiu de 60 para 39 s; na única decisiva vista na tela, a rodada acabou antes da reta final (O-131). Conferida na rodada 18: na decisiva da partida 76 a fusão enorme saiu uma vez só, na reta final, e a rodada terminou em clímax. |
| O-125 | Média | Leitura | "Rodada decisiva!" e "As feras acordaram!" somem antes de dar para ler | 0,39 s na decisiva da 68; 0,33 s na 67; 1,18 s na rodada 2 da 68. O previsto é 1,5 a 1,6 s | "Choque!" e "No vazio!" escrevem por cima. Proteger esse aviso como já se faz com a reta final, ou mostrá-lo antes do Go Shoot | **feita** (D-234): 2,3 s na tela Conferida na rodada 16: os avisos ficaram de 2,17 a 2,28 s nas três partidas (antes 0,33 a 1,18 s). |
| O-126 | Média | Câmera | Quando a câmera volta da fusão, um braço da hélice passa na frente da lente e cobre a luta | 65 (tick 6063) e 67 (7720). Na 67 (16891) a fusão nasceu sem tomada aberta e a coluna ficou sobre as beys | Sumir com a hélice antes de a câmera descer, ou encolher perto da lente, como os galhos do Galeon | feita (D-234), falta conferir na tela Conferida na rodada 16 em duas fusões enormes (partidas 69 e 70): na volta da câmera nenhum braço da hélice tapou a lente. |
| O-127 | Baixa | Robustez | Um erro no desenho congela a partida para sempre, sem aviso | Primeira tentativa da 65: `fusaoAVista is not defined`, às 10h07, com o código salvo pela metade. A tela parou no relógio 407 | O erro em si já não existe. Falta o laço da batalha aguentar um quadro com falha: registrar, pular o quadro e seguir | feita (D-234) |

### Também vi

- Na 67 (273 s), o golpe principal da Wolborg começou no mesmo segundo em que o duelo acabou. A vitória no duelo não teve tempo de respirar.
- A decisiva da 68 acabou por giro, 2 s depois de uma fusão enorme. O golpe final passou despercebido.
- A primeira rodada da 67 foi longa e teve 9 golpes principais, 5 deles da Falborg.

### Para exagerar

**O último golpe escurece o mundo.** Na rodada decisiva, quando as duas beys ficam com menos de 10% de giro, a música some, a arena apaga e sobram as duas beys acesas, os dois rostos nas laterais e o coração batendo. A próxima batida forte devolve a luz em câmera lenta. Assim a terceira rodada termina em um momento só dela, e não em mais uma fusão.

### O que funcionou

- Hélice dupla roxa e rosa contra a neve escura (68).
- Falborg de asas abertas na tomada aberta, agora bem visível (67, relógio 422).
- Zeus × Griffolyon no tudo ou nada (68, relógio 425).
- Cinco tornados-cobra em volta do funil (65).

## Rodada de observação 16 (2026-12-27, 10h55 às 11h20)

**Nota de espetáculo: 8,3** (rodada 15: 8,5). A decisiva ficou melhor montada, mas uma rodada teve 74 s sem nada grande e a queda do cenário quase não se vê.

| Partida | Quem | Arena | Visto |
|---|---|---|---|
| 69 | Brooklyn 2 × 0 Robert | torres-da-china | Dois duelos, duas quedas de rocha; as duas rodadas acabaram fora da arena |
| 70 | Tyson 0 × 2 Ray | prato-de-gelo-final | Rodada 1 de só 54 s, fora da arena; um duelo e uma queda de cristal na rodada 2 |
| 71 | Brooklyn 2 × 1 Robert | lago-baikal | Três rodadas (a decisiva natural), três duelos, duas quedas de bloco de gelo |

### Visto na tela, natural

- **Decisiva (partida 71):** fera 12 s, duelo 43 s, duelo ganho e supremo no mesmo segundo 48, "esquentou" 68 s, golpes 71 e 84 s, fim aos 104 s por saída da arena, com 61% e 51% de giro. Não cansou, mas **não houve reta final, fusão enorme nem último suspiro**. O fim foi uma saída normal, não um clímax. É uma amostra só.
- **Hélice (O-126):** boa nas duas fusões olhadas em fotos.
- **Queda do cenário (D-233):** seis duelos, cinco quedas; o terceiro duelo do lago-baikal não derrubou nada. A tomada **não atrapalhou**: as duas beys ficaram no quadro em 95% a 99% do tempo em quatro das quedas e em 61% na do cristal, e cada bey perdeu no máximo 2,6% de giro. Mas a peça caindo quase não se percebe (O-129).
- **Câmera das torres no duelo (D-229):** boa, 24 fotos do primeiro duelo.
- **Anel, dica e frase (D-231, D-232):** o anel se lê na areia e no gelo. A dica apareceu em "Olho de furacão" (Tyson) e "Eclipse" (Brooklyn). A frase do fim ficou cerca de 2 s em todas as rodadas em que foi medida e disse o motivo certo.

### Medido sem tela

60 rodadas de cada tipo, CPU nível 4, as mesmas sementes de antes da D-234 (outras mudanças entraram no meio).

| Rodada | Duração | 1º golpe / fusão enorme / duelo / supremo | Maior vazio | Antes |
|---|---|---|---|---|
| 1 | 192 s | 73 / 106 / 106 / 119 s | 40 s | 34 s |
| 2 | 188 s | 49 / 67 / 69 / 75 s | 51 s | 50 s |
| Decisiva | 173 s | 26 / 125 / 34 / 47 s | 39 s | 60 s |

Na decisiva, 57 de 60 chegam à reta final, 50 têm a fusão enorme (10 não têm) e 15 têm o último suspiro.

**Forçado por mim:** nada nesta rodada.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
|---|---|---|---|---|---|---|
| O-128 | Alta | Ritmo | Depois do último show, a rodada já decidida se arrasta até uma bey parar | Partida 71, rodada 2: fusão aos 107 s e fim aos 181 s, 74 s sem nada grande, com Brooklyn de 11% a 0 e Robert de 55% a 38%. Partida 70, rodada 2: do golpe aos 105 s ao fim, perto de 138 s, também nada | Com uma bey abaixo de 12% e 30 pontos atrás, quem ganha tenta o golpe de misericórdia (ou o giro baixo gasta mais rápido) para fechar em até 25 s | **feita** (D-238) Conferida na rodada 17: a única rodada que ficou decidida acabou em cerca de 16 s. |
| O-129 | Média | Visual | A peça do cenário cai e quase ninguém vê | Fotos das cinco quedas: raios do Zeus ou da tempestade do Driger na frente em todas as olhadas; não dá para apontar a peça tombando | Durante a tomada, apagar raios e colunas e pôr poeira, estrondo e pedaços no chão quando a peça bate | parcial (D-238): tela limpa e mais poeira; nas torres, parte da coluna ainda cai atrás das vizinhas Rodada 17: tela limpa nas duas quedas vistas, mas a peça caindo ainda não se percebe (O-133). |
| O-130 | Média | Ritmo | O fim do duelo e o show seguinte saem juntos e um engole o outro | Dois de seis duelos: golpe principal no mesmo segundo (partida 69, 68 s) e supremo no mesmo segundo (partida 71, 48 s) | Segurar golpe principal e supremo por uns 2 s depois do fim do duelo | **feita** (D-238) Conferida na rodada 17: nos dois duelos nada saiu junto; o show seguinte veio 2,5 a 4 s depois. |
| O-131 | Média | Clímax | A decisiva pode acabar sem fusão enorme nem reta final | Partida 71 (fim aos 104 s) e 10 de 60 sem tela | Soltar a fusão guardada também por tempo, por exemplo aos 85 s, se a reta final não veio | **feita** (D-242) |
| O-132 | Baixa | Visual | Nas torres, a cachoeira tomba junto com a rocha, como uma placa de vidro | Partida 69, primeira queda | A água some ou vira respingo quando a rocha dela cai | **feita** (D-238) |

### Para exagerar

**A arena guarda a guerra.** Na decisiva, a última peça a cair é a maior do lugar e cai para o lado do prato: a sombra cobre a arena, o chão pula, as duas beys sobem juntas no ar e voltam se batendo. Uma vez por partida, só no duelo da decisiva.

### O que funcionou

- O duelo cedo na decisiva: ela começa quente.
- "As feras acordaram!" e "Rodada decisiva!" agora dão tempo de ler.
- A frase do motivo: em toda rodada deu para entender por que acabou.

## Rodada de observação 17 (2026-12-27, 11h43 às 12h00)

**Nota de espetáculo: 8,4** (rodada 16: 8,3). O fim ficou mais rápido e o duelo respira; falta encher o meio das rodadas longas e fazer a queda ser vista.

| Partida | Quem | Arena | Visto |
|---|---|---|---|
| 72 | Tyson 0 × 2 Max | lago-baikal | Rodadas de 168 e 158 s, sem duelo; dois furacões gigantes; Max virou a rodada 1 |
| 73 | Robert 2 × 0 Brooklyn | torres-da-china | Rodadas de 222 e 223 s; dois duelos e duas quedas de rocha |

### Visto na tela, natural

- **Rodada decidida (O-128):** só aconteceu na partida 73, rodada 2: decidida aos 207 s, fim aos 223 s. Foram 16 s, contra até 74 s antes.
- **Respiro do duelo (O-130):** funcionou nos dois duelos. Na rodada 1, fim aos 125,3 s e golpe aos 128 s; na 2, fim aos 73,1 s e supremo aos 77 s.
- **Queda do cenário (O-129):** raios e colunas somem e as duas beys ficam no quadro o tempo todo (113 de 113 e 114 de 114 quadros), com até 2,8% de giro perdido. Mas, em seis fotos de cada queda, não se vê com clareza a rocha tombando.
- **Furacão gigante (D-237):** saiu duas vezes na partida 72, rodada 2 (61,9 a 66,9 s e 81,3 a 86,7 s). Enche a tela, com braços de vento e pedras voando: um dos melhores shows da noite.
- **Último suspiro (D-235): não visto.** As duas partidas acabaram em 2 × 0 e ele só existe na decisiva. A fusão guardada da decisiva (O-131) também não pôde ser vista.
- **Cachoeira (O-132):** ficou de pé nas quedas da partida 73.

**Medido sem tela:** nada nesta rodada. **Forçado por mim:** nada.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
|---|---|---|---|---|---|---|
| O-133 | Média | Visual | Mesmo com a tela limpa, a peça que cai se perde: na segunda queda as feras ficaram na frente dela, e na primeira ela se confunde com as rochas vizinhas | Partida 73, fotos de 125,3 a 126,8 s e de 73,1 a 74,5 s | Escolher a peça também por não ter fera nem outra rocha na linha da lente, aproximar a câmera e clarear a peça enquanto cai | Aberta Rodada 18: nos becos e no prato de gelo a queda se vê (caixote e cristais tombados); o problema fica nas torres. |
| O-134 | Média | Reação | Quem perdeu o duelo comemora de braços erguidos na tomada da queda | Partida 73, rodada 2, 74,2 s: Brooklyn perdeu aos 73,1 s e festejou, porque o "esquentou" (74 s) faz os dois vibrarem (`torcer` em `batalha-3d.js`) | Quem acabou de perder o duelo não vibra por uns 3 s; melhor ainda, faz a pose de quem levou o golpe | Aberta Rodada 18: de novo na partida 74 (Ray, 89,7 a 90,4 s), sem "esquentou": ali o aviso era "Em cheio! Ray". A causa é mais larga. |
| O-135 | Média | Ritmo | No meio de uma rodada longa há um buraco sem nada grande | Partida 73, rodada 2: 50 s (102 a 152 s), com as duas ainda na luta. É um caso só | Depois de 30 s sem golpe principal, fusão, duelo ou supremo, a barra da fera enche mais rápido para as duas | **feita** (D-242) |

### Para exagerar

**O furacão gigante leva o cenário.** Enquanto a Dragoon segura, ele arranca uma peça solta do lugar, que gira em volta dele cada vez mais alto; quando acaba, a peça despenca fora do prato e fica ali até o fim da partida.

### O que funcionou

- O furacão gigante, enfim natural.
- A virada do Max: "Última chance" com 3.976 de giro contra 5.751 do Tyson, e vitória com 1.359 de sobra.
- O fim rápido da rodada decidida.

## Rodada de observação 18 (2026-12-27, 12h01 às 12h31)

**Nota de espetáculo: 8,8** (rodada 17: 8,4). A decisiva da partida 76 foi a melhor rodada vista até agora: Max venceu com 218 de giro (1%).

| Partida | Quem | Arena | Visto |
|---|---|---|---|
| 74 | Kai 2 × 0 Ray | becos-hong-kong | 142 e 107 s, as duas por saída da arena; dois duelos e dois caixotes derrubados |
| 75 | Max 0 × 2 Kai | arena-champions | 226 e 201 s; um duelo (essa arena não tem peça solta) |
| 76 | Ray 1 × 2 Max | prato-de-gelo-final | 207, 139 e 201 s; **decisiva natural**; cinco duelos e cinco quedas de cristal |

O par da partida 76 foi escolhido por ter mais decisivas na simulação. A luta em si foi natural.

### A decisiva (partida 76, rodada 3)

| Segundo | O que houve |
|---|---|
| 17 e 28 | As duas feras entram |
| 45 a 49 | Primeiro duelo, Ray vence; supremo aos 52 s |
| 74 a 121 | 47 s sem nada grande |
| 121 | Reta final: as duas feras voltam juntas |
| 126 a 132 | Segundo duelo, Max vence; supremo aos 134 s |
| 158 | A fusão enorme, a única da rodada |
| 159 e 172 | Virada do Ray e virada do Max; as duas com 26% de giro |
| 180 a 183 | Terceiro duelo, Ray vence |
| 201 | Max, com 1% de giro, joga o Ray (17%) para fora |

- **Fusão guardada (D-234):** funcionou. Da reta final em diante a rodada não parou.
- **Último suspiro (D-235): não apareceu**, nem nesse final. Ele pede as duas abaixo de 15%, e o Ray ainda tinha 17% (O-136).

### Também visto na tela, natural

- **Queda fora das torres:** se vê. Nos becos o caixote tomba ao lado da pilha; no prato de gelo os cristais ficam deitados à direita, com a tela limpa.
- **Anel em piso vermelho (D-231):** o anel vermelho do jogador 1 se lê na arena-champions, por causa dos fios brancos. De longe quem aparece é o branco, não o vermelho.
- **Rodada decidida (O-128):** partida 76, rodada 2, decidida aos 124 s e fim aos 139 s: 15 s.
- **Respiro do duelo (O-130):** o supremo veio de 2 a 5 s depois do duelo nas partidas 74 e 76.

### Medido sem tela

168 partidas inteiras (28 pares de 8 beys, 6 de cada), CPU nível 4: 64 chegam à decisiva (38%). Dessas, 22 têm o último suspiro (34%) e 7 não têm a fusão enorme (11%).

**Forçado por mim:** nada.

### Demandas

| Nº | Prioridade | Tipo | O que se vê | Prova | Sugestão | Estado |
|---|---|---|---|---|---|---|
| O-136 | Alta | Clímax | O último suspiro perdeu o final mais apertado de todos | Partida 76, rodada 3: Max com 1% e Ray com 17% nos últimos segundos, sem apagar a luz | Valer também quando uma está abaixo de 6% e a outra abaixo de 25% | **feita** (D-242) |
| O-137 | Média | Fim | A vitória heroica não é contada: a frase fala só de quem saiu | Partida 76: "Ray saiu da arena com 2678 de giro"; Max tinha 218 | Se quem venceu tinha menos de 5% de giro, dizer isso: "Max venceu com só 218 de giro!" | Aberta |
| O-138 | Média | Ritmo | Duas fusões enormes quase seguidas na mesma rodada; a segunda perde o peso | Partida 75, rodada 1: 127 e 143 s. Partida 72, rodada 1: 116 e 130 s | Pelo menos 40 s entre uma e outra | **feita** (D-242) |
| O-139 | Baixa | Equilíbrio | As partidas com a Falborg quase nunca chegam à decisiva | Sem tela: 9 de 42 (21%), contra 55 de 126 (44%) nas outras. São só 6 partidas por par | Medir com mais partidas se ela ganha ou perde fácil demais | Aberta |

### Para exagerar

**O golpe do 1%.** Quando uma bey com menos de 5% de giro joga a outra para fora na decisiva, o tempo para no choque. A tela fica branca e preta, só a bey que venceu guarda a cor, e a fera dela surge atrás do estádio, maior que a arquibancada. A cor volta com o rugido e a torcida de pé.

### O que funcionou

- A reta final da decisiva: feras, duelo, fusão, duas viradas e um final por 1% de giro.
- Os cristais caindo, um a cada duelo: no fim da partida dá para ver a guerra no cenário.
