# Lançamento

Antes da batalha, cada jogador escolhe só o ângulo do lançador: **Reto ou Inclinado**. O 3, 2, 1, Go Shoot corre sozinho e **todas as beys saem no giro máximo** (D-135). Quem decide a rodada é a batalha, não o lançamento. O fluxo completo está em [`BATALHA_3D.md`](BATALHA_3D.md).

## Como funciona

1. O painel mostra as duas opções. **← ou ↑** marca Reto, **→ ou ↓** marca Inclinado, **✕** confirma e **○** desfaz.
2. Quem não confirma em 10 s vai com o que está marcado. Contra a CPU, ela escolhe pelo tipo (`cpuLaunchTilt`).
3. Com os dois prontos, a contagem dura 3 s, sem apertar nada.
4. As beys entram com giro 1 e a mesma força. O sorteio com semente só varia um pouco a direção, para as órbitas não ficarem espelhadas.

## Reto ou inclinado (D-138)

| | Reto: Lançamento Relâmpago | Inclinado: Lançamento Impetuoso |
| --- | --- | --- |
| Como entra | de lado, chapada | de frente para o centro, com a velocidade exata para subir até 86% da arena (D-140) |
| Traçado | círculos que abrem para a borda | pétalas de flor, sempre passando pelo meio |
| Bom para | juntar embalo e mergulhar | atacar cedo quem fica no centro |

