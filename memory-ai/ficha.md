# A ficha: cada campo de `personagens-3d.json`

Quem confere é `scripts/lib/ficha-3d.js`. "Piloto" é o valor de `base-3d.json`, o corpo e o crânio aprovados pelo usuário.

## Corpo

| Campo | Piloto | O que faz |
| --- | --- | --- |
| `altura` | 1,60 | Altura em metros, sem o cabelo |
| `corpo` | `age` 0,24, `muscle` 0,1, `weight` 0,22 | Macros do MPFB. `muscle` acima de 0,2 deixa forte demais; `proportions` 1,0 é o ideal atlético, não usar |
| `estilo.perna` | 1,13 | Comprimento da perna; perna longa é o que dá cara de anime |
| `estilo.tronco_altura` | 1 | Comprimento do tronco; criança do anime tem tronco curto e perna longa (0,86 no Daichi) |
| `estilo.ombro`, `tronco_largura`, `tronco_fundo` | 1,20, 0,82, 0,76 | Ombro fora do tronco, tronco estreito e raso. O usuário já recusou tronco largo |
| `estilo.braco_espessura`, `perna_espessura` | 0,80, 1,08 | Grossura dos membros |
| `estilo.mao`, `dedo`, `pe` | 1,05, 1,22, 1,10 | Mãos e pés um pouco maiores, como no desenho |
| `estilo.postura` | graus por osso | Endireita a coluna: orelha, ombro, quadril e tornozelo no mesmo prumo |

## Crânio

