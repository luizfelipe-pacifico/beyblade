# Golpes especiais por comando (D-143)

Cada bey do catálogo tem os golpes que faz no anime, feitos por sequência de direções, como nos jogos de luta. A fonte é `src/content/golpes.js`; os nomes e o que cada um faz vêm das fichas de `pesquisa-bakuten/`. Para jogar, a lista está na **pausa → Lista de golpes**.

## Como se faz

1. **Segure L2** (teclado: Espaço no P1, J no P2). Abre o modo técnica: os golpes da bey aparecem na tela e a sequência acende conforme é feita.
2. Faça a sequência no **analógico direito** (ou no D-pad). O esquerdo continua andando. No teclado, as próprias teclas de direção viram a sequência enquanto a tecla estiver segurada.
3. Encerre com o botão: **R2 ou ✕** ataca, **L1** pula, **R1 ou ○** defende. No teclado, os mesmos botões da luta.

As direções são as da tela. Entre um passo e outro há 0,43 s; a diagonal não atrapalha, então dá para rolar o analógico. Repetir a mesma direção (↑ ↑) pede passar pelo meio. Se duas sequências combinam, vale a mais longa.

## Três golpes por bey

| Papel | Quando sai | Custo |
| --- | --- | --- |
| Principal | com a fera em campo, uma vez por fera; passa o vídeo | a fera |
| Segundo (nem toda bey tem) | a qualquer hora | 60% da barra da fera |
| Técnica do tipo | a qualquer hora, sempre ↑ ↑ + R2 | 35% da barra |

A técnica segue a habilidade básica do app da Burst: **ataque** dá um smash, **defesa** toma o centro, **resistência** recupera giro e **equilíbrio** sorteia uma das três.

L1 + R1 continua soltando o golpe principal, mas pelo comando ele sai **20% mais forte**. Todo golpe gasta fôlego, e repetir o mesmo enfraquece (D-142, `ESTRATEGIA.md`). Investida e garras podem ser aparadas e esquivadas; projétil não pega quem pula ou esquiva; mergulho que erra deixa a bey exposta.

## Formas

O gesto lembra o golpe: quem voa termina no pulo, quem gira faz a volta inteira, quem defende termina na defesa.

| Forma | Comando padrão | O que faz |
| --- | --- | --- |
| investida | ↓ → + R2 ou ✕ | Dispara no oponente e bate muito mais forte |
| garras | ← → + R2 ou ✕ | Vários golpes seguidos, um atrás do outro |
| mergulho | ↓ ↑ + L1 | Salta, passa por cima dos golpes e cai em cima do oponente. Errar desequilibra |
| tornado | volta inteira + R2 ou ✕ | Um tornado puxa o oponente e o arremessa. A bey quase não anda |
| projetil | ← ↓ → + R2 ou ✕ | Atira de longe. Pular ou esquivar escapa |
| aura | → ← + R2 ou ✕ | Por alguns segundos, cada choque machuca e empurra muito mais |
| onda | ↓ ← + R1 ou ○ | Uma onda joga para a borda quem estiver perto |
| campo | → ↓ ← + R1 ou ○ | O oponente fica lento, desequilibrado e perde giro |
| muralha | ↓ ↓ + R1 ou ○ | Fica pesada e quase não sente os choques |
| centro | ↑ ↑ + R2 ou ✕ | Toma o centro e obriga o oponente a vir |
| respiro | ↑ ↑ + R2 ou ✕ | Recupera giro aos poucos. Levar pancada interrompe |

## Castigos

Todo golpe de ataque faz uma coisa própria com a bey que ele pega (D-253), como no anime ([`ATAQUES_NO_ANIME.md`](../referencias/ATAQUES_NO_ANIME.md), seção 8). Antes era o mesmo empurrão com outra cor.

**Primeiro abrir, depois prender (D-261).** O golpe pega inteiro quem está indefesa: de guarda aberta, sem fôlego ou apanhando há menos de 1,8 s. Quem está firme tem 0,4 s desde o começo do golpe para guardar, esquivar ou sair; se for pego depois disso, leva 60% da força e fica preso menos tempo.

