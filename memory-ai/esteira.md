# Esteira do personagem 3D

O gerador é um só; o personagem é **dado** (D-084). Tempos medidos neste PC: gerar um modelo leva cerca de 1 minuto; a prova inteira, cerca de 2.

| # | Passo | Comando ou lugar | Pronto quando |
| --- | --- | --- | --- |
| 1 | Referências: frente, lado, costas, rosto, mãos, em pose | Chrome do usuário; nada delas entra no git | Tabela de traços preenchida, com o que é certo e o que é suposição |
| 2 | Abrir a ficha | `npm run art:novo -- <slug> "<Nome>"` (`--local` para personagem de terceiros, D-085) | Entrada criada com valores neutros |
| 3 | Preencher | [`ficha.md`](ficha.md) | `checarFicha` sem erro |
| 4 | Peça que o gerador não tem | Opção nova no Python, ligada por dado, com valor padrão que não muda os outros | Ravi e prova continuam verdes |
| 5 | Gerar | `npm run art:personagens3d -- <slug>` | Sem `ALTURA fora do alcance` e dentro do orçamento |
| 6 | Conferir as sete folhas | `/design-system/personagens-3d?slug=<slug>&folha=corpo` (também `rosto`, `roupa`, `maos`, `mecanica`, `lancamento`, `poses`) | Lista do que destoa, com nota por item |
| 7 | Corrigir e repetir 5 e 6 | Primeiro silhueta, depois proporção, rosto, roupa e detalhe | 9 ou mais, na nota do usuário |
| 8 | Testar | `npm test`; mexeu no gerador, também `npm run art:prova` | Tudo verde |
| 9 | Registrar | `estado.md`, docs do assunto, commit e push | Árvore limpa |

## Regras que aceleram

- **Silhueta primeiro.** Cabelo e roupa grande identificam o personagem a 3 metros; detalhe de costura não.
- Medir na referência em **alturas de cabeça** e converter, em vez de tentar no olho.
- Mudou o gerador? Rode a prova antes de fazer o próximo personagem: ela tem um boneco de 1,46 m e outro de 1,74 m, com outro crânio, cabelo e bey.
- Medida de pose escrita em metros quebra em outro corpo: multiplique pelo braço (`porte`) ou meça no osso.
- Folha avulsa no console da prévia: `await folha([['pronto', 0, 325, 'corpo'], ['parado', 0, 0, { ossos: ['hand_l'], acima: 0, distancia: 0.4, subir: 0.1 }]], 2)`.
- Prévia só do lançador e da bey, em 3 segundos: comando no topo de `scripts/blender/lancador.py`.
