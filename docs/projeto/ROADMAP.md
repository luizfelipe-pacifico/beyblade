# Roadmap: MVP até o Beta

Plano para chegar ao **Beta do Beyblade Arena**: batalha 2D de Beyblade para dois jogadores com DualShock 4, rodando como `.exe` no Windows. Segue as etapas usadas na indústria: **protótipo → vertical slice → alpha → beta**.

| Etapa | O que prova | Critério de saída |
| --- | --- | --- |
| **Protótipo** | O loop central é divertido | Duas beys batalhando com controle; dá vontade de jogar de novo |
| **Vertical slice** | Uma fatia com cara de jogo pronto | Uma partida completa, do menu ao resultado, com arte, som e vibração |
| **Alpha** | Tudo existe (*feature complete*) | Todos os modos e personagens do MVP jogáveis, mesmo com bugs e sem balanceamento |
| **Beta** | Conteúdo travado, só polimento | Sem features novas: correção de bugs, balanceamento, performance e empacotamento |

**Último avanço (2026-10-25):** os 10 personagens com a aparência do G-Revolution, entrada na arena ao lado do estádio de verdade, miniaturas das arenas, bey e arena aleatórias já sorteadas na seleção, e o lançamento no ritmo do Beyblade Burst app (D-046, D-049, D-052). Na batalha (outra sessão): contato que gasta giro e escudo, CPU que raciocina e física do giro como vida (D-048, D-051).

Escopo do MVP vem de D-001, D-004, D-005, D-006 e D-007 em [`DECISIONS.md`](DECISIONS.md). Legenda: ✅ feito · 🔄 em andamento · ⬜ a fazer.

---

## M0: Fundação técnica

Base para todo o resto.

