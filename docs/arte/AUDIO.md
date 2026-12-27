# Áudio: sons sintetizados

Todos os sons próprios são gerados por `scripts/synth.js` a partir de receitas JSON ([D-008](../projeto/DECISIONS.md#d-008-arte-e-som-próprios-gerados-a-partir-dos-dados)). Saída: WAV PCM 16-bit mono, 44,1 kHz, normalizado, com fade de 10 ms nas bordas. Mesma receita gera sempre o mesmo arquivo (ruído com semente).

```
node scripts/synth.js pesquisa-bakuten/feras-bit/dragoon/sons.json pesquisa-bakuten/feras-bit/dragoon/sons
```

## Formato da receita

```jsonc
{
  "sounds": {
    "rugido": {
      "duration": 2.2,                       // segundos (máx. 30)
      "gain": 0.9,                           // pico final após normalizar
      "seed": 7,                             // opcional
      "reverb": { "mix": 0.3, "decay": 0.75, "size": 1 },
      "layers": [
        {
          "wave": "saw",                     // sine | triangle | saw | square | noise | pink
          "start": 0, "length": 2.2,         // opcional, em segundos
          "freq": [[0, 90], [0.3, 140], [2.1, 60]],   // Hz; número ou envelope [[t, valor], ...]
          "gain": [[0, 0], [0.15, 1], [2.1, 0]],      // obrigatório
          "unison": 3, "detune": 25,         // vozes e espalhamento em cents
          "vibrato": { "rate": 6, "depth": 0.3 },     // Hz e semitons
          "growl": { "rate": 45, "depth": 0.7 },      // aspereza de garganta (modulação aleatória)
          "drive": 2.5,                      // saturação (tanh)
          "filter": { "type": "lowpass", "freq": [[0, 800], [1, 2000]], "q": 1 },
          "formants": [ { "freq": 500, "q": 4, "gain": 1 }, { "freq": 1100, "q": 6, "gain": 0.6 } ]
        }
      ]
    }
  }
}
```

Envelopes são pontos `[tempo_s, valor]` interpolados linearmente, com tempo relativo ao início da camada.

## Dicas de timbre

| Som | Receita base |
|---|---|
| Rugido (dragão, tigre, pantera) | `saw` grave (60–160 Hz) com `unison` 3, `growl` 35–60 Hz, `drive` 2–3, formantes 400–800 / 1000–1300 / 2200–2600 Hz + camada `pink` em `bandpass` |
| Grito de ave (fênix, falcão, grifo) | `saw`/`square` agudo (900–2500 Hz) com queda rápida de pitch, `vibrato` rápido, formantes altos, `reverb` longo |
| Uivo (lobo) | `saw` 300–700 Hz subindo e descendo devagar, `vibrato` 5 Hz, filtro `lowpass` abrindo |
| Tartaruga / terra | `sine`/`triangle` muito grave (40–80 Hz) + `noise` em `lowpass` (estrondo), ataque lento |
| Vento | `pink` em `bandpass` com frequência varrendo 400–3000 Hz |
| Fogo | `noise` em `bandpass` 1–4 kHz com `growl` rápido (crepitar) + `pink` grave |
| Raio / trovão | `noise` com ataque instantâneo e `highpass`, seguido de `pink` grave longo com `reverb` |
| Gelo / cristal | `sine` e `triangle` agudos (2–5 kHz) em notas curtas, `reverb` alto |

## Sons por fera bit (`feras-bit/<slug>/sons.json`)

| Nome | Duração | Uso no jogo |
|---|---|---|
| `invocacao` | 2–3 s | Fera surge em cima da bey (toca com `invocacao.svg`) |
| `rugido` | 1–2 s | Grito característico (seleção de personagem, provocação) |
| `ataque` | 1–1,5 s | Golpe especial (toca com `ataque.svg`) |

## Sons de batalha (`pesquisa-bakuten/sons-batalha/`)

`lancamento`, `giro` (loop), `choque-leve-1` a `-4` e `choque-forte-1` a `-4` (metal contra metal, `scripts/lib/rock.js`), `ring-out`, `parada`, `coracao` (última chance), `contagem` (3-2-1-Go Shoot!).

## O que soa na luta (D-241)

Só isto, e um teste trava a lista: `contagem` (3, 2, 1), `choque-leve` e `choque-forte` (batida das beys, no máximo uma a cada 220 ms, ou 110 ms se for forte) e `coracao` (vida baixa). Os outros sons próprios existem, mas a batalha não os toca.

## Trilha própria (D-239)

`npm run audio:trilhas` compõe por código, em `pesquisa-bakuten/trilhas/`:

- `entrada-<fera>.ogg` (7,4 s): toca com o vídeo do especial, que é mudo até o rugido. Cresce, cala por um instante e bate aos 4,8 s. Flauta de bambu na Dragoon, órgão e coro na Black Dranzer, shamisen na Driger, violino e sinos na Wolborg, coro e tímpanos na Zeus.
- `feras-cheia.ogg` (51 s, em laço): a música das feras em campo. `feras-base.ogg` é a versão calma, no mesmo compasso, que a batalha usa quando faltam as faixas do usuário.

**Faixas do usuário:** ficam só no computador dele. No PC para onde o projeto foi clonado em 25/12/2026 elas não existem: é preciso copiar `public/audio/musica/` e `public/video/abertura.mp4` do antigo. Conferido por medição (volume, faixas de frequência); o timbre depende do ouvido do usuário.

## Músicas e vozes: de onde vêm

As gravações do anime (temas de abertura e encerramento, trilha de fundo e dublagem) têm direitos autorais e **não são baixadas nem versionadas**. Por decisão do usuário, o áudio do jogo tem três fontes:

| Fonte | O que entra | Onde fica | Git |
| --- | --- | --- | --- |
| ROM do GBA (D-007) | Músicas e efeitos do *Beyblade G-Revolution* do próprio usuário, só para uso pessoal | `assets-rom/audio/` | Nunca |
| Trilhas originais (D-008) | Músicas novas no clima da abertura, feitas por script | `pesquisa-bakuten/audio/` (receitas) | Sim |
| Músicas do usuário (D-030) | Faixas que o próprio usuário baixou, só para uso pessoal | `public/audio/musica/` | Nunca |
| TTS provisório | As falas clássicas lidas por voz sintética até haver gravação própria | `public/audio/tts/` (gerado) | Nunca |

### Catálogo

- [`pesquisa-bakuten/audio/trilhas.json`](../../pesquisa-bakuten/audio/trilhas.json): temas das três temporadas como **metadado** (título, artista, episódios, compositor da trilha de fundo), com fonte na Wikipédia japonesa, e os espaços de música do jogo (`menu`, `selecao`, `lancamento`, `batalha`, `vitoria`, `resultado`), cada um com a fonte planejada e o status.
- [`pesquisa-bakuten/audio/falas.json`](../../pesquisa-bakuten/audio/falas.json): por personagem, as frases do anime já registradas nos READMEs (dublagem em inglês, com tradução nossa) e o grito de especial da bey do jogo. `origem: "jogo"` marca falas escritas para o jogo, que nunca são atribuídas ao anime. `tests/audio-catalog.test.js` garante isso.

### Músicas de fundo (D-246, D-247)

As 13 músicas da série clássica são do usuário e ficam fora do git, em `public/audio/musica/` e `public/video/musicas/`. `npm run musicas -- <pasta>` copia cada uma pelo nome (`<nome>.m4a` e `<nome>.mp4`) e tira a capa do vinil do vídeo. O catálogo, com nome, volume e história, é `src/content/musicas.js`.

- **Luta:** ordem sorteada, sem repetir antes de todas tocarem (`src/audio/playlist.js`). Sem os arquivos, toca `feras-base.ogg`, nossa.
- **Tela inicial, menus e seleção:** só o instrumental nosso, `tela-inicial.ogg`, em rock.
- **Biblioteca:** o vídeo escolhido, e mais nada.

De onde vieram as histórias: wiki de Beyblade no Fandom ([Music](https://beyblade.fandom.com/wiki/Music), as páginas das músicas e dos episódios), [Anime News Network](https://www.animenewsnetwork.com/encyclopedia/anime.php?id=2085), [Dublapédia](https://dublagem.fandom.com/wiki/Beyblade) e as descrições dos vídeos. Os episódios são os da versão em inglês; nenhuma fonte diz onde as versões brasileiras tocaram. Sem fonte: a original de "Hora de Lutar" (palpite nosso, não mostrado no jogo: "Round After Round").

### Mesa de som (D-250)

`src/audio/mesa.js`: grave (+4 dB em 95 Hz), bumbo (+3,5 dB em 62 Hz), harmônicos do sub entre 90 e 260 Hz, hall de 2,6 s sem grave dentro (senão embola) e um limitador. Os números estão em `MESA`.

### Vozes provisórias (TTS)

`npm run audio:tts` gera um WAV por fala em `public/audio/tts/<personagem>/<id>.wav` com a voz **Microsoft Maria Desktop** (pt-BR, do Windows, offline), tom 25% mais grave para os personagens. É provisório: a única voz pt-BR instalada é feminina, e os nomes de golpes em inglês saem com sotaque. Os textos vão para o PowerShell por arquivo (`scripts/tts.ps1`), nunca pela linha de comando.

### Extração da ROM (a fazer)

1. Identificar o motor de som do jogo (muitos jogos de GBA usam o MP2K/"Sappy" da Nintendo; **não confirmado** para este) com o mGBA e uma ferramenta como o agbplay.
2. Exportar cada música e efeito para `assets-rom/audio/` e anotar o endereço na ROM em [`REVERSE_ENGINEERING.md`](../referencias/REVERSE_ENGINEERING.md).
3. Preencher o campo `rom` dos espaços em `trilhas.json`. Uma análise do jogo indica só uma música de combate e poucas no modo RPG, então várias telas vão precisar de trilha original.

### Trilhas originais (a fazer)

O `scripts/synth.js` gera efeitos curtos (máximo de 30 s). As músicas em loop pedem uma extensão: sequência de notas, padrões de bateria e loop sem emenda, no ritmo e na energia de uma abertura de anime de 2001, sem copiar melodia de nenhum tema.

## A luta corpo a corpo das feras (D-255)

`scripts/lib/vozes-das-feras.js` tem as receitas: três socos, a queda, o mergulho e, para cada fera, dois esforços e duas dores. A garganta de cada uma é uma nota, duas ressonâncias da boca e quanto ela raspa (`GARGANTAS`). `npm run audio:trilhas -- vozes` gera só esses arquivos, e depois `npm run art:sync`. Tocam só no duelo e no modo supremo: o esforço e o soco no contato, a dor 90 ms depois.
