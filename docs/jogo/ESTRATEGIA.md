# Estratégia: vencer lendo o outro (D-142)

A luta dura cerca de três vezes o que durava e não se vence só atacando, só defendendo, só girando ou com a bey mais forte. Vence quem **percebe o que o outro faz e muda de jogada**. O código está em `src/sim/estrategia.js`; os números, em `ESTRATEGIA` (`src/sim/constants.js`).

## O que cada jogada vence

| Você faz | Vence | Perde para |
| --- | --- | --- |
| **Investida rápida** (toque em ataque) | quem está carregando (interrompe) e quem esquiva | aparo |
| **Investida carregada** (segurar) | quem não responde; tira mais giro | aparo, esquiva e interrupção |
| **Aparo** (levantar a guarda na hora do choque) | as duas investidas | pisão |
| **Esquiva** (no momento em que passa) | a carregada e o pisão | a rápida, que não abre a guarda se errar |
| **Pisão** (pular em cima) | a guarda | esquiva; errar abre a sua guarda |

Quem perde a leitura fica **com a guarda aberta** (anéis amarelos, a bey cambaleia) por 0,8 a 1,7 s. Acertar uma investida nela é a **punição**: tira 4,8% do giro, quase seis vezes o que tira um acerto comum. É ela que decide a rodada.

## O que obriga a mudar no meio da luta

- **Fôlego** (barra creme): cada ação gasta de 16% a 30% e ele volta aos poucos, mais depressa devagar no centro; a de ataque também respira correndo em volta. Sem fôlego, o golpe sai com 55% da força e a guarda não apara.
- **Golpe manjado:** o jogo guarda as 5 últimas ações por 14 s. Cada repetição tira 16% da força (11% na de equilíbrio), até o mínimo de 40%. Só vale contra quem joga: bey sem comando há 4 s não lê nada e sente 2,5 vezes a pancada (D-208).
- **Padrão (D-260):** três das quatro últimas jogadas iguais na mesma situação (depois de apanhar, depois de acertar, sem fôlego, na borda) aparecem na tela para os dois, e valem a partida toda. Vencer a jogada esperada deixa a outra aberta 25% mais; quem foi lido e muda de jogada ganha o mesmo com o blefe. Em 24 rodadas de CPU nível 4: 139 padrões, 12 leituras e 28 blefes. Entre CPUs não muda quem vence: com a mesma bey, quem lê ganhou 107 de 160 partidas com o padrão e 112 de 160 sem ele (margem de 12).
- **Garra:** quem está bem atrás no giro respira 25% mais.
- **Firmeza no prato:** com o giro acima de 85%, sair da arena pede 40% mais velocidade; abaixo de 50%, cada vez menos. Primeiro se cansa a bey, depois se joga para fora.
- **Zona de choque (D-209):** antes das feras, um círculo acende no piso por 9 s. A primeira pancada, crítico ou leitura ali dentro dá fôlego e 12% da barra da fera (a leitura, 40% disso) e joga a outra longe. Com as duas dentro fecha o **ringue**: 3 s presas por um muro de luz, e a jogada ali vale 1,6 vez. Zona que ninguém toma volta maior, e golpe manjado não a toma. A pancada é de quem chegou mais rápido: pelo empurrão, a pesada ganhava sempre e o Zeus ia a 76% de vitórias. Quem fica parado no círculo é alvo.
- **O muro encolhe (D-211):** 0,5 s para se armar, até 1,8 s de briga valendo o dobro, e então o muro aperta e força a pancada, que vale 35%. Jogar cedo no ringue compensa; esperar o muro favorece a mais pesada. A CPU carrega enquanto a pancada não vale e ataca quando ele arma.
- **Fases da luta (D-206):** quando a mais cansada passa de 66% e de 36% de giro, o fôlego volta mais rápido e as pancadas pesam mais (até 25%). A mudança espera a tela limpa e segura o golpe principal por 1,7 s (D-209).
- **Última chance (D-206):** abaixo de 28% de giro e dez pontos atrás, 8 s para acertar uma leitura, punição ou crítico e recuperar 10% de giro. Entre CPUs de nível 4, dá certo em 11 de 31 vezes. Espera a tela limpa, e o relógio para durante um golpe principal (O-101); abaixo de 12% de giro abre de qualquer jeito.
- **Último minuto:** pancadas 1,5 vez mais fortes e fôlego mais rápido.
- **Tipos:** a de defesa apara com mais folga, se recompõe antes e bate mais forte no contragolpe; a de ataque pune um pouco mais. Os atributos pesam menos do que antes, para a bey fraca bem jogada vencer.

