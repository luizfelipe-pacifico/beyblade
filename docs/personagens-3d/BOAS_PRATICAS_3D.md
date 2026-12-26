# Modelar melhor e mais rápido

Pesquisa de 2026-12-26 e o que mudou por causa dela (D-118, D-119). Leia antes de começar ou retomar um personagem.

## Por que demorava

Medido no Ray, etapa do corpo:

| Onde ia o tempo | Quanto | O que fizemos |
| --- | --- | --- |
| Exportar 14 animações para mudar só a forma | 14 a 17 s de cada geração | `--rascunho`: uma pose só |
| Pintar 23 texturas de 1024 px | 10 a 15 s | `--rascunho` não pinta; na versão completa, os padrões são guardados |
| Tentar números do rosto um a um, com foto e nota a cada vez | 1 rodada por palpite | `ajustar:rosto` acha os números sozinho |
| Notas do Gemini que se contradizem | várias rodadas sem ganho | medida antes da nota |

O corpo completo caiu de cerca de 63 s para 17 s; o rascunho leva 8 s; uma cabeça para medir, 4 s.

## A ordem que funciona

1. **Meça a arte** de frente, uma vez, e grave em `scripts/blender/rosto-referencia.json`. Sem arte de frente, não invente número.
2. **Ajuste o rosto sozinho:** `npm run ajustar:rosto -- <slug>`; confira e repita com `--gravar`. O Ray levou 87 a 150 s e o Daichi 29 s para entrar na folga.
3. **Acerte a forma no rascunho:** `npm run art:personagens3d -- <slug> --rascunho`.
4. **Olhe de todos os lados, sempre com perfil e costas:** frente, 3/4, lado, costas e o enquadramento `braco`. O caroço da nuca passou por várias notas porque as capturas não mostravam a nuca.
5. **Versão completa:** `--corpo`, régua (`npm run medir:rosto -- <slug> --corpo`) e só então o Gemini.
6. **Do geral para o particular:** silhueta e proporção, depois volumes, depois sombra e detalhe. Detalhe em cima de forma errada é retrabalho.
7. Mexeu no gerador? `npm run art:prova`: agora mede também quatro corpos sem roupa.

## Base validada: comece daqui (D-121)

`npm run art:novo` já abre a ficha com o que o usuário aprovou. Não refaça estas partes:

| Parte | Padrão | Onde está |
| --- | --- | --- |
| Pernas, braços, nuca e costas | aprovados no Tyson, iguais para todos | gerador e `estilo` de `base-3d.json` |
| Volume dos músculos | `definicao` 0,8, `coxa` 1,1 | `porte` de `base-3d.json` |
| Crânio | 5,8 cabeças, rosto curto, nariz pequeno | `cranio` de `base-3d.json` |

O que muda de um para outro, nesta ordem:

1. **Rosto:** meça um quadro de frente do anime, anote só o que se vê em `rosto-referencia.json` e rode `ajustar:rosto -- <slug> --gravar`. Quadro de DVD em 720x480 está esticado: divida a largura por 1,125.
2. **Expressão:** `rosto.repouso: "serio"` para quem não sorri, como o Kai; sem isso, sorriso de lado.
3. **Cabelo:** poucas mechas grandes. No Kai, no Max, no Ray (de 60 para 29) e no Brooklyn (de 74 para 51), trocar muitas pontas finas por poucas de largura 1,3 a 2 aproximou a silhueta do anime. Exceção: cabelo penteado para trás, como o do Robert, em que a mecha larga vira touca; ali os lados usam largura 0,34, e o topete nasce na frente, colado na linha da testa, e puxa para trás (`cabelo.topete`).
   **Forma da mecha, vista na referência realista (D-123):** folha, não cone: estreita na raiz, larga no meio, em curva e com a ponta virada. Todas saem do redemoinho no alto da cabeça. É `cabelo.folha: 0.14` na ficha.
   **Silhueta antes de tudo:** no desenho da série, meça a posição de cada ponta em larguras de rosto (centro dos olhos = zero) e escreva essas pontas em `mechas`. Poucas massas grandes e lados diferentes; mecha espelhada vira leque. Fez Kai, Ray e Max em uma geração.
   **Fios:** o sombreado desenha os sulcos e quebra o brilho sozinho (`anime.js`), só na versão com textura: no `--rascunho` a mecha sai lisa.
   **Confira a cabeça inteira:** o quadro `rosto` corta o cabelo; use `{ossos:['head'],acima:0.13,distancia:2.3,subir:0}` na folha. A mecha entre os olhos termina em x perto de 0,2, para não cobrir um olho.