| Castigo | De quem | O que faz com a rival | Como sair |
| --- | --- | --- | --- |
| `orbita` | Tornados da Dragoon | Prende na parede do tornado, sobe em voltas e arremessa | Direcional para longe |
| `cobras` | Galaxy Turbo Twister | Três tornados finos a enrolam no ar, em zigue-zague | Direcional para longe |
| `queima` | Fogos da Dranzer | É arremessada em chamas e segue queimando: perde giro e fôlego, mas continua no comando | Esquiva apaga |
| `penas` | Tempest | Nove penas a cercam; uma batida ali a joga para o alto | Pular a cerca |
| `tombo` | Black Dranzer | Sobe na chama negra, vira de ponta-cabeça no ar e cai sobre a ponta; perde barra de especial para quem bateu | Guarda ou esquiva antes |
| `cerco` | Garras da Driger | Cada garra joga para um lado e a última manda para o céu | Guarda entre as garras |
| `prensa` | Gravity Control | Presa no lugar pela água, a ponta raspa | Direcional para longe; a Dragoon surfa e escapa |
| `coluna` | Viper Wall | Erguida e levada para a borda | Direcional para longe |
| `cristal` | Wolborg | Névoa, cristal, e ele estoura | Direcional para longe; batida quebra antes |
| `erupcao` | Gaia Dragoon | O chão sobe duas vezes e racha o escudo | Esquiva antes |
| `arrasta` | Falborg | Deitada e arrastada em linha reta | Ter o meio da arena nas costas |
| `espiral` | Galeon | Solta em espiral, tonta | Largar o direcional depois |
| `ergue` | Griffolyon | Erguida no lugar e largada do alto | Direcional para longe |
| `trevas` | Zeus | Arrastada em círculo, com quatro pancadas | Direcional para longe |

**Altura que se vê:** com a gravidade real, um empurrão de 780 mm/s só sobe 3 cm. Quem é jogada para o alto (`tombo`, `erupcao`, última garra, disparo das `penas`) passa de 11 cm, travado em `tests/castigo.test.js`.

- **Guarda e esquiva impedem o começo.** Presa, segurar o direcional para longe encurta o castigo e o arremesso. A bey plantada sobe menos tempo.
- Um castigo não emenda no outro: depois dele há 3,5 s de folga.
- A CPU que lê bem levanta a guarda quando vê o golpe chegando e, presa, puxa para longe. Sem isso o castigo pesava igual para os dois e ler o outro deixava de compensar.
- **Medido** (nível 4, 11 beys, todas contra todas): a rodada foi de 190 para 185 s só com os castigos, e nenhuma bey variou mais de 7 pontos de vitória. Com a guarda da CPU, 171 s, em amostra menor (330 partidas).
- **Desenho em camadas:** a pele do elemento em volta da vítima (`CAPAS`), a marca no piso com o anel do impacto (`PISOS`) e as peças soltas (`DESENHOS`). A bey presa é desenhada de novo por cima (`beys-por-cima.js`), e a câmera abre e olha para cima quando ela sobe. Perto da lente as peças encolhem, para não tampar a luta.
- **Notas (27/12/2026):** ChatGPT 7,8, depois média 8,0, com penas (7,5), prensa (7,5) e erupção (7,0) abaixo de 8; Gemini 5,7, 6,7 e 5,7 de novo, numa arena branca, onde o vento sumia e uma batida estragou a foto das penas. O que mais subiu a nota foi a marca no piso e a vítima desenhada por cima. Terceira versão, sempre na arena mais clara: ChatGPT 7,7, 7,8 e 8,1; Gemini 6,8 e 6,2 (o mesmo desenho da prensa variou um ponto entre duas notas dele). Depois dessas notas entraram a penumbra e as lâminas mais finas do arrasto. Abaixo de 8 no ChatGPT: cobras (7,5), trevas (7,5), tombo (7,0) e espiral (7,0).
- **Penumbra:** a arena escurece enquanto um golpe prende a bey (`preso`, em `batalha-3d.js`), para o efeito claro não sumir no piso claro.
- Números em `CASTIGO` (`src/sim/castigo.js`), textos em `src/content/castigos.js`, desenho em `src/render/castigo-3d.js`. Fotos: `npm run art:castigos [-- <castigo>]`, com o jogo no ar.

## Combos

Acertar uma pancada (investida, pisão, crítico, punição ou outro golpe) abre uma janela de **0,9 s**. O golpe por comando que sair dentro dela encaixa: 15% mais forte por acerto encadeado (até 45%) e metade do fôlego. A tela conta os golpes. Três combos prontos aparecem na lista de cada bey:

- **Abertura:** investida rápida, depois a técnica do tipo.
- **Pisão e golpe:** pisão, depois o segundo golpe (ou a técnica).
- **Final:** chame a fera, acerte uma pancada e solte o golpe do anime.

## Todas as beys

| Bey | Tipo | Golpe principal | Comando | Segundo golpe | Comando |
| --- | --- | --- | --- | --- | --- |
| Dragoon Grip Attacker | ataque | Lançamento com corrida (investida) | ↓ → + R2 ou ✕ | — |  |
| Dragoon S (Dragoon Storm) | ataque | Storm Attack (tornado) | volta inteira + R2 ou ✕ | — |  |
| Dragoon F (Dragoon Fantom) | ataque | Phantom Hurricane (tornado) | volta inteira + R2 ou ✕ | Storm Attack (tornado) | → ↓ ← + R2 ou ✕ |
| Dragoon V (Dragoon Victory) | ataque | Victory Tornado (investida) | ↓ → + R2 ou ✕ | — |  |
| Dragoon V2 (Dragoon Victory 2) | ataque | Hyper Victory Tornado (investida) | ↓ → + R2 ou ✕ | Wave Attack (garras) | ← → + R2 ou ✕ |
| Dragoon V2 High Power Custom | ataque | Hyper Victory Tornado (investida) | ↓ → + R2 ou ✕ | — |  |
| Dragoon G | ataque | Galaxy Storm (tornado) | volta inteira + R2 ou ✕ | — |  |
| Dragoon GT (Dragoon Galaxy Turbo) | ataque | Galaxy Turbo Twister (tornado) | volta inteira + R2 ou ✕ | — |  |
| Dragoon MS (Dragoon Metal Storm) | ataque | Evolution Storm (tornado) | volta inteira + R2 ou ✕ | — |  |
| Dragoon MS Ultimate Version | ataque | Evolution Storm (tornado) | volta inteira + R2 ou ✕ | — |  |
| Dranzer F (Dranzer Flame) - emprestada | equilíbrio | Flame Saber (mergulho) | ↓ ↑ + L1 | — |  |
| Master Dragoon (genérica, uso temporário) | ataque | Upper (investida) | ↓ → + R2 ou ✕ | — |  |
| Dranzer S | equilíbrio | Spin Fire (mergulho) | ↓ ↑ + L1 | Fire Arrow (investida) | ↓ → + R2 ou ✕ |
| Dranzer F (kai) | equilíbrio | Flame Saber (mergulho) | ↓ ↑ + L1 | Flame Thrower (projetil) | ← ↓ → + R2 ou ✕ |
| Dranzer V | equilíbrio | Volcano Emission (aura) | → ← + R2 ou ✕ | Flame Saber (mergulho) | ↓ ↑ + L1 |
| Dranzer V2 | equilíbrio | Volcano Excellent Emission (investida) | ↓ → + R2 ou ✕ | — |  |
| Dranzer G | equilíbrio | Blazing Gigs (projetil) | ← ↓ → + R2 ou ✕ | Blazing Gigs Tempest (campo) | → ↓ ← + R1 ou ○ |
| Dranzer GT | equilíbrio | Reverse Flame Gigs (campo) | → ↓ ← + R1 ou ○ | Blazing Gigs Tempest (projetil) | ← ↓ → + R2 ou ✕ |
| Dranzer MS | equilíbrio | Spiral Fireball (mergulho) | ↓ ↑ + L1 | — |  |
| Black Dranzer | equilíbrio | Black Flame Saber (mergulho) | ↓ ↑ + L1 | — |  |
| Driger S | equilíbrio | Tiger Claw (garras) | ← → + R2 ou ✕ | — |  |
| Driger F | equilíbrio | Tiger Claw (garras) | ← → + R2 ou ✕ | Tiger Fang (investida) | ↓ → + R2 ou ✕ |
| Driger V | ataque | Vulcan Claw (aura) | → ← + R2 ou ✕ | — |  |
| Driger V2 | equilíbrio | Vulcan Power Claw (investida) | ↓ → + R2 ou ✕ | — |  |
| Driger G | ataque | Gatling Claw (garras) | ← → + R2 ou ✕ | Gatling Claw Maximum (garras) | ← → ← → + R2 ou ✕ |
| Driger MS | equilíbrio | Thunder Slash (investida) | ↓ → + R2 ou ✕ | — |  |
| Draciel Metal Ball Defenser | defesa | Metal Ball Guard (muralha) | ↓ ↓ + R1 ou ○ | — |  |
| Draciel S | defesa | Metal Ball Defense (muralha) | ↓ ↓ + R1 ou ○ | — |  |
| Draciel F | defesa | Fortress Defense (muralha) | ↓ ↓ + R1 ou ○ | — |  |
| Draciel V | defesa | Viper Wall (campo) | → ↓ ← + R1 ou ○ | Heavy Viper Wall (onda) | ↓ ← + R1 ou ○ |
| Draciel V2 | defesa | Heavy Viper Wall (onda) | ↓ ← + R1 ou ○ | — |  |
| Draciel G | defesa | Gravity Control (campo) | → ↓ ← + R1 ou ○ | Ultra Gravity Control (campo) | → ↓ ← → ↓ ← + R1 ou ○ |
| Draciel MS | defesa | Aqua Shield (muralha) | ↓ ↓ + R1 ou ○ | — |  |
| Gaia Dragoon (Strata Dragoon) | ataque | Co-Ring Cutter (aura) | → ← + R2 ou ✕ | Spike Slash (investida) | ↓ → + R2 ou ✕ |
| Gaia Dragoon V (Strata Dragoon V / Vast) | ataque | Vast Hurricane (tornado) | volta inteira + R2 ou ✕ | Vast Cutter (investida) | ↓ → + R2 ou ✕ |
| Gaia Dragoon G | ataque | Great Cutter (investida) | ↓ → + R2 ou ✕ | — |  |
| Gaia Dragoon MS (Strata Dragoon MS / Metal Spike) | ataque | Spike Saw (mergulho) | ↓ ↑ + L1 | — |  |
| Wolborg 2 | equilíbrio | Blizzalog (campo) | → ↓ ← + R1 ou ○ | — |  |
| Wolborg 4 | resistência | Novae Rog (campo) | → ↓ ← + R1 ou ○ | — |  |
| Falborg | ataque | Stroblitz (projetil) | ← ↓ → + R2 ou ✕ | — |  |
| Falborg 2 | ataque | Stroblitz Attack (investida) | ↓ → + R2 ou ✕ | — |  |
| Zeus | resistência | King of Darkness (garras) | ← → + R2 ou ✕ | — |  |
| Galeon | equilíbrio | Black Thunder (aura) | → ← + R2 ou ✕ | — |  |
| Galeon 2 | equilíbrio | Spiral Lightning (onda) | ↓ ← + R1 ou ○ | — |  |
| Galeon 2 (Engine Gear) | equilíbrio | Spiral Lightning (onda) | ↓ ← + R1 ou ○ | — |  |
| Griffolyon | ataque | Wing Dagger (projetil) | ← ↓ → + R2 ou ✕ | Wind Swords (mergulho) | ↓ ↑ + L1 |

Ficaram de fora os golpes em dupla (Twin Tornado), os de chefe e os que a ficha marca como "nome sugerido".

## Código e números

- `src/sim/comandos.js`: fila de direções e busca da sequência (puro).
- `src/sim/golpes.js`: execução na arena; `GOLPES` tem os números. `unidade` (0,015) é o giro de uma pancada de golpe; com 0,03 a rodada entre iguais caía para 135 s.
- `src/render/golpes-3d.js`: tornado, onda, campo, projéteis, redoma, garras, cometa e a mira do mergulho, na cor da fera.
- A CPU pede um golpe com `input.golpe = 0 | 1 | 2`.
- **Treino:** a barra enche sozinha, para repetir à vontade. Na lista de golpes, ✕ fixa um comando na tela da luta.
- Testes: `tests/golpes.test.js` faz a sequência de todos os golpes de todas as beys.

Fontes do desenho dos comandos: [SuperCombo, dados do Street Fighter 6](https://wiki.supercombo.gg/w/Street_Fighter_6/Game_Data) (tempo por passo e fila de comandos) e [CritPoints](https://critpoints.net/2025/02/05/how-to-code-fighting-game-motion-inputs/) (por que usar movimento em vez de um botão).