## Duelo das feras e modo supremo (D-204, D-205)

Com as duas feras em campo há mais de 5 s, um choque forte pode prendê-las num duelo, melhor de três. Cada escolha tem até 3,5 s (6 s na primeira da partida, 4 s na que decide) e acaba antes se os dois já escolheram (D-265). Quem não escolhe joga com o jeito do tipo e perde quase todo empate.

| Escolha | Botão | Vence | Jeito de |
| --- | --- | --- | --- |
| Ataque | ✕ | esquiva | ataque |
| Defesa | ○ | ataque | defesa |
| Esquiva | R1 ou L1 | defesa | resistência |

A de equilíbrio leva meia vantagem em qualquer empate. O duelo não começa durante uma fusão enorme, um golpe ou uma disputa de força. A arena de um golpe principal não o impede mais: ela congela até o fim da cena (D-217). Duas defesas ou duas esquivas iguais custam 1,25% de giro às duas (`medo`), e depois do duelo há 3 s sem fusão enorme (D-222). Em 1 a 1, a troca final é o **Tudo ou nada** (D-223): 1,4 s para escolher e sem empate por pouco. Das trocas, 61% têm ataque (eram 38%).

**O fim do duelo é no céu (D-255).** A vencedora leva a outra para cima das nuvens e cai com ela. Quem perdeu aperta **defesa** no mergulho (de 4,45 a 4,95 s da cena, com o tempo mais lento): acertou, perde metade; cedo demais, perde a chance. A CPU acerta de 25% (nível 1) a 77% (nível 5) das vezes. Com 2 a 0 e bem mais força (0,12 em 0,7 × giro + 0,3 × fôlego), a fera vencida volta para o bit, a não ser que defenda. A cena não gasta o tempo de fera de ninguém.

O laço (vencer o duelo, ou sete jogadas boas com a fera em campo) abre o **modo supremo**:

| Tipo | Dura | A versão dele |
| --- | --- | --- |
| Ataque | 10 s | bate 30% mais forte e quase atravessa a guarda |
| Defesa | 13 s | a dona sente cerca de metade dos choques |
| Resistência | 13 s | devolve giro à dona |
| Equilíbrio | 11,5 s | anda e se refaz mais depressa |

A mira segue a curva da bey e se prende 0,24 s depois de a marca aparecer: quem continua no mesmo círculo apanha, quem muda de rumo escapa.

**Medição (12 partidas de CPU nível 4, 33 rodadas):** 22 duelos, 25 supremos, 37% dos golpes acertam e a dona venceu 13 das 21 rodadas em que usou. Equilíbrio entre as 11 beys (CPU nível 4 contra todas, 140 partidas de cada): Dranzer 59%, Wolborg 58%, Zeus 53%, Gaia Dragoon 52%, Galeon 51%, Griffolyon 50%, Draciel 49%, Black Dranzer 47%, Dragoon e Driger 44%, Falborg 42%. Alguns pares são desiguais: a Black Dranzer vence as pesadas, porque gira por mais tempo, e perde das rápidas, que a jogam para fora.

### Quem é difícil para quem (D-224, CPU nível 4, 30 partidas por par)

Chance de a bey da linha vencer a da coluna, em %. Com 30 partidas, cada casa pode errar uns 9 pontos.

| | zeus | drag | dranz | drig | drac | wolb | gaia | gale | grif | falb | b-dr | média |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| zeus | - | 73 | 30 | 30 | 57 | 30 | 20 | 47 | 37 | 43 | 27 | 39 |
| dragoon-g | 27 | - | 43 | 50 | 30 | 23 | 63 | 33 | 63 | 53 | 43 | 43 |
| dranzer-g | 70 | 57 | - | 60 | 53 | 60 | 37 | 73 | 27 | 77 | 57 | 57 |
| driger-g | 70 | 50 | 40 | - | 30 | 33 | 33 | 37 | 43 | 50 | 80 | 47 |
| draciel-g | 43 | 70 | 47 | 70 | - | 27 | 70 | 43 | 13 | 60 | 20 | 46 |
| wolborg-4 | 70 | 77 | 40 | 67 | 73 | - | 70 | 50 | 70 | 73 | 40 | 63 |
| gaia-dragoon-g | 80 | 37 | 63 | 67 | 30 | 30 | - | 60 | 50 | 73 | 83 | 57 |
| galeon-2 | 53 | 67 | 27 | 63 | 57 | 50 | 40 | - | 60 | 57 | 67 | 54 |
| griffolyon | 63 | 37 | 73 | 57 | 87 | 30 | 50 | 40 | - | 47 | 73 | 56 |
| falborg-2 | 57 | 47 | 23 | 50 | 40 | 27 | 27 | 43 | 53 | - | 77 | 44 |
| black-dranzer | 73 | 57 | 43 | 20 | 80 | 60 | 17 | 33 | 27 | 23 | - | 43 |

