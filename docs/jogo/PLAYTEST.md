# Playtest: testar jogando e pensando em física

Como o jogo é testado jogando, para achar falhas básicas antes de o usuário achar (D-043). Os testes de `tests/` travam o que já foi resolvido; o playtest procura o que ainda ninguém viu. **Regra:** toda falha achada aqui vira correção **e** teste de regressão no mesmo commit (`CLAUDE.md`, "Testes e regressão").

## Princípio: a física manda

Antes de mexer em qualquer número, pergunte como um pião de verdade se comportaria. O jogo pode exagerar para ficar divertido, mas não pode inventar energia nem quebrar o que o jogador entende intuitivamente:

| Fenômeno | Como deve ser | Sinal de problema |
| --- | --- | --- |
| Conservação do momento | Num choque, cada bey recebe só a parte do impulso que cabe a ela (mais leve recua mais). O empurrão extra vem do giro e é limitado. | Uma bey sai do choque mais rápida do que a outra chegou. |
| Energia | Sem ponta, atrito e arrasto, a bola na tigela oscila sem ganhar nem perder energia (`tests/sim-bowl.test.js`). | Velocidade que cresce sozinha; bey que "acelera do nada". |
| Gravidade na tigela | O fundo puxa; quanto mais longe do centro, mais forte (rampa íngreme perto da borda). | Bey que corre como se a arena fosse plana. |
| Atrito | Gelo escorrega, areia freia; bey parada fica parada (atrito estático). | Bey parada que rasteja; gelo que freia igual ao chão. |
| Giro | Perde devagar girando à toa; perde muito nos choques; giro baixo bambeia. | Bey que para mais rápido sem bater do que batendo. |
| Tipos | Ataque rápida e de vida curta; defesa pesada e difícil de tirar; resistência longa no centro; equilíbrio no meio. | Um tipo que nunca vence, ou que vence sempre. |
| Colisão | Duas beys nunca se atravessam; ninguém atravessa a parede. | Sobreposição grande; bey ativa fora do raio da arena. |

## Playtest automático: `npm run playtest`

`scripts/playtest.js` joga partidas inteiras com jogadores roteirizados e confere tudo a cada tick:

- **Jogadores:** `nada` (só lança), `afobado` (investe a cada 1,5 s sem esperar a carga) e `preciso` (solta ✕ no estalo da carga cheia e só com o alvo perto: o melhor que dá para jogar, quadro a quadro).
- **Invariantes físicas, a cada tick:** número inválido (NaN), bey ativa fora da arena, giro fora de 0–1, velocidade acima de 2,5× o teto (choque e especial passam do teto por um instante; mais que isso é absurdo) e beys atravessadas (sobreposição acima de 15% do raio).
- **Expectativas de jogo:** a ataque afobada quase nunca vence a defesa (≤ 15%); repetir o golpe perfeito não garante a vitória (≤ 80%, D-142); parada, a defesa dura mais; o espelho fica perto de 50%; rodada com investidas entre 100 e 420 s (D-184); sem investidas, 200 s ou mais. Se a estratégia vence, quem mede é `npm run estrategia` ([`ESTRATEGIA.md`](ESTRATEGIA.md)).
- **Cenários:** o mesmo confronto em cada cenário do anime (`src/content/cenarios.js`).

Para testar valores sem editar o código: `TUNE='{"CRITICAL":{"damage":7}}' npm run playtest` (vale para qualquer tabela de `src/sim/constants.js`; o `cpu:duelo` aceita o mesmo). Uso: `npm run playtest` (20 partidas por confronto) ou `node scripts/playtest.js 40` para mais precisão. Sai com código 1 se algo ficar fora do esperado. As faixas são largas de propósito: o objetivo é achar o que fugiu muito.

Cuidado ao ler: o roteiro do P2 fica meio ciclo defasado no espelho. Dois roteiros idênticos no mesmo tick deixam a luta perfeitamente simétrica e empatam para sempre, coisa que duas pessoas nunca fazem.

## Playtest na tela (Electron)

Para o que só se vê jogando (animação, HUD, som, sensação), a batalha roda no Electron com teclas simuladas. Em desenvolvimento, `window.__batalha` expõe o estado da partida para o script posicionar as beys (ex.: forçar um choque contra o escudo) e conferir o resultado. Use janela `offscreen` para capturar mesmo com a tela bloqueada. Roteiro mínimo de cada sessão:

1. Início → abertura (pula com ✕) → Jogar → modos → seleção → batalha, sem erro no console.
2. Lançamento: escolher Reto ou Inclinado, confirmar; a contagem corre sozinha e as duas beys entram no giro máximo.
3. Batalha: investida mirando no oponente; estalo da carga; crítico de frente e para fora; escudo racha e quebra em duas pancadas; fera bit aparece em espírito e some no fim; L1 + R1 de novo passa o vídeo e o nome do golpe.
   Contra a CPU, as duas beys ficam sempre no quadro e "para cima" afasta da câmera.
4. Fim: resultado, revanche, histórico salvo.
5. Cada cenário: o chão do lugar aparece, a regra faz o que diz (gelo escorrega, parede alta não deixa sair).

