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
- **Relevo:** escamas e placas são esculpidas na malha densa e assadas (cor e normal, 2048) na malha leve.
- **Fios** (`Fios`): chifres, garras, dentes, espinhos e cabelo, com cor por vértice e um material por tipo.
- **Lâminas** (`Fios.laminas`): pelo ou escama solta em fileiras ao longo de um tubo.
- Metros, Z para cima, de frente para −Y. Orçamento: 75 mil triângulos.
- Uma fera por vez, com trava própria: na trava das beys ela esperava atrás de todas as sessões.
- Aparência de anime (`src/render/fera-3d.js`): dois tons a partir da luz que chega de verdade e contorno feito da própria malha virada do avesso, um pouco maior. A linha afina junto com a garra pelo alfa da cor do vértice.

## O que já deu errado

- Raio mínimo da carne aplicado aos fios: dente e mecha terminavam rombudos.
- Olho sem pálpebra parece bola colada: sobrancelha inclinada por cima, pálpebra embaixo e a órbita escavada.
- Mecha que sai na horizontal lê como pente: ela cai já no primeiro terço.

- Manchas de outra cor na palma e no joelho: partes sobrepostas na textura. Com `angle_limit` de 1,15 uma parte comprida se dobra sobre si mesma; o gerador mede e recusa.
- Faixas pretas: relevo mais alto que a folga do assado (`cage_extrusion`).
- Pontos pretos no meio das garras: o contorno precisa ficar atrás na profundidade.

## Estado

| Fera | Situação |
|---|---|
| Dragoon, Draciel | fiéis prontas para a nota do usuário |
| Dranzer, Black Dranzer, Driger, Falborg, Gaia Dragoon, Galeon, Griffolyon, Wolborg, Zeus | na fila |