A média de cada uma fica entre 39% e 63%, mas há pares muito desiguais (Griffolyon × Draciel, Gaia × Black Dranzer). Nenhum golpe sozinho explica: são muitas causas pequenas. Ficou assim de propósito: toda bey tem quem a incomode, e quem lê o outro ainda vence 78% com a mesma bey. Conferir se mudar algum número de combate.

## O que o golpe principal muda na arena (D-198)

Com a fera em campo, o golpe principal abre um ambiente por 9 s (`src/sim/ambiente.js`). A borda da arena acende na cor do dono e apaga como relógio.

- O dono ganha com ele: a Draciel fica mais firme no centro e devolve longe quem bate nela.
- O outro perde: fica lento, é puxado, derrapa ou é perseguido por pulsos, conforme a fera.
- **Sempre há resposta**, e o aviso na tela diz qual: correr em círculo pela borda, pular o pulso, não parar.
- Com as duas feras em campo, o ambiente vira uma fusão enorme, que atinge também quem a fez. A primeira da rodada nasce sozinha; cabe outra na reta final, só se as beys se baterem com o ambiente aberto (D-216, D-234). Na rodada decisiva, a única é a da reta final. Depois dela, os dois ficam 9 s sem golpe principal (O-56).

A firmeza (`src/sim/firmeza.js`) decide quanto cada bey aguenta: peso, giro, estar no centro e guarda. Cada pancada também mistura os elementos das duas (`REACOES.md`).

## Medições: `npm run estrategia` (2026-12-26, 20 partidas por confronto)

| Pergunta | Resultado |
| --- | --- |
| Quem se adapta (Dranzer F), contra quem só gira, só ataca, só carrega ou só defende, com três beys | 240 vitórias em 240 |
| Bey fraca bem jogada (5) × forte mal jogada (1) | em 40 partidas: Driger MS × Draciel G 38 × 2, Galeon × Zeus 36 × 4, Draciel S × Dragoon GT 39 × 1. Falta a Dragoon V × Draciel G: 23 × 17 |
| Mesma bey, só um lê o outro | 18 × 2, 20 × 0, 18 × 2, 20 × 0. Em 2026-12-27, com tudo o que entrou depois: 340 × 140 em 480 (71%; amostras de 160 variam de 64% a 75%). Punição de 0,032, acerto limpo de 0,004 ou golpe manjado mais forte não mudaram isso |
| Tipos diferentes, jogadores iguais | de 10 × 10 a 5 × 15. O pior caso é o da Dragoon G, 5 × 15 contra Draciel G e Zeus: a de ataque ainda sofre |
| Duração entre jogadores iguais | 176 a 209 s por rodada (antes, 62 a 78 s) |

São CPUs jogando: falta a prova com duas pessoas.

## Cada rodada começa de um ponto diferente (D-227)

A barra da fera começa vazia na 1ª rodada, em 40% nas seguintes e em 75% na que decide para os dois. Medido com seis beys, CPU de nível 4, 240 rodadas por linha (80 por bey, margem de 11 pontos para mais ou para menos):

| Rodada | Primeira fera | Duração | Da bey que menos vence à que mais vence |
| --- | --- | --- | --- |
| 1ª | 68 s | 193 s | 31% a 60% |
| 2ª | 38 s | 183 s | 39% a 63% |
| Decisiva | 17 s | 179 s | 44% a 55% |

**A decisiva guarda o clímax para o fim (D-234).** A fusão enorme só sai na reta final, e a reta final devolve a barra da fera e o golpe principal às duas beys. Medianas de 60 rodadas decisivas, com a barra e o placar postos no começo:

| | Antes | Depois |
| --- | --- | --- |
| Maior tempo sem cena grande | 59 s | 39 s |
| Primeiro duelo | 44 s | 35 s |
| Duelos por rodada (média) | 1,4 | 1,9 |
| Fusões enormes por rodada (média) | 2,3 | 0,8 |

## Física de beyblade: o que a pesquisa diz e o que virou jogo

