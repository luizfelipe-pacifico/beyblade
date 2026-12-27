# Feras bit em 3D

As 11 feras bit do projeto em 3D (D-095), uma por uma. Prévia: `http://localhost:5000/design-system/feras-3d`, com `?fera=dragoon&aparencia=espirito&vista=rosto` para abrir direto num quadro. As abas do topo ligam personagens, beys e feras.

## De onde sai a forma

Da **fera do anime**: a arte dos bit chips em `assets-usuario/feras-bit/original/` (várias poses da mesma fera) e os quadros do anime em `pesquisa-bakuten/`. É figura de terceiros e o repositório é público, então a escultura fiel fica só no PC do usuário:

| | Escultura | Modelo | Git |
|---|---|---|---|
| Fiel ao anime | `scripts/blender/feras/local/<fera>.py` | `public/3d/feras-local/` | não |
| Desenho próprio (`idle.svg` e `dados.json`) | `scripts/blender/feras/<fera>.py` | `public/3d/feras/` | sim |

O gerador e a prévia preferem a fiel; `--publica` gera a outra. Faça cópia de segurança da pasta `local/`: o git não a guarda.

## Esteira

| Passo | O que fazer |
|---|---|
| 1 | Abrir lado a lado todos os chips da fera e listar o que a faz ser reconhecida (silhueta, pose, cabeça, cor de cada parte, arma) |
| 2 | Escrever `scripts/blender/feras/local/<fera>.py` com `ROSTO` (ponto que a câmera olha) e `fazer(tex)`, com o kit `escultura.py` e as pinturas de `tintas.py` |
| 3 | `npm run art:feras3d -- <fera> --render <pasta> --rapido` e olhar as cinco vistas ao lado dos chips |
| 4 | Corrigir silhueta primeiro, depois rosto, depois detalhe; gerar sem `--rapido` |
| 5 | Conferir na prévia: anime, realista, espírito, rosto, costas, respirando; sem erro no console |
| 6 | `node --test tests/feras-3d.test.js` |

## Como o kit funciona

- **Carne** (`Corpo`): tubos e bolas elípticos que se fundem num campo de distância (OpenVDB, dentro do Blender) e viram uma pele só. `k` é o quanto cada parte derrete na vizinha: 0,05 no ombro, 0,01 no dedo. `corte=True` escava (olho, narina).
- **Pintura:** cada parte tem uma função `(s, ang, p, n) → (cor, relevo)`: `s` vai de 0 a 1 no comprimento, `ang` é 0 nas costas e ±π na barriga. As cores se misturam onde as partes se fundem.
- **Relevo:** escamas e placas são esculpidas na malha densa e assadas em 4096 na malha leve, com rugosidade e sombra das dobras juntas em outra imagem.
- **Fios** (`Fios`): chifres, garras, dentes, espinhos e cabelo, com cor por vértice e um material por tipo.
- **Lâminas** (`Fios.laminas`): pelo ou escama solta em fileiras ao longo de um tubo.
- Metros, Z para cima, de frente para −Y. Orçamento: 170 mil triângulos (D-099).
- **Micro superfície** (`tipo` da `pele` ou de cada tubo): `escama`, `couro`, `pluma` ou `pelo`, mais fina que a malha, feita no shader da escultura na hora de assar. `grao` muda o tamanho.
- **Pelo** (`pelo=função(p, n)` → comprimento em metros): grava em cada vértice o atributo `_PELO` (direção × comprimento), e `src/render/pelo.js` desenha a pele em 26 camadas, cada uma um corte dos fios. Zero onde há armadura, olho e garra. `Cabeca.pelagem` já resolve o rosto.
- **Superfície dos fios** (`texturas.py`): pena com barbas e rachas, cabelo com pontas soltas, chifre com anéis e sujeira, ouro riscado, carne, membrana com veias e íris. O nome do material escolhe; `superficie=` força outra (`''` deixa lisa).
- **Olho** (`Fios.olho`): globo com córnea saltada e íris desenhada, dentro da órbita escavada.
- **Bichos** (`bichos.py`): pata, perna, cabeça de felino ou lobo, cabeça e garra de ave, músculos e costelas que aparecem sob o pelo.
- Uma fera por vez, com trava própria: na trava das beys ela esperava atrás de todas as sessões.
- Aparência de anime (`src/render/fera-3d.js`): dois tons a partir da luz que chega de verdade e contorno feito da própria malha virada do avesso, um pouco maior. A linha afina junto com a garra pelo alfa da cor do vértice.

## O que já deu errado

