# A ficha: cada campo de `personagens-3d.json`

Quem confere é `scripts/lib/ficha-3d.js`. "Piloto" é o valor de `base-3d.json`, o corpo e o crânio aprovados pelo usuário.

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
| `traje.vivo_barra.sob` | Metros (0,014) que a barra da jaqueta fica para fora: a faixa vira a camiseta aparecendo embaixo, não um vivo |
| `traje.punho_vira` | Largura da manga dobrada (0,2 = um quinto do antebraço); sem isso, punho fino |
| `traje.tiras` | Tira costurada ao longo do braço ou da perna: `osso`, `de`, `ate`, `graus` (90 é o lado de fora), `abre`, `cor` |
| `traje.cachecol.pano`, `largura` | Pano largo enrolado, aberto sobre os ombros, em vez de rosca; largura das caudas |
| `traje.bone.tira` | `false` tira a fita do boné que passa na testa |
| `rosto.marcas[].fina` | Marca grande que acompanha a bochecha; sem isso a pele atravessa |
| `cranio.nariz` | Quanto o nariz salta: 1 é o do gerador, 0,55 é o do anime |
| `cranio.maca`, `masseter`, `bochecha` | Osso da maçã, músculo do maxilar e bochecha cheia: rosto redondo de anime pede maçã e masseter baixos (0,2) e bochecha acima de 0,2 |
| `cranio.boca_sobe` | Sobe a boca, e o nariz junto (0,16 no Tyson): rosto curto deixava a boca colada no queixo |
| `rosto.boca` | Largura da boca (1 = padrão, 1,2 a 1,3 no anime); ossos e abertura acompanham |
| `rosto.sobrancelha_compr`, `sobrancelha_largura` | Comprimento e grossura; no anime é maior (1,15 e 1,4) e colada no olho (`sobrancelha` perto de -0,12) |
| `rosto.iris_fina` | Abaixo de 1, íris alta e estreita do anime (0,8) |
| `roupa.folga.caixa` | Jaqueta quadrada, afastada do corpo (0,14); a manga acompanha |
| `cabelo.achata` | Espessura das mechas: 0,62 é o padrão, 0,42 deixa a ponta chata e afiada |
| `cranio.triangulo` | `true`: rosto do anime, da bochecha ao queixo em V contínuo (sem isso, `gonio` baixo cria um calombo na bochecha) |
| `cranio.pescoco_fino` | Largura do pescoço acima dos ombros: 1 é o padrão, 0,76 no anime |
| `rosto.dentes` | Quanto dos dentes aparece com a boca aberta (1 é tudo, 0,45 no Tyson); a língua ocupa o resto |
| `traje.aplicacoes[].linha` | Cor do contorno desenhado em volta do bolso ou da aba |
| `traje.mangas_de_cor`, `raglan` | Manga na cor `manga`, cortada na junta do ombro. `raglan` (0,062 m do centro) leva a manga até a gola, como no Max |
| `traje.gola.ribana`, `v` | Gola de malha cortada no próprio pano: raio de dentro e de fora em metros ([0.095, 0.119]). `v` (0,085) faz o decote em V: duas retas até um bico no centro, com as costas redondas |
| `traje.vivo_cor` | Cor do vivo entre a gola em pé e a jaqueta |
| `traje.gomos` | Número de costuras horizontais da jaqueta acolchoada (4 no Tyson), no tronco e nas mangas |
| `traje.calcado` | `tira` (tira larga no lugar do cadarço), `sapatilha` ou `bota`; sem isso, tênis de cadarço |
| `traje.estojo: false` | Tira a bolsa do braço, que o anime não tem; os ossos dela ficam para os clipes |
| `traje.testeira.yin_yang` | Raio do símbolo desenhado na testeira, sobre a testa |
| `cabelo.fios` | Fios soltos em volta da mecha: 0 deixa a ponta limpa, como no desenho |
| `roupa.folga` | Quanto a roupa se afasta do corpo; camisa 0,55 |

## Ângulo da raiz da mecha

0 é a testa, 90 o topo, 180 a nuca. A ponta usa x para a esquerda do personagem, "frente" para onde ele olha e "cima" a partir da linha dos olhos.