- **Precessão:** a velocidade do balanço é ω_p = mgr/(Iω): com menos giro, a bey balança mais depressa ([Precession](https://en.wikipedia.org/wiki/Precession)). O pião passa por três fases: se firma, "dorme" e desaba com o balanço crescendo ([Spinning top](https://en.wikipedia.org/wiki/Spinning_top)). No jogo: a bey firme quase não perde giro sozinha (0,09% por segundo) e, abaixo de 12%, a câmera vai até ela.
- **Perda de energia:** num disco rolando, a potência perdida cresce com o quadrado da velocidade ([McDonald e McDonald](https://arxiv.org/pdf/physics/0008227)). Por isso pancada, e não tempo parado, é o que derruba o giro.
- **Giro oposto:** o contato tende a igualar as velocidades; quem tem menos rouba giro. A fonte ([DataBeys](https://sites.google.com/view/databeys/spin-steal-meta-and-how-to-compete-in-it)) foi vista só em trecho de busca.

## Imersão: o que a pesquisa diz e o que virou jogo

- **O que mais pesa no impacto é a pausa no choque, o som coerente e o controle de câmera**; faltar um estraga a sensação. Tremor com direção vale mais que o aleatório, golpe leve e pesado precisam de respostas distintas e excesso piora ([Lin et al., 2022](https://arxiv.org/pdf/2208.06155)). Daí um plano, uma pausa e uma vibração por jogada, e uma folga entre planos.
- **Yomi:** pedra, papel e tesoura só fica interessante com ganhos desiguais, que dão motivo para adivinhar ([Sirlin](https://www.sirlin.net/articles/designing-yomi)). Daí a tabela acima.
- **Repetir enfraquece:** a fila dos últimos golpes do Smash ([Stale moves](https://www.ssbwiki.com/Stale_Moves)). Daí o golpe manjado.
- **Zoom e câmera lenta só em golpes escolhidos** ([Special Zoom](https://www.ssbwiki.com/Special_Zoom), [Finish Zoom](https://www.ssbwiki.com/Finish_Zoom), [Hitlag](https://www.ssbwiki.com/Hitlag)).
- **Imersão sensorial, de desafio e imaginativa** ([Ermi e Mäyrä](https://dl.digra.org/index.php/dl/article/view/119), lido só o resumo) e "juice" que dá corpo, amplia ou apoia ([Pichlmair e Johansen](https://arxiv.org/abs/2011.09201), lido só o resumo).

## Armadilhas da calibração

- **Um recurso que custa mais do que rende premia quem não o usa.** Com a fera de 90 s, cada poder gastava 4 s dela. Quem usava os poderes ficava com metade do tempo de fera e soltava menos golpes principais do que quem jogava mal. A 1,5 s, a Galeon bem jogada contra a Zeus mal jogada foi de 49 × 31 para 62 × 18. Com jogadores iguais, a mesma Galeon vence 14%.

- Com a fera por 90 s, a barra enchia de novo antes de ela sair, e uma fera emendava na outra. Quem gastava a barra em golpes perdia sempre. Com a própria fera fora, a barra só vai até a metade.
- A bey de ataque perdia só por correr: o gasto de correr agora depende do tipo.
- A Dragoon gastava o furacão contra a Draciel, que não sai do chão. A CPU agora guarda o golpe para quem ele levanta.

- Quem atacava se machucava tanto quanto o alvo: ficar parado vencia. O acerto limpo devolve só 35%.
- O giro passivo decidia a rodada; hoje rodar à toa quase não gasta.
- Com jogadores iguais, a Draciel G perdia de 24 × 0 para a Dranzer G: a lenta erra mais e ficava aberta o dobro. `firmeza` e `contragolpe` corrigem, com teste.
- Uma bey de giro cheio saía pelo bolso com um empurrão e a rodada acabava em 3 s. A firmeza no prato corrige, com teste.
- O Engine Gear devolvia 25% do giro, duas vezes por rodada: valia umas oito punições, e a Zeus mal jogada empatava com a Galeon bem jogada. Agora devolve 13% (20% na de ataque), com teste.
- Meça com 40 partidas: com 6 ou 16, a sorte escondia o empate da Galeon.
- A CPU sorteava a espera do estalo a cada olhada, então a mais rápida desistia mais dele. Sorteia uma vez por carga.
- Mudou `ESTRATEGIA`, `PHYSICS` ou `GOLPES`? Rode `npm run estrategia` e `npm run playtest`.
