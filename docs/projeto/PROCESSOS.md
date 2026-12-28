# Processos: as esteiras padrão do projeto

Cada criação repetida tem uma esteira aqui (D-062). Siga os passos na ordem, e melhore a esteira quando um passo falhar, sobrar ou puder ser automatizado. Os detalhes ficam no doc de cada assunto; aqui ficam a ordem e o critério de pronto.

## Regras das esteiras

1. **Antes:** procure a esteira do pedido. Se não existir e o trabalho for se repetir, crie-a junto com a primeira entrega.
2. **Durante:** o que varia vai para dados (JSON, preset), o que é igual vai para código compartilhado.
3. **Depois:** anote em "Aprendizados" o que deu retrabalho e atualize os docs no mesmo commit.

## Todo pedido: o ciclo com nota (D-161)

1. **Mapear:** reler `DECISIONS.md` e o doc do assunto; ver no código tudo o que o pedido toca, **inclusive quem importa o que vai mudar de lugar**; olhar o quadro das outras sessões.
2. **Planejar:** poucas linhas, com o critério de pronto. Registrar a decisão, se mudar regra, padrão ou preferência.
3. **Executar.**
4. **Testar:** teste novo para a funcionalidade, de regressão para a correção; `npm test` verde.
5. **Validar:** usar de verdade em `http://localhost:5000`, do começo ao fim, **e também abrindo a tela direto pela URL**.
6. **Analisar:** listar erros, problemas e melhorias, e dar nota de 0 a 10. Tirar pontos pelo que não foi conferido.
7. **Melhorar** e voltar ao passo 3 enquanto a nota for 8 ou menos.
8. **Entregar:** docs atingidos (assunto, `ROADMAP.md`, `CLAUDE.md`, esta página, `memory-ai/estado.md`), `git diff --staged`, commit e push. No relato: nota de cada volta e o que ficou sem conferir.

| O que derruba a nota | Teto |
| --- | --- |
| Erro que trava, perde dados ou contradiz o pedido | 4 |
| Tela com texto cortado, sem fundo ou rolando para achar o botão | 7 |
| Não testado com quem vai usar (controle de verdade, duas pessoas) | 9 |

## Personagem 3D

O passo a passo, com comando e critério de cada etapa, está em [`memory-ai/esteira.md`](../../memory-ai/esteira.md); o gerador, em [`PERSONAGENS_3D.md`](../personagens-3d/PERSONAGENS_3D.md). Em resumo:

1. **Referências e ficha** ([`PERSONAGENS.md`](../jogo/PERSONAGENS.md)): original, ou do anime só no PC do usuário (D-085).
2. **Abrir:** `npm run art:novo -- <slug> "<Nome>"` e preencher ([`memory-ai/ficha.md`](../../memory-ai/ficha.md)).
3. **Gerar:** `npm run art:personagens3d -- <slug>`.
4. **Conferir no Chrome do usuário**, nas folhas de `/design-system/personagens-3d?slug=<slug>&folha=corpo`, dar nota por item, corrigir e repetir até 9 (D-060, D-066). A nota que vale é a do usuário.
5. **Animação e luz:** lista de [`ANIMACAO.md`](../personagens-3d/ANIMACAO.md).
6. **Revisão pelo ChatGPT (D-098, D-106):** o ciclo da seção "Revisão pelo ChatGPT", abaixo.
7. **Testar:** `npm test`. Mexeu no gerador, também `npm run art:prova`.
8. **No jogo** e, com o modelo aprovado, o card abaixo.

## Correção em lote (D-128)

1. **Medir todos** (`npm run medir:rosto`) e fotografar (`npm run art:fotos`); comparar com o Tyson, que é a régua.
2. **Folha com todos** e, na mesma ordem, a folha das referências; pedir ao Gemini a imagem corrigida, que vira o alvo.
3. **Corrigir as fichas de uma vez** e gerar as prévias juntas (`--rascunho`, cerca de 90 s para nove).
4. **Comparar a prévia com o alvo**; só com ela boa, gerar os finais em paralelo.
5. **Conferir a roupa:** perna nua contra vestida, parado e ajoelhado. O Gemini erra detalhe (deu sobrancelha ao Robert): vale o anime.

