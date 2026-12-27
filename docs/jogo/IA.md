# IA da CPU

Como a CPU joga (D-051). Código em `src/sim/ai.js`, puro e determinístico: lê o estado da partida e devolve um `InputFrame` por tick, como um jogador com controle. Tem o próprio sorteio com semente; não usa o da partida.

## Raciocínio

A cada "olhada" (o tempo de reação do nível) a CPU avalia a situação e escolhe uma **intenção**; entre olhadas, segue o plano. Apertos de mais de um tick (L1 + R1 da fera, ✕ + ○ do Engine Gear, toque de pulo e esquiva) viram um plano de alguns ticks. Ordem de prioridade:

0. **Ler o oponente (D-142):** com uma investida no ar, decide uma vez entre aparar e esquivar e espera a hora; guarda aberta, pune; guarda alta, pisa; carregando, interrompe com a rápida; golpe próprio manjado, troca. Conta o que o outro costuma fazer. Sem fôlego, respira. O valor `leitura` do nível diz com que frequência percebe. A barra que volta depois da fera vai para os golpes por comando (D-143).
1. **Fera bit**, com a barra cheia e no momento do tipo: ataque com o oponente perto; resistência com o giro baixo; defesa sob ameaça ou com giro baixo. Com ela em campo, o **ataque especial** na primeira boa chance, ou antes de ela ir embora (D-136).
2. **Engine Gear**, uma vez por rodada: com o giro abaixo de 60% ou para fechar contra um oponente fraco.
3. **Defender** (○) contra uma investida carregada chegando, se o escudo aguenta; abaixa antes de quebrar (escudo abaixo de 35%).
4. **Esquivar** (R1) se a investida chega e o escudo está quebrado ou fraco; a resistência também esquiva para fugir do contato.
5. **Carregar e investir** (✕) com o oponente perto: no nível alto, mira o crítico (espera o alvo ficar entre ela e a borda e solta no estalo); sem mirar, solta antes de encher.
6. **Embalar e mergulhar** (só a de ataque começa; qualquer uma mergulha com o embalo cheio, D-138): corre em volta juntando velocidade e, com 100%, desce no oponente mirando onde ele vai estar. Se erra e sobe para a borda, puxa de volta.
7. **Mover:** a ataque ronda perto da borda, longe dos bolsos ("sobe na rampa e mergulha", como no app da Burst); defesa, resistência e equilíbrio voltam para o fundo da tigela.

No lançamento, escolhe o ângulo pelo tipo: todos lançam reto, menos o equilíbrio, que mergulha (`cpuLaunchTilt`, D-138). A força é a mesma para todos.

Os alcances são frações da arena (`ALCANCE`), então a CPU enxerga igual em qualquer tamanho.

## Níveis (`NIVEIS`)

| Nível | Reação | Solta no estalo | Erro de mira | Ousadia | Defende a ameaça |
| --- | --- | --- | --- | --- | --- |
| 1 | 0,45 s | 15% | 0,6 rad | 35% | 30% |
| 3 | 0,25 s | 50% | 0,3 rad | 60% | 60% |
| 5 | 0,12 s | 88% | 0,08 rad | 80% | 90% |

A batalha usa o nível de `cpuNivel` (padrão 3). No treino o P2 é um boneco parado, sem IA.

## CPU × CPU, só por comando

`npm run cpu:duelo -- --p1 dragoon-g --p2 draciel-g --n1 5 --n2 3 --partidas 20 [--arena lago-baikal] [--log]` joga sem tela e imprime: vitórias e finais, quanto tempo cada CPU passou em cada intenção, investidas (e quantas no estalo), críticos, feras, Engine Gear, esquivas, escudos quebrados, o giro no fim das rodadas e **pontos de melhoria** (ex.: nunca soltou a fera, deixa o escudo quebrar demais, defende mais da metade do tempo). `--log` mostra o raciocínio da primeira partida, decisão por decisão, com o motivo. Não aparece no jogo.

## Medições (2026-10-25, 10 partidas cada)

| Confronto | Resultado | Observação |
| --- | --- | --- |
| Dragoon G (ataque, 3) × Draciel G (defesa, 3) | 0 × 10 | Esperado: ataque contra defesa só vence com jogo de elite |
| Dragoon G (5) × Draciel G (3) | 2 × 8 | Com o crítico, a ataque nível 5 já vence às vezes |
| Dranzer G (3) × Dranzer G (3) | 5 × 5 | Espelho equilibrado |
| Draciel G (2) × Driger G (4) | 8 × 2 | A defesa segura a ataque mesmo com nível menor |

## Medições na arena nova (2026-12-26, nível 3, 10 partidas cada)

| Confronto | Resultado | Rodada média |
| --- | --- | --- |
| Dragoon G (ataque) × Draciel G (defesa) | 0 × 10 | 42,4 s |
| Wolborg 4 × Draciel G | 8 × 2 | 62,7 s |
| Dranzer G × Dragoon G | 9 × 1 | 40,7 s |

## Medições com a estratégia (D-142)

Estão em [`ESTRATEGIA.md`](ESTRATEGIA.md) (`npm run estrategia`); as tabelas acima são de antes dela.

## Ponta e mola (D-254)

Do nível 2 em diante a CPU escolhe a ponta pelo tipo do rival: Resistência contra ataque, Ataque contra defesa e resistência, Equilíbrio contra equilíbrio (se a bey tiver essa ponta). Do nível 3 em diante escolhe o giro contrário ao do rival nas HMS. Na mola, aproveita a hora da trava conforme a `leitura` do nível, mas só abaixo de 65% do giro: antes disso a recuperação batia no teto e se perdia, e a Dragoon G caía de 16 para 8 vitórias em 36 contra a Dranzer G. Com a Dranzer V2, antecipa a troca se o outro tem menos de 35% do giro e ela tem mais.

## Pontos de melhoria conhecidos

- Fora da guarda, o pisão só sai para punir quem se abriu (D-209).
- O equilíbrio usa a mesma estratégia da defesa; poderia alternar ronda e centro conforme o oponente.

## Punir sem repetir e disputar a zona (D-209)

- Na abertura do outro, escolhe a jogada menos repetida que cabe no tempo: rápida, pisão ou cheia. Com tudo manjado, quase sempre guarda. Interromper também depende de a rápida estar fresca.
- Zona de choque: com o círculo no chão, ele é o alvo. A CPU chega na hora de acender, ronda dentro e, com a outra lá, entra batendo.
- Do nível 3 para cima, não solta golpe gasto: com a rápida manjada, segura até a cheia; com as duas, guarda.

## Com a fera em campo (D-198, D-201)

- Guarda a barra para a fera: só gasta em golpe com ela fora ou com o giro no fim.
- Espera a hora do golpe principal, em vez de soltar assim que pode.
- No ambiente do outro, corre em círculo longe do centro e pula os pulsos.
- Não usa furacão contra quem está preso ao chão.

## Silêncio e pontaria (D-212)

- **Buscar:** com 1,5 s sem lance forte (`FORTES`), quem tem mais fôlego vai atrás por até 2,4 s; empatadas, revezam a cada 3 s. Com precisão e a cheia fresca, chega carregando e solta no estalo.
- **Encostar antes:** a mais de `ALCANCE.certeiro` (0,34 da arena), quatro em cinco investidas erravam. Punir de longe virou "chegar perto antes".
- **Descanso:** com a outra também cansada, volta com 36% de fôlego, e não 55%.
- **Régua do vazio:** acima de 5 s. A 3 s contava como vazio o ritmo normal, que é um lance forte a cada 3 s.
