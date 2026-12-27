# Beyblade Arena

Jogo de Beyblade local para dois jogadores com controles (Gamepad API) e teclado, empacotado como `.exe` (Electron + Next.js). Uma API JSON local grava configurações e partidas via Prisma: PostgreSQL no Docker durante o desenvolvimento e SQLite no `.exe` (D-014).

## Contexto: sempre reler os docs

- **Sessão nova ou depois de `/clear`:** leia primeiro [`memory-ai/README.md`](memory-ai/README.md) e, para personagem 3D, todos os arquivos dela, na ordem indicada (D-086). Atualize `memory-ai/estado.md` ao terminar cada tarefa.
- **Outra sessão pode estar trabalhando nesta pasta** (D-090): leia o quadro que os hooks mostram, não refaça o que ela já faz, divida por arquivo e siga `docs/projeto/EQUIPE.md`.
- **No início de toda tarefa**, releia `docs/projeto/DECISIONS.md` e os docs relacionados ao que vai mexer (ex.: input → `docs/tecnico/CONTROLLERS.md`). Em tarefas longas, releia de novo antes de decisões importantes. Os docs são a memória do projeto entre sessões.
- **Decisões já registradas valem.** Não contradiga uma decisão de `docs/projeto/DECISIONS.md` sem perguntar; se ela mudar, registre uma nova entrada que substitua a anterior.
- Decisões atuais que mais afetam o código: o jogo é feito para **dois controles DualShock 4 (PS4)**, com teclado como fallback (D-001); testes rodam automaticamente antes de todo push (D-003); Electron + Next.js (D-004); simulação separada do render para virar 3D depois (D-006); Prisma (D-011) com PostgreSQL no Docker só no desenvolvimento (D-012) e SQLite no `.exe` (D-014).

## Documentação contínua

- **Documente durante o trabalho, não no fim.** Toda decisão, requisito ou preferência que o usuário disser (ex.: "vamos jogar com controle de PS4") vira uma entrada em `docs/projeto/DECISIONS.md` na hora.
- Descobertas técnicas (limitações de navegador, bugs e causas, valores calibrados) vão no doc do assunto. Se o assunto não tiver doc, **crie um novo `.md` em `docs/`** e adicione-o à lista da seção Documentação.
- **Nunca deixe documentação desatualizada (pedido do usuário, D-062).** Todo comando do usuário termina com os docs atingidos atualizados no mesmo commit: doc do assunto, `docs/projeto/ROADMAP.md`, este arquivo (comando, estrutura ou doc novo) e `docs/projeto/DECISIONS.md` se mudou regra ou preferência.
- **Todo pedido do usuário vai para os documentos e para todos os terminais (D-120).** Avise as outras sessões por mensagem, na hora, sem ele repetir.
- **Todo trabalho passa pelo ciclo com nota (D-161):** mapear, planejar, executar, testar, validar, analisar (erros, melhorias e nota de 0 a 10) e melhorar, repetindo até passar de 8. Passo a passo em `docs/projeto/PROCESSOS.md`.
- **Mapeie os processos.** Antes de criar algo, siga a esteira em `docs/projeto/PROCESSOS.md`; se não houver e o trabalho for se repetir, crie-a junto com a entrega. Ao terminar, anote o que deu retrabalho e otimize a esteira.

## Stack

- Node.js **>= 24.11**, ES Modules (`"type": "module"`)
- Electron **45** + Next.js **16** / React **19** (D-004); a arquitetura alvo está em `docs/tecnico/ARCHITECTURE.md`
- PostgreSQL **18** em Docker (`docker-compose.yml`, `127.0.0.1:5434`), **só para desenvolvimento e testes em localhost** (D-012)
- SQLite no `.exe` empacotado, em `app.getPath('userData')` (D-014); `src/db.js` usa só recursos comuns aos dois bancos
- Prisma ORM **7** com `@prisma/adapter-pg`; client gerado em `src/generated/prisma/` (D-011)
- Three.js (`three`, `@pixiv/three-vrm`) para o render 3D futuro; modelos `.glb` do Blender + MPFB2 (MakeHuman), otimizados com glTF Transform (D-057, D-058)
- Express **5** em `server.js`: transitório, sai quando a API for para route handlers do Next (D-013, proposta)

