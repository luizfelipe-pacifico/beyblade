# Fluxo da partida

Como uma partida começa e acontece, do menu à batalha ([D-023](../projeto/DECISIONS.md#d-023-fluxo-de-partida-estilo-street-fighter-entrada-do-2º-jogador-e-entrada-na-arena), que detalha a [D-005](../projeto/DECISIONS.md#d-005-formato-de-luta-estilo-street-fighter-e-modos-de-jogo)). A jogabilidade segue o *Beyblade G-Revolution* de GBA; o que foi confirmado na ROM está marcado como **(ROM)**, com o endereço em [`REVERSE_ENGINEERING.md`](../referencias/REVERSE_ENGINEERING.md).

## Telas, em ordem

```
modo → personagem (P1, e P2 se entrar) → beyblade → [CPU: personagem → beyblade] → arena → entrada → lançamento → batalha → resultado
```

| Estado | O que acontece |
| --- | --- |
| `characterSelect` | Grade com **todos os personagens** e a opção **Aleatório**. O P1 escolhe. Se alguém apertar **Options** num 2º controle (ou o Start do P2 no teclado, D-015), abre o cursor do **P2**, que escolhe em paralelo. |
| `beySelect` | Cada jogador escolhe uma das beys **do personagem que escolheu** (no jogo de GBA cada blader tem a sua, ver tabela de bladers na ROM). |
| CPU | Se o P2 não entrou, o **P1 escolhe o personagem e a bey da CPU** logo depois dos seus. |
| `stageSelect` | Escolha do estádio. A ROM tem **6 estádios** (chão + sombreado da tigela) **(ROM)**. |
| `walkIn` | Os dois personagens **andam até a arena** usando os quadros de caminhada do jogo (29 quadros por personagem principal, com caminhada de lado, de frente e de costas e as poses de lançamento) **(ROM)**: entram de lado pelas laterais, freiam e param ao lado do prato, e os retratos cruzam a tela com o VS (D-052). |
| `launch` | Cada jogador escolhe **Reto ou Inclinado** e confirma; o 3, 2, 1, Go Shoot corre sozinho e todas as beys saem no giro máximo (D-135, [`LAUNCH.md`](LAUNCH.md)). |
| `battle` | Batalha em 3D, com o jogador no controle da bey, até um dos finais abaixo ([`BATALHA_3D.md`](BATALHA_3D.md)). O comentarista escreve uma linha acima dos comandos, no máximo uma a cada 6 s (D-248), e o telão mostra os dois bladers ao vivo (D-251). |
| `results` | Placar, revanche, voltar à seleção. |

## Implementação da seleção (2026-10-25)

- Lógica pura em `src/game/select-state.js` (máquina de estados com testes) e `src/game/select-feedback.js` (qual som/animação tocar em cada mudança).
- Tela em `src/components/game/character-select.jsx`: cards 3:4 do elenco no centro (linhas de 3, 4 e 4, Aleatório no fim; subir e descer vai para o card mais perto), placa com bey, tipo e atributos (`ficha-blader.jsx`), personagem de cada lado com luz de recorte na cor do jogador, carrossel das beys **em cima do personagem** (`bey-carousel.jsx`, foto 1:1 do modelo 3D; sem ela, a vista de topo da ROM girando; nome embaixo, "n de N · tipo"), escolha de arena (`stage-select.jsx`, paisagem 4:3 em destaque e miniaturas em linhas de 6 (D-133), cenários do anime e 6 estádios da ROM com a "foto do lugar" desenhada pelo render da batalha, + Aleatória, sorteada já na seleção) e entrada (`walk-in.jsx`, sprites de caminhada do GBA entrando de lado até a beira do estádio de verdade, com os retratos e o VS; D-052). O carrossel termina na bey Aleatória quando o personagem tem mais de uma.
- Input em `src/hooks/use-select-input.js`: teclado por evento (um toque rápido nunca se perde entre dois quadros) e controle por polling; segurar a direção repete o passo.
- Link da batalha: `/batalha?p1&p2&b1&b2&arena[&cpu=2]` (`battleQuery`), com os ids de `beys.generated.json`. `arena` = slug de um dos 10 cenários do anime (`src/content/cenarios.js`, D-039), `rom-0`…`rom-5` (estádios do GBA) ou `aleatoria`, que a batalha sorteia entre os cenários. A grade de arena mostra cenários, estádios e Aleatória, com nome, episódio de origem e a regra do cenário.
- **Entrada em 3D (D-134):** com cenário 3D e modelo dos dois, `walk-in-3d.jsx` mostra os bladers andando pelo lugar até o prato, com o placar. ✕, ○, OPTIONS ou qualquer tecla pula. Sem isso, vale a entrada 2D (`walk-in.jsx`). No Arcade, a última luta é na Arena Champions.
- **Personagens 3D (D-059):** quem tem modelo em `public/3d/personagens/` aparece em 3D de corpo inteiro na seleção (parado; pose de lançamento do anime ao travar; encolhe para baixo do carrossel) e anda em 3D na entrada, parando na pose de lançamento; os outros seguem com a arte abaixo. Hoje: Tyson.
- **Pendente de arte:** não existe imagem de corpo inteiro dos personagens (o GBA só tem bonecos de 16×32 e a pesquisa tem retratos de busto, 512×640). A seleção usa o retrato até a arte de corpo inteiro existir (D-008).

### Modos de jogo (D-005)

Com o que cada um joga (automático, teclado ou DualShock 4, D-135) fica em Configurações, no menu principal e na pausa.

Título → **menu principal** (`start-screen.jsx`, D-144) → `/personagens?modo=versus|cpu|arcade|treino`:

| Modo | Seleção | Batalha |
| --- | --- | --- |
| **1 vs 1** (`versus`) | P2 entra com Options; sem ele, o P1 escolhe a CPU | `/batalha?p1&p2&b1&b2&arena[&cpu=2]` |
| **1 vs CPU** (`cpu`) | P2 não entra; o P1 escolhe personagem e bey da CPU | `…&cpu=2` |
| **Treino** (`treino`) | Igual ao 1 vs CPU | `…&cpu=2&modo=treino`: sem relógio; o boneco faz o que se escolhe na pausa, em Treino (D-164) |
| **Arcade** (`arcade`) | O P1 escolhe só o próprio personagem e bey | Escada em `/arcade` (`arcade-screen.jsx`) |

**Arcade** (`src/game/arcade.js`, com testes): 7 lutas contra a CPU com oponentes sorteados e o **Brooklyn (Zeus) como chefe final**; nível da CPU de 1 a 5 subindo com a etapa; 3 continues que repetem a luta perdida; fim de jogo e "Campeão!". A escada mostra o card 3:4 do jogador e o rosto dos desafiantes recortado do card (D-133; sem os cards, os retratos) e fica na `sessionStorage` (`arcade-storage.js`). Cada luta vai para `/batalha?…&cpu=2&modo=arcade&etapa=<n>&cpuNivel=<1..5>&arena=aleatoria`, e a batalha devolve `/arcade?etapa=<n>&resultado=vitoria|derrota` (o resultado é aplicado uma vez só, mesmo recarregando).

### Menus (D-144)

Todas as listas são o mesmo componente, `menu-lista.jsx`: ↑ ↓ andam e dão a volta, ✕ escolhe, ○ volta um nível, ← → mudam o valor. O item em foco fica em amarelo cheio e a linha de baixo explica o que ele faz.

| Tela | Itens, na ordem |
| --- | --- |
| Título | "Aperte qualquer botão" (tecla, clique ou controle); aparece uma vez por sessão. Toca só o instrumental próprio; com um minuto sem ninguém mexer, passa o vídeo da abertura, e qualquer botão volta para o título sem escolher nada (D-247) |
| Menu principal | 1 vs 1, 1 vs CPU, Arcade, Aprender a jogar (`/batalha?modo=treino&aula=1`, D-267), Treino, Biblioteca (D-249, só com as músicas instaladas), Configurações e, no `.exe`, Sair do jogo |
| Biblioteca (`/biblioteca`, D-249) | as músicas do anime em vídeo, com a história de cada uma; o que não tem fonte é dito na tela |
| Pausa (`pausa.jsx`) | Continuar, Lista de golpes, Configurações, Reiniciar a partida (não no Arcade), Trocar personagens (com confirmação) |
| Lista de golpes (`lista-golpes.jsx`) | uma aba por bey (← →): golpes especiais, combos e comandos básicos; ✕ fixa o comando na luta |
| Resultado (`resultado.jsx`, D-165) | Revanche e Trocar personagens; no Arcade, Continuar. Abre depois da cena do fim: 2,1 s em quem perdeu e 2,5 s em quem venceu; ✕ ou OPTIONS pula |
| Configurações (`configuracoes.jsx`) | Áudio: música, efeitos e vozes. Vídeo: câmera de cinema, tremor. Jogo: ritmo da luta e ajuda no controle (D-265). Controles: aparelho de cada um, vibração. Jogo: comandos na tela, restaurar o padrão |

O que a pesquisa mostrou e foi adotado: retomar é o primeiro item e já vem em foco; sair é o último e pede confirmação; o jogo continua à vista atrás do painel; poucos níveis; a mesma ordem em toda parte; ajuste vale sem reiniciar. Botão que já vinha apertado da tela anterior não vale na nova (`use-select-input.js`). Fontes: [Bugnet, menu de pausa](https://bugnet.io/blog/how-to-design-a-pause-menu-that-players-appreciate) e [Indie Klem, menus intuitivos](https://indieklem.substack.com/p/9-creating-an-intuitive-in-game-menu).

### Retorno de interface (game feel)

Padrão dos menus de jogo de luta, aplicado na seleção. Sons sintetizados na hora (`src/audio/ui-sounds.js`, Web Audio, D-008) e animações em `select.css`, todas desligadas com `prefers-reduced-motion`:

| Momento | Som | Animação |
| --- | --- | --- |
| Mover o cursor | tique curto e agudo | cursor pulsando com brilho na cor do jogador |
| Travar o personagem | impacto grave + fala do personagem (`/audio/tts/<slug>/selecao.wav`) | flash na cor do jogador e tranco na figura |
| Girar o carrossel | catraca (três estalos, como o ripcord) | bey e nome entram com "pop" |
| Travar a bey | acorde subindo + rugido da fera (`/audio/feras/<fera>/rugido.wav`) | flash; a bey para de girar |
| Entrar o P2 (Options) | fanfarra subindo | faixa "Novo desafiante!" atravessando a tela |
| Voltar | acorde descendo | — |
| Ir para a arena | "whoosh" | — |
| Confirmar a arena | golpe grave | "VS" entrando com escala e personagens andando até o estádio |

## Controles da batalha (ROM) e proposta para o DualShock 4

Os textos de dica do próprio jogo (`TIP: ...`, ROM `0x08382924`–`0x08383676`) definem os comandos. A coluna DualShock 4 é o padrão ([D-024](../projeto/DECISIONS.md#d-024-controles-da-batalha-iguais-aos-do-jogo-de-gba), [`CONTROLLERS.md`](../tecnico/CONTROLLERS.md)):

| Ação | GBA (ROM) | DualShock 4 |
| --- | --- | --- |
| Mover a bey | Direcional | Analógico esquerdo / direcional |
| Atacar (toque: rápida; segurar: persegue e investe, D-265) | A | ✕ |
| Defender (segurar carrega) | B | ○ |
| Pular | L (toque) | L1 |
| Esquivar | R (toque) | R1 |
| Fera bit, em espírito (D-136) | L + R segurados | L1 + R1 com a barra cheia |
| Ataque especial, com o vídeo da fera | — | L1 + R1 de novo, com a fera em campo |
| Modo supremo (D-205) | — | L1 + R1 com o laço completo |
| Engine Gear | A + B segurados | ✕ + ○ segurados |
| Combo forte, depois de um "HIT!" | ↑, ↓, A | ↑, ↓, ✕ |
| Combo médio | ←, →, A | ←, →, ✕ |
| Combo fraco | →, ←, A | →, ←, ✕ |
| Lançar | A (com timing) | ← → escolhe Reto ou Inclinado, ✕ confirma, ○ desfaz (D-135) |

Efeitos sonoros do jogo batem com essas ações: `impact1`–`3`, `jump`, `land`, `evade`, `defend`, `eg_active`, `beast1`–`2`, `ripper`, `ripperboost`, `ripperpulled` **(ROM)**.

## Finais e regras

- **No jogo de GBA (ROM):** "Ring out" (bey expulsa do estádio) e "Spin down" (parou de girar); resenhas citam também a bey quebrada.
- **Pontuação do brinquedo:** nas regras atuais, ring out vale 2 pontos e o spin finish (o adversário parou de girar primeiro) vale 1; vence quem chegar a 3. Essas regras são da era Burst em diante; não há regra oficial publicada da era Bakuten Shoot, então o placar do nosso jogo é decisão de design (ver `validate.js`: `spin`, `ringout` etc.). Na era Bakuten Shoot não existe burst: só parada e ring out (D-045).

## Regras da partida e três beys (D-162, D-163)

No 1 vs 1 e no 1 vs CPU, a tela de regras vem antes da grade (`regras-partida.jsx`, lógica em `src/game/regras.js`). Na URL da batalha vai só o que foge do padrão:

| Regra | Parâmetro | Valores (padrão em negrito) |
| --- | --- | --- |
| Vence com | `vence` | `m1`, **`m3`**, `m5`, `p4` (Fora 2, Parada e Decisão 1) |
| Beys por jogador | `beys` | **`1`**, `3` (`b1` e `b2` com três ids separados por vírgula) |
| Tempo da rodada | `tempo` | `60`, `120`, `180`, **`300`** |
| Feras bit | `feras` | **`sim`**, `nao` |
| Vantagem | `ajuda` | **`nenhuma`**, `p1-leve`, `p1-grande`, `p2-leve`, `p2-grande` |
| Nível da CPU | `cpuNivel` | `1` a `5`, **`3`** |

A simulação recebe isso em `createMatch({ partida })`. Com três beys, a rodada acaba na fase `troca` e espera `proximaRodada(state, beys)`; a escolha é de `escolha-trio.jsx` (lógica em `src/game/trio.js`) e o render troca só os modelos (`Batalha3D.trocarBeys`).

## Proporção entre arena e bey

O usuário achou a arena pequena. Comparação (pesquisa de 2026-10-25):

| Referência | Bey | Arena | Proporção (diâmetro) |
| --- | --- | --- | --- |
| Brinquedo, era Bakuten | 43–48 mm (`diametro_mm` das beys em `pesquisa-bakuten/`) | ~34–48 cm: Beystadium Attack Type 34 cm, Balance Type 48,3 cm, padrão ~40–44 cm ([Attack Type](https://mfbeyblade.fandom.com/wiki/Beystadium_Attack_Type), [Balance Type](https://beyblade.fandom.com/wiki/Beystadium_Balance_Type), [HLJ](https://www.hlj.co.jp/product/TKT17376)) | ~8:1 a 10:1 |
| Jogo de GBA **(ROM)** | sprite de 32 px | chão do estádio de 512 px | ~16:1 |
| Anime | — | sem medida publicada; os estádios são mostrados bem maiores que o brinquedo | maior que o brinquedo |
| Nosso protótipo (`ARENA_RADIUS = 200`) | ~44 mm | 400 mm | ~9:1 |

O protótipo está fiel ao brinquedo, e por isso parece apertado. **Proposta:** usar a proporção do GBA, ~16:1 (raio da arena ≈ 360 mm, mantendo o raio das beys), escalando junto as velocidades e distâncias da física. Os sites japoneses e a wiki não trazem a medida da arena do anime; o número do anime é só visual.

## Lançador e ripcord

- O jogo de GBA tem **4 lançadores** (Plastic, Metal, Professional, Competition) e **4 ripcords** (Plastic, Extended, Super long, Competition) **(ROM)**, e os dois **quebram** com o uso ("Your launcher has broken!", "Your ripcord has broken!").
- Dica do jogo: "you can get extra power from your blade by using a longer ripcord" **(ROM)**.
- No nosso jogo de luta não há loja nem desgaste por enquanto: cada personagem entra com o lançador e o ripcord que usa (D-010, D-021). Desgaste fica como ideia para um modo futuro.

## O que a pesquisa na web acrescentou

- Resenhas da época dizem que quase toda luta era decidida pelo **RPM inicial** e pelos combos de fera bit, e que **ring out era raro**. É um alerta de balanceamento: no nosso jogo o lançamento não pode decidir sozinho a partida, e o ring out precisa acontecer de verdade ([Worthplaying](https://worthplaying.com/article/2004/12/25/reviews/21426-gba-review-beyblade-g-revolution/)).
- Também criticam que **todas as lutas eram na mesma arena**. Os 6 estádios da ROM (e a tela de escolha) resolvem isso.
- As FAQs na web se contradizem sobre os botões L/R ([almarsguides](https://almarsguides.com/retro/walkthroughs/gba/games/beybladeg-revolution/misc/controls/), [Cyberly](https://www.cyberly.org/game-cheats/game-boy-advance-gba/beyblade-g-revolution.html)); a tabela acima segue os textos da própria ROM.
- Pontuação das regras atuais: [Mall of Toys](https://malloftoys.com/en-gb/blogs/news/how-beyblade-scoring-works).

## Respostas do usuário (2026-10-25)

- **Aleatório** sorteia só o personagem; a escolha da bey continua.
- Sem o P2, o **P1 escolhe o personagem e a bey da CPU**, nas mesmas telas.
- Elenco: os **10 personagens** de `src/content/roster.js`, cada um com as suas beys. Os outros bladers da ROM ficam de fora.
- Controles da batalha **iguais aos do GBA**, adaptados ao DualShock 4 como na tabela acima ([D-024](../projeto/DECISIONS.md#d-024-controles-da-batalha-iguais-aos-do-jogo-de-gba)).
- Padrão adotado sem pergunta: o P2 pode entrar **a qualquer momento da seleção de personagem**, como no Street Fighter.

## Preparo do lançamento nos personagens 3D (D-065, D-068)

Ao travar a escolha e ao parar na beira do prato, o personagem 3D põe o joelho no chão (D-082), estende o lançador, tira a bey do estojo preso nesse braço com a outra mão, encaixa por baixo e segura a alça do ripcord. O gesto dura 2,3 s e termina antes de a batalha abrir, então a contagem começa com a mão no ripcord. Com movimento reduzido, a pose final aparece direto.

A puxada do ripcord (`lancar`, 1,9 s, reto ou inclinado: D-080) toca na batalha durante a contagem (D-135).
