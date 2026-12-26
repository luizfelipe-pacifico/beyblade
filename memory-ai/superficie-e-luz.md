# Superfície, sombra e luz

## Camadas de detalhe, nesta ordem

1. **Forma** (malha): dobras, planos do rosto, músculos, recortes.
2. **Cor do tecido** pintada por código (`detalhe.py`): trama, manchas de uso, fios do cabelo.
3. **Mapa de normal** do mesmo desenho: a luz lê a trama.
4. **Cor de vértice:** sombra de contato nas dobras (40 raios), vale mais escuro que a crista, rubor na pele, raiz do cabelo escura.
5. **Luz e sombra projetada** no jogo.

| Superfície | Padrão | Rugosidade |
| --- | --- | --- |
| Corta-vento | ripstop | 0,74 |
| Bermuda | sarja em diagonal | 0,90 |
| Legging e munhequeira | canelado | 0,82 a 0,85 |
| Tênis | tela com furos | 0,70 |
| Cabelo | fios, com faixa de brilho quebrada | 0,46 |
| Pele | ruído leve | 0,62 |
| Plástico da máquina | grão fino e riscos | 0,26 a 0,40 |
| Cabo | pirâmides antiderrapantes | 0,58 |
| Metal | escovado, `metalness` 0,85 | 0,30 |

- Trama de 5 a 12 mm: mais fina que isso some no tamanho da tela. Nas peças mecânicas, relevo **baixo** (0,24 a 0,7): com 0,9 o plástico parecia pedra.
- Cabelo é mecha curva com textura de fios e dois fios soltos por mecha; espinho liso parece plástico.

## Superfície mecânica (D-083)

- Corpo é liso, máquina tem **aresta viva**: `quinas` separa a luz onde a face vira mais de 24°. Sem isso, chanfro nenhum aparece e a peça parece sabão.
- Todo canto tem chanfro estreito: é ele que pega o brilho.
- Profundidade de verdade: `vazada` recorta a placa e mostra engrenagem, parafuso e nervura no fundo; `relevo_polar` faz o mesmo em disco com lâminas.
- Empilhe três tons (corpo claro, detalhe colorido, grafite) mais metal. Grafite, não preto: preto não mostra forma.
- UV própria, projetada pelo lado de cada face.

## Luz

- Uma principal a 38° de lado e 38° de altura, preenchimento de 40%, recorte fraco por trás. Céu frio e chão quente, para o lado escuro ter volume.
- Sombreado de anime (D-101, `src/render/anime.js`): três tons, traço de 1,7 ponto de tela na cor escurecida da peça e, em volta, o filete na cor do jogador. A oclusão pintada entra pela metade (25% na pele): inteira, parece sujeira nos tons chapados. Rosto e cabelo tomam a luz de uma esfera, senão cada plano faz a própria mancha.
- A luz do jogo é suave de frente: relevo que só existe na malha some (nariz, bochecha). Reforce com sombra pintada leve.
- Julgue sempre pelo render do jogo; o do Blender é mais escuro.