## Comandos

- `pnpm run dev:all` (ou `npm run dev:all`): banco no Docker, jogo na 5000, landing na 3000 e a janela do Electron com o jogo; fechar a janela encerra tudo
- `npm run dev`: servidor que reinicia só quando `server.js`, `src/db.js` ou `src/validate.js` mudam (o resto do app já tem recarga do Next; vigiar tudo entrava em laço com o `.next/`)
- `npm start`: servidor normal
- `npm run playtest`: joga partidas automáticas e confere física e equilíbrio (`docs/jogo/PLAYTEST.md`); rode depois de mexer em física ou regras
- `npm run estrategia [-- <partidas>]`: prova que a adaptação vence (quem lê o outro × quem só repete, bey fraca × forte, tipos com jogadores iguais); rode depois de mexer em regra ou número de combate (`docs/jogo/ESTRATEGIA.md`, D-142)
- `npm run beys:mecanismos`: leva `src/content/mecanismos.js` para a ficha de cada bey e para `docs/jogo/MECANISMOS.md` (D-254)
- `npm run beys:equilibrio [-- <partidas> <bey>]`: quanto o mecanismo de cada bey muda as chances dela; rode depois de mexer nele
- `npm run cenarios:equilibrio [-- <partidas> <cenário>]`: cada cenário é justo? CPU × bey parada e lado × lado; rode depois de mexer nas regras de um lugar (`docs/jogo/PLAYTEST.md`)
- `npm run assistir -- <p1> <p2> [arena] [nível]`: assiste a uma partida inteira de CPU × CPU na tela de verdade e grava fotos e diário em `temp/assistir/` (D-158); na página, `auto=1` faz o mesmo sem parar
- `npm run cpu:duelo -- --p1 <bey> --p2 <bey> --n1 <1-5> --n2 <1-5> [--log]`: duas CPUs batalham sem tela, com relatório do comportamento (`docs/jogo/IA.md`)
- `npm run art:personagens3d [-- <slug>]`: gera os personagens 3D no Blender + MPFB (`scripts/blender/`) e otimiza; precisa do Blender (`$BLENDER`, `PATH` ou `~/Tools/blender-*`) (D-059)
- `npm run art:personagens3d -- <slug> --corpo`: só o corpo, o rosto e o cabelo, de short branco, para validar antes da roupa (D-115); `corpo.py`
- `npm run art:novo -- <slug> "<Nome>" [--local]`: abre a ficha de um personagem 3D novo; `--local` deixa fora do git (D-084, D-085)
- `npm run art:personagens3d -- <slug> --rascunho`: o mesmo corpo sem textura e com uma pose, em cerca de 8 s, para acertar a forma (D-118)
- `npm run ajustar:rosto -- <slug> [--gravar]`: acha sozinho os números do rosto a partir das medidas do anime (D-118)
- `npm run medir:rosto -- <slug> [--corpo]`: proporções do rosto em termos de desenho (terços, cinco olhos), contra o anime e o cânone, e as do corpo com `--corpo`; rode antes de pedir nota (D-117)
- `npm run selo [-- <slug> <corpo|rosto|roupa|tudo>]`: selos de pronto dos personagens 3D; só o usuário dá ou tira, e a parte com selo não muda (D-124)
- `npm run art:fotos -- <pasta> <slug>=<rosto|cabeca|corpo|tronco|roupa|quadril|geral>`: fotografa os modelos sem abrir o Chrome, com o jogo no ar; `ETAPA=corpo` fotografa a prévia (D-128)
- `npm run art:cards`: cards da seleção em WebP sem perdas; as fotos de partida saem de `art:cards:fotos` (bladers), `art:cards:arenas` e `art:cards:beys` (D-133, esteira em `docs/projeto/PROCESSOS.md`)
- `npm run art:cards:feras [-- <fera>]`: foto de perto da fera 3D para o círculo do painel da batalha (D-137); depois, `art:cards`
- `npm run art:castigos [-- <castigo>]`: fotografa o que cada golpe faz com a rival, numa batalha de verdade (D-253)
- `npm run art:pontas [-- <bey>]`: fotografa a ponta mudando no modelo, na escolha e na luta (D-264)
- `npm run testar:controles`: aperta todos os comandos na batalha, com o jogo no ar (`-- aparelho` usa um DualShock 4 criado no Linux); para acompanhar, `/design-system/testar-controles` (`docs/tecnico/CONTROLLERS.md`)
- `npm run art:prova`: gera três bonecos de corpos diferentes (e quatro corpos sem roupa, D-119) e roda neles os testes do modelo; rode sempre que mexer em `scripts/blender/` (o CI não confere modelo, D-109)
- `npm run art:beys3d [-- <slug>]`: gera as beys reais em 3D, peça por peça (`scripts/blender/beys/`, D-088); prévia em `/design-system/beys-3d`
- `npm run beys:fila [-- pegar <sessão> | terminar <slug>]`: fila das beys 3D para várias sessões em paralelo (D-093)
- `npm run art:feras3d [-- <fera>]`: gera as feras bit em 3D, realistas (`scripts/blender/feras/`, D-095, D-099); prévia em `/design-system/feras-3d`
- `npm run art:videos-feras [-- <fera>]`: grava os 11 vídeos do ataque especial, um por fera (D-136), com o jogo no ar; prévia em `/design-system/feras-video`
- `npm run art:videos-feras:fotos -- <pasta> <fera>`: seis fotos de cada vídeo, para julgar antes de gravar (D-258)
- `npm run musicas -- <pasta>`: traz as músicas e os vídeos do usuário para o jogo, fora do git (D-246)
- `npm run audio:trilhas [-- <nome>]`: compõe os temas em rock, o toque de cada fera e as pancadas de metal (`scripts/trilhas.js`, D-239, D-250); precisa do ffmpeg, e depois `npm run art:sync`
- `npm run art:arenas3d [-- <arena>]`: gera a base cinza e os cenários do anime em 3D (`scripts/blender/arenas/`, D-127, D-129, D-132); prévia em `/design-system/arenas-3d`
- `npm run art:arenas3d:fotos -- <pasta> <arena> [vista ...]`: fotografa a prévia do cenário por todas as câmeras, sem abrir o Chrome (D-262)
- `npm run art:feras-bit [-- <chip>]`: melhora a arte original dos bit chips, só no PC do usuário (D-092)
- `npm run art:3d`: otimiza os `.glb` de `assets/3d/` (Blender/MPFB) para `public/3d/`, dentro do orçamento de GPU integrada (D-057, D-058; `docs/arte/ART.md`)
- `npm run equipe`: mostra as sessões do Claude ativas nesta pasta, o pedido e os arquivos de cada uma (D-090)
- `npm run empacotar [-- --pasta | --so-instalador]`: gera `dist/BeybladeArena-Setup.exe` a partir do último commit (D-266); no Linux precisa do Wine
- `npm run db:sqlite`: schema e client do SQLite do jogo instalado, a partir do principal (`docs/tecnico/DATABASE.md`)
- `npm test`: roda todos os testes (`node --test`, arquivos `tests/*.test.js`)
- `npm run db:up` / `db:down`: sobe/para o PostgreSQL no Docker (precisa do Docker Desktop e do `.env`, copiado de `.env.example`)
- `npm run db:migrate -- --name <nome>`: nova migração (dev); `npm run db:deploy`: aplica migrações pendentes; `npm run db:studio`: Prisma Studio
- Acesse em `http://localhost:5000`

