# Animação

Regras e lista de conferência em [`ANIMACAO.md`](../docs/personagens-3d/ANIMACAO.md). Clipes a 30 quadros por segundo, escritos com o lançador na mão direita e **espelhados** ao gravar.

| Clipe | O que é |
| --- | --- |
| `parado`, `andando` | Repouso com respiração; passo preso à distância andada |
| `preparo` | Ajoelha, tira a bey do estojo, encaixa com o braço dobrado, trava, **estica o braço** e pega a alça |
| `pronto`, `pronto_inclinado` | Contagem. Só o lançador inclina, 18° de bico para baixo |
| `lancar`, `lancar_inclinado` | Puxada nos quadros 6 a 11; pose segurada até o 34 |
| `assistindo` | Punhos no peito, olho na bey |
| `comemorando`, `festejando` | Agacha, pula, braços em V longe da cabeça, pulinhos |

- **Base do lançamento** é a passada: canela da frente na vertical, joelho a 90°, joelho de trás no chão, canela e pé de trás ao longo do chão, ponta do pé apoiada e sola para trás.
- Joelho e cotovelo são **dobradiças** (`dobradica`). Entre duas poses do braço use `misturar_braco`; misturar giros livres dobra o cotovelo de lado.
- Lançamento é do corpo todo: quadril, coluna, ombro e por último o braço, que termina atrás e acima.
- Ripcord é uma régua rígida que sai inteira. Nada de linha.
- Roupa: 14 ossos com mola (`pano.py`), gravados no clipe; a barra sobe com a coxa.
- Antecipação, passagem do ponto e atraso das pontas em todo movimento grande.
- Lugar de mão em pose nova: em fração do braço, não em metros.
