# Poder de cada fera bit

Enquanto a fera está em campo (40 s, D-147), o elemento dela toma a arena ([D-148](../projeto/DECISIONS.md)). O golpe principal com vídeo continua à parte ([`GOLPES.md`](GOLPES.md)).

| Fera | Poder | O que faz | Como o outro responde |
| --- | --- | --- | --- |
| Dragoon | Furacões | Dois furacões varrem a arena, arrastam e cospem o oponente | Sair antes de 0,5 s dentro dele |
| Dranzer | Rastro de fogo | Cortina de fogo no caminho da bey. Encostar queima giro e fôlego por 1,1 s | Não cruzar o rastro (dura 2,4 s) |
| Black Dranzer | Chamas negras | De perto suga giro; cada choque rouba barra da fera | Lutar de longe |
| Driger | Tigres de raio | Cada choque chama um tigre que bate de novo 0,3 s depois | Levantar a guarda depois do choque |
| Draciel | Moinho d'água | Redemoinho no centro, com a Draciel dentro: puxa, freia, enfraquece, e o contra-ataque dela dói mais | Ficar na borda ou esquivar para sair |
| Gaia Dragoon | Terra rachada | Ondas no chão que empurram e desequilibram | Pular a onda |
| Wolborg | Prato congelado | O outro derrapa, demora a virar e perde giro | Jogar com movimentos longos, sem curva fechada |
| Falborg | Vento cortante | Lâminas retas que cortam de longe | Andar de lado |
| Galeon | Relâmpago negro | Casca elétrica: quem encosta é repelido e fica tonto | Bater com a guarda pronta, sem insistir |
| Griffolyon | Chuva de penas | Penas caem em volta do oponente | Sair das marcas no chão |
| Zeus | Rei das trevas | Arena escura; vórtice que puxa e tira giro, fôlego e barra | Ficar longe do vórtice |

## Regras comuns

- A esquiva atravessa qualquer poder, e a guarda segura metade.
- O poder só começa 0,6 s depois de a fera aparecer e some com ela.
- Cada fera tem uma cor só dela, usada na aura, nas chamas, no rastro da fera e no poder (`cor` em `src/content/poderes.js`).

## Código

| Arquivo | O que tem |
| --- | --- |
| `src/content/poderes.js` | Nome, elemento, cor e texto. É a fonte das dicas e dos avisos |
| `src/sim/poderes.js` | O que cada poder faz (`AGE`) e os números (`PODER`). O que o oponente sofre fica em `b.sofre`, refeito a cada tick |
| `src/render/poderes-3d.js` | O desenho. Só lê `b.poder`, nunca escreve |
| `tests/poderes.test.js` | Todo poder alcança o outro, some com a fera e respeita a esquiva |

Poder novo: um elemento nos três arquivos, uma resposta possível para o outro jogador e o teste.

## De onde veio

Pesquisa de 2026-12-26: fichas de `pesquisa-bakuten/feras-bit/`, trechos da Beyblade Wiki (Storm Attack, Blazing Gigs Tempest, Gatling Claw, Gravity Control, Spike Saw, Blizzalog, Stroblitz Attack, Dark Lightning, Wing Dagger, King of Darkness) e a Wikipédia japonesa. Nenhum episódio foi assistido.

- **Vem do anime:** tornado da Dragoon, fogo da Dranzer, tigres elétricos verdes da Driger, tromba d'água da Draciel que prende e tira energia, gelo do Wolborg, vento cortante do Falborg, raios do Galeon, penas afiadas da Griffolyon, escuridão da Zeus, e a Black Dranzer capturar outras feras.
- **É adaptação nossa:** as chamas negras, o chão rachado da Gaia Dragoon (nenhuma fonte diz "terra" com todas as letras), a cor dos raios da Galeon e todos os números.
- **Cores:** o vermelho da Dranzer e o azul da água da Draciel são pedido do usuário; no anime, o contorno da Draciel é roxo.

## Defeito achado

A marca de choque era apagada por `passoDosGolpes` antes de os poderes lerem: Driger, Galeon e Black Dranzer ficavam sem poder e ninguém via. Agora eles leem `state.chocou`, e o teste confere as 11.

## Técnica do acelerador (D-156)

Com a fera em campo, segurar R2 (V ou U no teclado) e fazer o gesto dela solta um poder maior. Números em `TECNICAS` (`src/sim/tecnicas-fera.js`). As da Dranzer e da Dragoon são pedido do usuário; as outras são criação nossa a partir do elemento de cada fera.

| Fera | Gesto | Efeito | Resposta |
| --- | --- | --- | --- |
| Dranzer | Parada, R2 | Sobe num tornado de fogo; o direcional mira; soltar R2 ou atacar cai em cima | Sair da marca, esquivar ou defender; se ela errar, fica aberta 1,1 s |
| Dragoon | R2 em círculo fechado | Furacão que puxa, levanta e joga do alto | Fugir de perto, esquivar ou defender (o escudo não deixa levantar) |
| Black Dranzer | Parada, R2 | Explosão que rouba giro e barra | Ficar longe enquanto ela carrega |
| Zeus | Parado, R2 | Vórtice que prende e tira giro e fôlego | Esquivar e correr para fora |
| Draciel | Parada, R2 | Maré que joga para longe | Esquivar a onda |
| Gaia Dragoon | Cair de um pulo com R2 | Onda de pedra que lança para cima | Esquivar a onda |
| Driger | Bater com R2 cheio | Três golpes de raio em seguida | Defender ou esquivar o choque |
| Galeon | Bater com R2 cheio | Explosão elétrica que arremessa | Idem |
| Wolborg | Bater com R2 cheio | Congela o oponente por 1,1 s | Idem |
| Falborg | Bater com R2 cheio | Corte que levanta | Idem |
| Griffolyon | Bater com R2 cheio | Agarra e joga para o alto | Idem |

**Queda:** custa 0,045 de giro por metro de altura, até 0,045. Quem tem asas ou voa paga 60%, ou 30% com a fera em campo. O pulo simples custa 0,0003. O mergulho da Dranzer não custa.
