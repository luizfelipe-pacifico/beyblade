# Documentação

Para IA em sessão nova: comece por [`memory-ai/`](../memory-ai/README.md).

## Projeto

- [`DECISIONS.md`](projeto/DECISIONS.md): registro de decisões (ler sempre primeiro)
- [`PROCESSOS.md`](projeto/PROCESSOS.md): esteiras padrão (todo pedido, personagem 3D, card 3:4 com Gemini, bug, física) e aprendizados
- [`ROADMAP.md`](projeto/ROADMAP.md): funcionalidades concluídas ou planejadas
- [`BEST_PRACTICES.md`](projeto/BEST_PRACTICES.md): guia completo de boas práticas (leia antes de tarefas maiores)
- [`CI.md`](projeto/CI.md): GitHub Actions (testes em Linux e Windows, builds, auditoria), Dependabot e próximos processos
- [`EQUIPE.md`](projeto/EQUIPE.md): vários terminais do Claude trabalhando juntos, quadro automático e regras de divisão
- [`SKILLS.md`](projeto/SKILLS.md): skills e plugins do Claude Code disponíveis e recomendados, com o uso de cada um no projeto

## Jogo

- [`BEYBLADES.md`](jogo/BEYBLADES.md): catálogo, peças, lançadores e cálculo dos atributos
- [`GAME_FLOW.md`](jogo/GAME_FLOW.md): telas da partida (personagem, bey, P2/CPU, arena, entrada, lançamento, batalha) e controles da batalha
- [`GOLPES.md`](jogo/GOLPES.md): golpes especiais por comando, tabela de todas as beys e combos
- [`PODERES.md`](jogo/PODERES.md): o poder de cada fera em campo, com a resposta possível e o que vem do anime
- [`ARSENAL.md`](jogo/ARSENAL.md): os dez poderes de cada fera, comandos e equilíbrio (D-177, D-182)
- [`REACOES.md`](jogo/REACOES.md): o que cada par de elementos forma quando se encontra (D-157)
- [`OBSERVACOES.md`](jogo/OBSERVACOES.md): o que o observador viu nas batalhas automáticas e as demandas abertas (D-158)
- [`POSTURA.md`](jogo/POSTURA.md): inclinação, golpe por trás, montar na outra, borracha, disputa de força e traçado livre
- [`ESCOLA_DE_BLADERS.md`](jogo/ESCOLA_DE_BLADERS.md): aulas da Escola de Bladers e padrões do app da Burst, e o que virou regra
- [`BATALHA_3D.md`](jogo/BATALHA_3D.md): a batalha em 3D, do lançamento ao fim da rodada (fluxo, câmera, efeitos, fera em espírito e vídeos)
- [`LAUNCH.md`](jogo/LAUNCH.md): lançamento automático, reto ou inclinado, e contrato com o sim
- [`MECANISMOS.md`](jogo/MECANISMOS.md): o mecanismo de cada bey (ponta escolhida, troca no meio da luta, mola, ímã) e os números
- [`PESQUISA_DE_BEYS.md`](jogo/PESQUISA_DE_BEYS.md): como pesquisar uma bey, fontes, grau de certeza e o que falta conferir
- [`BEY_BEHAVIOR.md`](jogo/BEY_BEHAVIOR.md): comportamento na arena por tipo (ataque, equilíbrio, defesa, resistência) e aparência da arena estilo Burst
- [`CENARIOS.md`](jogo/CENARIOS.md): lugares clássicos do anime (episódio, visual, regra) e os que já viraram estádio no jogo
- [`ESBOCOS_CENARIOS_3D.md`](jogo/ESBOCOS_CENARIOS_3D.md): esboço de cada cenário 3D, com o que aparece no anime e o que é adaptação nossa
- [`PLAYTEST.md`](jogo/PLAYTEST.md): como testar jogando (playtest automático e na tela), princípios de física e o que já foi achado
- [`ESTRATEGIA.md`](jogo/ESTRATEGIA.md): o que cada jogada vence, fôlego, golpe manjado, medições e a pesquisa de física e imersão
- [`IA.md`](jogo/IA.md): como a CPU raciocina, níveis, CPU × CPU por comando e pontos de melhoria
- [`PERSONAGENS.md`](jogo/PERSONAGENS.md): personalidade (G-Revolution), bordões e golpes com fonte (EN, JP, PT-BR) e sugestões de falas e de perfil de CPU para os 10 personagens do elenco

