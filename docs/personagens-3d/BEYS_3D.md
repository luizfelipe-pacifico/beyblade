# Beys reais em 3D

Cada bey do brinquedo é modelada peça por peça, em milímetros reais, e montada (D-088). A prévia fica em `http://localhost:5000/design-system/beys-3d`.

## Esteira

| # | Passo | Onde |
| --- | --- | --- |
| 1 | Reunir fotos de cada peça, de cima, de baixo, de lado e montada | Páginas da bey na Beyblade Wiki, abertas no Chrome. As capturas ficam fora do repositório, em `../beyblade-referencias/<bey>/wiki/` |
| 2 | Achar a escala | O disco é de zamac (cerca de 6,7 g/cm³): área na foto × espessura na vista lateral × densidade = peso conhecido. Isso dá os milímetros por pixel |
| 3 | Traçar | Contornos em pixels da foto, em `scripts/blender/beys/<slug>.json`. Peça com duas metades iguais: traçar uma e girar 180° |
| 4 | Gerar | `npm run art:beys3d -- <slug>`: adesivos (`scripts/lib/adesivos-bey.js`), peças (`gerar.py`, com as ferramentas de `pecas.py`), oclusão e otimização |
| 5 | Comparar | `node scripts/gerar-beys-3d.js <slug> --render <pasta>` fotografa cada peça do mesmo ângulo da foto (`conferir.py`) |
| 6 | Conferir na prévia | Montada, explodida, peça sozinha, brinquedo e anime, girando |
| 7 | Testar | `tests/beys-3d.test.js`: medidas, encaixe, orçamento e adesivos |

Atalhos da prévia: `?slug=`, `?modo=montada|explodida|chip|anel|disco|motor|base`, `?acabamento=brinquedo|anime`, `?vista=tresquartos|topo|lado|fundo`, `?girar=1`.

Orçamento: 75 mil triângulos e textura de 2048 por bey, porque ela é vista de perto e peça por peça.

## Arte original dos bit chips

A arte real de cada chip só existe no PC do usuário (D-092). O `.glb` versionado leva um desenho nosso; se houver arte local, o jogo a põe por cima ao carregar (`trocarChip` em `src/render/bey-3d.js`).

1. Recortar o adesivo num quadrado, com o círculo tocando as bordas e o nome embaixo: `assets-usuario/feras-bit/original/<chip>.png`. O nome é o do chip em `pesquisa-bakuten/pecas/bit-chip/`.
2. `npm run art:feras-bit [-- <chip>]`: amplia 4× com o Real-ESRGAN (modelo de anime), recorta o círculo e grava `public/3d/chips/`, com o índice de qual bey usa qual chip. Sem o Real-ESRGAN, só amplia.

Há arte para os 39 chips, das 45 beys. As fontes são as fotos da Beyblade Wiki. Pontos fracos, à espera de foto melhor:

- `draciel-emblem`: foto escura e borrada;
- `driger-emblem`, `gaia-dragoon-emblem`, `galeon` e `draciel`: originais pequenos ou de lado;
- emblemas MS: as letras miúdas saem deformadas da ampliação;
- `dranzer-g`, `dranzer-v` e `driger-g`: adesivo da versão coreana (SonoKong), com o nome em coreano.

## Estado

- **Dragoon G**: pronta para a nota do usuário.
- **Dranzer G**: fotos de todas as peças reunidas. Base e anel são azuis (a ficha da pesquisa diz base vermelha) e o Engine Gear é azul-claro. O anel e a base têm forma própria: `gerar.py` hoje só faz a geometria da Dragoon G e precisa separar o que é comum do que é de cada bey.