## O que o playtest já achou

| Data | Achado | Causa | Correção e teste |
| --- | --- | --- | --- |
| 2026-12-26 | Com jogadores iguais, a Draciel G perdia de 24 × 0 para a Dranzer G | A lenta erra mais e ficava aberta o dobro do tempo | `firmeza` e `contragolpe` (D-142); `tests/estrategia.test.js` |
| 2026-12-26 | Ficar só girando vencia quem atacava | Quem batia perdia tanto giro quanto o alvo | `acertoLimpo` e `voltaLimpo` (D-142); `tests/estrategia.test.js` |
| 2026-12-26 | O lançamento inclinado batia na parede a cada pétala | A bey entrava com mais energia do que a altura da borda | Energia limitada à de 86% do raio (D-140); `tests/embalo.test.js` |
| 2026-12-26 | Upper quase nunca levantava | Só valia com a ponta exatamente na direção do choque | `PONTAS.piso`: toda batida pega um pouco da ponta (D-141); `tests/embalo.test.js` |
| 2026-12-26 | Pontas mais fortes encurtaram a rodada para ~30 s em alguns duelos | Sair da arena ficou fácil demais | Saída mais difícil e `PONTAS.forca` menor: 50 a 75 s entre CPUs |
| 2026-12-26 | Arena 35% maior (D-185): Draciel perdia de 12 a 0 da Zeus em 12 partidas | Em 40 partidas eram 8 vitórias, contra 11 antes: a bey menor na arena encosta menos | Peso da Draciel de 1,9 para 2 (14 vitórias em 40); `tests/estrategia.test.js` |
| 2026-12-26 | Todas as beys subiam para a parede | Pontas calibradas para a tigela antiga, mais funda na borda | `TIPS` refeitas para a arena de 850 mm (D-135); `tests/sim-bowl.test.js` |
| 2026-12-26 | Fera saindo várias vezes por rodada, com um vídeo em cada | A barra enchia rápido demais por choque | `specialPerImpact` menor: cerca de uma por rodada (D-136) |
| 2026-10-25 | Ataque com 0% contra a defesa | Sem forma de o ataque vencer a massa e o pouco recuo da defesa | Golpe crítico difícil (D-041); `tests/critico.test.js` |
| 2026-10-25 | Defesa jogada a ~3,5 m/s por um crítico | O crítico multiplicava o empurrão inteiro, criando energia | Empurrão limitado pelo momento (D-043); regressão em `tests/critico.test.js` |
| 2026-12-27 | 15 falhas: beys atravessadas, 6 m/s e ataque que não vence um boneco | Sobreposição de um tick só, que a parede desfaz; empurrões somados sem teto; golpe manjado sem quem o leia | A conferência exige 3 ticks seguidos, teto depois do choque e a regra da D-208 |
| 2026-12-27 | 6 falhas: repetir a investida vencia 100% e beys a 5,9 m/s | A zona de choque premiava o golpe manjado, e o empurrão dela somava por cima do teto | Golpe manjado não toma a zona, e o empurrão respeita o teto (D-209) |
| 2026-10-25 | Nenhum ring out em 48 rodadas | Ao baixar o ritmo, a velocidade de saída da arena ficou acima do teto de velocidade | Saída escalada com o ritmo (D-045) |
| 2026-10-25 | Espelho com um lado vencendo sempre | O roteiro deixava sempre o mesmo lado investir por último (contra-ataque pelas costas) | Quem fica defasado alterna a cada partida |
| 2026-10-25 | Bola de neve: quem perde giro primeiro perde sempre | Dano dependia demais do giro de quem bate | Peso do giro na força do golpe reduzido a 25% (D-053) |
| 2026-10-25 | Golpe de frente doendo como pelas costas | O lado do golpe era medido com a velocidade depois do empurrão | Medido antes do empurrão; regressão em `tests/fisica-giro.test.js` |
| 2026-10-25 | Espelho empatando para sempre | Roteiro do teste perfeitamente simétrico (não é do jogo) | P2 defasado no roteiro |

## Golpe repetido se mede contra quem joga

O playtest media a D-142 contra um boneco sem comando nenhum. Desde a D-208, quem larga o controle não lê golpe repetido e deve perder, então a medida passou a usar o `distraido`, que anda mas não responde (repetir vence 0%). Contra o boneco parado vale o contrário: quem ataca bem tem de vencer.

## Cada cenário é justo? (27/12/2026)

`npm run cenarios:equilibrio [-- <partidas> <cenário>]` joga, em cada lugar, a CPU nível 4 contra quem só deixa girar e a mesma bey com a mesma CPU dos dois lados. Com 40 partidas por lugar, nos 12 cenários de então: quem joga venceu de 38 a 40, e o lado esquerdo ficou entre 17 e 25, dentro do acaso para essa amostra.

As linhas "cenário" do `npm run playtest` **não medem equilíbrio**: são um ataque de roteiro, que não mira nem compensa o vento, contra um boneco parado. O 0/20 do terraço e o 1/20 do Baikal vêm daí.
