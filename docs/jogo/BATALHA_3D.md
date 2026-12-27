# Batalha em 3D

Como a batalha funciona, da escolha do lançamento ao fim da rodada (D-135, D-136). O estilo é o do app Beyblade Burst; a diferença é que aqui **o jogador controla o movimento da bey** durante a luta.

## O que o app faz e o que aproveitamos

Estudo de 2026-12-26, vendo quadro a quadro um [vídeo de batalhas do app](https://www.youtube.com/watch?v=DUrl7GeR37w) (as medidas da arena estão em [`BEY_BEHAVIOR.md`](BEY_BEHAVIOR.md#medidas-da-arena-do-app-burst-d-126)).

| No app | No nosso jogo |
| --- | --- |
| Câmera baixa, atrás da bey do jogador, olhando para o adversário | Igual contra a CPU; com dois jogadores, uma câmera só, que não gira |
| A arena inteira quase nunca aparece | Igual: a câmera enquadra as duas beys, não o prato |
| Arena escura com linhas de neon | É o prato dos estádios sem cenário 3D; os outros usam o cenário do anime |
| Rastro de luz, estrela no choque, faíscas | Iguais, nas cores do P1 e do P2; a investida deixa rastro de fogo |
| Defesa: esfera verde | Igual; racha com o desgaste e estilhaça quando quebra |
| Ataque do avatar com cena própria | Mini vídeo da fera bit, um por fera |
| O jogador só toca nos golpes, na hora certa | **O jogador dirige a bey**, ataca, defende, pula e esquiva |

## Fluxo

```
escolha            contagem          batalha                            fim da rodada
Reto | Inclinado → 3, 2, 1, Let  →  mover, atacar, defender...      →  faixa com o motivo
(cada um confirma)  it rip sozinha   L1+R1 cheia: fera em espírito      (parada, fora, decisão)
                                     L1+R1 de novo: vídeo → golpe       → próxima rodada ou resultado
```

1. **Escolha (`launch`, `countdown` nulo):** cada jogador escolhe Reto ou Inclinado e confirma com ✕. Quem não confirma em 10 s vai com o que está marcado.
2. **Contagem:** com os dois prontos, corre sozinha por 3 s. Os bladers puxam o ripcord e a bey sai do lançador. Todas entram com o **giro máximo** e a mesma força.
3. **Batalha (`battle`):** é aqui que o jogador assume. Comandos em [`CONTROLLERS.md`](../tecnico/CONTROLLERS.md).
4. **Fera bit:** com a barra cheia, L1 + R1 invoca. Ela aparece em espírito em cima da bey, olhando para o adversário, por 90 s (D-201), com 15% mais força, 55% mais velocidade, metade da perda de giro e um pouco de giro de volta. A bey corre em chamas da cor da fera, com cone de choque e estrondo acima de 0,7 m/s (D-147).
5. **Ataque especial:** com a fera fora, L1 + R1 de novo, e de novo a cada 30 s de fera. A simulação para, passa o vídeo, e na volta entram o nome do golpe do anime, o monstro na arena e o ambiente que ele deixa por 9 s (D-198).
6. **Fim (`finishing`):** a fera volta para o bit chip, os bladers comemoram ou lamentam e a faixa diz o motivo.

## Quem faz o quê

| Arquivo | Papel |
| --- | --- |
| `src/sim/launch.js`, `src/sim/match.js` | Regras. Não sabem de câmera, vídeo nem 3D |
| `src/game/camera-batalha.js` | Câmera, pura e testada: recebe a posição das beys, devolve onde filmar |
| `src/render/batalha-3d.js` | A cena (`Batalha3D`, sobre a `Arena3D` das arenas): beys, bladers, espíritos |
| `src/render/batalha-efeitos.js` | Rastro, anel, esfera verde, estrela, faíscas, onda e coluna de luz |
| `src/render/entrada-3d.js` | A chegada da fera na luta: do céu, do chão ou em raios (D-196) |
| `src/render/monstro-3d.js` | O golpe principal em tamanho de monstro, um por elemento, com os bladers arrastados (D-188) |
| `src/render/mistura-3d.js` | Mistura dos elementos a cada batida, fusão enorme e o relógio do ambiente na borda (D-198, D-201) |
| `src/render/fera-viva.js` | Faz a fera andar, respirar e rugir; é a mesma no vídeo e no espírito |
| `src/content/especiais.js` | Fera de cada bey, nome do golpe, roteiro e cenário dos 11 vídeos |
| `src/components/game/battle-screen.jsx`, `battle-hud.jsx` | Laço do jogo, painel, vídeo, faixas e pausa |
| `src/input/devices.js` | Teclado, DualShock 4 ou automático |

A simulação continua em milímetros e a 60 Hz. O render só lê: x da simulação é x do mundo, y da simulação é z.

## Câmera

- **Perseguição (contra a CPU):** atrás da bey do P1, a 19° de altura. "Para cima" no direcional é sempre para longe da câmera: `comandoNaArena` converte antes de a simulação receber.
- **Compartilhada (dois jogadores):** não gira, para o comando dos dois valer igual; 33° de altura e beys 25% maiores na tela.
- As duas beys ficam sempre no quadro: primeiro a câmera se afasta, depois a lente abre.
- Quem solta o golpe principal queima no elemento da fera; com fera de fogo, abre asas (`aura-blader.js`, D-220).
- No golpe que fecha a partida: 0,4 s em negativo, estouro na cor do vencedor e a fera dele gigante sobre a bey (`passarFinal`, D-219).
- Com as duas feras em campo, a câmera recua a cada 9 s, por 2,8 s, sem girar, até caberem as duas inteiras (`passarRespiro`, D-218).
- **Com a fera em campo, continua perto** (D-181). Só o golpe principal abre a imagem para a fera inteira (`passarPalco`), e depois volta. Barras de grade entre a lente e a luta não são desenhadas.
- Fora do golpe principal, ela **nunca sai do prato** (0,84 m do centro). Fora dele, a mureta e a grade tapam a bey do jogador.
- Com as beys coladas ela não troca de lado, senão a imagem gira a cada choque.

### Planos de cinema (D-140, D-142)

Planos curtos por cima da câmera do jogo: `src/game/planos.js` diz qual entra e onde a lente fica; `tomar()` e `dirigir()` de `src/render/batalha-3d.js` filmam. O mais pesado interrompe o mais leve e há uma folga entre eles (3,2 s nos fortes, 7 s nos leves). Com dois jogadores, só os fortes entram. O comando continua seguindo a câmera do jogo, então ninguém perde a direção.

| Quando | O que a câmera faz |
| --- | --- |
| Go Shoot | sai rente ao chão, ao lado da bey, e sobe em 1,1 s |
| Fera sai | olha de baixo para cima e recua, 1,5 s |
| Crítico, ou pancada com o embalo cheio | segue quem levou o golpe, inclinada, com câmera lenta |
| Aparo | de lado e rente ao chão, com o encontro das duas |
| Esquiva | acompanha quem passou no vazio, em câmera lenta |
| Pisão | desce do alto junto com a pancada |
| Punição | persegue a vítima arremessada, inclinada; o blader comemora |
| Interrupção | corte curto, 0,55 s |
| Choque das duas investidas | roda em volta das duas |
| Último minuto | grua do alto até as beys |
| Giro abaixo de 12% | chega cada vez mais perto da que bambeia, uma vez por rodada |
| Pancada forte | a luta congela por 60 a 90 ms |
| Correndo | desce até 6° na investida e se inclina na curva (contra a CPU) |
| Fim da rodada | 1,2 s na queda ou na saída de quem perdeu; depois gira em volta da vencedora, que fica abaixo da faixa do resultado |
| Troca de ponta (D-264) | a peça se mexe na bey, com onda e brasas no piso; o quadro do painel a mostra de baixo. Ele é desenhado num canto da tela grande e copiado antes de a arena ser desenhada por cima (`src/render/ponta-3d.js`): com um segundo WebGL, texturas e modelos seriam carregados de novo |
| Rocha no meio (D-263) | a câmera sobe o bastante para ver as duas por cima dela (`src/render/por-cima-da-rocha.js`) |
| Marca no piso com relevo (D-263) | os shaders de golpes, poderes, reações, arsenal e castigos pegam a altura de `src/render/piso-da-arena.js` (`medirPiso` e `SOBE`); a encosta (0,26) é a mesma de `alturaDaRocha` |
| Fim da partida (D-165) | Quem perdeu cai de joelhos, sujo (2,1 s); corte para quem venceu, do começo da comemoração; aos 4,6 s o painel abre e o blader vai para a direita (`filmarFim`). O estado dela é `this.vitoria`, separado do golpe final (`this.final`): enquanto os dois dividiam o objeto, a câmera virava `NaN` e toda partida terminava num céu vazio (`tests/fim-da-partida.test.js`) |

A lente também responde ao que o jogador faz (`humorDaLente`): carregar aproxima e desce, a guarda fecha, o embalo abre, o pulo sobe e a guarda aberta treme. O corpo da bey acompanha: recua e treme na carga, inclina na esquiva e na investida, mergulha no pisão e cambaleia com anéis amarelos quando está aberta. "Movimento reduzido" desliga tudo; em Configurações, a câmera de cinema e o tremor desligam separados.

O aviso da jogada fica embaixo do relógio: no meio da tela ele cobria justamente a pancada. A faixa do resultado espera 1 s, para a queda aparecer.

As referências são o trauma ao quadrado e a pausa de 60 a 120 ms ([Godot Camera2D](https://uhiyama-lab.com/en/notes/godot/camera2d-techniques/), [screen shake e hit stop](https://dev.to/saltmire/godot-4-screen-shake-and-hit-stop-in-one-script-11eh)) e o [Finish Zoom](https://www.ssbwiki.com/Finish_Zoom) do Smash.

## Fera em espírito e vídeos

- As feras têm esqueleto dado no jogo (D-203). Andam com a bey e só galopam na investida, na aceleração ou com o embalo cheio: correndo o tempo todo, correr não dizia nada (O-59). Num instante de paz, cada uma faz uma mania sua (D-213).
- Com as duas em campo, os corpos guardam pelo menos 0,62 m entre si, mesmo com as beys encostadas: antes viravam um borrão de duas cores (O-55). A cada 11 s, no máximo, um choque forte abre o plano `feras`: quase um segundo de lado, com as duas inteiras e o tempo mais lento (O-53).
- **Céu do duelo (D-255):** `roteiro-do-ceu.js` diz, para cada instante, onde estão as duas feras e a lente (puro, com teste de enquadramento); `ceu-do-duelo.js` desenha o céu 90 m acima da arena: abóbada com o Sol e as estrelas, mar de nuvens com os furos por onde elas passam, e 230 flocos de nuvem que formam o anel, o rastro e a poeira da queda. Tudo depende só do tempo da cena: nada fica guardado entre quadros. Dragão gira e cai em parafuso, ave fecha as asas, quadrúpede galopa no ar e bípede desce de cabeça. Cinco enquadramentos.
- **De corpo inteiro** só no duelo e no modo supremo (`feras-solidas.js`, D-204 e D-205): o espírito vira sólido, pisa na arena e a câmera abre. No duelo ela fica de lado, a 2 m, com a fera do jogador 1 à esquerda, e cada par de escolhas é uma cena (`coreografia.js`, D-215); no supremo, atrás e no alto, sem mudar a direção do controle.
- **São 11 vídeos, um por fera, não por bey.** O nome do golpe muda conforme a bey e é escrito pelo jogo.
- Roteiro de 6,95 s: o lugar (0 s), os passos (1,5 s), a fera chega (2,7 s), para (4,1 s), ruge (4,85 s), salta na lente com o golpe dela (5,65 s) e o clarão devolve à luta (6,55 s). A lente segue o rosto pelos ossos: no rugido a cabeça sobe e saía do quadro.
- O vídeo passa inteiro, sempre. Nenhum botão pula (D-147). Sem o vídeo no computador, ou com movimento reduzido, entra a arte da fera por 1,3 s.
- **Gravar:** `npm run art:videos-feras [-- <fera>]`, com o jogo no ar e o ffmpeg instalado. `QUADROS="0.5,3,5" PASTA=<pasta>` tira só fotos, para conferir antes. Prévia em `/design-system/feras-video`.
- Os vídeos ficam em `public/video/especiais/`, **fora do git**, porque mostram as feras fiéis ao anime (D-095).

## Quando falta alguma coisa

| Falta | O que o jogo faz |
| --- | --- |
| WebGL, ou a cena falha ao abrir | Batalha no desenho 2D (`ArenaRenderer`), com as mesmas regras |
| Cenário 3D (estádios do GBA) | Prato de neon |
| Modelo do blader | Arena sem ele |
| Modelo da bey ou da fera | A arte 2D do projeto no lugar |
| Vídeo da fera | Cena curta com a arte da fera |

## Desempenho

- As sombras do lugar são desenhadas uma vez; as beys têm sombra de contato própria.
- Quando os quadros ficam lentos, a cena perde resolução (até 0,75), não quadros.
- Medido na GPU integrada, com o Blender de outras sessões ocupando a máquina: 34 quadros por segundo na luta e de 22 a 34 com a fera em campo. **Falta medir com a máquina livre.**

## Especial, holograma e painel (D-137)

- **Holograma:** `Aura.feixe` (`batalha-efeitos.js`) é um cone de luz do bit chip aos ombros da fera; ela ganhou linhas e faixas que sobem (`fera-viva.js`).
- **Aura do especial:** efeito `furia` da simulação: duas cascas de chama na cor da fera, brasas e ondas no piso. A fera cresce 55% e a câmera se afasta para caber (`meiaFera`).
- **Engine Gear:** `prepararLuz` guarda a cor de cada peça e a acende enquanto dura o efeito `engine`.
- **Círculo da fera:** foto em `public/cards/feras/`, fogo em partículas num canvas (`src/render/fogo.js`) e ponteiro que segue o tempo restante, parando junto com a luta.
- **Embalo:** barra no painel, rastro quente e `pancadaComEmbalo`.

## Forma de cada golpe principal (D-207)

`pecasDa(desenho, t, k, az)` em `src/render/assinatura-3d.js` só faz a conta e devolve peças; `Assinatura3D` desenha com `InstancedMesh`. Regras:

- **`rente`:** peça em pé na borda. A que fica entre a câmera e a luta encolhe.
- **`inteira`:** com `rente`, encolhe por igual; só na altura, a pena virava um toco.
- **`fundo`:** cenário grande (asas, vulcão). Fica atrás da luta e some enquanto a câmera passa por ele.
- **`az`:** direção da câmera, seguida devagar no jogo e depressa no plano aberto.
- **Funil:** `funil: false` em `FORMAS` (`monstro-3d.js`) desliga o funil e os destroços dele. Só a Dragoon usa o funil: a Griffolyon tem um redemoinho de penas e a Black Dranzer uma coluna preta de borda rosa.
- **Escala desigual torce a normal:** tronco de cone esticado na altura pinta a borda no meio. Use cilindro reto quando a cor depende da borda (`beira`).
- **Onda da Draciel:** `crista(v)` dá a altura ao longo da onda, para a água e para a espuma.

## O que deu errado e não deve voltar

- Malha só de profundidade sem `transparent: true` é desenhada antes de toda a água, qualquer que seja o `renderOrder`: a fera virava um buraco no piso (O-63).
- **Vídeo do especial parado na imagem:** o Chrome recusa som antes de um clique ou tecla de verdade, e botão de controle não conta. `VideoEspecial` chama `play()`, tenta de novo mudo e só mostra a arte se o vídeo não andar. No Electron o som é liberado (`autoplayPolicy`).

- **Efeito somado à luz some em piso claro:** no BEGA, o anel e o rastro viravam branco puro. Os efeitos usam cor normal com transparência.
- **Câmera fora do prato:** a mureta cobria a bey do jogador.
- **Distância da câmera sem contar a inclinação:** as beys saíam do quadro (`tests/camera-batalha.test.js`).
- **Rastro em pedaços retos a 30 quadros por segundo:** a curva entre dois quadros agora é preenchida.
- **Bey duplicada:** o clipe de lançamento traz a própria bey; ela some quando a de verdade cai.

- Um plano com o alvo parado no ponto do choque perdia a bey arremessada: ele segue quem levou o golpe.

## Zona de choque e câmera livre de pedra (D-209)

- `zona-3d.js` desenha o círculo no piso curvo: linha branca com fundo escuro, para aparecer em qualquer arena; pisca nos 2 s finais e estoura na cor de quem tomou. A câmera inclui a zona no quadro e abre a lente até ela caber.
- O muro do ringue só mostra a metade de trás: a da frente virava névoa sobre as beys.
- A luz que cai na virada de fase e no ringue precisa baixar também `scene.environmentIntensity`; só com sol e céu, ninguém via (O-77).
- `tapaALente` (`src/game/camera-batalha.js`) esconde o blader que está entre a lente e a ação, ou bem atrás das feras no duelo e no plano das duas (O-72, O-80, O-92).
- **Bey na névoa (O-98):** o ar abre um furo em volta de cada bey no espaço da **tela** (`furos` em `reacoes-3d.js`); no espaço do chão, as camadas da frente tapavam o furo. O anel do jogador tem contorno escuro e, com fera em campo, é desenhado por cima de tudo.
- **Piso da luz (O-99):** as quedas de luz se somam; `luz` nunca passa de 0,14 para baixo, senão o sol fica negativo.
- **Última chance (O-101):** `sinalDaChance`, feixe dourado que encolhe.
- **Penumbra (O-97):** o céu e os letreiros têm luz própria e não escurecem com as lâmpadas; uma cúpula escura (`penumbra`, raio 3,4 m) entre a arena e o lugar escurece os dois juntos.
- **Chegada da fera:** `alturaLivre` testa se a grade da arena tapa a bey e sobe a câmera (O-95).
- **Forma grande sobre ambiente de outra fera (O-96):** a antiga se apaga rápido e a nova ganha a tomada aberta; antes ela nascia sem as duas coisas.
- O relógio do ambiente já existe no piso, em `mistura-3d.js` (`RELOGIO`): não criar outro na borda. O tempo dele aparece no painel do dono (D-214), porque a borda quase sempre está fora da tela.
- **Fusão enorme em três tempos:** cada elemento toma a sua metade, as frentes se chocam no meio com um clarão, e só então os braços se enrolam (O-57).
- `livreAte` mede, com raios a partir do centro, até onde a lente vai em cada direção. Começando de fora, o raio nascia dentro da pedra e não a via. A mureta e a grade do prato não contam: no BEGA elas colavam a câmera. `ladoLivre` escolhe para a cena aberta o lado com folga dos dois lados.

## Falta

- Jogar com dois DualShock 4 de verdade.
- Medir com a máquina livre e no Electron.
- A CPU de ataque ainda não vence a defesa ([`IA.md`](IA.md#pontos-de-melhoria-conhecidos)).

## Ver as beys com as feras em campo (D-244)

Ordem de desenho: o que é sólido, a marca das beys na máscara (`renderOrder` -5), efeitos e feras (até 11), aro (40), limpeza da profundidade só onde a marca ficou (41) e as beys de novo (42). Por isso a bey aparece por cima do espírito, mas continua escondida atrás da borda do prato. Precisa de `stencil: true` no renderizador. A janela é um segundo desenho com `setScissor`, sem feras nem poderes.
