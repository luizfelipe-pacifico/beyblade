# Personagens: personalidade, bordões e uso no jogo

Os 10 personagens do elenco (`src/content/roster.js`) na versão **G-Revolution**, que é a do jogo. Complementa os READMEs em `pesquisa-bakuten/personagens/<slug>/README.md` (história, visual, beys e um perfil de IA em números) e o catálogo de falas [`pesquisa-bakuten/audio/falas.json`](../../pesquisa-bakuten/audio/falas.json) (ver [AUDIO.md](../arte/AUDIO.md#catálogo)). Aqui fica o que faltava: como cada um fala, os bordões com fonte, os nomes dos golpes em japonês e sugestões de fala e de CPU para o jogo.

Pesquisa feita em 2026-12-25. Fontes e o que foi descartado estão no fim.

## Convenções

- **Anime EN**: fala da dublagem em inglês (Nelvana), como a Beyblade Wiki (Fandom) ou o Wikiquote transcrevem.
- **Anime JP**: fala ou descrição da versão japonesa (Wikipédia JP).
- **PT-BR**: a dublagem brasileira foi feita **a partir da versão em inglês** (Double Sound, Rio de Janeiro, direção de Mauro Ramos; "dublagem base: McClear Digital Studios/Nelvana", segundo a Dublagem Wiki). Não achamos transcrição confiável de falas em português; toda frase em português neste doc é **tradução nossa**, salvo indicação.
- **Jogo**: fala escrita para o jogo. Como no `falas.json`, nunca é atribuída ao anime.
- **(incerto)**: sem fonte confiável, ou fontes em conflito.
- Frases curtas, no máximo uma linha. Nada de diálogo longo nem letra de música.

## O que vale para todos

### Grito de lançamento

| Versão | Grito | Fonte |
| --- | --- | --- |
| Hasbro / dublagem EN | "3, 2, 1... Let it rip!" | Wikipédia EN (*Beyblade*), dublagem EN |
| Takara / original JP | "3, 2, 1, Go Shoot!" (ゴーシュート) | Wikipédia EN (*Beyblade*, citada pelo Weblio) |
| Dublagem BR (série original) | Provavelmente "Let it rip!" em inglês, por vir da versão Nelvana (incerto) | Dublagem Wiki (dublagem base); em *Beyblade X* a dublagem BR mantém "Let it rip!" (JBox) |

O jogo já usa "Let it rip!" na contagem (`battle-screen.jsx`) e tem as duas versões no `falas.json`.

### Invocação da fera bit

O padrão da dublagem EN é **"<Fera>! <Golpe>!"** ou **"<Golpe> Attack!"**: "Tiger Claw Attack!" (Ray), "King of Darkness Attack!" (Brooklyn), "GO, DRAGOON!" (Tyson). Os nomes dos golpes **não são traduzidos** na dublagem EN e, por consequência, provavelmente nem na BR (incerto). Na dublagem EN, Gaia Dragoon se chama **Strata Dragoon**: a invocação do Daichi em inglês é "Strata Dragoon!".

Em japonês, os golpes têm nome em kanji com leitura em inglês (ex.: 銀河旋風撃, lido "Galaxy Storm"). A frase exata de invocação em japonês (ex.: "行け、ドラグーン!") **não foi confirmada** para nenhum personagem.

### Dublagem brasileira (elenco)

| Personagem | Dublador BR | Fonte |
| --- | --- | --- |
| Tyson | João Cappelli | Dublagem Wiki (S1 e G-Rev) |
| Kai | Bruno Miguel | Dublagem Wiki (S1 e G-Rev); confirma o que o README deixou em dúvida |
| Ray | Luiz Sérgio Vieira (G-Rev) | Dublagem Wiki |
| Max | Marcus Júnior | Dublagem Wiki (S1 e G-Rev) |
| Daichi | Gustavo Pereira | Dublagem Wiki (G-Rev) |
| Tala | Felipe Grinnan | Dublagem Wiki (S1 e G-Rev) |
| Bryan | Thiago Fagundes | Dublagem Wiki (S1; G-Rev não listado) |
| Lee | Anderson Coutinho | Dublagem Wiki (S1; G-Rev não listado) |
| Robert | José Leonardo | Dublagem Wiki (S1; G-Rev não listado) |
| Brooklyn | não encontrado | — |

Nomes usados na BR: os da versão EN (Tyson, Kai, Ray, Max, Hilary). Hiro como "Jin of the Gale" virou **"Jin Vendaval"** na BR, segundo a wiki pt-br do Fandom (fonte fraca, ver Descartados).

### Como a CPU pode refletir a personalidade

A CPU de hoje (`src/sim/ai.js`, [IA.md](IA.md)) muda o jeito de jogar pelo **tipo da bey** (ataque ronda a borda e investe; defesa e resistência voltam para o fundo da tigela) e pelo **nível** (`NIVEIS`: `reacao`, `precisao`, `mira`, `ousadia`, `defesa`). Não há perfil por personagem. A proposta abaixo é uma camada fina sobre o nível, sem mudar a física:

- **ousadia**: soma ou subtrai do valor do nível (limite 0,1 a 0,95). Mais ousadia = mais investidas e Engine Gear para fechar.
- **defesa**: idem, para segurar com ○ ou esquivar com R1.
- **fera**: quando soltar a fera bit. `cedo` = assim que a barra enche; `fecha` = só com o oponente abaixo de ~40% de giro (ou por desespero com o próprio giro baixo); `tipo` = a regra de hoje.
- **movimento**: `borda` (ronda e mergulha, como a ataque), `centro` (fundo da tigela) ou `misto`.

Cada personagem traz a sugestão na própria seção. Os números do README (agressividade 1 a 10) continuam como referência; aqui eles viram ajustes que a IA atual já sabe usar. Medir com `npm run cpu:duelo` antes de fixar (ver Pontos em aberto).

---

## Tyson Granger (木ノ宮タカオ)

**Bey no jogo:** Dragoon G (ataque, rotação esquerda). Dublagem: Motoko Kumai (JP), Marlowe Gardiner-Heslin (EN), João Cappelli (BR).

### Personalidade no G-Revolution

- JP: "短絡的で無鉄砲" (impulsivo e imprudente), mas com senso de justiça e paixão pela batalha. No G-Rev sofre com a pressão de campeão, briga com o Daichi e chega a ser tirado do time pelo Hiro; supera isso e vira o líder dos G Revolutions.
- A Wikipédia JP chama o espírito dele de **"ベイ魂" (bei-damashii, "alma de Beyblade")**: jogar pelo prazer de jogar, o que contagia até os bladers da BEGA.
- Fala solta e debochada na dublagem EN, cheia de "Dude". Chama o Kenny de "Chief" e o avô de "じっちゃん" (jitchan, "vovô") no JP.
- **Ao vencer**: comemora alto e estende a mão ao rival (Kai, Tala, Brooklyn). **Ao perder**: fica frustrado, mas treina e volta ("NO MORE RUNNING!").
- **Rivais**: Kai é o rival eterno; com o Daichi, implicância de irmão mais velho; com o Brooklyn, tenta "entender" o rival em vez de odiá-lo.

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "I would be scared if I wasn't so darn good." | EN | Fandom (epígrafe) |
| "No. It wouldn't be right to blade at 100%. I'll show you 1000%!" | EN | Fandom, Quotes |
| "We're all one big team, and that's the only way to come out on top!" | EN | Fandom, Quotes |
| "If you treat your bit-beast like dirt, they're bound to bite back." | EN (para o Enrique) | Fandom, Quotes |
| "GO, DRAGOON!" | EN | Fandom, Quotes |
| "Dude, this isn't the real sky. It's not gloomy, it's big and blue." | EN (para o Brooklyn) | Fandom, Quotes |
| "This is a team and no matter what happens we have to believe in each other." | EN (G-Rev) | Wikiquote, G-Rev |
| "NO MORE RUNNING!" | EN | Fandom, Quotes |
| じっちゃん ("vovô") | JP | Wikipédia JP |

### Golpes (G-Revolution)

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Galaxy Storm | 銀河旋風撃 (Ginga Senpū Geki, lido "Gyarakushī Sutōmu") | Dragoon G | Fandom, *Galaxy Storm* |
| Galaxy Turbo Twister | 銀河爆旋風弾 | Dragoon GT | Fandom, *Galaxy Turbo Twister* |
| Evolution Storm | não confirmado | Dragoon MS | Fandom, *Evolution Storm* |

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção (travar) | "I would be scared if I wasn't so darn good." / "Eu até teria medo, se não fosse tão bom assim." | anime (já no `falas.json`) |
| Lançamento | "3, 2, 1... Let it rip!" | anime |
| Vitória | "Valeu pela batalha! Quando quiser a revanche, tô aqui." | jogo |
| Derrota | "Ainda não acabou! Eu vou treinar e voltar mais forte!" | jogo |
| Fera | "Dragoon! Galaxy Storm!" | anime (padrão EN) |

**CPU:** ataque com `ousadia +0,15`, `defesa −0,1`, `fera: cedo`, `movimento: borda`. Quando estiver perdendo em giro, insiste em vez de recuar (a "virada" do README vira ousadia, não bônus de física).

---

## Kai Hiwatari (火渡カイ)

**Bey no jogo:** Dranzer G (equilíbrio). Dublagem: Urara Takano (JP), David Reale (EN), Bruno Miguel (BR).

### Personalidade no G-Revolution

- Calado, orgulhoso e frio por fora, mas, segundo a Fandom, um dos bladers **mais movidos por emoção** quando joga. No G-Rev volta a ser o Kai distante da 1ª temporada: deixa o time para enfrentar o Tyson de novo e quase não reconhece os colegas.
- JP: odeia "馴れ合い" (camaradagem fácil), mas no fundo é gentil e dá conselhos ao Tyson quando ele está em apuros. Despreza quem se apoia em dinheiro e poder: disse que o Johnny lhe era "虫が好かない" (não vai com a cara dele).
- Fala pouco. Tiques da dublagem EN: "Hn.", "Whatever.", "Dream on."
- **Ao vencer**: seco, sem festa ("Too tense for my taste."). **Ao perder**: frustrado, volta mais determinado (no mangá, a Fandom liga esse traço à fênix).
- **Rivais**: o Tyson é a obsessão; o Brooklyn é o rival do arco final (eps. 47–48).

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "Ha! I invented the word impossible. That's why I'm the champ." | EN | Fandom (epígrafe) |
| "If you think the battle is over, then you are sadly mistaken. It's only just begun." | EN | Fandom, *Kai Hiwatari/Quotes* |
| "Well, there's no 'Kai' in team either." | EN | Fandom, Quotes |
| "I'm not scared of anything." | EN | Fandom, Quotes |
| "Hey Brooklyn, it's you I want." | EN (G-Rev) | Wikiquote, G-Rev |
| "I have to muster every emotion I've got." | EN (G-Rev, contra o Brooklyn) | Wikiquote, G-Rev |
| "Hn." / "Whatever." | EN (tique) | Fandom, Quotes |
| 虫が好かない (mushi ga sukanai) | JP (sobre o Johnny, S1) | Wikipédia JP |

### Golpes (G-Revolution)

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Blazing Gigs | ブレイジングギグス; kanji 暗殺爆炎 segundo a Fandom (incerto) | Dranzer G | Fandom, *Blazing Gigs* |
| Blazing Gigs: Zan | ブレイジングギグス・斬 (variação só na exibição JP, contra o Rick) | Dranzer G | Fandom, *Blazing Gigs* |
| Blazing Gigs Tempest | ブレイジングギグス・テンペスト | Dranzer G / GT | Fandom, *Blazing Gigs Tempest* |
| Spiral Fireball | não confirmado | Dranzer MS | Fandom, *Spiral Fireball* |

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "Ha! I invented the word impossible." / "Rá! Eu inventei a palavra impossível." | anime (já no `falas.json`) |
| Lançamento | "Let it rip!" (Fandom registra o Kai dizendo) | anime |
| Vitória | "Hn. Era o esperado." | jogo |
| Derrota | "Isso não acabou. Ainda vou te vencer." | jogo |
| Fera | "Dranzer! Blazing Gigs!" | anime (padrão EN) |

**CPU:** equilíbrio com `precisao +0,1` (lê o oponente e solta no estalo), `ousadia −0,05` no começo, `fera: fecha`, `movimento: misto`. Contra o Tyson (Dragoon G), `ousadia +0,15` e `fera: cedo`: "contra rivais vai com tudo" (README).

---

## Ray Kon (金李 / Kon Rei)

**Bey no jogo:** Driger G (ataque). Dublagem: Aya Hisakawa (JP), Daniel DeSanto (EN), Luiz Sérgio Vieira (BR, G-Rev).

### Personalidade no G-Revolution

- Yin-yang (Fandom): calmo e educado fora da arena, competidor feroz dentro. JP: "基本的に冷静沈着だが、時に熱くなる" (sereno, às vezes se inflama).
- No G-Rev lidera o White Tiger X. Depois de perder para o Jin (Hiro) e ser provocado por ele, fica **inseguro e confiante demais** ao mesmo tempo, e perde partidas por isso. Volta a ser o Ray sereno no fim.
- Líder que se cobra: teve de tirar o Lee de uma luta e viu nisso uma falha dele como líder.
- Fora da arena cozinha bem (um chef diz que ele tem "料理の才能") e pratica artes marciais.
- **Ao vencer**: cordial, elogia o rival. **Ao perder**: não se lamenta, volta a treinar (Fandom).
- **Rivais**: o Lee (amigo de infância) e, no G-Rev, o Tyson, que ele quer vencer para provar que está à altura.

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "Give me 100%!" | EN | Fandom, Quotes |
| "Tiger Claw Attack!" | EN | Fandom, Quotes |
| "Feel the power of White Tiger X, Kai!" | EN (G-Rev) | Fandom, Quotes |
| "Gotta keep it together. Come on!" | EN | Fandom, Quotes |
| "Spin first with your hearts... and not your heads." (lição do Tao, repetida pelo Ray) | EN (G-Rev) | Fandom, Quotes |
| "Some things never change." | EN | Fandom, Quotes |
| "For goodness sake, Tyson, use a fork!" | EN | Fandom, Quotes |

### Golpes (G-Revolution)

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Gatling Claw | ガトリングクロー (Gatoringu Kurō) | Driger G | Fandom, *Gatling Claw* |
| Gatling Claw Maximum | ガトリングクローマキシマム | Driger G | README do Driger |
| Thunder Slash | サンダースラッシュ (Sandā Surasshu) | Driger MS | Fandom, *Thunder Slash* |
| Tiger Claw (clássico) | 白虎爪撃 (lido "Taigā Kurō") | Driger S / F | Fandom, *Tiger Claw* |

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "Give me 100%!" / "Me dê 100%!" | anime (já no `falas.json`) |
| Lançamento | "Let it rip!" | anime (padrão) |
| Vitória | "Boa batalha. Você me fez dar tudo." | jogo |
| Derrota | "Preciso manter a cabeça no lugar. Da próxima vez..." | jogo |
| Fera | "Driger! Gatling Claw!" | anime (padrão EN) |

**CPU:** ataque com `ousadia +0,05`, `precisao +0,05`, `fera: cedo` (o README descreve especial frequente), `movimento: borda`. Rajadas, não suicídio: não mexer em `defesa`.

---

## Max Tate (水原マックス / Mizuhara Max)

**Bey no jogo:** Draciel G (defesa). Dublagem: Ai Orikasa (JP), Gage Knox (EN), Marcus Júnior (BR).

### Personalidade no G-Revolution

- Alegre, paciente e esportista; "sempre sorrindo, raramente triste" (Fandom). No G-Rev fica mais sério: joga pelos PPB All Starz com o Rick e depois volta ao time do Tyson.
- JP: o japonês dele tem sotaque ("〜ネ") e palavras em inglês misturadas ("so cool"). Segundo a Wikipédia JP, o sotaque some a partir de *2002* (V-Force); não está claro se volta no G-Rev (incerto).
- Comida como piada recorrente: macarrão com mostarda na versão EN, **maionese** no JP (o Rick chega a dizer que não quer mais ser dupla dele por causa disso).
- Filosofia: "a chave está no blader, não na beyblade" (Fandom).
- **Ao vencer**: brincalhão, generoso com o perdedor. **Ao perder**: aceita com bom humor.
- **Rivais**: amizade de irmão com o Tyson; o Kai o chama, no JP, de "最強のライバルの一人" (um dos rivais mais fortes).

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "We're a team!" | EN | Fandom, Quotes |
| "Draciel, he's back!" | EN | Fandom, Quotes |
| "Introducing... Draciel!" | EN | Fandom, *Max Tate* |
| "My noodle style is the same as my blading style... Basic, but with a bit of zing." | EN | Fandom (epígrafe) |
| "I won't hold back cause you're new at this!" | EN | Fandom, Quotes |
| "You guys may wanna take some notes." | EN | Fandom, Quotes |
| "so cool" e o final "〜ネ" no meio do japonês | JP | Wikipédia JP |

### Golpes (G-Revolution)

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Gravity Control | não confirmado | Draciel G | Fandom, *Gravity Control* |
| Ultra Gravity Control | não confirmado | Draciel G | Fandom, *Ultra Gravity Control* |
| Aqua Shield | não confirmado | Draciel MS | Fandom, *Aqua Shield* |

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "We're a team!" / "Nós somos um time!" | anime (já no `falas.json`) |
| Lançamento | "Let it rip!" | anime (padrão) |
| Vitória | "Básico, mas com um toque especial!" (ecoa a frase do macarrão) | jogo |
| Derrota | "Foi uma ótima batalha! Bora de novo?" | jogo |
| Fera | "Draciel! Gravity Control!" | anime (padrão EN) |

**CPU:** defesa com `defesa +0,15`, `ousadia −0,15`, `fera: tipo` (sob ameaça, como hoje), `movimento: centro`. É o perfil que a IA já faz melhor (8 × 2 contra a ataque no IA.md).

---

## Daichi Sumeragi (皇大地)

**Bey no jogo:** Gaia Dragoon G (ataque), **Strata Dragoon G** na dublagem EN. Dublagem: Nao Nagasawa (JP), Mary Long (EN), Gustavo Pereira (BR).

### Personalidade no G-Revolution

- Hiperativo, teimoso, comilão e confiante demais; alívio cômico (enjoo de avião, implicância com o Tyson). Nunca desiste (Fandom).
- Criado nas montanhas, sem escola; coisas simples o confundem ("By the way... what does pressure mean?").
- JP: chama a Hilary de "おばさん" / "おばはん" ("tia", "velha") e leva bronca. Achava a Ming-Ming uma "ちゃらちゃらした歌のねーちゃん" (cantorinha fútil); depois da derrota, reconhece que ela é uma blader de verdade.
- **Ao vencer**: se gaba, quer o título de nº 1 do Japão. **Ao perder**: exige revanche na hora.
- **Rivais**: o Tyson (quer o título dele, depois vira parceiro de dupla); o Tala, que ele venceu e que jura revanche.

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "My name's Daichi. I challenge you! And when I win, I'll be Japan's number one Beyblader!" | EN | Fandom (epígrafe) |
| "I'm not leaving without a rematch!" | EN | Fandom, Quotes |
| "Take that!" (ao lançar) | EN | Fandom, Quotes |
| "Oh, I hate being patient and sitting still." | EN | Fandom, Quotes |
| "Is that right, motormouth?" | EN | Fandom, Quotes |
| "Ming Ming, you're a great beyblader!" | EN | Fandom, Quotes |
| おばさん / おばはん (para a Hilary) | JP | Wikipédia JP |

### Golpes (G-Revolution)

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Great Cutter | 豪転刃断 (lido "Gurēto Kattā") | Gaia Dragoon G | Fandom, *Great Cutter* |
| Spike Saw | 爆狂刃断 (lido "Supaiku Sō") | Gaia Dragoon MS | Fandom, *Spike Saw* |
| Vast Cutter / Vast Hurricane | 轟転刃断 (Cutter) | Gaia Dragoon V | README da Gaia Dragoon |

Todos os golpes lembram ferramentas de corte, pela profissão do pai (lenhador).

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "I'm not leaving without a rematch!" | anime (já no `falas.json`) |
| Lançamento | "Take that!" / "Toma essa!" | anime |
| Vitória | "Eu vou ser o número 1 do Japão!" | jogo (eco da fala do anime) |
| Derrota | "Não vou embora sem revanche!" | anime, tradução nossa |
| Fera | "Gaia Dragoon! Great Cutter!" (EN: "Strata Dragoon!") | anime (padrão EN) |

**CPU:** ataque com `ousadia +0,2`, `defesa −0,15`, `precisao −0,1` (impaciente, solta antes do estalo), `fera: cedo`, `movimento: borda`. O "nunca desiste" do README já é o padrão da IA (não há pânico).

---

## Tala (ユーリ・イヴァーノフ / Yuriy Ivanov)

**Bey no jogo:** Wolborg 4 (resistência). Dublagem: Chiaki Morita (JP), Jamie Haydon-Devlin (EN), Felipe Grinnan (BR).

### Personalidade no G-Revolution

- **Contradição entre fontes**: a Wikipédia JP diz que no G-Rev ele tem "狂気的な性格" (personalidade insana), mais próxima do mangá; a Fandom diz que, apesar do sarcasmo, ele é **protetor**: quer impedir que o Boris destrua o sonho de outros bladers e chora pelo Kai depois da luta contra o Brooklyn. No jogo, dá para juntar os dois: frio e cortante na batalha, leal fora dela.
- Sarcástico, irritadiço, orgulhoso e inteligente: descobre cedo que a Barthez Battalion trabalha para o Boris. Subestima adversários (Kenny, Daichi) e tem ciúme do Kai (Fandom).
- Na S1 era a "最終兵器" (arma final) da Borg, mantido numa incubadora (JP).
- **Ao vencer**: desdém gelado. **Ao perder**: aceita e jura revanche (contra o Daichi, Wikipédia JP).
- **Rivais**: o Kai (ciúme, depois parceria); o Daichi no G-Rev; o Tyson, com quem fez as pazes na S1.

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "If you still want an answer to your question, look into your heart, you'll find it there." | EN | Fandom (epígrafe) |
| 最終兵器 ("arma final", apelido na Borg) | JP (S1) | Wikipédia JP |

**Lacuna**: a Fandom não tem seção de citações do Tala e o Wikiquote não traz falas dele no G-Rev. O tom (desprezo por adversários "fracos") vem da Fandom e do README, sem frase literal confirmada.

### Golpes (G-Revolution)

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Novae Rog | 真闘神氷撃 (ノーヴァエ・ローグ) | Wolborg 4 | Fandom, *Novae Rog*; README do Wolborg |

Depois do golpe, o Wolborg fica **sem defesa** (Wikipédia JP: "必殺技を出した直後に無防備になる癖"). A Fandom diz que há duas variações do Novae Rog, usadas na mesma luta.

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "Vamos ver quanto tempo você aguenta." | jogo |
| Lançamento | "Let it rip!" | anime (padrão) |
| Vitória | "Previsível." | jogo |
| Derrota | "Na próxima, você não sai inteiro." | jogo |
| Fera | "Wolborg! Novae Rog!" | anime (padrão EN, já no `falas.json`) |

**CPU:** resistência com `defesa +0,1`, `ousadia −0,1` até o oponente cair abaixo de 40% de giro e `+0,2` depois, `fera: fecha`, `movimento: centro`. A janela sem defesa depois da fera é a fraqueza canônica; hoje a fera não tem recuo, então isso fica para quando houver efeito de fera por personagem.

---

## Bryan Kuznetsov (ボリス・クズネツォーフ / Boris Kuznetsov)

**Bey no jogo:** Falborg 2 (ataque). Dublagem: Wasabi Mizuta (JP), Craig Lauzon (EN), Thiago Fagundes (BR, S1).

### Personalidade no G-Revolution

- S1: "cruel e sem emoção", prefere ferir o blader a acertar a bey (Fandom); JP: calmo no dia a dia, mas "残忍で狡猾" (cruel e astuto), o "秘密兵器" (arma secreta) da Borg.
- G-Rev: reformado, "bem mais simpático e honrado" (Fandom), com um humor seco que aparece nas falas da dublagem EN. Continua com ódio do Boris (Volkov).
- Raramente perde a calma; quando perde, se apressa e erra (contra o Ray).
- **Rivais**: o Ray (S1); no G-Rev, o Garland (BEGA), que destrói a Falborg 2.

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "Aw, don't like the wind? Well, I have bad news for you! There's a tornado coming!" | EN | Fandom, Quotes |
| "Quit blowing hot air! ... And feel this breeze!" | EN | Fandom, Quotes |
| "That's just my way of saying hi." | EN | Fandom, Quotes |
| "Understood." | EN | Fandom, Quotes |
| "You can't fight fate, Ray." | EN (S1) | Fandom (epígrafe) |
| 秘密兵器 ("arma secreta") | JP (S1) | Wikipédia JP |

As falas de vento são da S1; não achamos falas literais do G-Rev (lacuna).

### Golpes (G-Revolution)

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Stroblitz Attack | não confirmado | Falborg 2 | Fandom, *Stroblitz Attack* |
| Stroblitz (S1) | não confirmado; descrito como 鎌鼬 (kamaitachi) | Falborg | README do Falborg; Wikipédia JP |

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "That's just my way of saying hi." / "É só o meu jeito de dizer oi." | anime |
| Lançamento | "Let it rip!" | anime (padrão) |
| Vitória | "Não gostou do vento? Eu avisei." | jogo (eco da fala do anime) |
| Derrota | "Entendido." | anime ("Understood."), tradução nossa |
| Fera | "Falborg! Stroblitz Attack!" | anime (padrão EN) |

**CPU:** ataque com `ousadia +0,2`, `defesa −0,1`, `fera: cedo`, `movimento: borda`. A "pressa" do README pode virar `precisao −0,1` quando o oponente sobrevive às primeiras investidas.

---

## Lee (ライ・チェン / Chen Rai)

**Bey no jogo:** Galeon 2 (equilíbrio). Dublagem: Kōichi Nagano (JP), Peter Cugno (EN), Anderson Coutinho (BR, S1).

### Personalidade no G-Revolution

- **Contradição entre fontes**: a Fandom o descreve como competidor feroz, que guarda rancor por anos; a Wikipédia JP diz "基本的には冷静沈着で礼儀正しく" (calmo e educado), que odeia golpes sujos mesmo contra o Ray. As duas concordam em **honra**: ele castiga o Kevin por tentar roubar dados.
- G-Rev: a raiva esfria, vira parceiro firme do Ray, mas é emotivo e às vezes **desaba** (crise contra a F-Dynasty). Na rodada simultânea contra os PPB foi o único a vencer (JP).
- O Rick e o Michael o chamam de "黒ネコ" ("gato preto") numa briga (JP).
- Domina todas as técnicas tradicionais do Tigre Branco; prefere aperfeiçoar o que já existe a aprender coisas novas (oposto do Ray).
- **Rivais**: o Ray (rancor na S1, irmão de vila no G-Rev); o Tala, que o vence no G-Rev.

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "You dare to insult me?!" | EN | Fandom, Quotes |
| "You forgot about me did you? I'll make sure you never forget me again!" | EN | Fandom, Quotes |
| "Still think you stand a chance?" | EN (S1) | Wikiquote, S1 |
| "Yeah right. Dream on." | EN (S1) | Wikiquote, S1 |
| "It's good to see you, Tyson." | EN | Fandom, Quotes |
| "I can't... watch a brother from my hometown suffer." | EN | Fandom, Quotes |
| "Give your head a shake! They'd do anything to make sure BEGA wins the battle!" | EN (G-Rev) | Fandom, Quotes |
| "It's my fault..." (atribuída à versão JP do G-Rev) | JP? | Fandom (incerto: sem o original japonês) |

### Golpes (G-Revolution)

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Spiral Lightning | não confirmado | Galeon 2 | Fandom, *Spiral Lightning* |
| Dark Lightning / Black Thunder (S1) | 暗黒雷 (lido "Dāku Raitoningu") | Galeon | Fandom, *Dark Lightning* |

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "You dare to insult me?!" / "Você ousa me insultar?!" | anime (já no `falas.json`) |
| Lançamento | "Let it rip!" | anime (padrão) |
| Vitória | "Ainda acha que tinha chance?" | anime ("Still think you stand a chance?"), tradução nossa |
| Derrota | "A culpa é minha..." | anime (incerto, ver acima) |
| Fera | "Galeon! Spiral Lightning!" | anime (padrão EN) |

**CPU:** equilíbrio com `ousadia +0,1`, `fera: fecha` (guarda para expulsar), `movimento: misto`. Gatilho de "fúria" do README: abaixo de 50% de giro, `ousadia +0,2` e `precisao −0,15`.

---

## Robert Jürgens (ラルフ・ユルゲンス / Ralph Jürgens)

**Bey no jogo:** Griffolyon (ataque). Dublagem: Yuki Matsuda (JP), Vince Corazza (EN, S1), José Leonardo (BR, S1).

### Personalidade no G-Revolution

- Aristocrata que valoriza honra e jogo limpo, arrogante na estreia (S1). No G-Rev **amadureceu**: cordial com o Tyson e disposto a ajudar (Fandom).
- Não vê sentido em enfrentar o mesmo adversário duas vezes; achava "trabalho em equipe" ridículo até perder para os Bladebreakers.
- **Diferença JP × EN**: no JP ele trata a própria fera como "単なる道具" (mera ferramenta); a versão EN e a Fandom destacam o "espírito de luta de séculos" da família.
- Joga xadrez, construiu o próprio estádio. No torneio europeu usava armadura prateada e uma **モーニングスター** (maça-estrela) como lançador (JP); o README fala em mangual.
- **Rivais**: o Tyson; o Johnny, colega de time de quem não gosta muito.

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "The name is Robert." | EN | Fandom, Quotes |
| "No, alas I am talking to trash." | EN (para o Tyson, S1) | Fandom, Quotes |

**Lacuna**: só essas duas falas confirmadas, ambas da S1. O Robert aparece pouco no G-Rev (os Majestics caem nas preliminares) e não achamos falas dessa fase.

### Golpes

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| Wing Dagger | não confirmado | Griffolyon | Fandom, *Wing Dagger* (estreia S1 ep. 30) |
| Wind Swords | não confirmado | Griffolyon | README (página própria não existe na Fandom; incerto) |

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "The name is Robert." / "Meu nome é Robert." | anime (já no `falas.json`) |
| Lançamento | "Let it rip!" | anime (padrão) |
| Vitória | "Uma vitória digna da casa Jürgens." | jogo |
| Derrota | "Admito: foi uma batalha honrada." | jogo |
| Fera | "Griffolyon! Wing Dagger!" | anime (padrão EN) |

**CPU:** ataque com `ousadia +0,2`, `fera: cedo` (quer o nocaute rápido), `movimento: borda`. Não gosta de luta longa: depois de ~40 s, `ousadia +0,1` extra.

---

## Brooklyn (ブルックリン)

**Bey no jogo:** Zeus (resistência). Dublagem: Sōichirō Hoshi (JP), Robert Tinkler (EN); BR não encontrado.

### Personalidade no G-Revolution

- Duas faces, "Jekyll & Hyde" (Fandom): gentil e amante da natureza (cuida de pássaros e insetos, foge do treino em lugar fechado), e psicótico e destrutivo quando pressionado.
- Gênio natural: copia um golpe depois de vê-lo uma vez e melhora o conselho do Hiro sozinho (JP). Como nunca treina, está em **98º no ranking** da BEGA e quase ninguém o conhece (JP).
- Fala com tédio e desdém durante a luta; o Garland diz que lutar com ele é um "地獄" (inferno) para quem se esforçou (JP).
- Tem "visões" do resultado das lutas ("Tyson's gonna win.").
- **Ao vencer**: indiferente. **Ao perder** (pela primeira vez, para o Kai): enlouquece, não aceita a derrota.
- **Rivais**: o Kai, que o vence; o Tyson, que "liberta" o coração dele na final. O resultado da final fica ambíguo no anime; o site oficial japonês dá a vitória ao Tyson (Wikipédia JP).

### Bordões e jargões

| Frase | Versão | Fonte |
| --- | --- | --- |
| "If you want me to put you out of your misery I will." | EN | Fandom (epígrafe) |
| "You're history." | EN | Fandom, Quotes |
| "King of Darkness Attack!" | EN | Fandom, Quotes |
| "Look at you. Utterly defenseless like a little child." | EN | Fandom, Quotes; Wikiquote |
| "This is such a complete waste of my time." | EN (G-Rev) | Wikiquote, G-Rev |
| "Why do you even bother? You know you can't win." | EN (G-Rev) | Wikiquote, G-Rev |
| "With ultimate power comes ultimate freedom." | EN | Fandom, Quotes |
| "Oh man, why me?" (ao ser desafiado) | EN (G-Rev) | Wikiquote, G-Rev |
| 地獄 ("inferno", como o Garland descreve as lutas dele) | JP | Wikipédia JP |

### Golpes

| Golpe (EN) | JP | Bey | Fonte |
| --- | --- | --- | --- |
| King of Darkness | não confirmado | Zeus | Fandom, *King of Darkness* (estreia G-Rev ep. 42) |

### Como o jogo usa

| Momento | Fala sugerida | Origem |
| --- | --- | --- |
| Seleção | "You're history." / "Você já era." | anime (já no `falas.json`) |
| Lançamento | "Que perda de tempo..." | anime ("waste of my time"), tradução nossa |
| Vitória | "Por que você ainda tenta? Você não pode vencer." | anime, tradução nossa |
| Derrota | "Isso... não é possível." | jogo |
| Fera | "King of Darkness Attack!" | anime |

**CPU:** resistência com `defesa +0,2` e `ousadia −0,2` na primeira metade (esquiva e deixa o outro se cansar), depois `ousadia +0,3` e `fera: fecha` (golpe único de finalização). Se o próprio giro cair abaixo do oponente, modo "berserk": `ousadia 0,95`, `mira +0,2` (menos precisão). É o chefe natural do modo arcade.

---

## Contradições entre fontes

| Assunto | Fonte A | Fonte B |
| --- | --- | --- |
| Tala no G-Rev | Wikipédia JP: personalidade insana (狂気的) | Fandom: sarcástico, mas protetor e altruísta |
| Lee | Fandom: feroz, guarda rancor | Wikipédia JP: calmo e educado, odeia golpe sujo |
| Robert e a fera | JP: a fera é "mera ferramenta" | EN/Fandom: espírito de luta de séculos, honra |
| Lançador do Robert | Wikipédia JP: モーニングスター (maça-estrela) | README/Fandom: mangual (flail) |
| Kanji do Blazing Gigs | Fandom: 暗殺爆炎 | Nome usual só em katakana (ブレイジングギグス); kanji estranho, tratar como incerto |
| Sotaque do Max | Wikipédia JP: some em *2002* | Nada confirma se volta no G-Rev |
| Final Tyson × Brooklyn | Anime: ambíguo | Site oficial (via Wikipédia JP): vitória do Tyson |

## Pontos em aberto

- **Falas em PT-BR da dublagem**: não achamos transcrição confiável. Os episódios dublados estão no canal oficial no YouTube (JBox, 2021); ouvir e anotar seria a fonte primária.
- **Invocações em japonês**: nenhuma frase de chamada da fera confirmada.
- **Tala, Bryan e Robert no G-Rev**: quase sem falas literais da temporada.
- **Correções sugeridas ao `falas.json`** (não feitas aqui): o especial do Bryan no G-Rev é **Stroblitz Attack** (o arquivo traz "Stroblitz", da S1); na dublagem EN a fera do Daichi é **Strata Dragoon**; as chamadas "<Fera>! <Golpe>!" seguem o padrão do anime, mas nem todas foram ouvidas literalmente.
- **Perfis de CPU**: são proposta. Antes de fixar, implementar como ajuste sobre `NIVEIS` e medir com `npm run cpu:duelo` (por exemplo, Max × Daichi e Brooklyn × Tyson), registrando os resultados no [IA.md](IA.md).

## Fontes

Beyblade Wiki (Fandom, EN), lida pela API do MediaWiki em 2026-12-25:

- Personagens: [Tyson Granger](https://beyblade.fandom.com/wiki/Tyson_Granger), [Kai Hiwatari](https://beyblade.fandom.com/wiki/Kai_Hiwatari) e [Kai Hiwatari/Quotes](https://beyblade.fandom.com/wiki/Kai_Hiwatari/Quotes), [Ray Kon](https://beyblade.fandom.com/wiki/Ray_Kon), [Max Tate](https://beyblade.fandom.com/wiki/Max_Tate), [Daichi Sumeragi](https://beyblade.fandom.com/wiki/Daichi_Sumeragi), [Tala](https://beyblade.fandom.com/wiki/Tala), [Bryan Kuznetsov](https://beyblade.fandom.com/wiki/Bryan_Kuznetsov), [Lee](https://beyblade.fandom.com/wiki/Lee), [Robert Jürgens](https://beyblade.fandom.com/wiki/Robert_J%C3%BCrgens), [Brooklyn](https://beyblade.fandom.com/wiki/Brooklyn)
- Golpes: [Galaxy Storm](https://beyblade.fandom.com/wiki/Galaxy_Storm), [Galaxy Turbo Twister](https://beyblade.fandom.com/wiki/Galaxy_Turbo_Twister), [Evolution Storm](https://beyblade.fandom.com/wiki/Evolution_Storm), [Blazing Gigs](https://beyblade.fandom.com/wiki/Blazing_Gigs), [Blazing Gigs Tempest](https://beyblade.fandom.com/wiki/Blazing_Gigs_Tempest), [Spiral Fireball](https://beyblade.fandom.com/wiki/Spiral_Fireball), [Gatling Claw](https://beyblade.fandom.com/wiki/Gatling_Claw), [Thunder Slash](https://beyblade.fandom.com/wiki/Thunder_Slash), [Tiger Claw](https://beyblade.fandom.com/wiki/Tiger_Claw), [Gravity Control](https://beyblade.fandom.com/wiki/Gravity_Control), [Ultra Gravity Control](https://beyblade.fandom.com/wiki/Ultra_Gravity_Control), [Aqua Shield](https://beyblade.fandom.com/wiki/Aqua_Shield), [Great Cutter](https://beyblade.fandom.com/wiki/Great_Cutter), [Spike Saw](https://beyblade.fandom.com/wiki/Spike_Saw), [Novae Rog](https://beyblade.fandom.com/wiki/Novae_Rog), [Stroblitz Attack](https://beyblade.fandom.com/wiki/Stroblitz_Attack), [Spiral Lightning](https://beyblade.fandom.com/wiki/Spiral_Lightning), [Dark Lightning](https://beyblade.fandom.com/wiki/Dark_Lightning), [King of Darkness](https://beyblade.fandom.com/wiki/King_of_Darkness), [Wing Dagger](https://beyblade.fandom.com/wiki/Wing_Dagger)

Outras:

- Wikipédia JP: [爆転シュート ベイブレード (アニメ)](https://ja.wikipedia.org/wiki/%E7%88%86%E8%BB%A2%E3%82%B7%E3%83%A5%E3%83%BC%E3%83%88_%E3%83%99%E3%82%A4%E3%83%96%E3%83%AC%E3%83%BC%E3%83%89_(%E3%82%A2%E3%83%8B%E3%83%A1)) (personagens, personalidade, apelidos) e [爆転シュート ベイブレード (漫画)](https://ja.wikipedia.org/wiki/%E7%88%86%E8%BB%A2%E3%82%B7%E3%83%A5%E3%83%BC%E3%83%88_%E3%83%99%E3%82%A4%E3%83%96%E3%83%AC%E3%83%BC%E3%83%89_(%E6%BC%AB%E7%94%BB))
- Wikiquote EN: [Beyblade G-Revolution](https://en.wikiquote.org/wiki/Beyblade_G-Revolution) e [Beyblade (Season 1)](https://en.wikiquote.org/wiki/Beyblade_(Season_1))
- Dublagem Wiki (pt-BR): [Beyblade](https://dublagem.fandom.com/wiki/Beyblade) e [Beyblade G-Revolution](https://dublagem.fandom.com/wiki/Beyblade_G-Revolution) (estúdio, direção, dublagem base e elenco)
- JBox: [episódios dublados da série original no YouTube](https://www.jbox.com.br/2021/01/04/beyblade-episodios-dublados-da-serie-original-entram-oficialmente-no-youtube/)
- Wikipédia EN: [Beyblade](https://en.wikipedia.org/wiki/Beyblade) ("Let it rip!" × "Go Shoot!")

### Descartados

- **Beyblade Wiki pt-br (Fandom)**: texto corrompido e páginas de teste de injeção na lista de páginas; só o apelido "Jin Vendaval" foi aproveitado, marcado como fonte fraca.
- **cavac.at** e espelhos parecidos da "List of Beyblade characters": cópias automáticas da Wikipédia.
- **Pixiv 百科事典**: bloqueou o acesso automático (403); não foi lido.
- Blogs de download de jogos e sites de letras de música que apareceram na busca.

## Personagens originais

> **Fora do jogo (D-100).** O elenco é o do Beyblade G-Revolution e está fechado. O que está abaixo é só o boneco de teste do gerador: não crie outros.

### Ravi Torrente (piloto 3D, D-064)

- **Quem é:** 14 anos, 1,60 m, velocista da escola. Pensa rápido, fala pouco e sorri de lado antes de lançar.
- **Silhueta:** cabelo cobre jogado para a esquerda, com o lado direito raspado e dois riscos; gola alta torta.
- **Roupa:** corta-vento verde-petróleo com faixa creme na diagonal, mangas dobradas no cotovelo; munhequeira laranja; estojo azul da bey no braço direito, com o emblema de três ondas; bermuda grafite sobre legging com listra; tênis casual creme com sola, biqueira e onda laranja (D-077).
- **Rosto:** olhos verdes, mandíbula marcada e arredondada, sorriso torto.
- **Crânio:** mesocéfalo, leptoprosopo.
- **Falta definir:** bey, fera, golpe e falas.