## Estrutura

- `server.js`: rotas da API, handler de erro e inicialização na porta 5000
- `src/db.js`: as queries; escolhe `db-postgres.js` (desenvolvimento) ou `db-sqlite.js` (jogo instalado), com migrações em `prisma/sqlite/` (D-266)
- `src/game/aula.js` e `aula.jsx`: "Aprender a jogar" (D-267); `electron-builder.json` e `scripts/empacotar.js`: o instalador
- `prisma/schema.prisma` + `prisma/migrations/`: schema e migrações versionadas; `prisma7.config.ts`: configuração do Prisma
- `docker-compose.yml`: PostgreSQL; `.env` (fora do git) com credenciais e `DATABASE_URL`
- `src/validate.js`: validação de tudo que chega pela API (`parse*` retorna `{ value }` ou `{ error }`)
- `app/(jogo)/`: telas do jogo (título e menu principal, seleção, Arcade, Biblioteca (D-249) e batalha, D-144); `app/design-system/`: galeria do design system
- `electron/main.js`: janela do Electron (segurança em `docs/tecnico/SECURITY.md`); `scripts/dev-all.js`: o `dev:all`; `scripts/lib/vez.js`: fila do Blender, uma geração por vez
- `temp/` (fora do git): guia, fichas e placar de quem desenvolve cada personagem do elenco (D-103)
- `scripts/blender/`: geração dos personagens 3D (Python do Blender), com figurino em `figurino.py` (D-087), rosto em `expressao.py`, partes soltas em `soltos.py` e clipes extras em `poses.py` (D-089), e `personagens-3d.json`, `base-3d.json` (corpo e crânio de partida, D-109), `proporcoes.json` (crânio e corpo, com fontes), com o lançador padrão em `lancador.py` (D-061), as camadas de detalhe em `detalhe.py` (D-067) o caimento da roupa em `caimento.py` (D-073) e o balanço dela em `pano.py` (D-080), penteados em `cabelos.py` (D-084), acabamento da roupa em `acabamento.py` e peças pequenas em `adereco.py`, e lançador e bey em superfície dura com `mecanica.py` e `bey.py` (D-083); `public/3d/` com os `.glb` otimizados (versionados)
- `src/sim/` (simulação, sem DOM), `src/input/` (controle e teclado → `InputFrame`), `src/render/` (canvas, personagem 3D, sombreado de anime em `anime.js` (D-101), bey escondida até o lançamento em `bey-guardada.js` e `efeito-lancamento.js`, arena 3D em `arena-3d.js`, com `blader-3d.js` e `placar-3d.js`, D-134; batalha em `batalha-3d.js`, fim do duelo no céu em `roteiro-do-ceu.js` e `ceu-do-duelo.js` (D-255), `batalha-efeitos.js` e `fera-viva.js`, D-135; esqueleto e gestos das feras em `ossos-da-fera.js` e `gesto-da-fera.js`, D-203; duelo e modo supremo em `feras-solidas.js`, com as regras em `src/sim/duelo.js` e `suprema.js`, D-204 e D-205; fases da luta e última chance em `src/sim/virada.js`, D-206; zona de choque em `src/sim/zona.js` e `zona-3d.js`, D-209; trilho, redemoinho e paredão dos estádios em `src/sim/extras.js` e `extras-3d.js`, D-259; padrão de cada jogador em `src/sim/habitos.js`, D-260; ajuda de quem joga em `src/sim/assistencia.js`, D-265; ponta que muda no modelo em `ponta-3d.js`, com as posições em `src/content/pontas-3d.js`, D-264; cicatrizes no piso em `cicatriz-3d.js`, D-219; peças do cenário que tombam em `cenario-que-cai.js`, D-233; aura do blader em `aura-blader.js`, D-220; dragões deitados em `voo-do-dragao.js`, D-243; beys por cima dos efeitos em `beys-por-cima.js`, D-244; vídeos das feras em `cena-fera.js`, com `cenario-da-fera.js`; forma de cada golpe principal em `assinatura-3d.js`, D-207), `src/components/game/` (telas e HUD)
- `public/art/`, `public/audio/` e `src/content/beys.generated.json`: gerados por `scripts/sync-art.js` (fora do git)
- `tests/`: testes (`*.test.js`), incluindo os de regressão
- `.githooks/pre-push`: roda `npm test` antes de todo push (ativado por `core.hooksPath`)
- `src/generated/prisma/`: client gerado pelo `prisma generate` (**nunca versionar**)
- `pesquisa-bakuten/`: material de referência (imagens de terceiros); não usar no jogo sem verificar a licença
- `memory-ai/`: memória da IA (preferências do usuário, esteira, receitas, armadilhas, estado)
- `docs/`: documentação em subpastas; índice em `docs/README.md`

