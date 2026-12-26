# A ficha: cada campo de `personagens-3d.json`

Quem confere é `scripts/lib/ficha-3d.js`. "Piloto" é o valor do Ravi, aprovado pelo usuário.

## Corpo

| Campo | Piloto | O que faz |
| --- | --- | --- |
| `altura` | 1,60 | Altura em metros, sem o cabelo |
| `corpo` | `age` 0,24, `muscle` 0,1, `weight` 0,22 | Macros do MPFB. `muscle` acima de 0,2 deixa forte demais; `proportions` 1,0 é o ideal atlético, não usar |
| `estilo.perna` | 1,13 | Comprimento da perna; perna longa é o que dá cara de anime |
| `estilo.ombro`, `tronco_largura`, `tronco_fundo` | 1,20, 0,82, 0,76 | Ombro fora do tronco, tronco estreito e raso. O usuário já recusou tronco largo |
| `estilo.braco_espessura`, `perna_espessura` | 0,80, 1,08 | Grossura dos membros |
| `estilo.mao`, `dedo`, `pe` | 1,05, 1,22, 1,10 | Mãos e pés um pouco maiores, como no desenho |
| `estilo.postura` | graus por osso | Endireita a coluna: orelha, ombro, quadril e tornozelo no mesmo prumo |

## Crânio

| Campo | Piloto | O que faz |
| --- | --- | --- |
| `cefalico` | `mesocefalo` | Comprimento da cabeça: `dolicocefalo` alongado, `braquicefalo` curto e largo |
| `facial` | `leptoprosopo` | Altura do rosto: fino, `mesoprosopo` médio, `euriprosopo` largo |
| `cabecas` | 6,4 | Altura em cabeças. 5 a 5,8 é criança; 6,4 a 6,6 é adolescente alto |
| `rosto` | 0,88 | Encurta o rosto, única licença de anime |
| `gonio`, `queixo` | 0,82, 0,27 | Largura do canto do maxilar e da ponta do queixo |
| `bochecha` | 0 | Bochecha de 0 (magra) a 1 (cheia); não é o maxilar |
| `pescoco` | 0,135 | Distância do ombro ao queixo em metros; sem isso o pescoço some |
| `avanco`, `fundo`, `nuca`, `topo` | -0,012, 0,98, 0,43, 1,1 | Cabeça para a frente, profundidade, quanto fica atrás da orelha, altura do topo |

## Aparência

| Campo | O que faz |
| --- | --- |
| `cores` | 30 cores. Escolha 7 (pele, cabelo, olho, principal, clara, calça, destaque) e gere o resto com `paleta()` |
| `cabelo.estilo` | `varrido` (para um lado), `espetado` (pontas em volta), `caido` (liso). `lado` -1 espelha; `comprimento` alonga |
| `cabelo.lado_raspado`, `riscos` | Lateral raspada e linhas |
| `cabelo.mechas` | Mechas avulsas: `[x da raiz, ângulo, x, frente, cima, largura]`, em meia largura do rosto a partir da orelha |
| `traje.manga`, `bermuda` | Onde a manga acaba no antebraço (0 a 1; negativo acaba acima do cotovelo, -0,42 no meio do bíceps) e quanto da coxa fica descoberto |
| `traje.gola` | `altura` 1 é gola alta, 0,45 é gola redonda; `ziper` |
| `traje.munhequeira`, `faixa_peito`, `emblema`, `divisas`, `listra_*` | Peças ligadas ou desligadas. Emblema: `'ondas'` ou traços próprios |
| `bey` | `laminas` (2 a 5) e `lamina`, o contorno de uma lâmina: `[fração da volta, fração do raio]` |
| `roupa.folga` | Quanto a roupa se afasta do corpo; camisa 0,55 |

## Ângulo da raiz da mecha

0 é a testa, 90 o topo, 180 a nuca. A ponta usa x para a esquerda do personagem, "frente" para onde ele olha e "cima" a partir da linha dos olhos.
