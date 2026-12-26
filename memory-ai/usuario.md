# Como o usuário trabalha

- Fala português, escreve rápido e com erros de digitação: leia a intenção. Responda em português, curto, dizendo o que mudou e o que falta.
- **Acompanha ao vivo.** Quer ver cada rodada no Chrome dele, no localhost, e manda correções no meio do trabalho. Mensagem nova entra na tarefa atual, não substitui a anterior.
- Manda **foto de referência** e descreve a forma em palavras. Traduza para medida, aplique e confira lado a lado.
- Primeiro fiel ao anime; depois lapidar comparando, no Gemini, com modelos 3D realistas feitos por fãs, até ficar muito fiel a eles em roupa, braços e músculos (D-110). Valide com o Gemini a cada rodada e documente sempre.
- Cabeça não pode parecer grande para o corpo, e cada personagem tem crânio, maxilar, bochecha e rosto próprios (D-111).
- A nota que vale é a dele, de 0 a 10; a meta é **9 ou mais** (D-066). Diga o que ainda destoa antes que ele precise achar. No elenco do anime a meta é 9 de fidelidade dada pelo ChatGPT (D-106; pelo Gemini quando o ChatGPT está no limite, D-108) com a foto, anexando sempre uma referência e duas fotos do nosso modelo, um personagem de cada vez, do 1 ao 10; o Ravi foi apagado (D-109).
- Quer pesquisa antes de criar: anatomia real, física real, vídeo real, várias fotos de vários ângulos.
- Quer processo: cada criação vira esteira, para a próxima sair mais rápida com a mesma qualidade.
- Documentação sempre atualizada no mesmo commit (D-062), e todo erro corrigido ganha teste.

- **Correção vale para todos os personagens** (2026-12-25), não só para o que está na tela: ponha no gerador ou no padrão da ficha, nunca só num personagem. O elenco é o do Beyblade G-Revolution, fiel ao anime, comparado com foto da web (D-100).

## O que ele sempre cobra na aparência

1. **Corpo não tem quina.** Junções suaves e uniformes, quase nunca marcadas ou pontudas.
2. **Máquina tem quina.** Lançador e bey: pontas, cortes, camadas, partes fundas, peça por peça, com textura (D-083).
3. **Nada é plano.** Rosto, corpo e roupa têm partes que saltam e partes que afundam; é isso que dá qualidade.
4. Adolescente atlético que treina força: ombro para fora do tronco, pulso largo, peito alto com volume, músculo desenhado por sombra, braço de "3 meses de treino" (D-089). Rosto fino, nunca quadrado; franja sobre a testa.
5. Roupa descolada do corpo, com caimento real, mais larga em uns pontos e mais justa em outros.
6. Menos linha preta, mais textura, sombra e profundidade.
7. Mão fechada **em volta** do objeto, nunca dentro dele, e dedos com proporção real.
8. Articulação só dobra para onde o corpo dobra.
9. Movimento com o corpo todo, e a roupa acompanha.
- Boca aberta com moderação, também no grito: no máximo 9 graus de mandíbula (D-113).
- Mais detalhe, textura e precisão nas peças, perto do realista (D-114).
- Corpo primeiro, sem roupa e de short branco, até a nota 8; depois a roupa, separada (D-115).
- A referência das análises é um painel com 2 a 3 versões realistas de fãs, fixo e salvo por personagem, sempre o mesmo em toda rodada (D-123).
- Tudo o que ele pede vai para os documentos **e** para todos os terminais, sempre (D-120).
- Corrige anatomia pelo nome do músculo e manda foto de referência; quer o defeito achado por nós antes dele, com medida.
- **Selo de pronto (D-124):** etapa com selo não se remodela. Os dez corpos já têm. Ao vestir, ajuste a roupa ao corpo, nunca o contrário; do corpo, só o rosto muda.
- Avaliação: ChatGPT primeiro (página ou `codex exec -i`), Gemini quando o limite acabar.
- **Detalhe sutil é o que faz a diferença (D-125):** olhe o personagem em vários ângulos, liste os detalhes (de onde a mecha nasce, para onde dobra, sobrancelha por cima ou por baixo, traço do olho) e só então ajuste. Pode ficar caricato.
- **A roupa fica sobre o corpo (D-128):** o corpo aprovado não afina nem engorda ao vestir; compare a perna nua com a vestida. O Tyson é o único 100% pronto e serve de régua para os olhos e as sobrancelhas.
- **Trabalho em série (D-130):** uma peça por vez, commit e push ao terminar cada uma, e só voltar a ele quando todas estiverem prontas. Pesquise em toda a web, não só na wiki.
- **Em lote, com prévia:** corrija todos juntos, valide a prévia no Blender (`--rascunho`) e só depois gere os finais em paralelo. Peça ao Gemini a imagem corrigida como alvo.
