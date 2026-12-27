# Mecanismo de cada bey

Cada bey joga com o truque do brinquedo dela: a ponta que se escolhe, a que muda no meio da luta, a mola, o ímã (D-254). O que é fato e o que é adaptação está na ficha de cada bey, em `pesquisa-bakuten/personagens/<dono>/beyblades/<bey>/README.md`; como a pesquisa foi feita, em [`PESQUISA_DE_BEYS.md`](PESQUISA_DE_BEYS.md).

Os dados ficam em `src/content/mecanismos.js`, as regras em `src/sim/mecanismos.js` e os testes em `tests/mecanismos.test.js`.

## Como se joga

| O que muda | Como | Quem |
| --- | --- | --- |
| Ponta ou lado do giro, antes da rodada | ↑ ↓ na tela "Como vai lançar?"; ← → continuam no ângulo. A escolha fica marcada na rodada seguinte | Dranzer S, F, V e MS, Black Dranzer, Dragoon V2 e as HMS |
| Ponta, no meio da luta | Sozinha, entre 50% e 66% do giro (cada rodada sorteia o ponto), ou antes, com ✕ + ○. Não volta na mesma rodada | Dranzer V2 |
| Eixo travado ou solto | Sozinha, com o giro | Driger F, Draciel Metal Ball Defenser |
| Ponta de pé ou inclinada | Inclinando (postura, pancada ou lançamento) | Driger S, Driger V2, Galeon, Galeon 2 |
| Mola do Engine Gear | ✕ + ○ a qualquer hora; **na hora da trava dela, rende 35% mais** | As da série G |

**No modelo** (D-264): a peça se mexe de verdade, e um quadro no painel mostra a bey de baixo, na escolha e quando a ponta muda sozinha. As que só trocam o lado do giro mostram a bey inteira girando para o lado escolhido; Driger S, Driger V2 e as Galeons só inclinam, sem trocar peça.

A hora da trava: *First Clutch* solta sozinha no lançamento e vale acima de 50% do giro; *Hit Release* abre por 1,6 s depois de uma pancada forte, ou com menos de 40% do giro; *Middle Clutch* (Dranzer GT) vale entre 65% e 35% do giro. Quem não usou a mola até 18% do giro a vê soltar sozinha. O painel avisa quando a trava está aberta e quando a ponta da Dranzer V2 está prestes a recolher; na hora, a bey pisca.

Dois ímãs perto um do outro se puxam (polos diferentes) ou se afastam (iguais); contra bey sem ímã não acontece nada, como no brinquedo.

A CPU escolhe a ponta pelo tipo do rival a partir do nível 2, e usa a mola na hora certa conforme o nível.

## Números

Tabela `MECANISMO` em `src/sim/mecanismos.js`. Os modos multiplicam as contas do choque, da velocidade e do gasto em 5% a 20%: o mecanismo dá um plano, não a vitória.

- **A mola do lançamento não empurra.** Um empurrão de 40%, ou mesmo de 10%, da velocidade máxima deixava a Dragoon G numa órbita alta pela rodada inteira (raio médio de 620 para 785 mm no treino). Virou velocidade e dano por cerca de 2 s; há teste para não voltar.
- **A média das pontas acabou.** `resolveTip`, em `src/beyblade/tips.js`, ainda faz a média do atrito das bases com vários modos para calcular os **atributos** da ficha. No piso, quem manda é o modo em uso.
- Bey com `tip` fixo na definição (bancada de teste) não arma o mecanismo.

`npm run beys:equilibrio [-- <partidas> <bey>]` joga cada bey com e sem o mecanismo dela, contra um painel de cinco.

Medição de 2026-12-27 (CPU nível 4, 60 a 120 partidas por bey, margem de ±9 a ±13 pontos): 46 beys, mudança média de +0,4 ponto. O que ela acusou e foi corrigido:

| Bey | Problema | Correção | Antes e depois |
| --- | --- | --- | --- |
| Wolborg 4 | Dar corda encurtava a espera da mola em 6 s a cada 3 s | 1 s, e um quarto do giro recuperado | +35 para +5 |
| Dranzer F | A ponta de ataque pagava gasto duas vezes: no piso e no multiplicador | Gasto a mais de 4%, dano de 10% | −20 para −5 |
| Dragoon G | O First Clutch não tinha hora boa, e a CPU usava a mola com o giro cheio | Vale acima de 50% do giro; a CPU espera 65% | −12 para +12 |
| Driger S | Passava 88% da luta inclinada e saía do centro | Limites maiores e semiplana quando inclina | −15 para −3 |