## Porta

- O **jogo** roda sempre na porta **5000** (dev server, preview e servidor de produção local); a **landing** (`site/`) roda sempre na **3000** (D-023).
- Fixe a porta explicitamente na configuração (ex.: `server.port: 5000` + `strictPort: true` no Vite, `PORT=5000` no Node/Express, `--port 5000` em CLIs). Não deixe cair para outra porta automaticamente se a 5000 estiver ocupada.

## Commits e push

- Durante o trabalho, faça commit e push para o GitHub a cada etapa concluída e funcionando (testes verdes).
- **Antes de cada commit**, revise `git diff --staged` e garanta que não sobe nada que não deva: `.env`, segredos e tokens, `data/` e arquivos `*.db*`, `node_modules/`, logs, arquivos pessoais. Adicione arquivos específicos em vez de `git add .` às cegas.
- Mensagens **sempre em inglês**, no padrão Conventional Commits: `tipo(escopo): descrição`.
  - Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
  - Escopos: `api`, `db`, `game`, `input`, `ui`, `docs`, `config`.
  - Descrição no imperativo, minúscula, sem ponto final. Ex.: `fix(input): apply deadzone before reading stick direction`.
- Um commit por mudança lógica.

## Regras de código

- ES Modules e prefixo `node:` nos módulos nativos (`node:fs`, `node:path`).
- Prefira recursos nativos do Node (`node:test`, `--watch`, `process.loadEnvFile`) a dependências novas; justifique qualquer dependência adicionada em `docs/tecnico/SECURITY.md`.
- Valide toda entrada da API em `src/validate.js` (allowlist) antes de usar ou gravar. Erros no formato `{ "error": "mensagem" }`, com o status HTTP correto.
- Banco **só pelo Prisma Client**; SQL manual só com `prisma.$queryRaw` em template literal (parametrizado), **nunca** `$queryRawUnsafe` nem concatenação. Várias escritas relacionadas vão em uma transação (`create` aninhado ou `$transaction`).
- Mudanças de schema via `prisma migrate dev` (migração versionada em `prisma/migrations/`); nunca edite uma migração já aplicada.
- Texto vindo do usuário (nomes de jogadores etc.) entra no DOM via `textContent`, nunca `innerHTML`.
- Game loop com `requestAnimationFrame` + timestep fixo; lógica de simulação separada da renderização.
- Gamepad: controle de referência é o DualShock 4 (mapeamento em `docs/tecnico/CONTROLLERS.md`); chame `navigator.getGamepads()` a cada tick (não guarde o objeto), trate slots `null`, aplique deadzone e mantenha o teclado como fallback.
- Textos da interface e mensagens de erro da API em português; código, nomes e commits em inglês.
- Siga o estilo do código existente: comentários curtos, só para explicar o porquê.

