# Pesquisa de uma bey

Como foi levantado o funcionamento de cada bey do elenco (D-254) e como repetir com uma nova.

## Passo a passo

1. **Listar.** `src/content/beys.generated.json` (sai de `npm run art:sync`) diz quais são jogáveis: hoje 46, contando a Dranzer F duas vezes, a do Kai e a que o Tyson usou.
2. **Ler o que já existe.** `README.md` e `dados.json` da bey, e a ficha de cada peça em `pesquisa-bakuten/pecas/`. A ponta e o truque quase sempre estão na *blade base* e no *spin gear*, não na página da bey.
3. **Ler a wiki.** Página da bey e a de cada peça, em wikitexto, pela API (`https://beyblade.fandom.com/api.php?action=query&prop=revisions&rvprop=content`). Procure *clutch*, *tip*, *mode*, *switch*, *spin*, *magnet*. Foram lidas 241 páginas.
4. **Separar fato de adaptação.** Em `src/content/mecanismos.js`, `fato` é o brinquedo e `jogo` é a nossa regra; `base` diz de onde veio.
5. **Escolher o tipo de mecanismo** e os multiplicadores, implementar, testar e rodar `npm run beys:mecanismos` e `npm run beys:equilibrio`.

## Grau de certeza

| `base` | Significa |
| --- | --- |
| `wiki` | O texto da wiki descreve o mecanismo |
| `ficha` | Só a ficha da nossa pesquisa descreve; a wiki não confirma |
| `anime` | O brinquedo e o anime diferem, e vale o anime (D-100) |

## O que falta conferir

- **Nenhum vídeo de unboxing foi assistido.** Há uma lista de vídeos por busca, mas as fontes usadas são de texto. Som da trava, velocidade da troca e aspecto da ponta recolhendo seguem sem confirmação.
- **Pontos exatos de troca.** A wiki diz que a Dranzer V2 troca no meio da luta e que cada base solta num ponto; a faixa de 50% a 66% do giro é nossa. O mesmo vale para a Driger F (55%) e a Draciel Metal Ball Defenser (50%).
- **Giro da Dragoon V2.** A wiki fala em giro à direita na versão HPC; no jogo ela gira à esquerda, como no anime.
- **Middle Clutch da Dranzer GT.** Está na página da bey; o nome japonês da peça diz *Final Clutch*.

## Aprendizados

- A página da peça às vezes contradiz a da bey. Vale a mais específica; anote a outra.
- Peça que só troca de cor ganha página própria na wiki e não muda nada: não invente mecanismo para ela.