## Revisão pelo ChatGPT

No limite de anexos do ChatGPT, siga este mesmo ciclo no Gemini e anote na nota quem avaliou (D-108).

**Ordem de trabalho (D-115):** primeiro o corpo, o rosto e o cabelo, de short branco (`npm run art:personagens3d -- <slug> --corpo`), até a nota 8 no Gemini. Depois a roupa, separada, sobre o corpo aprovado. A pergunta da etapa do corpo cobre proporção, ombros, peito, abdome, braços, quadríceps, panturrilhas, mãos, pés, crânio, rosto e cabelo, e avisa que a falta de roupa é proposital.

**Forma primeiro, em rascunho (D-118):** `ajustar:rosto` para quem tem medida do anime, `--rascunho` para a forma, `--corpo` só para conferir. Ordem completa em [`BOAS_PRATICAS_3D.md`](../personagens-3d/BOAS_PRATICAS_3D.md).

**Referência realista (D-110, D-123),** em toda análise, desde a primeira:

1. Use o painel salvo em `temp/personagem-a-desenvolver-3D/referencias-realistas/<slug>.jpg`, **sempre o mesmo**, com 2 a 3 versões realistas lado a lado (`<slug>-1`, `-2`, `-3`). Se ainda não houver, procure na aba Imagens do Google "<nome> beyblade realistic 3D character artstation" ou "realistic AI art", salve de 2 a 3 versões de autores ou ângulos diferentes, junte-as com `magick <slug>-*.jpg -resize x1200 +append <slug>.jpg` e anote autor e endereço no `FONTES.md`. Nada de foto de cosplay.
2. Em conversa nova no Gemini, envie essa imagem e duas do nosso modelo (corpo e rosto). Diga o que não copiar dela (roupa de outra temporada, cores).
3. Pergunte o que falta para a modelagem ficar mais real: caimento e dobras da roupa, tamanho dos braços, músculos, mechas, dentes e acessórios. Pergunte sempre também a proporção da cabeça com o corpo (rostos do queixo ao calcanhar, ombros em larguras de rosto) e o formato do crânio, do rosto, do maxilar, da bochecha e do queixo (D-111). Peça em **tabela de números** as distâncias do rosto: entre os olhos, olhos e nariz, olhos e boca, nariz e boca, boca e queixo (D-119, texto pronto em `docs/personagens-3d/BOAS_PRATICAS_3D.md`). Inclua uma captura de costas e uma de perfil. Pergunte também que detalhes e texturas faltam (D-114) e se a boca aberta está grande demais (D-113). Peça medidas.
   **Antes de enviar:** `npm run medir:rosto -- <slug> --corpo` sem nenhum DESTOA (D-117). Nota parada ou pedido que se contradiz: volte à régua, não à opinião.
4. Ajuste para ficar muito fiel ao realista em volume e caimento, sem trocar peça, cor ou penteado do anime.
5. Gere, confira no Chrome e envie de novo ao Gemini. Repita, anotando nota, avaliador e o que mudou.

Vale para o elenco do G-Revolution (D-100). O login é do usuário; a sessão usa a aba do Chrome dele.

