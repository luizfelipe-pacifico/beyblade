# Armadilhas que já custaram rodadas

| Sintoma | Causa | Saída |
| --- | --- | --- |
| Perna "quebrada", joelho para o lado | Giro livre entre poses | Resolver como dobradiça e testar todos os quadros |
| Peito e músculos marcados na roupa | Corpo atlético do MPFB e roupa que segue a pele | `muscle` até 0,2 e folga da roupa |
| Peito de mulher no 3/4, em todos | Abaixo da placa do peito a frente recuava 22 a 46 mm até a cintura | A frente cai quase a prumo (`RECUO` em `caimento.py`), também na jaqueta aberta, e só fecha nos últimos 10 cm |
| Cabelo em cogumelo ou coroa de espinhos | Franja e contorno com raízes separadas | Todas as mechas nascem do redemoinho (raiz em 80° a 98°), franja larga com o 7º valor em 0,68 |
| Cabeça quadrada de perfil | Nuca descendo até a linha do maxilar | Crânio acaba no lóbulo |
| Nariz some de frente | Luz suave apaga o relevo | Plano de sombra ao lado do dorso |
| Dedos dentro do cabo | Punho fechado genérico | `pegada` |
| Lançador e bey "arredondados" | Alisamento de normais igual ao da pele | `quinas` |
| Bey fora da mão em um clipe | Osso sem quadro-chave guarda a pose do clipe anterior | Limpar a pose entre clipes |
| Coxa atravessa a barra | Mola não sabe da perna | `_na_coxa` |
| Cabelo parece amassado, com gomos redondos | A mecha aponta para a câmera (de lado, vista de perfil), ou torce no caminho | Varra as pontas laterais para trás (`frente` negativo), mechas mais finas e 7º valor em 0,3; `mecha_curva` já não torce |
| Joelho entra no chão no lançamento | Calça larga: a distância da junta ao chão era fixa | `medir_joelho` mede o pano de cada um |
| Funciona num corpo, quebra em outro | Medida em metros | `npm run art:prova` |
| Dois modelos iguais saem com contagem diferente de triângulos | A simulação de tecido e o MPFB variam um pouco a cada rodada (cerca de 0,2%) | Teste com folga; não compare arquivos byte a byte |
| Folha ou prévia mostra o modelo antigo | Cache do navegador | Recarregar a página |

## Sobre as ferramentas

