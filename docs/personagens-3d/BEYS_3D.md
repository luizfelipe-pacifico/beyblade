# Beys reais em 3D

Cada bey do brinquedo é modelada peça por peça, em milímetros reais, e montada (D-088). A prévia fica em `http://localhost:5000/design-system/beys-3d`.

## Esteira

| # | Passo | Onde |
| --- | --- | --- |
| 1 | Reunir fotos de cada peça, de cima, de baixo, de lado e montada | Página da bey na Beyblade Wiki, aberta no Chrome (receita abaixo). Ficam fora do repositório, em `../beyblade-referencias/<bey>/wiki/`; discos em `../beyblade-referencias/discos/` |
| 2 | Traçar | `python3 scripts/blender/beys/tracar.py <foto> --recorte x0,y0,x1,y1 --cor peca\|vazio\|verde\|vermelho\|amarelo\|branco --previa <png>` extrai os contornos por cor. Disco de metal: `--limiar 2 --escuro 0.62`. Revise olhando a prévia; peça que se repete a cada meia volta: guarde só uma metade |
| 2b | Endireitar e ler em mm | `python3 scripts/blender/beys/retificar.py <foto> <saida.png> --centro x,y --raio r0,r1 --mm <mm por px> --giro <graus>` tira a inclinação da câmera pela própria simetria da peça (meia volta, ou `--ordem 4`) e põe uma grade em milímetros por cima: o contorno se lê direto na grade |
| 3 | Achar a escala | Disco pelo peso (zamac, cerca de 6,7 g/cm³) **e** pela vista lateral: as duas têm que bater. Anel pelo chip, que é igual nas beys do mesmo sistema: 8,3 mm de raio, adesivo de 7,1 a 7,3 mm |
| 4 | Escrever a bey | `scripts/blender/beys/<slug>.json` (medidas, cores, vistas), `<slug_>.py` (`fazer_anel`, `fazer_base` ou `PECAS`) e `scripts/lib/adesivos-<slug>.js`. Chip, disco e motor vêm prontos de `comum.py`. Modelo a copiar: `dranzer-g` |
| 5 | Gerar e comparar | `node scripts/gerar-beys-3d.js <slug> --render <pasta>` e `python3 scripts/blender/beys/lado_a_lado.py <fotos> <pasta> <png>`: foto à esquerda, modelo à direita. `vistas` na ficha põe a câmera no ângulo da foto |
| 6 | Corrigir | Listar o que destoa (tamanho, proporção, cor, detalhe), corrigir e gerar de novo, até o lado a lado bater em todas as vistas |
| 7 | Conferir na prévia | Montada, explodida, peça sozinha, brinquedo e anime, girando |
| 8 | Testar | `node --test tests/beys-3d.test.js`: roda sozinho para toda ficha nova. `medidas` na ficha é o que se mediu na foto, não o que o gerador imprimiu |

Atalhos da prévia: `?slug=`, `?modo=montada|explodida|chip|anel|disco|motor|base`, `?acabamento=brinquedo|anime`, `?vista=tresquartos|topo|lado|fundo`, `?girar=1`, `?ponta=<n>`.

Orçamento: 75 mil triângulos e textura de 2048 por bey, porque ela é vista de perto e peça por peça.

### Receita das fotos no Chrome

Na página da bey na Beyblade Wiki, com o JavaScript da extensão: pedir a lista em `/api.php?action=query&prop=images&titles=<página>`, os endereços em `prop=imageinfo&iiprop=url|size`, e cobrir a tela com um `div` fixo. Primeiro uma folha de contato com todas, para escolher; depois duas fotos por tela, e `screenshot` com `save_to_disk`. **Sem `scale`**: a captura reduzida salva a imagem reduzida. Recorte de cada foto: `(0, 137, 720, 675)` e `(721, 137, 1441, 675)`. Se o site pedir verificação de robô, pare e avise o usuário.

Nomes: `anel-topo`, `anel-fundo`, `base-fundo`, `base-3q`, `base-dentro`, `disco-topo`, `motor-3q`, `montada-topo`, `montada-lado`, `montada-fundo-3q`. O lado a lado casa a foto com o render de mesmo nome.

### Onde pesquisar (D-130)

A Beyblade Wiki é o começo, não o limite: use também a busca de imagens e outros sites que ajudem. As fotos ficam fora do repositório, e o endereço de cada uma vai anotado junto delas.