## Testes e regressão

- **Nunca esqueça (pedido do usuário):** todo problema ou bug resolvido, e toda funcionalidade que estava ruim e foi corrigida (ex.: "a ataque nunca vence a defesa", "a investida sai para qualquer lugar"), ganha um **teste de regressão** no mesmo commit da correção, para o mesmo problema nunca voltar. Comportamento de jogo e física também se testa: meça o comportamento (velocidade, distância, chance de vitória) e trave o resultado no teste.
- **Algo quebrou? Siga esta ordem:**
  1. Escreva um teste em `tests/` que **reproduz o erro** e confirme que ele **falha**.
  2. Corrija o código.
  3. Confirme que o teste agora **passa** e que `npm test` inteiro continua verde.
  4. Mantenha o teste para sempre (nome descreve o bug, ex.: `rejects deadzone above 0.9`) e anote a causa no doc do assunto, se não for óbvia.
- Toda funcionalidade nova com lógica (validação, pontuação, física, input) vem com testes.
- **Antes de todo push, os testes rodam automaticamente** pelo hook `.githooks/pre-push`. Se falhar, corrija antes de subir. **Nunca use `git push --no-verify`.**
- Se o hook não estiver ativo (`git config core.hooksPath` vazio), rode `npm install` ou `git config core.hooksPath .githooks`.
- Testes com `node:test` + `node:assert/strict`; a suíte padrão não depende do banco (nem do Docker); teste de integração usa um banco próprio (`beyblade_test`), nunca o de desenvolvimento; lógica do jogo testável sem DOM.