- **Não abra outro servidor** na 5000: veja antes se já há um.
- **Feche as guias do navegador sem uso** (D-112), só as suas, antes de gerar: a prévia 3D parada tira memória do Blender.
- Medida que o teste usa sai do modelo bom **e** do ruim, nunca de palpite. Prove que o teste falha no modelo antigo (`git show HEAD:public/3d/... > pasta/3d/...` e `MODELOS_3D=pasta`).
- Página de referência que bloqueia leitura automática (403, captcha): abra no Chrome ou use outra fonte; não insista.
- Python do Blender cria `__pycache__`: os scripts desligam isso; não versionar.
- **Degrau em volta do braço em personagem baixo:** o cotovelo era suavizado num raio que segue a altura, mas o volume voltava num raio fixo de 7 cm (`detalhe.musculos`). Medida de corpo em metros sempre escala com `ombro.z / 1.215`.
- **Pescoço solto por fora do tronco no `--corpo`:** a gola escondia a base larga do tubo. Sem roupa ele usa a base estreita dos decotes (`nu` em `acessorios`).
- **Queixo comprido e em ponta:** `cranio.rosto` é a **altura** do olho ao queixo, não a largura do rosto. Meça na arte (centro do olho ao queixo) ÷ (largura do rosto) e divida por 0,775 (`euriprosopo`) ou 0,81 (`mesoprosopo`): Daichi 0,44 dá 0,57; Lee 0,5 dá 0,61. Encurtou o rosto? Suba `boca_sobe` e `queixo`.
- **Short do `--corpo` marcando a forma:** coxa grossa (`porte.coxa`) encostava no pano. A folga e a suavização ficam em `corpo.py`; confira o short na prévia **antes** de mandar captura para fora (D-115).
- Nota do Gemini pode parar de responder ao modelo: o Tala recebeu 7,2 quatro vezes seguidas, com cabelo, ombros e cores bem diferentes, e pedidos que se contradiziam (mechas mais perto, depois mais longe da testa). Com a nota parada, meça na arte: largura do cabelo e altura do olho em larguras de rosto, altura da testa, cabeças de altura. Na arte do Tala o corpo tem umas 5,5 cabeças, e o Gemini pedia 7.
- **Topete que vira bola com chifres:** baixar `z` só do meio da massa e afinar só a ponta separa a base redonda da ponta. Na arte é uma lâmina: largura e espessura caem um pouco a cada seção, da raiz à ponta. Olhe o 3/4 de perto antes de pedir nota.
- **Caroço atrás do pescoço (D-119):** a nuca tinha profundidade própria, em larguras de rosto, e cabeça grande a empurrava 2 a 4 cm para fora das costas. Agora ela parte das costas medidas (`nas_costas`). Nenhuma nota apontou: a captura não mostrava a nuca. Sempre olhe perfil e costas.
- **Desenho do abdômen na lombar:** frente e costas eram separadas por um osso só; a coluna é curva. Compare com a coluna na altura do ponto (`tras`).
- **Vinco de veia na lateral do braço:** `max(0, x) ** 0.7` nasce com inclinação infinita e quebra a superfície. Use a rampa suave `entre`.
- **Teste que não reprova o modelo antigo não protege:** o da nuca passava porque os bonecos tinham cabeça pequena. Daí o `prova-cabeca`.
- **Deltoide posterior não é a lateral:** fica atrás do ombro, do lado das costas.
- **Mancha clara no pescoço, embaixo da orelha:** era a luz de recorte, somada depois da sombra da pele em `src/render/anime.js`. Sombra que precisa vencer a luz vem por último.
- **Régua do rosto e mecha solta:** `cabecaDe` só traz o que está preso à cabeça; as mechas têm osso próprio e ficam de fora. Para medir cabelo, use o modelo inteiro.
- **Trava do gerador:** espera que termina por tempo não é trava concedida. Só edite `scripts/blender/*.py` depois de ver a trava no seu número.
- **Cabelo preso com a nuca picotada:** `cabelo.nuca: true` põe 24 escamas de cabelo solto. Com rabo, use `nuca: false` e umas 8 mechas largas (1,1 a 1,5) que convergem no laço (Lee).
- **`cabelo.rabo.mechas` é `[x, y, z, largura]`:** a largura é a quarta casa; mexer na segunda só afasta o rabo das costas.
- **Risco do nariz na cor `boca`:** a régua o conta como lábio e para com "modelo sem o traço do nariz". Use `contorno` nos riscos de `rosto.marcas`.
- **Massas atravessadas atrás da cabeça:** seções de `topete` cruzando a nuca se cortam em emenda reta. Para costas espetadas, use três fileiras de mechas largas (1,3 a 2) em `cabelo.mechas`, com raízes em 160, 140 e 120 graus (Daichi).
- **Amplie a arte 4 vezes antes de pedir nota:** franja, reflexo, cicatriz e cor do Daichi estavam errados e nenhuma nota disse como. A cor se lê no pixel da arte; o Gemini erra o hexadecimal.
- **Prova que falha num teste diferente a cada rodada:** o Blender com vários núcleos e endereços sorteados não repete o modelo. A prova roda com um núcleo e sem sorteio; se falhar, é defeito de verdade.
- **Mais triângulo no cabelo estraga a roupa:** o otimizador espreme o modelo para 90 mil triângulos no total. Seis mil a mais nas mechas rasgaram a borda da jaqueta e afinaram o antebraço. Detalhe de cabelo vai no sombreado, não na malha.
- **Tira ou cinta que afunda na calça:** não é o otimizador. A barra da camiseta em `pano.py` pegava toda peça da mesma cor, e a cinta da coxa balançava com a camisa. Agora só conta o pano costurado nela (`costurado`).
- **Perna fina depois de vestir:** `calca.largura` abaixo de 1 puxava a perna junto. `caimento.sobre_o_corpo` põe o pano de volta para fora do corpo aprovado; meça a perna nua contra a vestida (D-128).
- **Cabelo curto vira capacete:** ponta da mecha dentro do crânio faz capacete, e ponta para cima faz coroa. Raízes no redemoinho (88 a 108 graus), pontas para a frente e para trás, com `folha` 0,3 e `achata` 0,42.
- **Olhos afastados apesar da régua:** as medidas "anime" guardadas em Kai, Max, Bryan, Brooklyn e Ray davam espaço de 0,9 a 1,1 olho. O usuário recusou; a régua é o Tyson, perto de 0,65.
- **Fenda no meio das costas do casaco:** não eram os pesos. `musculos` empurrava a barra a partir de cada coxa, e as duas metades se cruzavam. A barra longa agora fica fora dele. Para achar a etapa culpada, conte as camadas de pano em um corte horizontal depois de cada passo (D-131).
- **Brilho em V preenchido:** contorno côncavo triangulado sem normal vira triângulo cheio. Chame `bm.normal_update()` antes.
- **Linha do cabelo com dentes cegos e migalhas:** não descarte quadrados inteiros da grade; corte cada um exatamente na linha desenhada (`casca`, em `personagem.py`).
- **Mancha clara sob a coxa ajoelhada:** era o filete de luz no lado da sombra. Ele só entra onde já há luz (`anime.js`).
- **Dois Blenders ao mesmo tempo:** com 5,5 GB livres, o segundo ainda acabou com a memória e o kernel matou o Chrome do usuário. Com o Chrome e o Electron abertos, um por vez.
- **Casca do cabelo sem luz no corpo de prévia:** duas cores iguais são fundidas pelo otimizador, e fica o nome da primeira (`sobrancelha`, que não recebe luz). Cor padrão derivada de outra sai um passo diferente.
- **Prova com uma falha conhecida (26/12):** "an open jacket ends by the neck" acusa um degrau de 3 mm de cada lado da gola da `prova-alta`, que já existia antes da D-131. Falta corrigir no corte da gola (`tirar_cabeca`), não no teste.
- **Faixa em volta da cava torta ou interrompida:** `co.traco` segue cada dobra e para na axila. Faixa fechada é um anel com raio próprio, e o pano por baixo é repintado até ele (`friso_da_cava`).
- **`pow` em shader com base que pode ficar negativa:** na borda da malha, `uv.y` passa um fio de 1, `pow(1.-uv.y, x)` não tem valor e pinta pontos pretos (um arco pontilhado sobre piso claro). Use `pow(max(0.,1.-uv.y), x)`; `tests/shaders.test.js` confere.
- **Marca no piso flutuando ou sumindo numa arena com relevo:** nunca calcule a curva do prato pela altura do meio (`chao(0, 0)`): pode haver uma rocha lá. Use `src/render/piso-da-arena.js`; `tests/piso-da-arena.test.js` confere todos os lugares.
