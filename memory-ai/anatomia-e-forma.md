# Anatomia e forma: o que funcionou

Limites das articulações em [`ANATOMIA.md`](../docs/personagens-3d/ANATOMIA.md); passo a passo do gerador em [`PERSONAGENS_3D.md`](../docs/personagens-3d/PERSONAGENS_3D.md).

## Cabeça

- **Comece pelo crânio real, não pelo desenho.** As medidas estão em `proporcoes.json`, com fonte. O anime só encurta o rosto.
- **Mandíbula:** a lateral desce quase reta da orelha até o canto do maxilar, a uns 62 a 75% da distância entre olho e queixo, com cerca de 90% da largura do rosto; dali afina até o queixo. A quina vista de frente é do **masseter**, não da bochecha.
- **Nuca:** o crânio acaba na altura do lóbulo, **mais alto** que a linha do maxilar, e entra no pescoço numa curva única. Descer reto deixa a cabeça quadrada.
- **Pescoço:** largo na base (trapézio), nasce na superfície do crânio.
- **Rosto tem planos:** sobrancelha, maçãs e boca saltam; órbitas, bochechas e têmporas afundam. O olho fica atrás da testa.
- **Nariz** nasce entre os olhos, logo abaixo da sobrancelha, e desce reto até a ponta. Começar abaixo dos olhos dá um caroço.
- Confira de perfil e **sem o cabelo**.

## Corpo

- Membro incha no músculo e afina na junta: o antebraço é mais grosso logo abaixo do cotovelo do que no cotovelo e no punho.
- Braço quase uniforme (D-097): cotovelo da largura do antebraço, bíceps só um pouco maior, e o meio do antebraço nunca menor que o pulso.
- O ponto mais saliente do peito é alto, logo abaixo do ombro. Nunca na altura do fígado.
- Peitoral é um leque: nasce no esterno e na clavícula e prende no braço, sob o deltoide. Nunca duas bolas no centro. O ombro tem topo.
- Costas em V discreto, com lombar levemente para dentro.
- Braço em repouso: cotovelo para fora e para trás, mão junto ao quadril.
- Dedos: mindinho com cerca de 80% do anelar.

## Mãos com objeto

- `pegada` dobra cada junta até a falange **encostar** no cabo; a ponta dobra uns dois terços da junta do meio.
- Palma para baixo no lançador, polegar vindo do outro lado. Objeto preso a um ponto calculado do dedo, nunca à palma.

## Roupa

- A roupa é a pele empurrada para fora, simulada como tecido e depois esculpida. Molde grosso e limpo, começando por fora do que está embaixo.
- Camisa é **molde**, não pele (D-094): apoia no ombro e no peito e desce reta até a barra, com folga. Não entra em vão nem desenha músculo.
- Peitoral masculino sob camiseta é **uma placa larga e plana**, de logo abaixo da clavícula até 10 cm do ombro, e dali o pano desce reto. Um único ponto alto, em qualquer altura, vira peito de mulher no 3/4. Sem sulco no meio.
- Abaixo da placa, a frente da camisa não recua mais que uns 10 mm até a cintura: o degrau de 2 a 4 cm lia como seio no 3/4 (pedido do usuário, 26/12).
- A lateral da camisa é uma linha só, da axila à barra, fechando uns 4%.
- Manga curta é um tubo de largura única; seguir o braço a estrangula acima da barra.
- Costuras (D-096): ombro, cava, lateral e manga se encontram na axila; nenhuma passa sobre o peito. A cava fica exatamente na divisa da cor da manga, sobre a junta do ombro (`plano_da_cava`, D-107): o usuário já corrigiu isso duas vezes.
- Cortes de cor (faixa, barra) **depois** do caimento; antes, saem em zigue-zague.

## Tênis

- Feito por seções, com proporções de tênis reais: bico redondo e baixo, mais largo a um terço, cintura estreita, gola que desce no tornozelo.
- A boca é cortada pela medida da perna, com acolchoado em volta. A sola dobra em `ball_l` e `ball_r`.
- Cabelo do elenco (pedido do usuário): antes de modelar, veja na foto se há franja, para que lado ele é penteado e quanto sobe. Daichi não tem franja e a sobrancelha é curta, longe do cabelo; Tala é todo para trás, com só dois fios na frente; Max tem franja só rente à testa e o resto para cima. Mecha colada no crânio parece cabelo amassado: ela sai da raiz para cima. Além do anime, procure na web imagens em 3D ou mais detalhadas do personagem.
