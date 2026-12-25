# Anatomia: o que cada articulação faz

Regra do projeto (D-082): nenhuma pose passa do que um corpo consegue fazer. O teste `every joint stays inside what a body can do` confere todos os quadros de todos os clipes.

## Limites

Referência: homens de 9 a 19 anos, do estudo de amplitude articular do CDC (Soucie e outros, 2010). São **médias** de movimento sem carga; por isso o limite do teste tem folga.

| Articulação | O que faz | Referência (CDC) | Limite no teste |
| --- | --- | --- | --- |
| Joelho | dobradiça: só dobra para trás | flexão 142°, extensão 2° | -3° a 145°, até 8° de desvio lateral |
| Cotovelo | dobradiça: só dobra para a frente | flexão 148°, extensão 5° | -3° a 150°, até 10° de desvio lateral |
| Antebraço | gira a palma (rádio sobre a ulna) | pronação 80°, supinação 88° | 95° para cada lado, a partir do repouso do modelo |
| Punho | dobra; quase não gira | sem dado do CDC | 75° (limite nosso) |
| Tornozelo | dobra o pé para cima e para baixo; pouco de lado | 16° para cima, 53° para baixo | 50° no total (limite nosso) |
| Quadril | esfera: vai para todo lado | flexão 135°, extensão 18° | sem teste; os clipes ficam entre -28° e 95° |

A coxa de trás passa dos 18° de extensão em alguns quadros da puxada. O ângulo é medido em relação à bacia do esqueleto, sem descontar a inclinação dela, e fica dentro do que se vê numa passada.

## Como o script respeita isso

- `dobradica`: as duas partes do membro dividem o mesmo eixo. Antes, cada osso era apontado sozinho para o alvo, e o joelho dobrava de lado e até para a frente.
- `pernas_plantadas`: o joelho aponta para onde o pé aponta. Se a canela inclina demais para o tornozelo, o calcanhar sobe e o pé fica na ponta.
- `braco`: 70% do giro da palma fica no antebraço. Se ainda faltar, o cotovelo abre, como num braço de verdade.
- `misturar_braco`: entre duas poses, o cotovelo vai pelos próprios movimentos (dobrar e girar). Misturado como giro livre, dobrava 35° para o lado no caminho.
- Tênis: a sola dobra nos dedos (`ball_l`, `ball_r`), junto com o pé.

## Fontes

- [CDC: Joint Range of Motion Study](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html)
