# memory-ai: a memória do projeto para a IA

Leia isto depois de um `/clear` ou em sessão nova, **antes** de mexer em personagem 3D. As decisões ficam em [`docs/projeto/DECISIONS.md`](../docs/projeto/DECISIONS.md) e as regras de cada assunto em [`docs/`](../docs/README.md). Aqui fica o que se aprendeu fazendo: o que o usuário valoriza, a receita que funcionou, os números e os erros que não podem voltar.

## Ordem de leitura

1. [`estado.md`](estado.md): onde paramos, o que falta, próxima tarefa.
2. [`usuario.md`](usuario.md): como o usuário trabalha e o que ele sempre cobra.
3. [`esteira.md`](esteira.md): personagem novo, do pedido ao commit, com o tempo de cada passo.
4. [`ficha.md`](ficha.md): cada campo do JSON, o que muda no corpo e valores que funcionam.
5. [`anatomia-e-forma.md`](anatomia-e-forma.md): crânio, rosto, músculos, mãos, roupa e tênis, com medidas.
6. [`superficie-e-luz.md`](superficie-e-luz.md): textura, relevo, sombra, luz e quina viva das peças mecânicas.
7. [`animacao.md`](animacao.md): clipes, quadros, juntas e física da roupa.
8. [`armadilhas.md`](armadilhas.md): erros que já custaram rodadas, com a causa e a saída.
9. [`docs/personagens-3d/BOAS_PRATICAS_3D.md`](../docs/personagens-3d/BOAS_PRATICAS_3D.md): a ordem de trabalho mais rápida e a pesquisa por trás dela.

## Como manter

- Terminou uma tarefa? Atualize `estado.md` no mesmo commit.
- O usuário corrigiu algo que valeria para outro personagem? Vai para o arquivo do assunto, como regra geral, e vira teste.
- Um erro custou mais de uma rodada? Vai para `armadilhas.md`.
- Não repita aqui o que o código ou o doc já diz: aponte.
- O repositório é público: nada de dado pessoal, segredo ou imagem de terceiros.
