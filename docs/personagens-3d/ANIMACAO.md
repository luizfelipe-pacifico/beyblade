# Animação e luz: regras para tudo que se mexe em 3D

Regra do projeto (D-063): toda animação e toda cena 3D passa pelas listas abaixo antes de ser dada como pronta.

## De onde vêm

- **Os 12 princípios da animação** são de **Frank Thomas e Ollie Johnston**, animadores da Disney, no livro *The Illusion of Life: Disney Animation* (1981). Resumem o que o estúdio desenvolveu desde os anos 1930 ([Wikipedia](https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation)).
- **John Lasseter** levou os princípios para o 3D no artigo *Principles of Traditional Animation Applied to 3D Computer Animation* (SIGGRAPH, 1987). O resumo da [SIGGRAPH](https://education.siggraph.org/static/HyperGraph/animation/character_animation/principles/prin_trad_anim.htm) lista 11: falta o desenho sólido.
- **Luz não é um dos 12 princípios.** Ela entra na encenação, como forma de guiar o olhar. As posições e intensidades vêm da [iluminação de três pontos](https://en.wikipedia.org/wiki/Three-point_lighting).
- Não lidos: o livro, o artigo original de Lasseter e o capítulo *Storytelling Through Lighting*, de Sharon Calahan (Pixar, [SIGGRAPH 96](https://history.siggraph.org/wp-content/uploads/2021/08/1996-30-Contents-Pixel-Cinematography-A-Lighting-Approach-for-Computer-Graphics.pdf)), cujo PDF público só traz a abertura do curso.

A coluna "No jogo" é a nossa aplicação, não regra das fontes.

## Os 12 princípios

| Princípio | O que pede | No jogo |
| --- | --- | --- |
| Comprimir e esticar | Dá peso e flexão, sempre com o mesmo volume | Rosto e bey no impacto; nunca no esqueleto inteiro, que descola da colisão |
| Antecipação | Preparar antes de agir, para o olho acompanhar | Recuar o braço antes de erguer ou puxar o ripcord |
| Encenação | Uma ideia por vez, legível até em silhueta | Lançador fora do contorno do corpo |
| Direto ou pose a pose | Definir as poses principais e cuidar dos intervalos | Poses no script; conferir também os quadros do meio |
| Continuidade e sobreposição | As partes não param juntas: o quadril puxa, a ponta atrasa | Tronco, depois cabeça, depois antebraço, com 2 a 5 quadros de atraso |
| Aceleração e desaceleração | Mais quadros perto dos extremos | Curva suave; linear só para giro de bey |
| Arcos | Membros giram pela junta e desenham curvas | Girar ossos, não arrastar a mão em linha reta |
| Ação secundária | Reforça a principal sem disputar atenção | Cabelo, gola e rosto |
| Tempo | O número de quadros dá peso e intenção | Leve é rápido, pesado demora a arrancar e a parar |
| Exagero | Passar do real sem perder o equilíbrio | Passar da pose e assentar |
| Desenho sólido | Volume e peso, sem lados espelhados | Nunca as duas metades do corpo iguais |
| Apelo | Figura clara e com carisma | Silhueta própria por personagem |

**Parado não é congelado:** toda pose mantida respira ou desloca o peso.

## Luz e sombra

1. **Principal (key):** de 30° a 45° para o lado e de 30° a 45° acima da câmera. É a mais forte e define o desenho da sombra.
2. **Preenchimento (fill):** do lado oposto, mais suave, até metade da principal. Forte demais, achata; ausente, só em cena dramática.
3. **Recorte (rim):** por trás, separa o personagem do fundo sem clarear a frente. No jogo, é uma luz fraca por trás (`recorte`) mais o filete na cor do jogador.
4. **Olhar:** o maior contraste fica onde está a ação, normalmente rosto e lançador.
5. **Coerência:** uma luz principal só. Brilho dos olhos, sombra e arte 2D apontam para o mesmo lado (de cima, à esquerda).
6. **Profundidade (D-070):** no personagem 3D a sombra é projetada pela luz principal e a passagem é macia. O lado escuro ainda tem volume (céu frio, chão quente). Mancha solta é defeito de normal da malha, não de luz.

Os valores ficam em `LUZ`, em `src/content/personagens-3d.js`, e o teste confere os itens 1 e 2.

## Lista de conferência

- [ ] Dá para entender a pose só pela silhueta?
- [ ] O movimento grande tem antecipação, passagem do ponto e acomodação?
- [ ] Alguma parte chega atrasada, ou tudo para junto?
- [ ] A pose mantida continua viva?
- [ ] Os dois lados do corpo estão diferentes?
- [ ] Toda articulação está no limite do corpo ([`ANATOMIA.md`](ANATOMIA.md))?
- [ ] O pé não escorrega e a mão faz arco?
- [ ] Mão que segura algo está fechada em volta dele, com o polegar por cima, e o pulso na linha da força (D-069)?
- [ ] No grito e na alegria, a boca abre pouco, sem tomar o rosto (D-113)?
- [ ] A luz principal está na faixa e o rosto se destaca do fundo?
- [ ] Com movimento reduzido ligado, a pose ainda funciona?

## O que já foi aplicado

- `parado`: cabeça e antebraços atrasados em relação ao tronco e peso num lado só.
- Entrada na arena (D-134): a perna segue a distância andada e a passada é medida no modelo (`medirPassada`); freia antes de parar, e o segundo sai 0,3 s depois para os dois não serem espelho.
- `andando`: antebraço e cabeça atrasados em relação ao tronco.
- `preparo`: recuo antes de esticar o braço, passagem do ponto, mão que contorna em arco do estojo ao lançador, encaixe com um leve tranco e olhar na bey (D-068); só depois do encaixe o braço do lançador estica para a contagem (D-082).
- `lancar`: recuo curto, puxada que acelera, passagem do ponto; a bey quica ao cair. O lançador fica atravessado na frente do peito, palma para baixo, e o ripcord sai inteiro pelo lado (D-076, D-080).
- `assistindo`: punhos fechados na frente do peito, corpo para a frente, socos curtos fora de fase e olhar na bey (D-080).
- `lancar`: o corpo carrega, quadril, coluna e ombro abrem em sequência e o braço chega por último, atrás e acima; o joelho de trás fica no chão e a pose é segurada (D-074, D-082). Só depois o pé de trás dá um passo para assistir.
- Roupa: as barras atrasam em relação ao corpo, são sopradas no lançamento e assentam (`pano.py`, D-080).
- Braço em repouso: cotovelo para trás e para fora, mão junto ao quadril, palma para a coxa (`braco_solto`, D-075). Dobrar o cotovelo num eixo qualquer abre o antebraço para fora.
- Altura dos pés se mede em todo clipe parado: os dois no mesmo chão (`pernas_plantadas`).
- `comemorando`: agacha com os braços para trás, pula e abre os braços em V, passando do ponto (D-072).
- `festejando`: pulinhos em laço; as mãos descem ao agachar e sobem no pulo, atrasadas e em tempos diferentes.
- Luz principal a 38° de lado e 38° de altura, com preenchimento abaixo da metade.

## Lançamento básico de Burst: tempos medidos (D-080)

Vistos no navegador: [todos os lançamentos da 1ª temporada](https://www.youtube.com/watch?v=7JZ3-EAUU_g) e o [episódio 15 no canal oficial](https://www.youtube.com/watch?v=P-EV9KUi5No). Só o lançamento comum; os especiais, com pulo e giro, ficaram de fora.

| Momento | No anime | No jogo |
| --- | --- | --- |
| Puxada | ~0,1 s | quadros 6 a 11 (0,17 s) |
| Clarão no lançador | 0,1 a 0,25 s | 0,2 s |
| Anéis dourados | ~0,3 s | 0,38 s |
| Raios na cor da bey | junto com os anéis | 0,45 s |
| Faíscas | ~0,6 s | até 0,9 s, abrindo e sumindo |
| Pose segurada | sim | até o quadro 34 |

Os efeitos são função do tempo desde a saída da bey: o mesmo quadro sempre mostra a mesma imagem.

## Rosto, partes soltas e derrota (D-089)

- **Expressões:** a tabela está em `src/content/expressoes.js`; `src/render/expressao.js` move os ossos `face_*` por cima do clipe. Clipe novo precisa de `expressao` em `CLIPES`. A mandíbula abre no máximo 9 graus, no grito (D-113).
- **Partes soltas:** cabelo, rabo, trança, cachecol e abas da jaqueta aberta têm ossos `solto_*` com mola em `src/render/balanco.js`, uma linha de números por tipo. A camisa fechada segue animada no Blender (`pano.py`). O vento vem de `setExtras({ vento })`. Pano leve (cachecol) sobe com o vento e tremula, com a onda da raiz para a ponta e cada ponta no próprio tempo; trança pesa e pendula; cada tufo de cabelo tem a própria fase.
- **Surrado:** `src/render/surrado.js` pinta poeira e rasgos em qualquer roupa, sem textura nova.
- **Armadilha:** o exportador de glTF lê as propriedades do osso de pose. Gravadas no osso do esqueleto, elas somem e toda expressão sai igual.

Falta: movimento próprio da gola.
