# Inclinação, contato e disputa

Regras das decisões D-151 a D-155 ([`DECISIONS.md`](../projeto/DECISIONS.md)). Os números ficam em `POSTURA` (`src/sim/postura.js`), `DISPUTA` (`src/sim/disputa.js`) e `BANK` (`src/sim/constants.js`). Testes em `tests/postura.test.js`.

## O que se vê e o que se faz

| Situação | O que acontece | Como responder |
| --- | --- | --- |
| Bey corre guiada ou acelera | Inclina para a frente e abre as costas | Soltar o direcional ou levantar o escudo endireita |
| Pancada por trás em quem está inclinada | Ela voa, quica no chão e perde giro no choque e na queda; quem bateu quase não sente | Virar de frente, defender ou esquivar |
| Cair em cima com o pisão, segurando o direcional | A bey fica montada por até 1,6 s; quem gira mais tira giro da outra | A de baixo sai com pulo, esquiva ou ataque |
| Montada com giro oposto e ponta de borracha | Drena mais, e parte do giro passa para quem está em cima | Só monte com mais giro: a mais lenta é sempre quem perde |
| Ponta de borracha inclinada bate | Empurra 30% mais. Com giros opostos, a mais lenta pega parte do giro da mais rápida | Bata nela antes de ela inclinar |
| Choque forte de frente | As duas podem travar por 2 s; quem tocar mais o ataque joga a outra longe | Perceber as faíscas e o tranco: a tela não avisa |

**Borracha:** nenhum anel do nosso catálogo tem borracha; ela está só nas pontas `grip` (Dragoon Grip Attacker, S, F, V2, GT, MS, MS Ultimate e Wolborg 2). Por isso a regra vale para a ponta que encosta quando a bey está inclinada.

## Disputa de força

Dura 2 s e só volta depois de 14 s; a rodada precisa ter 8 s. Vence quem tocar mais, com pelo menos 3 toques. Só o número igual empata e separa as duas (D-236). O botão fica sem efeito por 0,7 s depois, para ninguém investir sem querer. A CPU demora de 0,93 s (nível 1) a 0,25 s (nível 5) para perceber e toca de 3,5 a 7,3 vezes por segundo.

## Traçado por tipo e lançamento

| Tipo | Reto | Inclinado |
| --- | --- | --- |
| Ataque e equilíbrio (ponta larga) | Voltas por fora | Flor, cortando o meio |
| Defesa (ponta de bola) | Voltas por fora até perder a corrida | Desce em espiral e toma o centro; lá recebe 38% menos empurrão e devolve 30% a mais |
| Resistência (ponta fina) | Desce logo, porque quase não anda | Espiral até o centro; parada nele, gasta bem menos giro |

O lançamento é só o começo: mergulhar pelo meio repetidas vezes põe qualquer bey de ponta larga em flor, e guiar em volta do centro desfaz a flor.
