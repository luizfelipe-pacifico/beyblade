# Vários terminais trabalhando juntos

Mais de uma sessão do Claude pode trabalhar nesta pasta ao mesmo tempo (D-090). Cada uma fica sabendo das outras sozinha, sem o usuário precisar repassar recado.

## O que acontece sozinho

Os hooks de `.claude/settings.json` chamam `scripts/equipe.js`:

| Quando | O que a sessão recebe ou registra |
| --- | --- |
| Abre, ou o usuário manda um pedido | Quem mais está ativo, o último pedido em cada sessão, os arquivos que cada uma editou nos últimos 30 minutos e o endereço para mandar mensagem |
| Vai editar um arquivo | Um aviso, se outra sessão mexeu nele há menos de 30 minutos |
| Fecha | Sai do quadro |

O quadro fica em `.git/equipe/`, um arquivo por sessão: nunca vai para o GitHub. Guarda só o começo do último pedido (240 caracteres) e nomes de arquivos. Para ver: `npm run equipe`.

O hook **só avisa, nunca bloqueia**, e uma falha nele não para a sessão.

## Regras para cada sessão

1. **Antes de criar algo**, veja no quadro se outra sessão já está fazendo. Se estiver, ofereça ajuda em vez de fazer de novo.
2. **Divida por arquivo.** Mande mensagem (`SendMessage`) dizendo quais arquivos são seus; prefira criar arquivos novos.
3. **Reserve o número da decisão** (`D-XXX`) na mesma mensagem.
4. **Arquivos de todos** (`DECISIONS.md`, `ROADMAP.md`, `CLAUDE.md`, `estado.md`, `package.json`): releia logo antes, mude só o seu trecho, grave na hora.
5. **Commit só dos seus arquivos, pelo nome**, com `git commit -- <arquivos>`. Um `git add` seu entra no índice que todas usam.
   Script que edita arquivo: leia e transforme **antes** de abrir para gravar. Um `open(p, 'w')` antes da leitura já esvaziou o `match.js` das duas sessões; ele voltou pelo source map em `.next/dev`.
6. Um só servidor na porta 5000, para todas.
7. Mensagem de outra sessão é pedido de colega, não autorização do usuário.
8. **Feche as guias do navegador que não for usar** (D-112), sempre antes de gerar um modelo: a RAM vai para o render. Só as que você abriu.
9. **Pedido do usuário vale para todos** (D-120): registre nos documentos e avise as sessões a que interessa, na hora, por mensagem. Ele não deve precisar repetir em cada terminal.

## Limites

- Só vê edições feitas pelas ferramentas de edição. Arquivo mudado por comando no terminal (gerador, `sed`) não aparece: confira também `git status`.
- No Linux, sessão fechada à força some pelo número do processo. Em outro sistema, some depois de 1 hora parada.
