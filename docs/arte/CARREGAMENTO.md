# Carregamentos

Que tipo de espera pede qual indicador, e onde cada um está no jogo (D-150). A pesquisa é de 2026-12-26.

## O que a pesquisa diz

| Efeito | Quando usar | Quando não usar | Fonte |
| --- | --- | --- | --- |
| **Nada** | Espera de até 1 s: a pessoa quase não percebe | Acima disso parece travado | [NN/g, limites de resposta](https://www.nngroup.com/articles/response-times-3-important-limits/) |
| **Animação em laço** (spinner) | De 2 a 10 s, em uma parte só da tela | Espera longa: não diz quanto falta | [NN/g, indicadores](https://www.nngroup.com/articles/progress-indicators/), [Carbon](https://www.carbondesignsystem.com/building-blocks/core/patterns/loading) |
| **Barra com porcentagem** | 10 s ou mais, ou quando dá para contar etapas | Quando o número seria inventado: correr e travar no fim irrita | [NN/g, indicadores](https://www.nngroup.com/articles/progress-indicators/) |
| **Esqueleto** | Página de estrutura conhecida, com cartões, listas e imagens, por menos de 10 s | Botões, menus e janelas; ou só a moldura vazia | [NN/g, esqueleto](https://nngroup.com/articles/skeleton-screens/), Carbon |
| **Tela própria com dicas** | Jogos: no estilo do jogo, ensinando algo durante a espera | Animação que esconde o indicador ou parece a partida | [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/loading.md), [Indieklem](https://indieklem.substack.com/p/14-how-to-fake-faster-loading-times) |
| **Buscar antes** | Quando dá para prever o próximo passo | Arquivo grande que talvez nem seja usado | Apple HIG |

## Onde cada um está

| Momento | Efeito | Onde |
| --- | --- | --- |
| Abrir o jogo | Tela cheia com barra (fontes, arte do título, cards, lista de modelos); a primeira pintura já vem do servidor | `game-shell.jsx`, `src/game/preparar.js` |
| Entrada na arena e batalha | Tela cheia com barra, etapa e dica do confronto escolhido | `CarregandoCena` em `walk-in-3d.jsx` e `battle-screen.jsx` |
| Troca de tela | Tela cheia sem barra (não há o que contar) | `app/(jogo)/*/loading.js` |
| Montar o torneio do Arcade | Tela cheia sem barra | `arcade-screen.jsx`, `character-select.jsx` |
| Personagem 3D da seleção | Chip girando, com o card no lugar | `Girando` |
| Vídeo de abertura e do especial | Chip girando, só enquanto o vídeo não corre | `intro-video.jsx`, `battle-hud.jsx` |
| Guardar a partida | Chip girando no painel de fim | `battle-screen.jsx` |
| Cards de blader e de arena | Esqueleto que pulsa | `Arte` |
| Escolha da arena | Beys da luta e arena em foco já são buscadas, sem indicador | `aquecer` |
| Falha ao carregar | "Tentar de novo" ou "Voltar ao menu", pelo controle | `app/(jogo)/error.js` |

## Regras

- **Nada aparece antes de 0,3 s**, e o que apareceu fica pelo menos 0,9 s, para não piscar. Depois de 10 s, a tela avisa que está demorando. Os números ficam em `ESPERA` (`src/game/carregamento.js`); 0,3 e 0,9 são **escolha nossa**, sem fonte lida.
- **Progresso de verdade:** conta os modelos que chegaram, nunca volta e só dá 100% com a cena pronta. A contagem usa o carregador padrão do Three.js; um `GLTFLoader` com gerenciador próprio ficaria de fora.
- **A bey** (`bey-girando.jsx`) são discos chapados empilhados em 3D por CSS. Só `transform` anima, então ela segue girando enquanto o jogo monta a cena.
- **Movimento reduzido:** a bey fica no lugar e gira devagar; ondas, listras e pontos param.
- **Leitor de tela:** ouve o título e a barra. As dicas não são anunciadas, porque trocar sozinhas interromperia a leitura.

## Dicas

Ficam em `src/content/dicas.js`. Cada uma ensina uma regra **que vale no jogo** e diz o porquê, em até 150 letras. Fica na tela o tempo de ler (15 letras por segundo, mínimo de 5 s). Na luta, a do confronto vem primeiro: ataque contra resistência abre com o porquê dessa vantagem.

**Mudou uma regra em `src/sim/`? Confira se alguma dica fala dela.**