0. **Referência primeiro (D-100).** Buscar na web fotos do personagem no Beyblade G-Revolution (corpo inteiro, rosto, costas) e guardar fora do repositório. Toda pergunta leva a foto e o nosso modelo e pede **o que difere da foto**, nunca "o que melhorar", com uma nota de semelhança de 0 a 10. Repetir em conversa nova até a nota 9 (D-104). Anexar **uma** arte de referência e as fotos do nosso modelo, conferindo as miniaturas antes de enviar.
1. **Pronto aos olhos da sessão.** Só mandar quando os testes passam e a sessão, olhando, não acha mais defeito.
2. **Capturar** em `/design-system/personagens-3d?slug=<slug>&folha=roupa`, com o menu escondido: uma folha de corpo inteiro (frente, 3/4, lado, costas) e uma de perto da parte em dúvida, sempre com a 3/4.
3. **Perguntar** de corpo e de roupa. Descrever o defeito suspeito, pedir a causa na forma, a forma certa e a correção em porcentagem. Só pedir "aprovado ou não" deixa passar erro.
4. **Medir** o defeito no `.glb` antes de mexer. Se a medida não confirma o que o ChatGPT disse, vale a medida; se contraria a referência do usuário, vale a referência.
5. **Teste que falha**, correção no gerador, teste que passa.
6. **Olhar no Chrome** de todos os lados e em movimento, e voltar ao passo 2 até não sobrar defeito.
7. **Anotar** em `memory-ai/` a regra que serve para os próximos personagens.
8. **Nota geral (D-101):** sem defeito à vista, abrir uma conversa **nova**, mandar as folhas de corpo e de rosto com as poses e pedir os 10 pontos de melhoria e a nota de 0 a 10. Aplicar os pontos, gerar e repetir em outra conversa, com a mesma pergunta e sem citar a nota anterior, até a nota 9 de fidelidade (D-104).

**Em paralelo:** um personagem por sessão, cada uma com sua ficha e sua conversa no ChatGPT. Quem mexe em `scripts/blender/*.py` avisa as outras e roda `npm run art:prova`. O comando de gerar entra sozinho numa fila entre os terminais (D-100). Enquanto espera, adiantar documento, teste ou a próxima pergunta.

## Tela do jogo revisada pelo ChatGPT (D-165)

1. Print da tela e um print da batalha, que é a referência de estilo. Pedir os problemas, do mais grave ao mais leve, a nota e uma imagem 16:9 com as melhorias. Dizer o que não muda (itens, ordem, amarelo só no foco) e que tem de caber em 3D em tempo real e CSS.
2. Usar a imagem como direção de composição e de luz. Os modelos são os nossos: a fera e o personagem que ele desenha são inventados.
3. Montar com o que já existe (`Arena3D`, `FeraViva`, `Blader3D`), com reserva para quando faltar arquivo e com movimento reduzido.
4. Medir o tempo por quadro e olhar no Chrome.
5. Mandar o print novo, pedir nota rigorosa e o que falta em valores concretos. Aplicar o que não contraria uma decisão nossa e repetir até passar de 8.

O que deu retrabalho: o placar da arena aparecia vazio atrás do menu, e a câmera escolhida pelo número escondia o blader atrás do painel. Olhe todas as telas que usam a cena, não só a primeira.

## Cenário 3D novo do anime (D-129, D-262)

1. **Ver o episódio** no canal oficial e anotar os minutos; uma folha de quadros numa página só mostra o lugar inteiro de uma vez. Nada disso entra no projeto.
2. **Regra:** uma coisa para usar, que pede intenção de quem joga e serve aos dois lados (`src/sim/extras.js`), com teste do efeito e de quando ela **não** vale.
3. **Modelar** em `cenarios.py`, com entrada em `arenas-3d.js` e `cenarios.js`, e um pintor em `cenario-fundo.js`.
4. **Olhar** com `npm run art:arenas3d:fotos` e pedir nota ao Gemini com a foto do card, repetindo até subir.
5. Medir o uso da regra entre CPUs, assistir a uma luta no lugar e só então fazer o card.

Relevo no prato: a altura fica em `alturaDaRocha`, e o render inteiro pergunta a `piso()`; assim marcas, rastros e efeitos sobem junto.

O que deu retrabalho: confiar na ficha escrita antes de ver o episódio (o Ayers Rock não é ao ar livre); o sol dentro das paredes não faz sombra (ponha-o fora e aumente `alcance`); a mesma pedra em tudo esconde a tigela; degraus vistos de baixo precisam de uma beirada clara; e **um trabalho pesado por vez**: duas lutas gravadas, o Blender e a suíte juntos levaram o computador para o swap.

## Cards da seleção: blader (3:4), arena (4:3) e bey (1:1)

Começa só com o modelo 3D aprovado, ou quando o usuário pedir (D-133). Com o jogo no ar:

1. **Foto:** `npm run art:cards:fotos [-- <slug>]` (pose de lançamento, cabelo e mãos inteiros), `npm run art:cards:arenas [-- <arena>]` (cenário sem beys nem bladers) ou `npm run art:cards:beys [-- <slug>]`. A bey não passa pelo Gemini: vá direto ao passo 5. O rosto da fera para o painel da batalha também não: `npm run art:cards:feras [-- <fera>]` (D-137).
2. **Gemini:** abrir `gemini.google.com` no Chrome do usuário, com a conta dele já aberta (o login é com ele), e anexar a foto já em 3:4.
3. **Pedido:** redesenhar em ilustração de anime com acabamento de arte de jogo (traço limpo, sombra em 2 ou 3 tons, luz de recorte), mantendo rosto, cabelo, roupa, cores, pose, enquadramento e cor de fundo; sem texto, logotipo, moldura nem outros personagens. Na arena: fundo de anime pintado, mesma câmera e mesmos elementos, **sem o placar**, com uma frase dizendo que lugar é. Os seguintes vão na **mesma conversa** ("faça o mesmo com este outro"), para o conjunto ter um traço só; em conversa nova, anexe um card pronto como referência de estilo.
4. **Conferir:** mesma identidade da foto, mãos corretas, sem texto, proporção 3:4. Se mudou o personagem, pedir de novo.
5. **Baixar e aplicar:** copiar para `assets-usuario/cards/bladers/<slug>.jpeg` ou `arenas/<slug>.jpeg` e rodar `npm run art:cards` (WebP sem perdas em `public/cards/`). Ver no jogo ao lado dos outros.

Aprendido na primeira vez (2026-12-26): cerca de 50 s por imagem; a conta gratuita parou depois de 9 imagens; o Chrome precisa ficar **visível**, porque com a janela coberta a página do Gemini não desenha a conversa; e um Blender por vez, porque dois mais o Chrome esgotaram a memória.

## Vídeo do ataque especial (D-136)

1. Cenário e luz da fera em `CENAS_DAS_FERAS` (`src/content/especiais.js`); confira em `/design-system/feras-video`.
2. Fotos dos momentos-chave: `QUADROS="0.5,3,4.5,5.3" PASTA=<pasta> npm run art:videos-feras -- <fera>`.
3. Só depois de aprovar as fotos, grave: `npm run art:videos-feras -- <fera>`.
4. Veja o vídeo dentro de uma luta, não só na prévia.

Antes de gravar, `npm run art:videos-feras:fotos -- <pasta> <fera>…` tira seis fotos de cada uma em poucos segundos; junte numa folha e peça a nota. O que mais subiu a nota: escurecer o lugar em volta da fera, luz dura de lado e câmera fora do centro.

O que deu retrabalho: rugido estourando em branco, emenda no céu, neve branca demais com sol cheio e poeira com o recorte quadrado do ponto à mostra. As fotos do passo 2 mostram os dois antes de gravar.

## Correção de bug

1. Teste que reproduz e falha. 2. Correção. 3. Teste passa, com a suíte inteira verde. 4. Causa no doc do assunto.

## Física, regras ou CPU

1. Mudar em `src/sim/`. 2. `npm run playtest` ([`PLAYTEST.md`](../jogo/PLAYTEST.md)) e, se for CPU, `npm run cpu:duelo` ([`IA.md`](../jogo/IA.md)). 3. Travar o resultado medido em teste. 4. Jogar na tela.

## Mecanismo de bey (D-254)

Passo a passo em [`PESQUISA_DE_BEYS.md`](../jogo/PESQUISA_DE_BEYS.md): ficha e wiki, `src/content/mecanismos.js` com `fato` separado de `jogo`, regra e teste, `npm run beys:mecanismos`, `npm run beys:equilibrio`, tela.

O que deu retrabalho: um empurrão curto pode mudar a órbita da rodada inteira, então meça o raio médio por 30 s, não só a velocidade na hora. Meça também quanto tempo a bey passa em cada modo: a Driger S ficava 88% da luta no mesmo. E teste de uma trajetória só engana: use a média de várias posições.

