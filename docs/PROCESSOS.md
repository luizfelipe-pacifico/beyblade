# Processos: as esteiras padrão do projeto

Cada criação repetida tem uma esteira aqui (D-062). Siga os passos na ordem, e melhore a esteira quando um passo falhar, sobrar ou puder ser automatizado. Os detalhes ficam no doc de cada assunto; aqui ficam a ordem e o critério de pronto.

## Regras das esteiras

1. **Antes:** procure a esteira do pedido. Se não existir e o trabalho for se repetir, crie-a junto com a primeira entrega.
2. **Durante:** o que varia vai para dados (JSON, preset), o que é igual vai para código compartilhado.
3. **Depois:** anote em "Aprendizados" o que deu retrabalho e atualize os docs no mesmo commit.

## Todo pedido

1. Reler `DECISIONS.md` e o doc do assunto.
2. Registrar o pedido como decisão, se mudar regra, padrão ou preferência.
3. Fazer, com teste (de regressão, se for correção).
4. Atualizar os docs atingidos: doc do assunto, `ROADMAP.md`, `CLAUDE.md` (comando, estrutura ou doc novo) e esta página.
5. `npm test` verde e conferência no jogo, em `http://localhost:5000`.
6. Revisar `git diff --staged`, commit e push.

## Personagem 3D

Detalhes em [`ART.md`](ART.md#personagens-3d-d-057).

1. **Ficha:** personagem original, com nome, idade, altura, personalidade, silhueta, cabelo, roupa e paleta. Personagem de terceiros não é modelado nem adaptado com pequenas trocas.
2. **Dados:** entrada em `scripts/blender/personagens-3d.json` (corpo, crânio, estilo, cores).
3. **Peças próprias:** cabelo e acessórios que dão a silhueta. O lançador é o padrão, só com cores próprias (D-061).
4. **Gerar:** `npm run art:personagens3d -- <slug>`.
5. **Validar no localhost, no Chrome do usuário pela extensão**, em `/design-system/personagens-3d`, a cada rodada: ele acompanha e dá instruções no meio do processo.
   Comparar com a ficha (D-060): frente, lado, 3/4 e rosto, em tamanho grande. Listar o que destoa, dar nota de 0 a 10 por item, corrigir e repetir até 9 ou mais (D-066). Com imagem de referência, comparar lado a lado, no mesmo tamanho. A nota que vale é a do usuário.
6. **Animação e luz:** passar pela lista de [`ANIMACAO.md`](ANIMACAO.md) (D-063).
7. **No jogo:** seleção, pose de lançamento e entrada na arena.
8. **Card:** esteira abaixo.

## Card do personagem (3:4)

Começa só com o modelo 3D aprovado.

1. **Foto:** pose de lançamento, enquadrada em 3:4, com cabelo e mãos inteiros dentro do quadro.
2. **Gemini:** abrir `gemini.google.com` no Chrome do usuário, com a conta dele já aberta (o login é com ele), e anexar a foto já em 3:4.
3. **Pedido:** "Melhore a qualidade desta imagem de um personagem original de jogo. Ajuste luz, sombras, contorno e acabamento. Mantenha o rosto, o cabelo, a roupa, as cores, a pose e o enquadramento 3:4. Não acrescente texto, logotipo nem personagens."
4. **Conferir:** mesma identidade da foto, mãos corretas, sem texto, proporção 3:4. Se mudou o personagem, pedir de novo.
5. **Baixar e aplicar** como imagem do card, e ver no jogo ao lado dos outros cards.

Estado: definido pelo usuário e ainda não executado. Ajustar na primeira vez.

## Correção de bug

1. Teste que reproduz e falha. 2. Correção. 3. Teste passa, com a suíte inteira verde. 4. Causa no doc do assunto.

## Física, regras ou CPU

1. Mudar em `src/sim/`. 2. `npm run playtest` ([`PLAYTEST.md`](PLAYTEST.md)) e, se for CPU, `npm run cpu:duelo` ([`IA.md`](IA.md)). 3. Travar o resultado medido em teste. 4. Jogar na tela.

## Aprendizados

- Conferir a origem e os direitos antes de modelar: o piloto anterior foi refeito várias vezes sobre um personagem que não era nosso.
- Medir a proporção antes de esculpir: cabeça, pescoço e ombros saem de medidas reais, não de tentativa.
- Ver em tamanho grande e na mesma pose: a miniatura esconde defeito.
- Julgar pelo render do jogo: a prévia do Blender é mais escura e sem o traço.
- Gerador com teste antes do lote: um personagem aprovado vem antes dos outros.
- Comparar lado a lado desde a primeira rodada: a orelha virada para dentro e o topete em pé só apareceram assim.
- Anatomia pedida com foto vira medida no crânio e teste: mandíbula e nuca foram refeitas mais de uma vez no olho. Corpo não tem quina: arredondar toda junção antes de mostrar.
- Conferir cada clipe em quadros-chave lado a lado antes de abrir no navegador.
- Limpar a pose do esqueleto entre clipes: osso sem quadro-chave guarda a pose do clipe anterior e desloca o que depende dele (a bey saiu da mão).
- Corpo também se confere em cor lisa: na textura, o antebraço em cano e a camisa em balão passavam.
- Passo feito para um estilo antigo se revê quando o estilo muda: o alisamento de normais das faixas apagava as dobras na luz real.
- Objeto real (tênis, lançador): antes de modelar, veja fotos de lado, de cima, de frente, de trás e em uso, e anote as medidas em relação ao comprimento. Modelar de memória deu um sapato em pirâmide e um lançador com cabo de pistola.
- Tecido se simula num molde grosso e limpo, com a peça já por fora do que está embaixo e as normais para fora; senão ela amassa, rasga ou entra na peça de baixo.
- Movimento de referência: folha de contato do vídeo, quadro a quadro, só para estudo; nada dela entra no repositório.
- Forma da cabeça se confere **sem o cabelo**, de perfil e em cor lisa: o anel na altura dos olhos e a nuca reta passaram rodadas escondidos pelas mechas.
- Limite de teste sai da medida do modelo bom e do ruim, não de palpite.
- Relevo do rosto se confere também de frente no render do jogo: o dorso do nariz estava certo na malha e sumia na luz suave.
- Mão se confere em close, nunca só de corpo inteiro: o polegar solto e o anel fora do dedo só apareceram assim. Objeto na mão se prende a um ponto calculado do dedo dobrado, não à palma.