### Peças prontas para reaproveitar (D-121)

Muitas beys saíram do mesmo molde. Antes de modelar uma peça, veja se ela já existe aqui, aprovada: importe a função e copie as medidas dela na ficha.

| Peça | Onde está |
| --- | --- |
| Chip, disco e motor G (Engine Gear) comuns | `comum.py` |
| Motor Right EG | `driger_g.py` |
| Chip da linha GT e ponta CEW de metal | `dranzer_gt.py` |
| Discos Eight Balance, Eight Heavy, Eight Wide | `draciel_f.py`, `black_dranzer.py`, `dragoon_f.py` |
| Discos Ten Wide e Ten Balance | `dragoon_v.py`; `comum.py` com a ficha da `driger-v2` |
| Spin Gear direito e base Full Auto Clutch | `driger_f.py` |
| Spin Gear direito de eixo livre | `dranzer_s.py` |
| Spin Gear direito com esfera de metal | `draciel_f.py` |
| Spin Gear direito com trocador de três pontas | `black_dranzer.py` |
| Spin Gear esquerdo, com etiqueta | `dragoon_f.py` |
| Neo Spin Gear direito com ímã / com peso de metal (MW) | `driger_v.py` / `dranzer_v2.py` |
| Neo Spin Gear esquerdo | `dragoon_v.py`, `dragoon_v2.py` |
| Anel e chip do Howling Leo | `galeon_2_eg.py` |
| Ferramentas: cortar bolsos, crescer e recuar contorno, sentido horário | `cortar`, `crescer` em `dragoon_v.py`; `recuar`, `recortar` em `dragoon_f.py`; `horario` em `draciel_f.py` |

Adesivo novo: `scripts/lib/adesivos-mm.js` desenha em milímetros, com os mesmos eixos da peça (formas, degradês, letras em arco). Adesivo sobre cone: `sobre_cone`, em `driger_s.py`; sobre qualquer altura `f(x, y)`: `sobre`, no mesmo arquivo.

Bey irmã, só com outras cores: `PECAS` importado da outra, como em `dranzer_f.py`. Erro achado em uma peça se corrige no arquivo de origem, e todas as beys que a usam são geradas de novo.

### O que já deu errado

- Duas chapas no mesmo plano viram mancha preta na oclusão: separe por 0,05 mm.
- Parede de uma peça alta no mesmo contorno da chapa de baixo deixa triângulos pretos na lateral: aumente a de fora em 0,7%.
- Adesivo com contorno que sai da peça: recue 0,5 mm da borda.
- Peça de lado inclinado: `matriz=eixos(...)` ou `matriz=perfil(...)` em `pecas.py`, em vez de degraus.
- Cor da ficha da pesquisa pode estar errada (a base da Dranzer G dizia vermelho): vale a foto.
- Plástico cromado: em `cores`, `["plastico_prata", "#cor", 0.12, 1.0]` (rugosidade e metal); sem os dois últimos é plástico comum.
- Peça vista por baixo se espelha fácil: confira o lado das abas contra a foto (o motor da Black Dranzer saiu trocado).
- Várias lâminas iguais em um contorno só perdem faces: uma chapa por lâmina, sobre a faixa.
- Letra em arco: `raio` é a base da letra; some a altura antes de pôr outra palavra por fora.
- Chapa de contorno longo com furos pode fechar um vão e abrir outro (causa não achada): refaça as tampas com `tampar`, de `dranzer_s.py`.
- Duas faces no mesmo plano saem pretas: recue uma delas 0,25 mm.
- Ranhura sobre cone se faz em tiras; uma face só deixa vincos.
- Foto inclinada se corrige pela simetria de meia volta, e o chip precisa terminar redondo; sem conferir isso, o contorno sai uns 3% torto.
- As fotos "Dranzer S … e.jpg" da wiki são da versão Burst: não servem de referência.
- Letra moldada (o "R" do Spin Gear) fica em pé com a ponta para **baixo**; em foto com a ponta para cima ela aparece virada (a da Draciel F saiu invertida e pequena).
- As travas da base soltas saltam uns 2 mm para fora: meça pela foto da bey montada.
- Foto lateral de perto engana na altura: desconte a perspectiva antes de medir.
- Ao capturar foto pelo Chrome, tire o cursor de cima da peça.
- Material novo `plastico_<cor>` precisa da cor de anime em `ACABAMENTOS_BEY` (`src/content/beys-3d.js`); o teste cobra.