Notas do ChatGPT pela descrição, sem jogar (27/12): fidelidade 7, clareza 6,5, profundidade 8; com o aviso antes da troca, 9, 8,5 e 8,5. Falta gente jogando.

A ponta muda? O modelo mostra (D-264): separar a peça com `p.movel` no Blender, dar as posições em `src/content/pontas-3d.js`, gerar, rodar `tests/pontas-3d.test.js` e ver a folha de `npm run art:pontas -- <bey>`. Antes, olhe as fotos dos dois modos: em três beys foram elas que mostraram como a peça anda.

## Pesquisa visual em vídeo (D-180)

1. Achar o episódio completo no canal oficial, no YouTube, pelo Chrome.
2. Abrir as miniaturas da linha do tempo numa folha só (uma a cada 10 s) para achar o minuto do golpe.
3. Ver o trecho em quadros de 1 a 5 s e medir num plano aberto que mostre um blader ou o prato junto.
4. Anotar minuto, forma, tamanho relativo e cor. Marcar com ≥ o que sai do quadro e listar o que não foi visto.
5. Não baixar nem versionar imagem do anime: no documento entra só o link com o minuto.
6. Para ver movimento e efeito na rival, monte uma folha de quadros na própria página: por JavaScript, mude `video.currentTime`, espere o `seeked` e desenhe 30 quadros num `canvas`. Um print mostra a cena inteira. Os primeiros quadros podem sair pretos ou de anúncio.
7. Separe o que foi visto do que é adaptação nossa, e escreva os dois.

**Meça antes de redesenhar:** o Gemini dizia que a rival não saía do chão, e a simulação confirmou (26 mm). Nota baixa que não muda com o desenho pode ser regra, não arte. A foto precisa começar com o mesmo empurrão da regra (`EMPURRA` em `scripts/fotos-castigos.cjs`).

**Folha para dar nota:** mostre ameaça, ação e o instante em que o golpe solta a bey. Sem o terceiro quadro, ninguém via os estilhaços, que eram blocos do tamanho da bey. Compare sempre na mesma arena (`ARENA=estadio-bega npm run art:castigos`, a mais clara): a arena sorteada mudou a nota do Gemini de 6,7 para 5,7, porque o vento branco sumia no piso branco.

**Efeito de golpe:** simular, testar, medir contra uma cópia limpa do `main` (`git worktree`), fotografar com `npm run art:castigos`, corrigir. O que deu retrabalho: cones e argolas pareciam brinquedo, e reaproveitar o material dos elementos (`MATERIA`) resolveu; a vítima no alto saía do quadro; e medir só a taxa de vitória por bey escondeu que ler o outro tinha deixado de compensar.

## Aprendizados

- Medir antes de opinar: largura do braço, do cotovelo e do pulso saem da referência em razão, e viram teste. O olho deixou passar um pulso mais largo que o antebraço.
- Roupa se confere de quatro lados: o peito baixo só aparecia de lado, e as costas em barril só por trás.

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
- Prove o gerador num corpo diferente antes do segundo personagem (`npm run art:prova`): medida em metros que serve ao piloto falha em outro.
- Ferramenta de conferência que mora no navegador ou na pasta temporária se perde: vira recurso do projeto na primeira vez que for útil.
- Peça mecânica e corpo pedem superfícies opostas: aresta viva em uma, tudo suave no outro.

## Instalador (D-266)

1. Tudo em commit: o instalador sai do último commit, nunca da pasta de trabalho.
2. `npm run empacotar` (cerca de 5 min). No Linux, precisa do Wine.
3. Confira num Windows: Actions → Instalador → Run workflow.
4. Publicar é do usuário: [`CI.md`](CI.md#instalador-instaladoryml-d-266).

Aprendizados: a pasta do Wine precisa existir antes da geração (tempo limite); testar a instalação com o Wine em `/tmp` cortou o executável, porque a memória encheu e o NSIS saiu com 0. Instale em disco e compare com `diff -rq dist/win-unpacked <pasta instalada>`.