## Técnico

- [`CONTROLLERS.md`](tecnico/CONTROLLERS.md): DualShock 4, mapeamentos, Gamepad API
- [`ARCHITECTURE.md`](tecnico/ARCHITECTURE.md): estrutura, módulos, fluxo de dados
- [`DATABASE.md`](tecnico/DATABASE.md): schema, migrações, operação do PostgreSQL no Docker
- [`SECURITY.md`](tecnico/SECURITY.md): validação, exposição de rede, dependências

## Arte e som

- [`ART.md`](arte/ART.md): padrão visual dos SVGs, retratos e ícone
- [`AUDIO.md`](arte/AUDIO.md): sons sintetizados e receitas
- [`DESIGN_SYSTEM.md`](arte/DESIGN_SYSTEM.md): identidade, tokens e componentes
- [`CARREGAMENTO.md`](arte/CARREGAMENTO.md): que tipo de espera pede qual indicador, onde cada um está e as dicas (D-150)

## Personagens 3D

- [`ANIMACAO.md`](personagens-3d/ANIMACAO.md): regras de animação (12 princípios de Thomas e Johnston, da Disney) e de luz, com lista de conferência
- [`ANATOMIA.md`](personagens-3d/ANATOMIA.md): o que cada articulação faz, limites e como o script os respeita (D-082)
- [`BOAS_PRATICAS_3D.md`](personagens-3d/BOAS_PRATICAS_3D.md): como modelar melhor e mais rápido, com a pesquisa e as fontes (D-118)
- [`FERAS_3D.md`](personagens-3d/FERAS_3D.md): feras bit em 3D, kit de escultura e estado de cada uma
- [`BEYS_3D.md`](personagens-3d/BEYS_3D.md): beys reais em 3D, peça por peça, e arte original dos bit chips
- [`PERSONAGENS_3D.md`](personagens-3d/PERSONAGENS_3D.md): Blender, gerador, orçamento e otimização dos personagens 3D

## Jogos de referência

- [`REVERSE_ENGINEERING.md`](referencias/REVERSE_ENGINEERING.md): ROM de GBA de referência, descobertas e extração de dados/assets
- [`JOGOS_BAKUTEN.md`](referencias/JOGOS_BAKUTEN.md): elementos de tela que se repetem nos jogos de PS1, GameCube e GBA, com fontes, e onde cada um entrou (D-146)
- [`FEITOS_NO_ANIME.md`](referencias/FEITOS_NO_ANIME.md): elemento e feitos de cada bey no anime, com fonte (D-170)
- [`ATAQUES_NO_ANIME.md`](referencias/ATAQUES_NO_ANIME.md): como cada ataque especial aparece no anime (tamanho, forma, cores, minuto do vídeo) e as medidas para o jogo (D-180)
- [`COMPARATIVO_JOGOS.md`](referencias/COMPARATIVO_JOGOS.md): o que outros jogos têm na batalha 1 contra 1 e o nosso não, por prioridade (D-160)
- [`PS1.md`](referencias/PS1.md): jogo de PS1 (Bey Battle Tournament 2) como segunda referência, extraído fora do repositório
- [`NDS_METAL_FUSION.md`](referencias/NDS_METAL_FUSION.md): jogo de DS (Beyblade: Metal Fusion) como referência de design de combate (controles, fluxo, vitória, medidores); extraído fora do repositório, sem usar beys/personagens