O equilíbrio **entre** as beys já era desigual antes dos mecanismos (Wolborg 4 com 83% e Dragoon S com 7% contra o painel) e continua: é trabalho à parte.

Uma mudança menor que 10 pontos nessa medição é ruído. Para comparar um par, use pelo menos 36 partidas.

## Todas as beys

Tabela e fichas saem de `npm run beys:mecanismos`; não edite à mão.

<!-- tabela:inicio -->
| Bey | Mecanismo | Quando muda | O que faz no jogo |
| --- | --- | --- | --- |
| [dragoon-grip-attacker](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-grip-attacker/README.md) | Borracha larga e baixa | sempre valendo | A que mais corre e a que mais gasta giro. |
| [dragoon-s](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-s/README.md) | Storm Grip | sempre valendo | Curva mais fechada que a das outras de borracha; gasta mais giro. |
| [dragoon-f](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-f/README.md) | Fantom Grip | sempre valendo | Demora mais a perder a corrida e fica mais firme que a Dragoon S, com curva mais aberta. |
| [dragoon-v](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-v/README.md) | Ponta magnética | ímã | Perto de outra bey com ímã, polos iguais se afastam e diferentes se puxam. Gasta menos giro que as Dragoons de borracha. O polo não está nas fontes: usamos Norte. |
| [dragoon-v2](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-v2/README.md) | Disco magnético de dois lados | ímã | Antes de cada rodada, ↑ ↓ viram o disco: Sul puxa quem é Norte e afasta quem é Sul. Alta, leva um pouco mais dos golpes que levantam. |
| [dragoon-v2-high-power-custom](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-v2-high-power-custom/README.md) | Rádio controle | sempre valendo | Obedece ao direcional muito mais que as outras, mas gasta mais giro. |
| [dragoon-g](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-g/README.md) | First Clutch | mola do Engine Gear | A mola solta sozinha logo depois do lançamento: por cerca de 2 s ela corre mais e bate mais forte. ✕ + ○ rende mais enquanto ela tem mais da metade do giro. |
| [dragoon-gt](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-gt/README.md) | Turbo | mola do Engine Gear | A largada é a mais forte do jogo, e a mais curta. Vale também para ✕ + ○. |
| [dragoon-ms](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-ms/README.md) | Grip Flat Core | antes da rodada, na mão | Na parte alta da arena a borracha agarra e ela acelera. Antes de cada rodada, ↑ ↓ escolhem o lado do giro. |
| [dragoon-ms-ultimate-version](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dragoon-ms-ultimate-version/README.md) | Grip Flat Core (Ultimate) | antes da rodada, na mão | A maior tração do jogo, com curva mais aberta. Antes de cada rodada, ↑ ↓ escolhem o lado do giro. |
| [dranzer-f](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/dranzer-f/README.md) | Três pontas | antes da rodada, na mão | Antes de cada rodada, ↑ ↓ escolhem uma das três pontas. |
| [master-dragoon](../../pesquisa-bakuten/personagens/tyson-granger/beyblades/master-dragoon/README.md) | SG Flat | sempre valendo | Baixa, joga a outra um pouco mais longe e é mais difícil de empurrar. |
| [dranzer-s](../../pesquisa-bakuten/personagens/kai-hiwatari/beyblades/dranzer-s/README.md) | Spiral Change | antes da rodada, na mão | Antes de cada rodada, ↑ ↓ escolhem a ponta. Nas duas o eixo gira livre: ela aproveita melhor o giro no fim, mas defende pouco. |
| [dranzer-f@kai-hiwatari](../../pesquisa-bakuten/personagens/kai-hiwatari/beyblades/dranzer-f/README.md) | Três pontas | antes da rodada, na mão | Antes de cada rodada, ↑ ↓ escolhem uma das três pontas. |
| [black-dranzer](../../pesquisa-bakuten/personagens/kai-hiwatari/beyblades/black-dranzer/README.md) | Três pontas (proibida) | antes da rodada, na mão | Antes de cada rodada, ↑ ↓ escolhem uma das três pontas. |
| [dranzer-v](../../pesquisa-bakuten/personagens/kai-hiwatari/beyblades/dranzer-v/README.md) | Volcano Change | ímã | Antes de cada rodada, ↑ ↓ viram o eixo. Ataque obedece bem; Resistência aproveita o giro no fim, mas desequilibra fácil. Ímã Sul. |
| [dranzer-v2](../../pesquisa-bakuten/personagens/kai-hiwatari/beyblades/dranzer-v2/README.md) | Customize Clutch | sozinha, no meio da rodada | Começa em Resistência. Entre 66% e 50% do giro (sorteado a cada rodada), a ponta recolhe e ela dispara em pétalas. ✕ + ○ antecipam a troca. Não volta atrás na rodada. |
| [dranzer-g](../../pesquisa-bakuten/personagens/kai-hiwatari/beyblades/dranzer-g/README.md) | Hit Release | mola do Engine Gear | Depois de uma pancada forte, ou com menos de 40% do giro, a trava abre por um instante: ✕ + ○ nessa hora rende mais. Se ninguém usar, ela solta sozinha no fim. |
| [dranzer-gt](../../pesquisa-bakuten/personagens/kai-hiwatari/beyblades/dranzer-gt/README.md) | Reverse com Middle Clutch | mola do Engine Gear | A trava abre no meio da luta, entre 65% e 35% do giro: ✕ + ○ nessa hora rende mais. A reversão dela bate mais e custa um pouco de giro. |
| [dranzer-ms](../../pesquisa-bakuten/personagens/kai-hiwatari/beyblades/dranzer-ms/README.md) | Manual Change Core | antes da rodada, na mão | Antes de cada rodada, ↑ ↓ escolhem ponta e lado do giro. Ataque: a mais veloz das Dranzers e a mais fácil de jogar para fora. |
| [driger-s](../../pesquisa-bakuten/personagens/ray-kon/beyblades/driger-s/README.md) | Metal Change | quando a bey inclina | De pé, Resistência; inclinada, Ataque. Inclina com o lançamento Inclinado, ao acelerar (R2) ou ao apanhar, e aí a resposta sai mais forte. |
| [driger-f](../../pesquisa-bakuten/personagens/ray-kon/beyblades/driger-f/README.md) | Full Auto Clutch | sozinha, com o giro | Acima de 55% do giro ataca com a ponta travada. Abaixo, o eixo solta sozinho: ela perde menos giro ao apanhar e aguenta até o fim. |
| [driger-v](../../pesquisa-bakuten/personagens/ray-kon/beyblades/driger-v/README.md) | Magnecore Sul | ímã | Puxa as beys de ímã Norte e afasta as de Sul. Corre gastando menos giro. |
| [driger-v2](../../pesquisa-bakuten/personagens/ray-kon/beyblades/driger-v2/README.md) | Customize Metal Change | quando a bey inclina | De pé, Resistência; inclinada, Ataque, mais comportada que a Driger S. As garras levantam mais a outra. |
| [driger-g](../../pesquisa-bakuten/personagens/ray-kon/beyblades/driger-g/README.md) | First Clutch | mola do Engine Gear | A mola solta sozinha logo depois do lançamento: por cerca de 2 s ela corre mais e bate mais forte. ✕ + ○ rende mais enquanto ela tem mais da metade do giro. A base lisa aproveita um pouco melhor o giro no fim. |
| [driger-ms](../../pesquisa-bakuten/personagens/ray-kon/beyblades/driger-ms/README.md) | Semi-Flat Core | antes da rodada, na mão | Antes de cada rodada, ↑ ↓ escolhem o lado do giro. |
| [draciel-metal-ball-defenser](../../pesquisa-bakuten/personagens/max-tate/beyblades/draciel-metal-ball-defenser/README.md) | Esferas que sobem | sozinha, com o giro | Acima de 50% do giro é uma rocha. Abaixo, fica mais fácil de empurrar, mas gasta bem menos giro. |
| [draciel-s](../../pesquisa-bakuten/personagens/max-tate/beyblades/draciel-s/README.md) | Esferas de peso | sempre valendo | Mais difícil de empurrar. |
| [draciel-f](../../pesquisa-bakuten/personagens/max-tate/beyblades/draciel-f/README.md) | Bola com óleo | sempre valendo | A que menos gasta giro entre as Draciels, e firme. |
| [draciel-v](../../pesquisa-bakuten/personagens/max-tate/beyblades/draciel-v/README.md) | Haste magnética | ímã | O ímã mais forte do jogo: segura as de polo Sul e empurra as de Norte. Em troca, demora mais a se aprumar. |
| [draciel-v2](../../pesquisa-bakuten/personagens/max-tate/beyblades/draciel-v2/README.md) | Esferas que deslizam | ímã | Antes de cada rodada, ↑ ↓ deslizam as esferas: para fora, mais firme e mais gasto; para dentro, mais ágil e mais tempo de giro. |
| [draciel-g](../../pesquisa-bakuten/personagens/max-tate/beyblades/draciel-g/README.md) | Hit Release | mola do Engine Gear | Depois de uma pancada forte, ou com menos de 40% do giro, a trava abre por um instante: ✕ + ○ nessa hora rende mais. Se ninguém usar, ela solta sozinha no fim. Com menos de 35% do giro, demora mais a se aprumar. |
| [draciel-ms](../../pesquisa-bakuten/personagens/max-tate/beyblades/draciel-ms/README.md) | Sharp Core | antes da rodada, na mão | Poupa muito giro e demora mais a se aprumar. Antes de cada rodada, ↑ ↓ escolhem o lado do giro. |
| [gaia-dragoon](../../pesquisa-bakuten/personagens/daichi-sumeragi/beyblades/gaia-dragoon/README.md) | G Ball | sempre valendo | O peso joga a outra mais longe, mas ela mesma demora a se aprumar. |
| [gaia-dragoon-v](../../pesquisa-bakuten/personagens/daichi-sumeragi/beyblades/gaia-dragoon-v/README.md) | Magnecore Sul | ímã | Puxa as de ímã Norte e afasta as de Sul. Ataca forte gastando pouco. |
| [gaia-dragoon-g](../../pesquisa-bakuten/personagens/daichi-sumeragi/beyblades/gaia-dragoon-g/README.md) | Hit Release nos triângulos | mola do Engine Gear | Depois de uma pancada forte, ou com menos de 40% do giro, a trava abre por um instante: ✕ + ○ nessa hora rende mais. Se ninguém usar, ela solta sozinha no fim. O disparo é mais forte, e a curva mais aberta. |
| [gaia-dragoon-ms](../../pesquisa-bakuten/personagens/daichi-sumeragi/beyblades/gaia-dragoon-ms/README.md) | Flat Core | antes da rodada, na mão | Antes de cada rodada, ↑ ↓ escolhem o lado do giro. |
| [wolborg-2](../../pesquisa-bakuten/personagens/tala/beyblades/wolborg-2/README.md) | Borracha com rolamento | sempre valendo | A borracha segura, não corre: difícil de empurrar e aproveita muito bem o giro no fim. Fora do chão, perde essa firmeza. |
| [wolborg-4](../../pesquisa-bakuten/personagens/tala/beyblades/wolborg-4/README.md) | Circle Survivor | mola do Engine Gear | Recupera um fio de giro o tempo todo. Pancada de quem gira à direita devolve um pouco mais e encurta a espera do ✕ + ○; a de quem gira à esquerda dói menos. |
| [falborg](../../pesquisa-bakuten/personagens/bryan-kuznetsov/beyblades/falborg/README.md) | Ricochete | na parede | Bater na parede dá 1 s de velocidade a mais, uma vez a cada 2 s. |
| [falborg-2](../../pesquisa-bakuten/personagens/bryan-kuznetsov/beyblades/falborg-2/README.md) | Hit Release (presumido) | mola do Engine Gear | Depois de uma pancada forte, ou com menos de 40% do giro, a trava abre por um instante: ✕ + ○ nessa hora rende mais. Se ninguém usar, ela solta sozinha no fim. |
| [zeus](../../pesquisa-bakuten/personagens/brooklyn-masefield/beyblades/zeus/README.md) | Dois rolamentos | sempre valendo | O corpo gira solto do eixo: cada pancada custa menos giro, e ela aproveita bem o giro no fim. |
| [galeon](../../pesquisa-bakuten/personagens/lee/beyblades/galeon/README.md) | Semiplana | pelo ângulo do lançamento | O lançamento decide a rodada: Reto poupa giro; Inclinado corre e bate mais. |
| [galeon-2](../../pesquisa-bakuten/personagens/lee/beyblades/galeon-2/README.md) | Semiplana com núcleo de metal | pelo ângulo do lançamento | O lançamento decide a rodada, como na Galeon. O núcleo a deixa mais firme e menos veloz. |
| [galeon-2-eg](../../pesquisa-bakuten/personagens/lee/beyblades/galeon-2-eg/README.md) | First Clutch | mola do Engine Gear | A mola solta sozinha logo depois do lançamento: por cerca de 2 s ela corre mais e bate mais forte. ✕ + ○ rende mais enquanto ela tem mais da metade do giro. |
| [griffolyon](../../pesquisa-bakuten/personagens/robert-jurgen/beyblades/griffolyon/README.md) | Ponta em cilindro | sempre valendo | A pancada custa um pouco menos giro, mas ela demora mais a se aprumar. A força dela vem do anime, nos atributos. |
<!-- tabela:fim -->