| Campo | Piloto | O que faz |
| --- | --- | --- |
| `cefalico` | `mesocefalo` | Comprimento da cabeça: `dolicocefalo` alongado, `braquicefalo` curto e largo |
| `facial` | `leptoprosopo` | Altura do rosto: fino, `mesoprosopo` médio, `euriprosopo` largo |
| `cabecas` | 6,4 | Altura em cabeças. 5 a 5,8 é criança; 6,4 a 6,6 é adolescente alto; 3,8 (o mínimo) é o baixinho cabeçudo do anime, como o Daichi |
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
| `traje.cachecol.afasta` | Metros que a cauda se afasta das costas, para não entrar na perna ajoelhada (Kai: 0,06) |
| `traje.bone.tira` | `false` tira a fita do boné que passa na testa |
| `rosto.marcas[].fina` | Marca grande que acompanha a bochecha; sem isso a pele atravessa |
| `cranio.nariz` | Quanto o nariz salta: 1 é o do gerador, 0,55 é o do anime |
| `cranio.maca`, `masseter`, `bochecha` | Osso da maçã, músculo do maxilar e bochecha cheia: rosto redondo de anime pede maçã e masseter baixos (0,2) e bochecha acima de 0,2 |
| `rosto.olho_x` | Meio do olho, em meias larguras de rosto (0,52 = padrão, juntos; 0,6 no Ray). Confira com `npm run medir:rosto` (D-117) |
| `cranio.boca_sobe` | Sobe a boca, e o nariz junto (0,16 no Tyson): rosto curto deixava a boca colada no queixo |
| `rosto.boca` | Largura da boca (1 = padrão, 1,2 a 1,3 no anime); ossos e abertura acompanham |
| `rosto.sobrancelha_compr`, `sobrancelha_largura` | Comprimento e grossura; no anime é maior (1,15 e 1,4) e colada no olho (`sobrancelha` perto de -0,12) |
| `rosto.sobrancelha: false` | Sem sobrancelha (Robert); os ossos dela ficam. Largura quase zero não serve: sobra um traço |
| `rosto.iris_fina` | Abaixo de 1, íris alta e estreita do anime (0,8) |
| `roupa.folga.caixa` | Jaqueta quadrada, afastada do corpo (0,14); a manga acompanha |
| `cabelo.achata` | Espessura das mechas: 0,62 é o padrão, 0,42 deixa a ponta chata e afiada |
| `cabelo.mechas[][6]` como `[x, frente, alto]` | Ponto que puxa o arco da mecha: ela sobe até perto dele e só depois cai (as duas da testa do Tala) |
| `rosto.orelha_ponta` | Orelha pontuda (0 por padrão) |
| `rosto.sobrancelha_x` | Leva a sobrancelha para fora (+) sem mexer no olho: comprida e centrada, as duas se juntam no meio |
| `rosto.sobrancelha_sobre` | `true` deixa a sobrancelha por cima do cabelo, como no Tala (D-125) |
| `cabelo.folha` | Mecha em forma de folha, larga no meio e com a ponta virada para fora: 0,14 é o valor aprovado na comparação com as realistas; sem ele, é cone (D-123) |
| `cranio.triangulo` | `true`: rosto do anime, da bochecha ao queixo em V contínuo (sem isso, `gonio` baixo cria um calombo na bochecha). Com ele, `gonio` e `queixo` não têm efeito: para afinar maxilar e queixo use um número, como 0,85 |
| `cranio.pescoco_fino` | Largura do pescoço acima dos ombros: 1 é o padrão, 0,76 no anime |
| `porte.coxa`, `porte.panturrilha` | Volume do quadríceps e da panturrilha (1 = padrão); confira com `--corpo` (D-115) |
| `porte.garganta_lisa` | Ligado por padrão (`false` desliga): no corpo sem roupa, a borda do tronco entra no pescoço, sem pele rasgada na garganta |
| `porte.costas` | Abertura das costas da cintura à axila e trapézio (1 = padrão, D-119) |
| `rosto.repouso` | Expressão de descanso (`serio` no Kai); sem isso, o sorriso de lado do `neutro` |
| `cranio.nariz_sobe` | Sobe só o nariz; sem ele, o nariz acompanha 0,7 de `boca_sobe` |
| `porte.cintura` | Largura da cintura (1 = padrão, pouco mais fina que o peito) |
| `cabelo.tranca.curva` | Balanço da trança comprida (0 = reta, 1 = curva em S) |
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
| `cabelo.topete` | Uma massa de cabelo da testa à ponta: seções `[x, y, z, meia largura, meia espessura]` (y negativo é a frente). Lista de listas faz degraus sobrepostos; uma massa só e redonda parece capacete |
| `cabelo.mechas[][6]` | 7º valor, opcional: quanto a mecha incha antes de dobrar (0,45 é o padrão) |
| `cabelo.testa` | Linha do cabelo: `[[lado de 0 a 1, altura], ...]` |
| `cabelo.reflexo` | Brilho desenhado na frente do cabelo: traços `[[x, z, largura], ...]`, na cor `reflexo` |
| `traje.rasgo` | Barra rasgada, em metros: `calca`, `jaqueta` e `lado` da perna rasgada; `sobe` levanta a barra da camisa inteira |
| `traje.abertura.vivo` | Metros da borda colorida (cor `faixa`) ao longo da abertura, cortada no próprio pano |
| `traje.calcado: 'alpargata'` | Sapatilha baixa, com o peito do pé à mostra |
| `traje.gola.fecha`, `decote` | Gola rente; decote rasgado cortado no próprio pano |
| `traje.aplicacoes[].liso` | `true`: a peça tem forma própria e não copia as rugas do pano (laço do Lee) |
| `traje.friso_cava_fora` | Metros (0,006) que o friso da cava fica para fora do ombro |
| `traje.friso_cava`, `barriga`, `canela_nua`, `colar` | Friso da cava em metros; pele na cintura sob a camisa curta; canela sem legging; colar (`sai`: metros para fora da pele) |
| `traje.calcado: 'velcro'`, `lancador: 'sino'` | Tira larga de velcro; lançador em forma de sino do Daichi |
| `cabelo.linha` | Linha do cabelo desenhada, com bicos ou dentes: `[[lado de -1 a 1, altura], ...]`. `tempora` é a altura do cabelo entre a testa e a orelha (0,02) |
| `rosto.inclina`, `cauda` | Canto de fora do olho mais alto (0,33 no Tala); traço do cílio que passa do canto |
| `rosto.brilho`, `boca_canto`, `sobrancelha_reta` | Tamanho do brilho do olho (1); cantos da boca para cima (+) ou para baixo (-); sobrancelha reta que sobe para fora |
| `traje.brinco_forma` | `triangulo` para brinco triangular nas duas orelhas (Lee) |
| `traje.calca.largura` | Abaixo de 1 é calça justa: o pano nunca passa para dentro da perna (D-128) |
| `traje.zonas` | `sem_braco: true` tira o braço da zona. Áreas de outra cor cortadas no pano: `z` a partir da barra, `x` e `x_baixo` (meia largura), `face`, `em`; ou `osso`, `t` e `graus` num membro (`arm` é a manga inteira) |
| `traje.alcas`, `talabartes`, `pontas`, `botoes` | Tiras sobre o ombro; cintos caídos no quadril; pontas soltas de tira; botões redondos (`sai` afasta o botão do pano, sobre um cinto; com `osso`, `t` e `graus`, vai num braço ou perna) |
| `traje.gola.raio`, `tiras` | Abertura da gola em pé (1); tiras com botões na gola |
| `traje.pelo.cheio` | Pele grossa ao longo da abertura da gola e da canela, em vez da rosca fina |
| `traje.riscos[].alto` | Metros que o risco fica acima do pano, para sobrepor um ao outro |
| `roupa.desgaste` | Manchas de uso no tecido: 1 é o padrão, 0,15 deixa a cor lisa do anime |

