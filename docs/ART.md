# Arte: padrão visual dos assets próprios

Assets originais em SVG ([D-008](DECISIONS.md#d-008-arte-e-som-próprios-gerados-a-partir-dos-dados)). Servem para o jogo 2D (D-006) e como referência de modelagem para o 3D.

## Regras gerais (todos os SVGs)

- Arquivo autocontido: **sem** imagens externas, fontes externas ou `<script>`. Animação só com CSS `@keyframes` dentro de `<style>` (ou SMIL), para funcionar em `<img>`, no GitHub e no canvas.
- Fundo **transparente**.
- Traço de contorno: `#0d1226`, `stroke-linejoin="round"`, `stroke-linecap="round"`.
- Luz vindo de **cima à esquerda**. Cel shading: cor base + 1 tom de sombra (≈ 25% mais escuro, saturação um pouco maior) + 1 brilho (highlight) pequeno.
- Grupos nomeados com `id` em inglês (`body`, `head`, `wing-left`, `tail`, `aura`), para o jogo poder animar partes depois.
- Inclua `@media (prefers-reduced-motion: reduce)` reduzindo a animação a um leve fade/pulso.
- Tamanho alvo ≤ 80 KB por arquivo. Use `<defs>` + `<use>` para repetir formas.
- Cores de cada fera e personagem vêm do `dados.json` correspondente; mantenha as mesmas em todos os arquivos.

## Feras bit (`feras-bit/<slug>/`)

| Arquivo | Conteúdo | Animação |
|---|---|---|
| `emblema.svg` | Símbolo simples da fera (silhueta/cabeça), `viewBox="0 0 64 64"`, até 3 cores, legível em 16 px. Vai no Bit Chip. | Nenhuma |
| `idle.svg` | Fera inteira, pose de presença | Loop 2,4–4 s: respiração, flutuação, asas/cauda, aura pulsando |
| `invocacao.svg` | Fera surgindo de baixo (da bey) | 1,2–1,8 s, uma vez (`animation-fill-mode: forwards`): luz/coluna de energia, fera cresce e abre as asas/garras, termina na pose do idle |
| `ataque.svg` | Golpe especial característico | 0,8–1,2 s, pode repetir: avanço, rastro/efeito do elemento (vento, fogo, raio, água, gelo...) |

- `viewBox="0 0 512 512"`. **Âncora** em `(256, 448)`: é onde fica o centro da beyblade quando a fera é desenhada em cima dela; a fera "sai" desse ponto e ocupa a área acima.
- Estilo: inspirado em anime (traços limpos, poses dinâmicas), **arte original**: não copiar/decalcar imagens oficiais.
- A aura (`#aura`) usa a cor `brilho` com desfoque (`feGaussianBlur`) e fica atrás do corpo.
- Feras escuras (Zeus, Black Dranzer, Draciel, Galeon) usam `overlay.blend: "normal"`; as claras podem usar `"screen"` para brilhar sobre a arena.

## Retratos (`personagens/<p>/retrato.svg`)

- `viewBox="0 0 512 640"`, busto em 3/4, olhando levemente para o centro.
- Atrás: disco com a cor da fera bit do personagem (`cores.primaria` da fera; se ela for muito escura, como Galeon e Zeus, use `cores.brilho` ou um tom claro dela), com borda `#0d1226`.
- Elementos marcantes obrigatórios (boné, faixa, pinturas no rosto, cachecol etc.) descritos no README do personagem.
- Mesmo traço e cel shading das feras, para o conjunto parecer de um jogo só.

### Retratos do anime vetorizados (D-033)

Para ter a aparência real do G-Revolution (a ROM do GBA não tem retratos, só bonecos 16×32), o retrato próprio pode ser trocado por um vetor feito de uma imagem que **o próprio usuário** escolheu:

1. Salve a imagem em `assets-usuario/personagens/<slug>.png` (ou .jpg/.webp), com o slug do elenco (`tyson-granger`, `kai-hiwatari`, `ray-kon`, `max-tate`, `daichi-sumeragi`, `tala`, `bryan-kuznetsov`, `lee`, `robert-jurgen`, `brooklyn-masefield`). Busto, de frente ou 3/4; fundo transparente fica melhor.
2. `npm run art:vetorizar` quantiza a imagem (28 cores; `CORES=36 npm run art:vetorizar` para mais detalhe) e traça cada região em `assets-usuario/personagens/vetor/<slug>.svg`, enquadrado em 512×640 pelo topo.
3. `npm run art:sync` (ou o `predev`) põe o vetor no lugar do `retrato.svg` próprio. Apagar o arquivo volta ao retrato próprio.

`assets-usuario/` fica fora do git: imagem do anime tem direitos autorais e é só para uso pessoal, como a ROM.

### Retratos do G-Revolution da wiki (D-046)

Para quem não tem retrato no PS1 (Tala, Bryan, Brooklyn, Lee, Robert), `npm run art:wiki` faz tudo sozinho:

1. baixa pela API da Beyblade Wiki o arquivo de cada um (`RETRATOS_WIKI` em `scripts/retratos-wiki.js`) para `assets-usuario/personagens/fonte/`; o CDN só entrega com cabeçalhos de navegador comum;
2. recorta o busto (`busto: [x, y, largura]`, altura em 4:5) e tira o fundo com as passadas de `fundo` (cor parecida a partir da borda, ou teste de cor para fundo estampado);
3. amplia para 512×640 (Lanczos + nitidez leve) e grava `assets-usuario/personagens/wiki/<slug>.png` e o `retrato.svg` com o PNG embutido em `assets-usuario/personagens/vetor/`;
4. `npm run art:sync` põe no jogo.

Não rode `art:vetorizar` nesses: imagem pequena vira ruído no traçado. `node scripts/retratos-wiki.js lee` refaz só um.

## Peças, beys e lançadores (gerados)

Gerados por `scripts/build-research.js` (`npm run build:research`), nunca à mão:

- `topo.svg` (vista de cima) e `lateral.svg` (perfil) de cada peça, **na escala real em mm**, com régua de 10 mm e cotas de diâmetro e altura.
- `montada.svg` (bey completa em 3/4 + topo) e `explodida.svg` (peças empilhadas e separadas, com nome, material e peso de cada uma).
- Mesma câmera, luz e fundo em todos, para comparar peças lado a lado.

## Ícone do jogo

Fonte: `assets/icon/fonte.jpg` (arte enviada pelo usuário: emblema circular com a Dragoon e a bey, sobre um quadriculado "transparente" falso). `node scripts/build-icon.mjs` refaz tudo:

- acha o círculo do emblema lançando 360 raios do centro e ajustando um círculo nos pontos de borda (`scripts/lib/icon.js`, testes em `tests/icon.test.js`), e troca o quadriculado por transparência real;
- `assets/icon/icone.png`: raster mestre 1024×1024;
- `app/icon.svg`: vetor (VTracer em 512 px, recortado por um círculo vetorial; ~250 KB, sem raster embutido) — aba do navegador;
- `app/favicon.ico` e `build/icon.ico`: PNGs de 16, 24, 32, 48, 64, 128 e 256 px reduzidos do raster (mais nítidos que o vetor rasterizado em 16 px) — aba e barra de tarefas do Windows/Electron;
- `public/icon-512.png`: ícone da janela do Electron.

O Next usa `app/icon.svg` e `app/favicon.ico` sozinho (convenção do App Router). O script reaproveita o `sharp` e o VTracer de `site/node_modules`.

## Personagens 3D (D-057)

Para o render 3D (D-006), os corpos dos personagens saem do **MakeHuman**, na versão atual: o add-on **MPFB2** dentro do **Blender**. É ferramenta de arte, instalada na máquina, fora do repositório e do `package.json`; o jogo só recebe o `.glb` exportado. O Three.js carrega glTF 2.0 com o `GLTFLoader`.

### Instalação (Arch Linux)

1. Blender pelo repositório oficial (`sudo pacman -S blender`) ou, sem `sudo`, a versão portátil de [download.blender.org](https://download.blender.org/release/) extraída em `~/Tools/blender-<versão>-linux-x64/` (confira o `.sha256` do release). Nesta máquina: Blender 5.3.1 portátil em `~/Tools`, conferido pelo SHA-256 oficial.
2. MPFB2 pela plataforma de extensões do Blender ([extensions.blender.org/add-ons/mpfb](https://extensions.blender.org/add-ons/mpfb/)): em *Edit → Preferences → Get Extensions*, busque "MPFB" e instale, ou pela linha de comando: `blender --online-mode --command extension install --sync --enable mpfb` (sem `--online-mode` o Blender recusa sincronizar). Testado: MPFB build 20261010 no Blender 5.3.1.
3. Os assets do MakeHuman (roupas, cabelos, olhos) são baixados à parte, pelo painel *Apply assets* do MPFB, e ficam na pasta de dados do Blender do usuário.

No Windows, o Blender vem do instalador oficial e o passo 2 é igual.

### Licença

- Código: MakeHuman sob AGPL, MPFB sob GPL. Não distribuímos nem ligamos esse código ao jogo, então não afeta a licença MIT do projeto (D-017).
- **Assets e modelos exportados: CC0.** Um corpo feito no MPFB pode ir para o git e para o `.exe` como arte própria (D-008). Assets de terceiros baixados pela comunidade do MakeHuman têm licença própria: confira cada um antes de usar.
- Fonte: [MakeHuman: licença](https://static.makehumancommunity.org/about/license.html) e [mudança de 2020](https://static.makehumancommunity.org/oldsite/faq/what_changed_regarding_the_license_in_2020.html).

### Regras dos modelos

- A fonte é o script (`scripts/blender/`), não um `.blend`. Saída intermediária em `assets/3d/personagens/<slug>/<slug>.glb` (fora do git) e final em `public/3d/personagens/<slug>.glb` (versionada: arte própria CC0, e o CI não tem Blender), com o slug do elenco.
- Esqueleto do MPFB (*game engine rig*, mais leve que o padrão) para os quadros de caminhada e lançamento da entrada na arena (D-052).
- Orçamento para GPU integrada (ARCHITECTURE §8): até 80 mil triângulos por personagem (D-071), texturas de 1024 px, materiais PBR simples, sem *shape keys* além das de expressão que o jogo usar.
- O estilo do jogo é anime (D-022): o corpo do MPFB é a base de proporção e de esqueleto; cabelo, roupa e rosto do personagem são modelados por cima, seguindo o README de cada um.

### Gerar os personagens: `npm run art:personagens3d` (D-059)

Os personagens não são modelados à mão: `scripts/blender/personagem.py` gera cada um no Blender sem tela, a partir de `scripts/blender/personagens-3d.json` (parâmetros do corpo no MPFB, cores do README do personagem, cabelo e chapéu).

```
npm run art:personagens3d              # todos os do JSON
npm run art:personagens3d -- ravi-torrente
```

O comando acha o Blender (`$BLENDER`, o `PATH` ou o mais novo em `~/Tools/blender-*`), gera `assets/3d/personagens/<slug>/<slug>.glb` e roda o `art:3d`. Para ver o resultado sem o jogo: `blender -b --python scripts/blender/personagem.py -- --slug <slug> --saida /tmp/x.glb --preview /tmp/x.png` grava frente, lado (andando), costas (comemorando), a pose de lançamento (frente, lado e 3/4) e o rosto.

Como o script monta o personagem:

1. **Corpo:** MPFB com os parâmetros do JSON (menino magro, `muscle` 0,1) e o esqueleto *game engine* (53 ossos), com o corpo reduzido a ~8,3 mil triângulos e as mãos quase inteiras (~4,8 mil): simplificada, a mão fechada virava pontas.
2. **Altura e proporção:** `estilo` escala osso por osso. A cabeça tem altura fixa (`altura / cabecas`) e o corpo ocupa o que sobra depois do pescoço (`pescoco`), que por isso sempre aparece.
3. **Crânio** (classe `Cranio`): sai de `proporcoes.json`. O índice cefálico dá o comprimento, o facial dá a altura do rosto, `gonio` a mandíbula e `queixo` a ponta. A lateral do rosto desce quase reta até o canto do maxilar, a 75% da distância entre o olho e o queixo e com cerca de 90% da largura do rosto, e dali afina em diagonal até o queixo. Quem faz essa quina, de frente, é o volume do masseter para fora, não a bochecha. Osso coberto por carne não faz quina: `macio` arredonda as viradas do crânio e `arredondar`, os traços do rosto. Na nuca, o topo do pescoço (`no_pescoco`) nasce na superfície do crânio, com a mesma inclinação, e o cabelo raspado desce por ele em diagonal até uma ponta suave (`linha_nuca`). O crânio (`t_tras`) é mais cheio acima da orelha e acaba na altura do lóbulo, mais alto que o maxilar. O rosto tem planos (`relevo`): arco da sobrancelha, maçãs, boca e queixo saltam; órbitas, bochechas e têmporas afundam, com uma sombra pintada leve (`afundado`). O nariz nasce entre os olhos, logo abaixo da sobrancelha, e desce em linha reta até a ponta, com um plano de sombra de cada lado (`nariz_lado`), porque a luz do jogo apaga o dorso visto de frente. `rosto` é a única redução de anime.
4. **Roupa na mesma malha:** cada face ganha a cor da peça pelo osso dominante, com cortes retos nas barras; depois o pano cai (`roupa.folga`). A faixa do corta-vento é cortada **depois** do caimento, senão sai em zigue-zague.
5. **Costuras e dobras** (classe `Costura`): traços colados na roupa pronta.
6. **Rosto e cabelo:** traços desenhados na superfície do crânio; casca raspada mais mechas em curva, com textura de fios e dois fios soltos por mecha (D-070).
7. **Detalhe** (`detalhe.py`, D-067): volume dos músculos (`musculos`, D-071), caimento por simulação de tecido (`caimento.py`, D-073), relevo do tecido em cor e normal, dobras esculpidas e sombra por vértice.
8. **Lançador padrão** (`lancador.py`, D-061; barra reta, D-076), só com as cores do personagem, e **estojo da bey** no mesmo braço (`estojo`, D-068). **Mão no cabo** (D-082): `pegada` dobra cada junta até a falange encostar no cabo. **Punho fechado** da outra mão (D-069): `fechar_maos` dobra cada dedo no próprio plano, `polegar_no_punho` procura a pose do polegar sobre o indicador e o médio, e `gancho` diz onde o anel passa no indicador. O `--preview` também grava closes das mãos.
9. **Animações** `parado`, `andando`, `preparo` (tira a bey do estojo e encaixa), `pronto`, `lancar` (puxa o ripcord), as versões `_inclinado` das duas (D-080), `assistindo`, `comemorando` e `festejando` (D-072), pelas regras de [`ANIMACAO.md`](ANIMACAO.md) e nos limites de [`ANATOMIA.md`](ANATOMIA.md) (D-082). A roupa balança com ossos próprios (`pano.py`, D-080).

| Tipo de crânio | Índice (largura ÷ comprimento × 100) |
| --- | --- |
| `dolicocefalo`, alongado | 70 a 74,9 |
| `mesocefalo`, médio | 75 a 79,9 |
| `braquicefalo`, largo | 80 a 84,9 |

| Tipo de rosto | Índice (altura ÷ largura × 100) |
| --- | --- |
| `euriprosopo`, largo | 79 a 83,9 |
| `mesoprosopo`, médio | 84 a 87,9 |
| `leptoprosopo`, fino | 88 a 92,9 |

**Conferir com a referência (regra do usuário, D-060), sempre que o modelo mudar:**

1. Abrir a ficha do personagem e a prévia ao vivo em `http://localhost:5000/design-system/personagens-3d`, que usa o render do jogo. Em **Enquadramento** a câmera vai para cada peça (rosto, camisa, estojo, lançador, bey, bermuda e tênis) e a acompanha na animação (D-078).
   Compare em tamanho grande e na mesma pose: miniatura esconde defeito.
2. Medir na imagem, não só olhar: cores por amostra de pixel e proporções (alturas de cabeça, altura do gancho).
3. Listar os principais pontos que destoam, do mais visível ao menos, corrigir e comparar de novo.
4. Dizer ao usuário o que ainda destoa.

**No jogo** (`src/render/personagem-3d.js`): material físico com rugosidade por peça (D-070), textura, normal e cor de vértice, sombra projetada, borda fina na cor escurecida da peça por casca invertida, luz de cima à esquerda e um filete na cor do jogador em volta da silhueta (segunda casca, atrás de tudo). Seleção: corpo inteiro, menor quando o carrossel das beys aparece em cima; parado escolhendo, pose de lançamento ao travar. Entrada na arena: de lado, com o passo preso à distância andada (`faseDaCaminhada`) e a pose de lançamento ao chegar ao prato. Sem modelo em `public/3d/personagens/index.json`, ou sem WebGL, cada tela usa a arte 2D de antes.

**Próximos passos do piloto:** bey, retrato e falas do Ravi para ele entrar no elenco, movimento do cabelo e medição na GPU integrada; depois, outros personagens originais no mesmo JSON. Para animações de captura de movimento, o MPFB também tem o esqueleto `mixamo` e há a extensão *Moveset Free* (55 animações para esqueletos humanoides).

### Otimizar para o jogo: `npm run art:3d`

Exporte do Blender em glTF binário (*File → Export → glTF 2.0*, formato `.glb`, com o esqueleto e as animações) para `assets/3d/<categoria>/<slug>/<slug>.glb`, ao lado do `.blend`. Depois:

```
npm run art:3d
```

O script (`scripts/otimizar-3d.js`, com glTF Transform e meshoptimizer, D-058) grava `public/3d/<categoria>/<slug>.glb`:

1. remove dados repetidos e o que não é usado, e junta vértices iguais;
2. simplifica a malha **só** se passar de 80 mil triângulos (mira um pouco abaixo, porque o simplificador para perto do alvo);
3. reduz as texturas a no máximo 1024 px e converte para WebP;
4. comprime a geometria com meshopt (`EXT_meshopt_compression`).

Mostra os triângulos antes e depois, escreve `public/3d/<categoria>/index.json` com os slugs que têm modelo (o jogo lê esse índice) e sai com erro se algo continuar fora do orçamento. Arquivo `.glb` fora do padrão `<categoria>/<slug>/<slug>.glb` é avisado e ignorado. No jogo, o `GLTFLoader` do Three.js precisa do decodificador:

```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// VRoid (se escolhido): loader.register((p) => new VRMLoaderPlugin(p)) de @pixiv/three-vrm
```

Medido no teste de ponta a ponta: 28 800 triângulos e 522 KB → 14 249 triângulos e 48 KB, lido pelo Three.js.

### Criador de avatares: substituto do Ready Player Me

O Ready Player Me foi comprado pela Netflix (dez/2025) e a plataforma pública, com o criador, as APIs e os SDKs, foi desligada em 31/01/2026 ([Wikipedia](https://en.wikipedia.org/wiki/Ready_Player_Me), [TechCrunch](https://techcrunch.com/2025/12/19/netflix-acquires-gaming-avatar-maker-ready-player-me/)). Candidatos que servem à stack web (Electron + Next.js + Three.js), pesquisados em 2026-12-25:

| Opção | Como entra na stack web | Estilo | Custo e licença | Observação |
| --- | --- | --- | --- | --- |
| **VRoid Studio** + `@pixiv/three-vrm` | Personagem feito no VRoid (desktop) e exportado em VRM; o jogo carrega com `@pixiv/three-vrm` (MIT) em cima do `GLTFLoader` | **Anime** | Grátis; uso comercial permitido por padrão ([diretrizes](https://vroid.com/en/studio/guidelines)) | Mais próximo do estilo do jogo (D-022). VRoid Studio só tem versão Windows e macOS; no Linux, pela Steam com Proton |
| **Avatar SDK (MetaPerson Creator)** | Criador embutido por iframe + API JavaScript, exporta GLB/glTF ([site](https://avatarsdk.com/metaperson-creator/)) | Realista, a partir de selfie | Pago, nuvem | Precisa de internet, o que vai contra o jogo offline (SECURITY.md) |
| **Avaturn** | Criador web, exporta GLB | Realista | Ver termos atuais | Pouca informação verificada |
| **Genies Avatar SDK** | Web SDK (Three.js) em acesso antecipado; sem exportar `.glb` | Estilizado | Nuvem | Avatar só carrega pelo SDK deles |

Como o elenco é fixo (os 10 personagens do G-Revolution) e o jogo é offline, um criador dentro do jogo não é necessário; o caminho que mais combina é **VRoid Studio + `@pixiv/three-vrm`** para os personagens em estilo anime, com o MPFB2 como base de corpo e esqueleto. A escolha fica para o usuário e entra como decisão própria. Parte das comparações acima vem de blogs de concorrentes do Ready Player Me ([Avatar SDK](https://avatarsdk.com/ready-player-me-alternative/), [talking-avatar.dev](https://talking-avatar.dev/alternatives/7-best-ready-player-me-alternatives-2026)); confira nos sites oficiais antes de decidir.
