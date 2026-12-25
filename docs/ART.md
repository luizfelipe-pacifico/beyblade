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

1. Blender pelo repositório oficial: `sudo pacman -S blender`.
2. MPFB2 pela plataforma de extensões do Blender ([extensions.blender.org/add-ons/mpfb](https://extensions.blender.org/add-ons/mpfb/)): em *Edit → Preferences → Get Extensions*, busque "MPFB" e instale. Pela linha de comando, o Blender 4.2+ tem `blender --command extension install`; confira as opções com `blender --command extension install --help`, porque ainda não foi testado nesta máquina. Há relato de que a 2.0.15 falha no Blender 4.5: confira a compatibilidade com a versão instalada (no Arch, 5.3.1 em 2026-12-25).
3. Os assets do MakeHuman (roupas, cabelos, olhos) são baixados à parte, pelo painel *Apply assets* do MPFB, e ficam na pasta de dados do Blender do usuário.

No Windows, o Blender vem do instalador oficial e o passo 2 é igual.

### Licença

- Código: MakeHuman sob AGPL, MPFB sob GPL. Não distribuímos nem ligamos esse código ao jogo, então não afeta a licença MIT do projeto (D-017).
- **Assets e modelos exportados: CC0.** Um corpo feito no MPFB pode ir para o git e para o `.exe` como arte própria (D-008). Assets de terceiros baixados pela comunidade do MakeHuman têm licença própria: confira cada um antes de usar.
- Fonte: [MakeHuman: licença](https://static.makehumancommunity.org/about/license.html) e [mudança de 2020](https://static.makehumancommunity.org/oldsite/faq/what_changed_regarding_the_license_in_2020.html).

### Regras dos modelos

- Arquivo-fonte `.blend` em `assets/3d/personagens/<slug>/` e saída `.glb` em `public/3d/personagens/<slug>.glb`, com o slug do elenco (o mesmo dos retratos).
- Esqueleto do MPFB (*game engine rig*, mais leve que o padrão) para os quadros de caminhada e lançamento da entrada na arena (D-052).
- Orçamento para GPU integrada (ARCHITECTURE §8): até ~15 mil triângulos por personagem, texturas de 1024 px, materiais PBR simples, sem *shape keys* além das de expressão que o jogo usar.
- O estilo do jogo é anime (D-022): o corpo do MPFB é a base de proporção e de esqueleto; cabelo, roupa e rosto do personagem são modelados por cima, seguindo o README de cada um.

### Otimizar para o jogo: `npm run art:3d`

Exporte do Blender em glTF binário (*File → Export → glTF 2.0*, formato `.glb`, com o esqueleto e as animações) para `assets/3d/<categoria>/<slug>/<slug>.glb`, ao lado do `.blend`. Depois:

```
npm run art:3d
```

O script (`scripts/otimizar-3d.js`, com glTF Transform e meshoptimizer, D-058) grava `public/3d/<categoria>/<slug>.glb`:

1. remove dados repetidos e o que não é usado, e junta vértices iguais;
2. simplifica a malha **só** se passar de 15 mil triângulos (mira um pouco abaixo, porque o simplificador para perto do alvo);
3. reduz as texturas a no máximo 1024 px e converte para WebP;
4. comprime a geometria com meshopt (`EXT_meshopt_compression`).

Mostra os triângulos antes e depois e sai com erro se algo continuar fora do orçamento. Arquivo `.glb` fora do padrão `<categoria>/<slug>/<slug>.glb` é avisado e ignorado. No jogo, o `GLTFLoader` do Three.js precisa do decodificador:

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