- Raio mínimo da carne aplicado aos fios: dente e mecha terminavam rombudos.
- Olho sem pálpebra parece bola colada: sobrancelha inclinada por cima, pálpebra embaixo e a órbita escavada.
- Pelo com trama quadriculada: a grade dos fios estava alinhada aos eixos; girada, some.
- Pelo branco estourado: sem raiz escura e sombra das dobras, a luz apaga a forma. O branco do bicho é cinza-claro quente, nunca `#fff`.
- Pelo preto e curto parece tecido pontilhado e cinza: fio com menos de 1 cm só mostra a ponta, e o reflexo da sala clareia o preto. Use 2 cm no corpo e deixe o `specularIntensity` baixo em `src/render/pelo.js`.
- Placa de armadura no material `fogo` vira palha, porque ele usa a textura de cabelo: armadura usa `superficie='metal'`.
- Pedra preciosa feita no material `olhos` ganha pupila: ela tem material próprio (`joia`).
- Quadrúpede em pé com os braços soltos parece gente fantasiada: o Wolborg voltou para as quatro patas.
- Mecha que sai na horizontal lê como pente: ela cai já no primeiro terço.

- Manchas de outra cor na palma e no joelho: partes sobrepostas na textura. Com `angle_limit` de 1,15 uma parte comprida se dobra sobre si mesma; o gerador mede e recusa.
- Faixas pretas: relevo mais alto que a folga do assado (`cage_extrusion`).
- Pontos pretos no meio das garras: o contorno precisa ficar atrás na profundidade.

## Na batalha (D-136)

As feras aparecem em espírito em cima da bey e nos 11 vídeos do ataque especial. O esqueleto é dado no jogo, não no Blender (D-203). Refez uma fera? Grave o vídeo de novo: `npm run art:videos-feras -- <fera>`. Detalhes em [`BATALHA_3D.md`](../jogo/BATALHA_3D.md#fera-em-espírito-e-vídeos).

## Esqueleto e gestos (D-203)

- `src/render/ossos-da-fera.js`: juntas nas medidas da escultura (x, y para trás, z para cima), por fera. O jogo as leva para o lugar do modelo pelo ponto do rosto (`ROSTO`).
- Pesos calculados ao carregar: quatro ossos por vértice, pela distância contada em grossuras do osso. Garra, chifre, dente e pena são peças inteiras, presas pela raiz; rabo e vela de asa dobram com os ossos deles.
- `src/render/gesto-da-fera.js`: gestos puros e testados, por tipo de corpo.
- Manias (D-213): `MANIAS` diz as de cada fera e `HABITO` como cada uma se faz. Na folha são as linhas `mania1` a `mania3`. Mania nova precisa mexer num osso que a fera tem e não dar tranco; o teste confere os dois.
- Asa que abre gira para baixo (Z negativo): com o sinal trocado, as asas da ave se cruzavam na frente do rosto.
- Prévia: `/design-system/feras-movimento?fera=driger&gesto=folha&linhas=corre,ruge,bote`. A folha mostra cada gesto quadro a quadro, a forma mais rápida de achar perna torta.
- Mexeu na pose da escultura? Acerte as juntas dela em `ESQUELETOS`.

## Pendente: ajuste fino das faces (D-102)

O usuário achou que as faces ainda não estão muito reais. Mexer só nelas, uma fera por vez, na vista Rosto da prévia. O usuário não apontou os pontos; esta lista é da IA, para começar:

- **Olhos:** pálpebra e canto do olho, em vez de um globo encaixado na pele; brilho e profundidade da íris.
- **Boca:** gengiva, lábio e céu da boca com mais forma; a língua parece uma peça solta e os dentes saem direto da pele.
- **Focinho e bico:** narinas, sulco do nariz e a junção do bico com a cara nas aves.
- **Ossos da cara:** maçã, sobrancelha e maxilar marcados; hoje a cabeça é lisa e arredondada, principalmente em Galeon, Driger e Draciel.
- **Bigodes:** pontas que dobram em gancho.

Onde mexer: `Cabeca` e `aguia` em `scripts/blender/feras/bichos.py`, `Fios.olho` em `escultura.py`, e a cabeça de cada `local/<fera>.py`.

## Estado

| Fera | Situação |
|---|---|
| As 11 | esculpidas fiéis ao chip e refeitas no kit realista (D-099); prontas para a nota do usuário |
| Dragoon do projeto (`--publica`) | versão do repositório, no mesmo kit |

## Dragões no ar e vídeos (D-243)

- `voo-do-dragao.js` muda a pose depois do gesto. A cauda é desenrolada osso por osso: cada um gira do rumo que tem na escultura para o rumo da onda, com o eixo da espiral como referência para não torcer a pele.
- `percurso-da-fera.js` dá posição, giro e passo em cada instante do vídeo; toda fera está parada antes do fôlego, porque o toque de entrada bate com o rugido aos 4,8 s.
- Os dragões param no alto e caem em pé (`POUSO`, D-258). Pedra, chão, neblina, poeira do impacto e acabamento do filme ficam em `materia-do-video.js`; o que é de cada lugar (musgo, neve, camadas, água) está em `PEDRA_DE`, em `cena-fera.js`.
- A primeira imagem de cada fera leva de 20 a 30 s (shaders); as outras, cerca de 0,1 s.
- Para conferir sem gravar: `QUADROS=0.6,1.9,3.3,5.2 PASTA=<pasta> npm run art:videos-feras -- <fera>`.