## Ângulo da raiz da mecha

0 é a testa, 90 o topo, 180 a nuca. A ponta usa x para a esquerda do personagem, "frente" para onde ele olha e "cima" a partir da linha dos olhos.
| `traje.recortes` | Peças de outra cor cortadas no pano: polígono convexo `pontos` `[x, altura sobre a barra]`, `cor`, `sobre`, `espelho`, `lado`. `abre: true` apaga as faces (fenda de verdade), e cada metade do casaco segue a sua coxa |
| `traje.cintura` | Casaco acinturado: `z`, `alto` e `aperta` (0,07). Só fecha os lados: fechando a frente, o peito parecia seio no 3/4 |
| `traje.saia_sino`, `saia_recua` | Quanto a saia do casaco longo abre até a barra (0,045) e recua, em metros |
| `traje.bico` | Barra em bico: `desce` na fenda (0,1 m) e `sobe` nos lados (0,03 m) |
| `traje.gola.frente`, `vivo`, `pe` | Placa de outra cor na frente da gola em pé (`abre` em graus, `cor`, `risco`); grossura do anel da base (0,065); raio do pé da gola (1,08; 0,9 esconde o pé dentro da jaqueta) |
| `rosto.sobrancelha_larguras`, `sobrancelha_dente` | Quatro larguras, da ponta de dentro à de fora (`[0.035, 0.1, 0.12, 0.02]`); quanto a ponta de baixo se abre (0,13): a de fora termina em duas |
| `cabelo.reflexo_forma` | Metade direita do brilho desenhado, em um contorno fechado `[[x, z], ...]`, do meio de baixo ao meio de cima; troca os traços de `reflexo` |
| `cabelo.linha` com dentes | Cada ponto vira um vértice da borda do cabelo: alterne alto e baixo para o ziguezague (Daichi, Lee, Tala) |
| `cores.olho_branco`, `iris_escura`, `traco_pele` | Opcionais: branco do olho, topo escuro da íris e traço de dentro da orelha; saem de `olho` e `pele_sombra` |
| `cores.sobrancelha` | Opcional: cor própria da sobrancelha, sem luz nem sombra; sai de `raspado` |