## Peças que se mexem (D-264)

A ponta que muda é um objeto próprio no `.glb`, com o nome `<peça>_<parte>` (`base_ponta`, `nucleo_roda`). No Blender, `p.movel('ponta', objeto)` a tira da peça; `src/content/pontas-3d.js` diz onde ela para em cada modo; `src/render/ponta-3d.js` anima. O modelo sai do Blender no modo cuja posição está vazia (`{}`) na tabela.

| Bey | O que se mexe | De onde veio |
| --- | --- | --- |
| Dranzer F, Black Dranzer | a roda das três pontas gira 120° | fotos do trocador |
| Dranzer V2 | a ponta fina recolhe 3,1 mm no colar, e a bey desce | texto da wiki; a medida é a que deixa a ponta rente |
| Dranzer S | a capa gira e sobe, e o metal aparece | duas fotos da edição dourada, uma em cada modo |
| Dranzer MS | a ponta fina sai 1,8 mm do anel plano ou some nele, e a alavanca anda | duas fotos do núcleo; a saída foi aumentada a pedido do usuário |
| Dranzer V | o eixo sai, vira e volta | texto da wiki |
| Dragoon V2 | a bey abre e o disco vira | texto da wiki |
| Draciel V2 | os suportes das esferas deitam para fora | fotos dos dois modos |
| Draciel Metal Ball Defenser | as esferas correm pelas fendas | foto com uma em cada ponta; o caminho é nosso |
| Driger F | os pesos se recolhem e o eixo para de girar com o corpo | texto da wiki; os pesos são adaptação nossa |

`npm run art:pontas -- <bey>` fotografa a troca numa batalha de verdade; na prévia, `?ponta=<n>` e os botões "Ponta".

- O teste mede a ponta em cada modo: precisa tocar o piso a menos de 0,12 mm. O que ela sobe entra em `desce`.
- Grupo em volta do nó, nunca mexer no nó: a compressão do `.glb` guarda a escala nele.
- Ponta trocada não se via da câmera da luta nem de perto dela; por isso o quadro do painel.

## Várias sessões em paralelo (D-093)

A fila diz quem faz o quê; ninguém repete bey.

1. `npm run beys:fila -- pegar <nome da sessão>` (com `--chrome` se a sessão tem o navegador e vai capturar as fotos).
2. Faça a esteira acima inteira para essa bey.
3. `npm run beys:fila -- terminar <slug>` e pegue a próxima. Travou de verdade? `soltar <slug>` e diga o motivo.

Regras de cada sessão:

- **Arquivos seus:** só `<slug>.json`, `<slug_>.py`, `adesivos-<slug>.js`, `public/3d/beys/<slug>.glb` e as fotos dessa bey. Em `src/content/beys-3d.js`, só acrescentar a cor de um plástico novo.
- **Não mexa** em `comum.py`, `pecas.py`, `gerar.py`, testes e docs: peça à sessão que coordena. Precisa de outra forma de chip, disco ou motor? Escreva no seu `<slug_>.py`.
- **Não faça commit nem push**: a sessão que coordena confere cada bey contra as fotos e commita. Exceção (D-130): sessão que trabalha sozinha faz commit e push ao terminar cada bey, só dos arquivos dela.
- O gerador roda um Blender por vez e espera a vez sozinho. Não abra outro servidor: a porta 5000 já está no ar.
- **Fidelidade:** primeiro o brinquedo real, depois o anime; só o que não aparece em nenhum dos dois se completa, pelo mais provável (peça de bey da mesma geração), e fica anotado na ficha.
- Nota do usuário esperada: 9 ou mais. Bey pela metade não é `terminar`.

## Arte original dos bit chips

A arte real de cada chip só existe no PC do usuário (D-092). O `.glb` versionado leva um desenho nosso; se houver arte local, a prévia a põe por cima ao carregar (`trocarChip` em `src/render/bey-3d.js`).

1. Recortar o adesivo num quadrado, com o círculo tocando as bordas e o nome embaixo: `assets-usuario/feras-bit/original/<chip>.png`. O nome é o do chip em `pesquisa-bakuten/pecas/bit-chip/`; um arquivo com o slug da bey vale só para ela (a Wolborg 2 tem o lobo da Wolborg 4 com a borda roxa).
2. `npm run art:feras-bit [-- <chip>]`: amplia 4× com o Real-ESRGAN (modelo de anime), recorta o círculo e grava `public/3d/chips/`, com o índice de qual bey usa qual chip. Sem o Real-ESRGAN, só amplia.