4. **Camadas (D-122):** pele, olho e marcas, sobrancelha, cabelo, acessório. Confira a linha de camadas do `medir:rosto`.

## O que pedir ao Gemini

O usuário quer as distâncias em **números** (D-119). Peça uma tabela, na referência e no nosso modelo, em fração da largura do rosto:

> Meça nas duas imagens e responda em tabela, com uma linha por medida, na fração da largura do rosto: distância entre os olhos; largura de um olho; dos olhos ao nariz; dos olhos à boca; do nariz à boca; da boca ao queixo; largura da boca; largura do maxilar na altura da boca. Na última coluna, a correção em porcentagem.

Compare a coluna do nosso modelo com a régua, que lê o `.glb` e é exata. Se o Gemini errar o que já sabemos, desconte o mesmo erro na coluna da referência ou não use aquela linha.

## O que a pesquisa diz

| Prática | Fonte | Aqui |
| --- | --- | --- |
| Mostrar ao modelo as próprias imagens quase não melhora a forma; o que ajuda é a mensagem de erro concreta | [3DCodeBench](https://arxiv.org/html/2606.01057) | Adotado: régua e teste no lugar de opinião |
| Lista de defeitos guardada e conferida por outro passo | [LL3M](https://www.researchgate.net/publication/394439477_LL3M_Large_Language_3D_Modelers) (lido só o resumo) | Adotado: cada defeito vira teste |
| Achar os parâmetros do corpo por busca numérica a partir de pontos ou silhueta | [silhueta com CMA-ES](https://www.spiedigitallibrary.org/conference-proceedings-of-spie/9013/901307/Model-based-3D-human-shape-estimation-from-silhouettes-for-virtual/10.1117/12.2038457.short), [img2threejs](https://github.com/img2threejs/img2threejs) | Adotado no rosto (`scripts/lib/ajuste-rosto.js`), sem dependência nova. Falta o corpo |
| Sobrepor frente, lado e 3/4 à referência, na mesma escala, em cada etapa | [Threedium](https://threedium.io/create/3d-models/character/anime) (página comercial) | A fazer: sobreposição na prévia |
| Normais do rosto e do cabelo vindas de uma forma lisa, para a sombra de anime ficar limpa | [Guilty Gear Xrd](https://www.blendernation.com/2015/07/26/junya-c-motomura-behind-the-scenes-of-guilty-gear-xrd/) | Em parte: o rosto já usa a normal da cabeça (`anime.js`); falta o cabelo |
| Alisar cópia encolhe mecha e dedo; alise a normal ao longo da superfície | [3D-Maker nº 23](https://github.com/Ashthecool/3D-Maker/issues/23) | Regra para quando fizermos o cabelo |
| Roupa como malha própria: folga de 5 a 10 mm justa e 10 a 20 mm em jaqueta, pesos copiados do corpo (4 por ponto), pele coberta apagada menos um anel sob punho e gola | [blender-clothing](https://github.com/blocktruthdao/blender-clothing) | Próxima etapa (D-115); o short já é assim |
| `foreach_get` e numpy no lugar de laço por vértice | [Blender Devtalk](https://devtalk.blender.org/t/fast-mesh-io-for-addon-development/19962) | Usado nas texturas; os laços que sobraram pesam pouco |

## Avaliado e deixado de fora

- **VRoid Studio:** a licença permite uso comercial e há relato de que roda no Linux por Proton, com um [controlador por comando](https://github.com/nhodges/mcp-vroid). Ele comanda a tela do usuário, precisa de Hyprland e de alguém olhando. Corrige a nota da D-117, que dizia não haver caminho no Linux.
- **Imagem para 3D (Meshy, Tripo, Rodin, Hunyuan3D):** pede conta, a versão grátis tem licença restrita e a malha precisa ser refeita para animar. Serviria só de referência de volume, com o sim do usuário para criar a conta. Rodar aqui não dá: a GPU é integrada.
- **CharMorph:** corpo realista, o que o MPFB já faz.

Não lidos por inteiro: BlenderWorld e EZBlender (o arquivo passa do limite de leitura).