- ✅ Validação da API em allowlist (`src/validate.js`) com testes
- ✅ Testes automáticos antes de todo push (D-003)
- ✅ PostgreSQL no Docker (D-012) e Prisma 7 com migrações e `CHECK` (D-011)
- ✅ API de configurações, preferências, partidas e estatísticas funcionando contra o banco
- ✅ Electron, Next.js e React instalados (D-004)
- ✅ App Next (App Router) do jogo na 5000, servido pelo `server.js` junto com a API (D-022, D-025)
- ⬜ Confirmar D-013 (Next serve UI e API sem Express)
- ⬜ Migrar as rotas do Express para route handlers do Next e remover `express`
- ✅ `electron/main.js`: janela do jogo com o checklist de segurança ([`SECURITY.md`](../tecnico/SECURITY.md#electron)); o servidor é subido pelo `dev:all`
- ✅ `pnpm run dev:all`: banco, jogo (5000), landing (3000) e Electron juntos (D-025)
- ⬜ Pipeline de conteúdo: dados de personagens, beys, peças e lançadores validados (D-009, D-010)

**Pronto quando:** `npm run dev` abre a janela do Electron com uma tela vazia vinda da porta 5000, e ela lê e grava no banco.

## M1: Protótipo da batalha

Responder: **é divertido?** Gráficos simples (círculos) e números de teste.

- ✅ Game loop com timestep fixo de 60 Hz, 2 subpassos de física e interpolação ([`ARCHITECTURE.md`](../tecnico/ARCHITECTURE.md#3-game-loop-timestep-fixo-com-interpolação))
- ✅ Simulação determinística em `src/sim/` (PRNG com semente, estado serializável), testável em Node
- ✅ Arena em tigela: inclinação puxando ao centro, parede e zonas de saída (tigela funda, raio 450 mm, D-028)
- ✅ Física das beys: movimento, colisão bey×bey e bey×parede, perda de giro, efeito do sentido de rotação (igual = mais recuo; oposto = equalização de giro)
- ✅ Finalizações: Parada, Fora e Decisão, melhor de 3 (D-026; sem burst, D-045)
- ✅ Input: 2× DualShock 4 e teclado (dois jogadores no mesmo teclado ou misto, D-015), `InputFrame` por tick, deadzone radial
- ✅ Comandos da D-024: ataque e defesa com carga, pulo, esquiva, fera bit (L1+R1), Engine Gear (✕+○), lançamento com timing
- ⬜ Combos depois de um "HIT!" (D-024)
- ✅ Fluxo da D-023: Aleatório, seleção de bey (com bey aleatória), entrada do P2 pelo Options e CPU, seleção de arena com a "foto do lugar" e animação de entrada ao lado do estádio de verdade (D-023, D-050, D-052)
- ✅ Testes: colisão, finalizações, desempate, determinismo, comandos e input

**Pronto quando:** duas pessoas jogam várias rodadas seguidas a 60 FPS e querem continuar, tanto com dois DualShock 4 quanto as duas no mesmo teclado.

## M2: Vertical slice

Uma partida **com cara de produto final**, de ponta a ponta, com 2 personagens.

- ✅ Seleção no estilo do Street Fighter 6, com cards 3:4 dos bladers e fotos 1:1 das beys 3D (D-133)
- ✅ Paisagens 4:3 dos 11 cenários na escolha de arena (D-133); os 6 estádios da ROM seguem com o desenho do prato
- ✅ Fluxo D-005: modo → seleção de personagem → seleção de bey → arena → entrada → lançamento → batalha → resultado
- ✅ Tyson (Dragoon) e Kai (Dranzer) completos: dados e atributos das peças extraídos da ROM, retratos do PS1, sprites de caminhada do GBA (D-007, D-040)
- ✅ Fase de lançamento no ritmo, estilo Beyblade Burst app: mira, 10 batidas, energia e Lançamento Perfeito (D-049, [`LAUNCH.md`](../jogo/LAUNCH.md)); ⬜ efeito do lançador e do ripcord de cada personagem (D-010)
- ✅ Arenas finalizadas: 10 cenários do anime e 6 estádios do GBA, em tigela funda (D-028, D-039, D-050)
- ✅ HUD: giro, especial, escudo, placar, cronômetro
- ✅ Sons sintetizados (D-008), sons de interface e vibração do DualShock 4
- 🔄 Menus navegáveis só com o controle **ou** só com o teclado (D-015), mostrando os símbolos do dispositivo em uso (seleção, modos e Arcade já navegam pelos dois)
- ⬜ Tela de Controles: escolher a porta, detectar o controle, remapear, deadzone e vibração, salvos no banco
- ⬜ Partida salva no histórico

**Pronto quando:** alguém que nunca viu o jogo liga dois controles e joga uma partida completa sem ajuda.

## M3: Alpha (feature complete)

Tudo que o MVP terá, mesmo sem polimento.

- ✅ Batalha em 3D no estilo do app Burst, com controle da bey, lançamento automático reto ou inclinado e escolha de teclado ou DualShock 4 (D-135); fera em espírito e 11 vídeos de ataque especial (D-136); aura, holograma e painel com a arte 3D (D-137); embalo e lançamentos Relâmpago e Impetuoso (D-138); rodada mais longa, economia de giro e planos de cinema (D-140); upper e smash pelo anel de cada bey (D-141). Falta testar com dois DualShock 4 e medir com a máquina livre ([`BATALHA_3D.md`](../jogo/BATALHA_3D.md))
- ✅ Luta por leitura e adaptação, com fôlego, golpe manjado e guarda aberta; rodadas três vezes mais longas; câmera e animação por jogada (D-142). Falta a prova com duas pessoas
- ✅ Física das aulas da Escola de Bladers: giro oposto que iguala, banking, círculo que fecha no cansaço, ponta bola e metal (D-145). Pendentes, com a regra já descrita em `docs/jogo/ESCOLA_DE_BLADERS.md`: sobrevida depois de tombar, escolha do giro das beys "ambas", posição de entrada, desgaste da borracha
- ✅ Golpes do anime por sequência de comandos, combos, lista de golpes na pausa (D-143) e menus com título, menu principal e configurações (D-144). Falta provar com o DualShock 4 de verdade
- ✅ Fera 3x maior por 40 s, supersônica (D-147); um poder e uma cor para cada uma das 11 feras (D-148); botão de acelerar no R2 (D-149)
- ✅ Inclinação, golpe por trás, montar na outra e borracha (D-151); voo de fogo da Dranzer (D-152); feras que batem junto (D-153); disputa de força (D-154); traçado livre do lançamento (D-155); técnica do acelerador das 11 feras e dano de queda (D-156)
- ✅ Regras da partida antes da luta (D-162), três beys por jogador (D-163) e treino com boneco que age, grava e mede (D-164)
- ✅ Título, menu, regras e resultado em 3D, com a cena do fim da partida (D-165)
- ✅ Arenas 35% maiores, com as beys e os personagens no tamanho real (D-185)
- ✅ Golpes principais gigantes que mudam a arena, entradas das feras na luta, misturas e fusões enormes, firmeza, padrões de movimento e ímã na mira (D-186 a D-201)
- ✅ Feras com esqueleto e gestos próprios, duelo das feras e modo supremo sem o efeito de espírito (D-203 a D-205)
- ✅ O fim da rodada diz por que acabou (D-232)
- ✅ Quem perde o duelo das feras derruba uma peça do cenário, que fica no chão (D-233)
- ✅ Uma fusão enorme por rodada, e a decisiva guarda a dela para a reta final (D-234)
- ✅ Último suspiro: a arena apaga quando as duas estão quase parando na decisiva (D-235)
- ✅ Rodada já decidida acaba logo, e o duelo respira antes da próxima cena (D-238)
- ✅ Toque próprio de cada fera no vídeo, música das feras em campo e tema da abertura na luta (D-239)
- ✅ Menos efeito na tela (D-240) e só três sons na luta: contagem, batida e vida baixa (D-241)
- ✅ Silêncio longo acelera as feras, e fusões enormes com 40 s entre elas (D-242)
- ✅ Dragões voando deitados, vídeos das feras com cenário vivo e percurso próprio (D-243)
- ✅ Beys sempre visíveis, com aro do jogador e janela própria (D-244), e ícone novo (D-245)
- ✅ 13 músicas do anime na luta em ordem sorteada, com vinil, e a abertura na tela inicial parada (D-246, D-247)
- ✅ Biblioteca de músicas em vídeo, com a história de cada uma (D-249)
- ✅ Comentarista em texto, que só fala de quem está lutando (D-248)
- ✅ Temas próprios em rock, hall, grave e pancada de metal (D-250)
- ✅ Telão da arena com os bladers em 3D ao vivo, placar, rodada, tempo e giro (D-251)
- 🟡 Vídeos das feras com pouso, tremor, poeira, pedra e chão com relevo, céu que ilumina e acabamento de filme (D-258). Nota do Gemini: 7,3 (era 4,8). Para passar de 8: separar o alto da cabeça do fogo, do raio e da névoa; conter o brilho no dorso do Driger e nas asas do Griffolyon; pose final menos frontal na Gaia Dragoon e na Black Dranzer
- ✅ Pancada com clarão de metal no lugar da explosão de gibi, e contagem no tom das lutas (D-257)
- ✅ Resíduo na bey: fogo que o giro apaga, metal quente, água, gelo, faísca e pó, com 15 misturas (D-256)
- ✅ Estádio 50% maior em todos os cenários, com as beys mais visíveis (D-252)
- ✅ Cada golpe castiga a rival como no anime: prende, enrola, queima, congela, arrasta (D-253). Falta o DualShock 4
- ✅ Mecanismo próprio das 46 beys: ponta escolhida, troca no meio da luta, mola e ímã (D-254). Falta conferir em vídeo e com o DualShock 4
- ✅ Fim do duelo das feras no céu, com defesa no mergulho e voz de cada fera (D-255)
- ✅ Trilho no Estádio da BEGA e redemoinho nas torres da China (D-259)
- ✅ Coliseu do Enrique em 3D, com o paredão que devolve a bey (D-262). Nota do Gemini para a cena: 5,2, 6,6 e 7,5 em três versões
- ✅ A ponta muda no modelo 3D, com animação e um quadro que mostra a bey de baixo (D-264). Falta conferir as trocas em vídeo do brinquedo
- ✅ Estádio Ayers Rock em 3D, com a rocha do meio para subir (D-263). Nota do Gemini: 6,2, 7,1 e 7,5 em três versões; falta o brilho suave nos refletores
- ✅ Cena da vitória de volta: toda partida terminava num céu vazio desde a D-219
- ⬜ Mais lugares do anime em 3D, com extras próprios
- ✅ Padrão do adversário: a tela mostra o que ele costuma fazer em cada situação, quem lê pune e quem é lido blefa (D-260)
- ✅ Ler o outro não perdeu valor na tarde de 27/12: com 480 partidas por versão e a mesma bey, quem lê vence 72% antes dos castigos (D-253) e 71% com tudo até a D-261; sem castigo nenhum, 75%, o que ainda cabe no acaso. Os 67% vistos antes eram amostra de 160 partidas. Os 78% da D-215 não foram medidos de novo com 480
- ✅ Anel do jogador visível em qualquer piso e dica da técnica da fera no painel (D-231)
- ✅ Fera quase sólida e maior no próprio golpe principal (D-230)
- ✅ Duelo sempre com a câmera em lado livre e golpe principal sem vaivém de câmera (D-229)
- ✅ Garra, corte e geada na lente no golpe principal (D-228)
- ✅ Cada rodada começa de um ponto diferente: só as beys, feras acordadas, rodada decisiva (D-227)
- ✅ Tornados-cobra no golpe principal da Dragoon (D-226)
- ✅ Fusão enorme em hélice dupla, como Tyson × Kai no anime (D-225)
- ✅ O golpe da Zeus apaga a arena, e Brooklyn abre asas negras (D-224)
- ✅ Tudo ou nada: a troca que decide o duelo das feras, no escuro (D-223)
- ✅ Duelo com a tela limpa e mais ataques, e só uma fera ferida por vez (D-222)
- ✅ Fera gigante no plano aberto do golpe principal (D-221)
- ✅ Aura do blader no golpe principal, com asas de fogo para a Dranzer (D-220)
- ✅ Cicatrizes no piso e o último golpe da partida (D-219)
- ✅ Câmera que recua para mostrar as duas feras inteiras (D-218)
- ✅ Duelo das feras em quase toda rodada, com bloqueio próprio (D-217)
- ✅ Fera ferida, fusão chamada pelo choque e fera para quem está perdendo (D-216)
- ✅ Duelo das feras coreografado por par de escolhas (D-215)
- ✅ Dono da arena e tempo do ambiente no painel (D-214)
- ✅ Manias próprias de cada fera e asas do Driger e do Wolborg com osso (D-213)
- ✅ Fases da luta, última chance e vídeos do especial com salto (D-206)
- ✅ Cada golpe principal com a forma do anime (D-207)
- ✅ Zona de choque nos primeiros 80 s, antes das feras (D-209)
- ✅ Investida que mira na curva e CPU que vai buscar a luta no silêncio (D-212)
- ✅ Ringue que encolhe e joga uma bey contra a outra (D-211)
- ✅ Coração na última chance e penumbra na rodada decisiva (D-210)
- 🔜 Ataques especiais como no anime, na ordem de `docs/referencias/ATAQUES_NO_ANIME.md` (D-180); a pesquisa está pronta
- ⏳ Elementos que reagem entre si e com as beys (D-157)
- ✅ Telas com os elementos padrão dos jogos de Bakuten: olhos na contagem, anel, placa de título, locutor, triângulo de tipos e vencedor na oval (D-146)
- ✅ Carregamentos em todo o jogo: bey em flat design girando, progresso real, dicas com o porquê, esqueletos e tela de falha (D-150)
- ✅ Beys reais em 3D, peça por peça (D-088): as 45 jogáveis têm modelo; as 17 últimas esperam a nota do usuário (D-093, D-130); as prontas já lutam em 3D (D-135); prévia, dois acabamentos e efeitos de giro; arte original dos chips só no PC do usuário (D-092)
- 🔄 Feras bit em 3D (D-095, D-099): as 11 fiéis ao anime e realistas (pelo, escama, pena e metal), só no PC do usuário; já entram na batalha (D-136); falta o ajuste fino das faces (D-102)
- 🔄 Arenas em 3D (D-126, D-127, D-129, D-132, D-134): base cinza, os dez cenários do anime e a Arena Champions prontos, com o lugar de cada blader, placar, prévia de câmera livre e a entrada dos bladers andando até o estádio, já na partida; falta a batalha acontecer na arena 3D
- ✅ Esteira dos personagens 3D: ficha em dados, prova em dois corpos, folhas de conferência, lançador e bey em superfície dura (D-083, D-084) e memória da IA em `memory-ai/` (D-086)
- ✅ Expressões do rosto, cabelo e pano com mola e vento, pose de mostrar a bey e derrota surrada (D-089)
- ✅ Forma dos personagens 3D por medida: rascunho em 8 s, ajuste automático do rosto e régua do corpo (D-118); corpo padrão aprovado no Tyson (D-119)
- ✅ Rosto e cabelo de todo o elenco, a partir da base validada (D-121) e em camadas (D-122); roupa por cima do corpo aprovado (D-128, D-131)
- ✅ Elenco 3D pronto, os dez com os três selos (D-139), do G-Revolution fiel ao anime, um terminal por personagem (D-100; modelos só no PC do usuário)
- ✅ Personagens 3D do elenco do G-Revolution, gerados no Blender e guardados só no PC do usuário (D-085, D-100): o gerador tem estojo da bey e puxada do ripcord (D-080), punhos fechados (D-069), luz e sombra reais (D-070), roupa com caimento por simulação (D-073) e molas (D-080), costuras do molde (D-096, D-107) e lançador reto (D-076); falta cada personagem chegar à nota 9. O piloto Ravi saiu (D-109)
- ✅ Os 10 personagens com suas beys, com a aparência do G-Revolution: retratos do PS1 e da Beyblade Wiki (D-005, D-040, D-046)
- ✅ Especiais por bey (fera bit com animação, Engine Gear, crítico, escudo com vida) (D-036, D-041, D-042)
- ✅ Modos: **1 vs 1 local**, **1 vs CPU**, **Arcade** (7 lutas até o Brooklyn, com continues), **Treino**
- 🔄 IA da CPU que raciocina, com nível e CPU × CPU por comando (D-051); falta o perfil de cada personagem
- ⬜ Histórico e ranking (jogadores, beys, tipos de finalização)
- ✅ Ritmo da luta, ajuda no controle, duelo explicado e dicas do aparelho em uso (D-265)
- ⬜ Tutorial jogável de 60 a 90 s: uma mecânica por vez (sugerido na D-265)
- ⬜ Configurações: volume, presets de qualidade gráfica (Alta/Média/Baixa/Automático), tela cheia
- ⬜ Pausa, desconexão de controle no meio da partida e reconexão (com opção de continuar pelo teclado)
- ⬜ Valores da física calibrados com a ROM do GBA (D-007, [`REVERSE_ENGINEERING.md`](../referencias/REVERSE_ENGINEERING.md))

**Pronto quando:** todo modo e personagem é jogável do início ao fim.

## M4: Beta

**Conteúdo travado.** Nada novo entra; só qualidade.

- ✅ CI no GitHub Actions: testes em Linux e Windows, builds do jogo e da landing, auditoria ([`CI.md`](CI.md))
- ⬜ Balanceamento: matriz de vitórias entre beys (simulações automáticas usando o determinismo), ajustes só nos dados
- ⬜ Performance: 60 FPS estáveis em 1080p numa **GPU integrada**, medidos e documentados ([`ARCHITECTURE.md`](../tecnico/ARCHITECTURE.md#8-renderização-e-performance-em-notebook-sem-placa-de-vídeo))
- ⬜ Empacotamento `.exe` (Electron + Next standalone) com banco SQLite em `userData` (D-014) e migrações aplicadas na primeira execução
- ⬜ Checklist de segurança do Electron completo
- ⬜ Sessões de teste com jogadores; bugs registrados e corrigidos com teste de regressão
- 🔄 Acessibilidade: `prefers-reduced-motion` já respeitado na seleção, entrada e lançamento; faltam contraste e P1/P2 sem depender só da cor

**Pronto quando:** dá para jogar uma noite inteira sem crash, sem travadas e sem bug bloqueante.

---

## Fora do MVP (depois do Beta)

- Render 3D da batalha (D-006): a simulação já fica pronta para isso; personagens 3D com corpo e esqueleto do MakeHuman (MPFB2 no Blender), exportados em `.glb` (D-057); criador de avatares substituto do Ready Player Me ainda em escolha
- Replays (gravação dos `InputFrame`)
- Jogo online (rollback no estilo GGPO), que exige a simulação determinística do M1
- Customização de peças (sem história, carreira ou desbloqueáveis, D-160)
- Ideias para a batalha vindas de outros jogos, à espera da escolha do usuário: [`COMPARATIVO_JOGOS.md`](../referencias/COMPARATIVO_JOGOS.md)

## Riscos

| Risco | Impacto | Plano |
| --- | --- | --- |
| Dois bancos (PostgreSQL no dev, SQLite no `.exe`, D-014) | Query que funciona num e quebra no outro | `src/db.js` só com recursos comuns aos dois; testes das queries também no SQLite |
| Física pouco divertida | O jogo todo depende disso | Protótipo (M1) antes de qualquer arte; iterar só nos números |
| Performance em GPU integrada | Notebook fraco trava | Cache de camadas, presets de qualidade, medir desde o M1 |
| D-013 ainda não confirmada | Retrabalho na camada de API | Confirmar antes de começar o M0 |
| Assets da ROM (D-007) | Não podem ser distribuídos | Substituir pelos assets próprios (D-008) antes de qualquer distribuição |

## Fontes

- [Filament Games: Prototype, Alpha, MVP](https://filamentgames.com/blog/baby-steps-in-game-development-discovery-only-alpha-release-prototype-or-mvp)
- [Wayline: game development milestones](https://www.wayline.io/blog/setting-game-development-milestones-concept-launch)
- [Unity production milestones](https://pctechmag.com/2026/06/unity-production-milestones-what-each-stage-should-deliver/)
- [Game-Ace: game development stages](https://game-ace.com/blog/game-development-stages/)
