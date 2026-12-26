# Jogos de Bakuten Shoot Beyblade: o que se repete na tela

Pesquisa de 2026-12-26 para a D-146: o que faz um jogo parecer Beyblade antes de a batalha começar. As telas foram estudadas em vídeo, quadro a quadro. **Só o padrão vem para o jogo**: nenhum logotipo, imagem ou som deles é usado, e o desenho é todo nosso.

## O que foi visto

| Jogo | Aparelho | Fonte |
| --- | --- | --- |
| Bakuten Shoot Beyblade 2002: Bey Battle Tournament 2 (Takara, 2002) | PlayStation | [vídeo, 10 min](https://www.youtube.com/watch?v=7HPJYIqlTlQ) e [`PS1.md`](PS1.md) |
| Bakuten Shoot Beyblade 2002: Nettō! Magne-tag Battle! (*V-Force: Super Tournament Battle*) | GameCube | [vídeo, primeiros 12 min](https://www.youtube.com/watch?v=a_MObUy9bno), [Wikipédia](https://en.wikipedia.org/wiki/Beyblade:_Super_Tournament_Battle), [crítica](https://nintendoworldreport.com/review/4208/beyblade-super-tournament-battle-gamecube) |
| Beyblade G-Revolution | Game Boy Advance | [vídeo, primeiros 15 min](https://www.youtube.com/watch?v=ivlgJR-TnWQ) e [`REVERSE_ENGINEERING.md`](REVERSE_ENGINEERING.md) |
| Bakuten Shoot Beyblade | Game Boy Color | [guia em texto](https://motokatsugamebu.blog.jp/archives/17721714.html): sem imagem das telas |

Não vistos: o primeiro Bey Battle Tournament do PS1 e a trilogia da Broccoli no GBA.

## Elementos padrão e onde entraram

| Elemento | PS1 | GameCube | GBA | No nosso jogo |
| --- | --- | --- | --- | --- |
| Olhos dos dois em faixas inclinadas durante a contagem, com o número no centro | sim | sim, número no círculo | não visto | `contagem.jsx` |
| Alguém narra toda tela, em caixa embaixo com rosto redondo ou quadrado | sim | sim | caixa de fala | `locutor.jsx`, com microfone: não temos arte do DJ do anime, e personagem não se inventa |
| Emblema da associação em anel, com texto em volta, cortado na borda | não | sim, em todo menu | não | `emblema.jsx`, com desenho e texto nossos |
| Placa com o nome da tela e letreiro repetido | placa metálica | placa branca e letreiro | não | `faixa-titulo.jsx` |
| Itens de menu em chapa de metal ou medalhão redondo | chapa | medalhão | lista | `menu-lista.jsx`: chapa com bit chip que gira no item em foco |
| Giro em número, junto da barra | sim | sim (até 9999) | sim, em rpm | `battle-hud.jsx`: "Giro 9999" |
| Nome e medidores sobre chapa escura | sim | sim | sim | `battle.css` |
| Triângulo de tipos na oficina | não visto | sim | estrelas de ataque, defesa e resistência | `triangulo-tipos.jsx`, na ficha do blader |
| Clarão entre os dois rostos no VS | sim | não visto | não visto | `.vs-clarao`, na entrada |
| WIN sobre uma oval, com o vencedor ao lado | não visto | sim | não | `FaixaDaRodada` |

## O que ficou de fora

- **Fundo verde de grade (PS1) e cinza e branco (GameCube):** cada jogo tem o seu. A paleta continua a da D-018.
- **Medidor de força no lançamento:** contraria a D-135 (todas saem no giro máximo).
- **Caixa do locutor durante a luta:** ocupa um quarto da tela e cobriria a arena; os avisos seguem embaixo do relógio (D-142).
- **Loja e pontos:** é sistema de jogo, não aparência.
