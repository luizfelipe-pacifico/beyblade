# Controles

Controle de referência: **DualShock 4 (PS4)**, dois jogadores ([D-001](../projeto/DECISIONS.md#d-001-controle-principal-é-o-dualshock-4-ps4)). Teclado é fallback.

**Aperto guardado (2026-12-26):** um quadro da tela pode não rodar nenhum tick da simulação (monitor acima de 60 Hz, câmera lenta, congelamento da pancada). O aperto desse quadro se perdia; agora fica guardado e entra no próximo tick (`guardar` e `entregar` em `src/input/frame.js`, com teste).

## Mapeamento "standard" do DualShock 4 na Gamepad API

Quando o navegador reconhece o controle, `gamepad.mapping === 'standard'` e os índices seguem o layout padrão do W3C:

| Índice | Botão PS4         | Índice | Botão PS4             |
| ------ | ----------------- | ------ | --------------------- |
| 0      | ✕ Cross           | 9      | Options               |
| 1      | ○ Circle          | 10     | L3 (clique analógico esq.) |
| 2      | □ Square          | 11     | R3 (clique analógico dir.) |
| 3      | △ Triangle        | 12     | D-pad ↑               |
| 4      | L1                | 13     | D-pad ↓               |
| 5      | R1                | 14     | D-pad ←               |
| 6      | L2 (analógico, `value` 0 a 1) | 15 | D-pad →          |
| 7      | R2 (analógico, `value` 0 a 1) | 16 | PS                |
| 8      | Share             | 17     | Clique do touchpad (nem todo navegador expõe) |

| Eixo | Significado                         |
| ---- | ----------------------------------- |
| 0    | Analógico esquerdo X (-1 esq., +1 dir.) |
| 1    | Analógico esquerdo Y (-1 cima, +1 baixo) |
| 2    | Analógico direito X                 |
| 3    | Analógico direito Y                 |

> Se `mapping` não for `'standard'` (acontece em alguns navegadores/sistemas), os índices podem ser diferentes. Por isso existe a tela de configuração de bindings por jogador.

## Mapeamento padrão das ações

Segue os comandos do jogo de GBA, confirmados nos textos de dica da ROM ([D-024](../projeto/DECISIONS.md#d-024-controles-da-batalha-iguais-aos-do-jogo-de-gba), [`GAME_FLOW.md`](../jogo/GAME_FLOW.md#controles-da-batalha-rom-e-proposta-para-o-dualshock-4)).

| Ação | DualShock 4 | Equivalente no GBA |
| --- | --- | --- |
| Mover | Analógico esquerdo e D-pad | Direcional |
| `attack`: toque é a investida rápida; segurar persegue e investe com a carga cheia; soltar no instante em que ela enche é o golpe perfeito (D-265) | ✕ | A |
| `defend` (segurar carrega) | ○ | B |
| `jump` | L1 (toque) | L |
| `dodge` | R1 (toque) | R |
| `acelera` (D-149) | R2 segurado; no teclado, V (P1) e U (P2) | não havia |
| Fera bit e, com ela em campo, ataque especial (D-136); com o laço completo, modo supremo (D-205) | L1 + R1 | L + R |
| Duelo das feras (D-204): ataque, defesa, esquiva | ✕, ○, R1 ou L1 | ataque, defesa, esquiva ou pulo |
| Engine Gear | ✕ + ○ segurados | A + B |
| Trocar a ponta no meio da luta (só a Dranzer V2, D-254) | ✕ + ○ segurados | — |
| Escolher a ponta, na tela do lançamento (D-254) | ↑ ↓ | — |
| **Poderes do elemento** (D-177, D-182) | L2 segurado, **uma** direção e atacar, defender ou pular ([`ARSENAL.md`](../jogo/ARSENAL.md)) | não havia |
| **Golpes especiais** (D-143) | **L2 segurado**, sequência no analógico direito (ou D-pad) e R2/✕, L1 ou R1/○ | ↑↓A, ←→A, →←A (combos) |
| Lançamento (D-135) | ← ou ↑ Reto, → ou ↓ Inclinado, ✕ confirma, ○ desfaz | A |
| `pause` / entrar como P2 | Options | Start |

Fera bit, Engine Gear e combos são **combinações** de `attack`, `defend`, `jump`, `dodge` e direções, então não têm binding próprio: remapear os botões base remapeia as combinações. As ações aceitas nas configurações salvas (`src/validate.js`, `ACTIONS`) e as lidas pelo input (`src/input/frame.js`) já são estas.

Com L2 segurado, ✕, ○, L1 e R1 só encerram sequências e o D-pad vira gesto; ao soltar L2, um botão ainda apertado só volta a valer depois de solto. Sequências, custos e a tabela por bey: [`GOLPES.md`](../jogo/GOLPES.md).

Atualize esta tabela e registre em `DECISIONS.md` se o mapeamento padrão mudar.

## Escolher o aparelho (D-135)

Cada jogador escolhe em **Configurações**, no menu principal ou na pausa. A escolha fica salva no navegador (`src/input/devices.js`).

| Opção | O que vale |
| --- | --- |
| Automático (padrão) | Controle da porta do jogador, se houver, e também o teclado |
| Teclado | Só o teclado; o outro jogador continua com o controle da porta dele ou, sem ele, fica com o primeiro ligado |
| DualShock 4 | Só o controle; sem controle ligado, o teclado continua valendo, para ninguém ficar preso |

Contra a CPU, o P1 pode usar os dois lados do teclado: WASD com F/G/R/T ou setas com K/L/I/O.

**Direção na batalha 3D:** "para cima" é sempre para longe da câmera. Contra a CPU a câmera gira com a luta, então o comando é convertido por `comandoNaArena` antes de chegar à simulação.

## Ajuda no controle (D-265)

`src/sim/assistencia.js` ajusta o comando de quem joga (`assistido: true`, posto pela tela) antes da simulação. A CPU não usa. Desliga em Configurações → Ajuda no controle.

- Segurar ataque: depois de 0,14 s a bey vai atrás da outra se o direcional estiver solto, e investe quando a carga enche, com fôlego e a menos de 0,7 raio.
- Freio: apontar para outro lado tira velocidade e vira a bey. Mediana para obedecer: 0,33 s sem, 0,13 s com.
- As dicas da luta seguem o último aparelho usado (`emUso` e `dicaDe` em `src/input/devices.js`): nunca use a configuração (`auto`) para escolher o que mostrar.

## Teclado

Quem não tiver controle joga pelo teclado ([D-015](../projeto/DECISIONS.md#d-015-jogo-completo-pelo-teclado-quando-não-há-controle)): batalha, menus e configurações. Os dois jogadores podem dividir o mesmo teclado, ou um usa o DualShock 4 e o outro o teclado.

### Mapeamento padrão

| Ação (botão do DualShock 4) | Jogador 1 (lado esquerdo) | Jogador 2 (lado direito) |
| --- | --- | --- |
| Mover | `W` `A` `S` `D` | Setas `↑` `←` `↓` `→` |
| `attack` (✕): ataque, confirmar | `F` | `K` |
| `defend` (○): defesa, voltar | `G` | `L` |
| `jump` (L1) | `R` | `I` |
| `dodge` (R1) | `T` | `O` |
| Fera bit (L1 + R1) | `R` + `T` | `I` + `O` |
| Engine Gear (✕ + ○) | `F` + `G` | `K` + `L` |
| Golpes especiais (L2 segurado): as direções viram a sequência | `Espaço` | `J` |
| `pause` (Options) | `Esc` | `P` |
| Trocar aba (L1 / R1), fora da batalha | `Q` / `E` | — |

Implementado em `src/input/frame.js` (D-024, D-025). Na batalha, L1/R1 são pulo e esquiva, então as abas só trocam nos menus.

Atalhos de menu para qualquer jogador: `Enter` confirma e `Backspace` volta.

### Regras

- **Teclas por posição física** (`event.code`, ex.: `KeyW`), não pelo caractere (`event.key`). Assim o layout funciona igual em teclado ABNT2, US ou com acentos.
- **Ativação automática:** sem controle conectado na porta do jogador, o teclado dele já está ativo e a interface mostra as teclas (`F`, `R`...) no lugar de ✕, R2 etc. Com controle conectado, os dois continuam funcionando.
- **Movimento digital:** tecla vale 1 (sem analógico). Diagonal (`W`+`D`) é normalizada para o vetor ter tamanho 1, para não andar mais rápido na diagonal.
- **Teclas presas:** ao perder o foco da janela (`blur`), todas as teclas são soltas. Senão uma tecla segurada durante o Alt+Tab continuaria "apertada".
- **Campos de texto** (nome do jogador) não disparam ações: digitar "W" no nome não move a beyblade.
- **Teclas que rolam a página** (setas, espaço) têm o padrão do navegador bloqueado durante o jogo.
- **Remapeável** na tela de Controles (clique em "Adicionar" e aperte a tecla), salvo no banco junto com os bindings do controle. `Esc` cancela a captura, por isso não pode ser capturado como tecla.

### Limite do teclado (ghosting)

Teclados comuns, principalmente de notebook, não registram certas combinações de 3 ou mais teclas ao mesmo tempo (*key rollover* limitado). Com dois jogadores no mesmo teclado isso aparece como "a tecla não respondeu". O layout padrão separa os jogadores nos dois lados do teclado para reduzir o problema. Se acontecer, remapeie para outras teclas e anote aqui a combinação que falhou.

## Ímã na mira (D-199)

Quem aponta mais ou menos para a outra bey recebe uma correção de até 14 graus, no direcional e na investida (`src/sim/ima.js`). A correção some na beira do cone, com a distância e quando a outra esquiva, pula ou cai. Não empurra a bey e vale igual para os dois jogadores.

## Cuidados conhecidos

- **Deadzone:** analógicos do DualShock 4 raramente param exatamente em 0, ainda mais em controles usados. O valor é configurável por jogador (0 a 0,9).
- **L2/R2 são analógicos:** use `buttons[6|7].value` com um limiar (ex.: `> 0.5`) em vez de só `pressed`, se precisar de sensibilidade.
- **Pausa sem mouse:** qualquer controle ou teclado navega (↑ ↓ escolhem, ✕ aperta, Options continua), mesmo o de quem acabou de trocar de aparelho. Ao sair, um botão ainda apertado só volta a valer depois de solto.
- **Vibração:** o DualShock 4 suporta `vibrationActuator` (`dual-rumble`) no Chrome/Edge; verifique antes de usar; Configurações → Vibração desliga.
- **Light bar e touchpad** não são acessíveis pela Gamepad API (exigiriam WebHID); fora do escopo por enquanto.
- **Steam aberto** pode capturar o DualShock 4 (Steam Input) e alterar o que o navegador recebe; feche-o se o controle se comportar de forma estranha.
- **Ordem dos jogadores:** o `index` do gamepad depende da ordem de conexão. Identifique cada jogador pela configuração salva, e peça "pressione ✕ para entrar" se houver dúvida.
- **USB que cai sozinho (27/12/2026):** o DualShock 4 é reconhecido e some 2 a 4 segundos depois, em laço. No Linux, `journalctl -k | grep usb` mostra `disabled by hub (EMI?)`: a queda é na ligação física (cabo, porta ou conector), antes de chegar ao jogo. Troque o cabo e a porta, ou use o Bluetooth.
- **Conexão:** funciona via USB e Bluetooth. Ao reconectar, o índice pode mudar; trate `gamepaddisconnected` pausando a partida. Vale também no servidor de desenvolvimento, onde só a perda de foco deixou de pausar (D-158); o `testar:controles` cobre isso.

## Como testar

1. Conecte os dois DualShock 4 e abra `http://localhost:5000`.
2. Confirme em [gamepad-tester](https://hardwaretester.com/gamepad) ou no console (`navigator.getGamepads()`) que `mapping` é `'standard'`.
3. Teste cada ação para os dois jogadores, desconecte/reconecte um controle no meio da partida e confira a pausa.

## Teste automático dos comandos

`http://localhost:5000/design-system/testar-controles` aperta cada comando na batalha de verdade, com legenda do que está fazendo: teclado, dois DualShock 4 simulados, misto e contra a CPU (`?tipo=teclado|dualshock|misto|cpu` começa sozinho). `npm run testar:controles` faz o mesmo sem abrir o navegador. Não cobre o aparelho físico: folga do analógico, vibração e Bluetooth.

`npm run testar:controles -- aparelho` (só Linux, com acesso a `/dev/uinput`) cria no sistema um gêmeo do DualShock 4 (`scripts/ds4-virtual.py`) e joga com ele no P2: passa pelo Linux e pela Gamepad API do navegador, e não por um controle simulado na página. Vibra os controles ligados. Não dá para injetar apertos no aparelho físico: ele manda o próprio estado cerca de 250 vezes por segundo e desfaz o aperto em 4 ms.

**27/12/2026, DualShock 4 CUH-ZCT2 no USB:** mapa `standard`, analógicos em 0,01 no repouso (sem folga), comando de vibração aceito e 43 de 43 comandos certos com o gêmeo.