Há arte para os 39 chips, das 45 beys. As fontes são as fotos da Beyblade Wiki. Pontos fracos, à espera de foto melhor:

- `draciel-emblem`: foto escura e borrada;
- `driger-emblem`, `gaia-dragoon-emblem`, `galeon` e `draciel`: originais pequenos ou de lado;
- emblemas MS: as letras miúdas saem deformadas da ampliação;
- `dranzer-g`, `dranzer-v` e `driger-g`: adesivo da versão coreana (SonoKong), com o nome em coreano.

## Estado

- **Dragoon G**: pronta para a nota do usuário.
- **Dranzer G**: pronta para a nota do usuário. Aproximações: o topo do motor e o miolo da base (peça desmontada) têm menos detalhe que o brinquedo, e os dentes da trava da base são mais rasos.
- **Wolborg 4**: aprovada contra as dez vistas; anel cromado pela ficha.
- **Draciel G**: aprovada contra as sete vistas, depois de uma volta (contorno do anel, adesivos traçados da foto, cúpula da base).
- **Driger G**: aprovada contra as nove vistas; as garras do anel passam do disco.
- **Gaia Dragoon G**: aprovada contra as dez vistas. O disco segue a espessura da foto (3 mm), que não fecha com os 16,4 g da wiki.
- **Falborg 2**: aprovada. Nunca virou brinquedo: a referência são os quadros do anime (episódio 35) e um do mangá; disco e motor completados com peças da Dranzer G.
- **Zeus**: aprovada contra as três vistas montadas e a vista explodida da caixa; não há foto de lado, então as alturas vêm da caixa.
- **Galeon 2 EG**: aprovada contra as duas fotos do anel, os quadros do anime, o disco e o motor.
- **Draciel V**: aprovada contra as fotos de cada peça e montada.
- **Draciel V2**: aprovada contra as treze vistas; o Fin Tector sai nas duas cores de adesivo das fotos.
- **Dragoon V**: aprovada contra as dez vistas.
- **Dragoon V2 High Power Custom** (versão de controle remoto): aprovada contra as dez vistas.
- **Dragoon V2**: aprovada contra as quinze vistas, com o Magne Weight Disk nos dois polos.
- **Dranzer V**: aprovada contra as treze vistas; a ponta sai com o lado plano para baixo, como na foto lateral.
- **Dranzer V2**: aprovada contra as oito vistas, com o Cross Surviver.
- **Driger V**: aprovada contra as oito vistas, na versão branca com os adesivos completos.
- **Galeon 2**: aprovada contra as quinze vistas, com fotos do brinquedo e quadros do anime.
- **Driger V2**: aprovada contra as dezesseis vistas; a edição vermelha tem a mesma peça e serviu para medir. O fundo do Spin Gear é o da Dranzer V2.
- **Gaia Dragoon V**: aprovada contra as oito vistas. As quatro lâminas do Sub-AR são placas separadas sobre a faixa: em um contorno só, a malha perdia faces em algumas.
- **Black Dranzer**: aprovada contra as doze vistas. Tem as peças da Dranzer F em outras cores: cor e adesivos do anel vêm da foto dela; formas e adesivos da base, das fotos da Dranzer F.
- **Draciel F**: aprovada contra as treze vistas. O fundo do anel e as duas esferas da base seguem a edição Crystal, transparente; falta a mola de arame do motor.
- **Draciel S**: aprovada contra as treze vistas; a edição dourada, do mesmo molde, serviu para as alturas. Reusa peças da Draciel F.
- **Dragoon F**: aprovada contra as quinze vistas. O interior da base e o fundo do anel seguem a edição Neo Crystal, transparente; o anel sai alinhado, embora no brinquedo gire com folga.
- **Dragoon S**: aprovada contra as doze vistas, com as edições azul e preta do mesmo molde. Disco e Spin Gear são os da Dragoon F; o adesivo da base diz mesmo "DRGOON".
- **Dranzer F**: aprovada contra as doze vistas. Mesmo molde da Black Dranzer: as duas usam as peças de `black_dranzer.py`, com o motor remedido aqui (o da Black Dranzer saía espelhado).
- **Dranzer S**: aprovada contra as treze vistas. Disco da Draciel S; motor visto só em uma foto da edição transparente; vistas de lado e por baixo em 3/4 vêm da edição dourada, do mesmo molde.
- **Driger F**: aprovada contra as catorze vistas. Disco da Draciel F; os pesos da embreagem estão na posição aberta e o fundo do anel é liso, porque só há uma foto dele. Dela saiu a correção do "R" do motor da Draciel F.
- **Driger S**: aprovada contra as doze vistas, com a edição dourada do mesmo molde para as alturas. Chip e capa da Dragoon S, Spin Gear da Draciel S, disco da Black Dranzer.
- **Griffolyon**: anel lido em um quarto e repetido quatro vezes; base própria, com o Spin Gear preso; disco da Draciel F. A janela da base e os pinos foram conferidos por cima e por baixo.
- **Dranzer GT**: anel lido em um terço e repetido três vezes; motor Right EG da Driger G por dentro, com a ponta CEW e os ganchos azuis da foto. Alturas descontadas da câmera, que olha uns 9 graus de cima.
- **Dragoon GT**: anel lido em um quarto e repetido quatro vezes; disco da Dragoon V, chip da Dranzer GT, motor da Dragoon G por dentro, com o copo de metal e a ponta azul próprios.
- **Linha HMS** (`hms.py`): chip, discos Circle e Running Core são comuns às seis beys; só o anel é próprio. A escala sai da espessura do Circle Wide (5,1 mm na [HMS Database](https://sites.google.com/view/hmsdb/weight-disks/common-weight-disks)), que dá 38 mm ao disco. Sem base: o disco não toca nada embaixo.
- **Dragoon MS**: anel em um quarto repetido quatro vezes, plástico sobre moldura de zinco com quatro alavancas.
- **Dragoon MS Ultimate Version**: o plástico da Dragoon MS sobre outra moldura de zinco; `fazer_anel` da MS recebe a moldura como parâmetro.
- **Dranzer MS**: meio anel repetido uma vez, com os pontos em coordenadas da foto e o `centro` na ficha; `fazer_cubo` serve aos anéis de cubo de zinco.
- **Driger MS**: meio anel; as fotos são escuras, a de catálogo confere a posição do chip.
- **Draciel MS**: um quarto de anel repetido quatro vezes; `inclina` desce asas e braços com a distância do eixo, e cada peça tem o seu `chao` para as faces de baixo não coincidirem (manchas pretas).
- **Gaia Dragoon MS**: engrenagem de zinco por baixo do plástico; o Circle Heavy é um sino fundo, com a borda abaixo do cubo. O gerador das beys entra na fila de memória do Blender (`scripts/lib/vez.js`), a mesma dos personagens.
- **Master Dragoon**: um terço de anel repetido três vezes; as asas são uma parede em crescente (`asa` em `master_dragoon.py`, com alturas por ângulo). `scripts/lib/adesivos-sg.js` tem o selo de chip com a nossa fera e o rótulo da Right SG para as últimas Spin Gear.
- **Dragoon Grip Attacker**: anel e base são um quarto repetido; os painéis da base são peles sobre o cone (`relevo` em `dragoon_grip_attacker.py`), com as covinhas na própria altura.
- **Draciel Metal Ball Defenser**: moldura de oito lados pelo torno (`oito_lados`) e abas inclinadas; as duas bolas de aço são modeladas dentro das fendas da base.
- **Gaia Dragoon**: meio anel repetido a 180 graus; as saias descem da crista com `casca` (`gaia_dragoon.py`), o Sub-AR é translúcido (`subanel.alfa`) e as quatro bolas de aço ficam dentro dos copos da base.
- **Galeon**: meio anel repetido a 180 graus; o Sub-AR, solto no brinquedo, fica parado na posição da foto, em volta de uma gola do anel (`gola`) que desce até o disco.
- **Wolborg 2**: um terço de anel repetido três vezes; é uma bey alta (27,7 mm), porque a Defense Grip Base 2 e o eixo de rolamento somam 18 mm.
- **Falborg**: nunca saiu como brinquedo; veio da arte da Takara, do jogo de GBA e do anime. As penas são uma chapa só, cortada em três anéis de alturas diferentes.
- **As 45 jogáveis têm modelo 3D** (2026-12-26). As próximas entram pela mesma esteira.
- **Na batalha:** as beys com `.glb` lutam em 3D sozinhas, pelo `public/3d/beys/index.json` (D-135, `docs/jogo/BATALHA_3D.md`).