## Verificação

- Antes de dar uma tarefa por concluída: `npm test` verde e o app testado de verdade em `http://localhost:5000` (com DualShock 4 e/ou teclado), com o banco no ar (`npm run db:up`).

- Animação ou cena 3D nova ou alterada? Passe pela lista de conferência de `docs/personagens-3d/ANIMACAO.md` (D-063).
- **Mudou a aparência de algo? Valide sempre no localhost pelo Chrome do usuário (extensão)**: ele acompanha e dá instruções no processo. Personagens 3D: `http://localhost:5000/design-system/personagens-3d`.
- Personagem 3D mudou? Compare com a foto do personagem no Beyblade G-Revolution (fidelidade ao anime, D-100; nunca invente personagem), liste os principais pontos que destoam e corrija antes de concluir (D-060; passo a passo em `docs/arte/ART.md`).

## Documentação

Atualize no mesmo commit da mudança (e crie novos arquivos quando surgir um assunto sem doc):

- `docs/projeto/DECISIONS.md`: registro de decisões (ler sempre primeiro)
- `docs/projeto/PROCESSOS.md`: esteiras padrão (todo pedido, personagem 3D, card 3:4 com Gemini, bug, física) e aprendizados
- `docs/projeto/ROADMAP.md`: funcionalidades concluídas ou planejadas
- `docs/projeto/BEST_PRACTICES.md`: guia completo de boas práticas (leia antes de tarefas maiores)
- `docs/projeto/CI.md`: GitHub Actions (testes em Linux e Windows, builds, auditoria), Dependabot e próximos processos
- `docs/projeto/EQUIPE.md`: vários terminais do Claude trabalhando juntos, quadro automático e regras de divisão
- `docs/projeto/SKILLS.md`: skills e plugins do Claude Code disponíveis e recomendados, com o uso de cada um no projeto
- `docs/jogo/BEYBLADES.md`: catálogo, peças, lançadores e cálculo dos atributos
- `docs/jogo/GAME_FLOW.md`: telas da partida (personagem, bey, P2/CPU, arena, entrada, lançamento, batalha) e controles da batalha
- `docs/jogo/GOLPES.md`: golpes especiais por comando, com a tabela de todas as beys, e combos (D-143)
- `docs/jogo/PODERES.md`: o poder de cada fera em campo (cor, elemento, efeito e como responder) (D-148)
- `docs/jogo/ARSENAL.md`: os dez poderes de cada fera, comandos, regras com e sem a fera e equilíbrio (D-177, D-182)
- `docs/jogo/REACOES.md`: o que cada par de elementos forma quando se encontra (D-157)
- `docs/jogo/OBSERVACOES.md`: o que o agente observador viu nas batalhas automáticas e as demandas abertas (D-158)
- `docs/jogo/POSTURA.md`: inclinação, golpe por trás, montar na outra, borracha, disputa de força e traçado livre (D-151 a D-155)
- `docs/jogo/ESCOLA_DE_BLADERS.md`: o que as aulas da Escola de Bladers e o app da Burst ensinam e o que virou regra no jogo
- `docs/jogo/BATALHA_3D.md`: a batalha em 3D, do lançamento ao fim da rodada (fluxo, câmera, efeitos, fera em espírito, vídeos do especial, reservas)
- `docs/jogo/ESTRATEGIA.md`: o que cada jogada vence, fôlego, golpe manjado, medições e a pesquisa de física e imersão (D-142)
- `docs/jogo/LAUNCH.md`: lançamento automático, reto (Relâmpago) ou inclinado (Impetuoso) (D-135, D-138), e contrato com o sim
- `docs/jogo/MECANISMOS.md`: o mecanismo de cada bey (ponta escolhida, troca no meio da luta, mola, ímã), com tabela gerada (D-254)
- `docs/jogo/PESQUISA_DE_BEYS.md`: como pesquisar uma bey, fontes, grau de certeza e o que falta conferir
- `docs/jogo/BEY_BEHAVIOR.md`: comportamento na arena por tipo (ataque, equilíbrio, defesa, resistência) e aparência da arena estilo Burst
- `docs/jogo/CENARIOS.md`: lugares clássicos do anime (episódio, visual, regra) e os que já viraram estádio no jogo
- `docs/jogo/ESBOCOS_CENARIOS_3D.md`: esboço de cada cenário 3D, com o que aparece no anime (episódio e minuto) e o que é adaptação nossa
- `docs/jogo/PLAYTEST.md`: como testar jogando (playtest automático e na tela), princípios de física e o que já foi achado
- `docs/jogo/IA.md`: como a CPU raciocina, níveis, CPU × CPU por comando e pontos de melhoria
- `docs/jogo/PERSONAGENS.md`: personalidade (G-Revolution), bordões e golpes com fonte (EN, JP, PT-BR) e sugestões de falas e de perfil de CPU para os 10 personagens do elenco
- `docs/tecnico/CONTROLLERS.md`: DualShock 4, mapeamentos, Gamepad API
- `docs/tecnico/ARCHITECTURE.md`: estrutura, módulos, fluxo de dados
- `docs/tecnico/DATABASE.md`: schema, migrações, operação do PostgreSQL no Docker
- `docs/tecnico/SECURITY.md`: validação, exposição de rede, dependências
- `docs/arte/ART.md`: padrão visual dos SVGs, retratos e ícone
- `docs/arte/AUDIO.md`: sons sintetizados e receitas
- `docs/arte/DESIGN_SYSTEM.md`: identidade, tokens e componentes
- `docs/arte/CARREGAMENTO.md`: que tipo de espera pede qual indicador, onde cada um está e as dicas (D-150)
- `docs/personagens-3d/ANIMACAO.md`: regras de animação (12 princípios de Thomas e Johnston, da Disney) e de luz, com lista de conferência
- `docs/personagens-3d/ANATOMIA.md`: o que cada articulação faz, limites e como o script os respeita (D-082)
- `docs/personagens-3d/BOAS_PRATICAS_3D.md`: como modelar melhor e mais rápido, com a pesquisa e as fontes (D-118)
- `docs/personagens-3d/BEYS_3D.md`: beys reais em 3D, peça por peça, e arte original dos bit chips
- `docs/personagens-3d/FERAS_3D.md`: feras bit em 3D, kit de escultura, esteira e estado de cada uma
- `docs/personagens-3d/PERSONAGENS_3D.md`: Blender, gerador, orçamento e otimização dos personagens 3D
- `docs/referencias/REVERSE_ENGINEERING.md`: ROM de GBA de referência, descobertas e extração de dados/assets
- `docs/referencias/JOGOS_BAKUTEN.md`: elementos de tela que se repetem nos jogos de PS1, GameCube e GBA, com fontes, e onde cada um entrou (D-146)
- `docs/referencias/FEITOS_NO_ANIME.md`: elemento e feitos de cada bey no anime, com fonte, e a proposta de recriação (D-170)
- `docs/referencias/ATAQUES_NO_ANIME.md`: como cada ataque especial aparece no anime (tamanho, forma, cores, minuto do vídeo) e as medidas para o jogo (D-180)
- `docs/referencias/COMPARATIVO_JOGOS.md`: o que outros jogos têm na batalha 1 contra 1 e o nosso não, por prioridade (D-160)
- `docs/referencias/PS1.md`: jogo de PS1 (Bey Battle Tournament 2) como segunda referência, extraído fora do repositório
- `docs/referencias/NDS_METAL_FUSION.md`: jogo de DS (Beyblade: Metal Fusion) como referência de design de combate (controles, fluxo, vitória, medidores); extraído fora do repositório, sem usar beys/personagens