**Referência:** Beyblade Burst, primeira temporada, vista no [Pluto TV](https://pluto.tv/br/shows/beyblade-burst-br/season/1/) em 2026-12-26. Os quadros não ficam no repositório.

- **Impetuoso** (Rush Launch), ep. 3, de 11:15 a 12:10: a Valtryek muito deitada, com rastro de luz, corta a arena em arcos longos que passam pelo centro, onde a outra está. A Beyblade Wiki descreve como subir e descer a rampa para bombardear o centro ([Valt Aoi](https://beyblade.fandom.com/wiki/Valt_Aoi)).
- **Relâmpago** (Flash Launch), ep. 7: lançador paralelo ao chão e espiral rápida para fora, tirando o oponente com vários golpes (mesma fonte).

**No limite, sem bater (D-140):** a energia da bey é medida a cada passo (velocidade mais altura na tigela). Abaixo da que leva a 86% do raio, a ponta empurra; acima, a bey se segura. Medido: ataque e equilíbrio chegam a 0,84, defesa a 0,71 e resistência a 0,53. Teste em `tests/embalo.test.js`.

**A física das pétalas:** numa tigela, quem passa pelo centro vai e volta em linha reta, como um pêndulo. Uma força lateral constante, de giroscópio, desvia cada passada um pouco para o mesmo lado, como no pêndulo de Foucault, e a bey volta sempre ao meio. Não há trilho: choque, parede e comando mudam o traçado. Números em `BANK`; o efeito cai pela metade a cada 7 s e a 35% depois de uma pancada. A ponta fina (resistência) faz pétalas curtas.

As pétalas são da ponta larga (plana, semiplana e borracha). Com ponta fina ou bola, o inclinado é o *banking* das aulas: corta o centro em menos de 1 s, vai e volta e fica embaixo (D-145).

A CPU lança reto, menos a de equilíbrio (`cpuLaunchTilt`). No 3D, o blader usa o clipe `lancar` ou `lancar_inclinado`.

## Escolher a ponta (D-254)

Bey que troca de ponta, de polo ou de lado na mão mostra as opções abaixo do ângulo: ↑ ↓ passam por elas, uma por toque, e ← → continuam no ângulo. Nas outras, ↑ e ↓ marcam o ângulo como antes. A escolha fica marcada na rodada seguinte. `launchView` devolve `opcoes` (quantas) e `opcao` (qual). Regras em [`MECANISMOS.md`](MECANISMOS.md).

## Contrato com a simulação

- **Estado:** `state.launch[slot] = { tilt: 0 | 1, pronto }`; `state.countdown` fica nulo durante a escolha e depois conta os ticks.
- **Eventos:** `launchAngle` (`tilt`), `launchReady` (`tilt`), `launchUndo`, e `go` quando as beys são soltas.
- Lógica em `src/sim/launch.js`; testes em `tests/launch.test.js`.

## Histórico

De 2026-10-25 a 2026-12-26 valeu o lançamento no ritmo (D-049): 10 batidas de ✕, janela que estreitava, energia e Lançamento Perfeito, com mira na beira da arena. O usuário preferiu começar a jogar só na batalha. A pesquisa abaixo fica como referência; o código antigo está no git.

## Como é no Beyblade Burst app (pesquisa)

O que as fontes confirmam:

- **Toques no ritmo da contagem.** A partida começa com o jogador alinhando o lançamento e tocando a tela no tempo da contagem regressiva. A cada toque, **a faixa de acerto fica mais estreita** ([Beyblade Wiki: Beyblade Burst App](https://beyblade.fandom.com/wiki/Beyblade_Burst_App)).
- **Medidor de energia e Lançamento Perfeito.** Cada toque certo enche o medidor de energia acima do cronômetro. Acertando **8 dos 10 toques**, o jogador faz um **Perfect Launch**, que dá **stamina além do máximo normal** no início (mesma fonte).
- **Durante a batalha** existem stamina e burst. A habilidade básica de cada tipo tem contra-ataque: ataque = Smash Attack, defesa = toma o centro, resistência = recupera stamina, equilíbrio = aleatória. O **Avatar Attack** é outro evento de tempo ("toque na hora certa"), com 50–100% do dano conforme a precisão (mesma fonte).
- Nas tops com Bluetooth (Hasbro), deslizar para os lados muda o sentido e a velocidade do giro, e carregar energia libera o Avatar Attack ([Hasbro Newsroom](https://newsroom.hasbro.com/node/13216); [App Store](https://apps.apple.com/app/id1143164520)).
- O app perdeu as funções online em 20/08/2024 (versão 11.1.6) e aponta para o app do Beyblade X (App Store). Não achamos fonte confiável de mecânica nova de lançamento nas versões Surge e Rise, nem no app do X, onde só a medição de velocidade por acessório é citada. Páginas que descrevem "medidor de força e ângulo de 45°" no app do X parecem geradas automaticamente e foram descartadas.

No mundo real, a força do lançamento vem de puxar o ripcord **reto, rápido e até o fim**, com o lançador nivelado. Lançar inclinado ou fraco faz a bey cambalear e perder giro logo no começo. Isso fundamenta as regras de precisão abaixo ([World Beyblade Organization: dicas de lançamento](https://worldbeyblade.org/Thread-Tips-for-getting-the-best-launches-and-types-of-shooting-techniques); [Beyblade Art Shop: técnicas de lançamento](https://beybladeartshop.com/blogs/articles/launch-techniques-beyblade-battles)).

O jogo de GBA tem **lançamento antecipado** ("Premature launch"), lançadores e ripcords que influenciam o resultado, e a dica "você tira mais força da bey com um ripcord mais longo" **(ROM)**; ver [GAME_FLOW.md](GAME_FLOW.md#lançador-e-ripcord).

## Fontes

- Beyblade Wiki, *Beyblade Burst App*: https://beyblade.fandom.com/wiki/Beyblade_Burst_App
- App Store, *BEYBLADE BURST app*: https://apps.apple.com/app/id1143164520
- Hasbro Newsroom, lançamento do app: https://newsroom.hasbro.com/node/13216
- World Beyblade Organization, dicas de lançamento: https://worldbeyblade.org/Thread-Tips-for-getting-the-best-launches-and-types-of-shooting-techniques
- Beyblade Art Shop, técnicas de lançamento: https://beybladeartshop.com/blogs/articles/launch-techniques-beyblade-battles
- ROM do GBA (lançamento antecipado, lançadores, ripcords): [REVERSE_ENGINEERING.md](../referencias/REVERSE_ENGINEERING.md)
