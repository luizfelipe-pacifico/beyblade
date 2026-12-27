// Ícone do jogo (D-245): a Dragoon e a Dranzer se chocando, dos nossos modelos 3D, com contorno de anime. node scripts/build-icon.mjs
// Fontes: assets/icon/dragoon.png e dranzer.png (fotos dos modelos, com o chip desenhado para o projeto).
// Saídas: app/icon.svg e app/favicon.ico (aba do navegador), site/public/icon.svg (landing), build/icon.ico e public/icon-512.png
// (janela e barra de tarefas do Electron) e assets/icon/icone.png (raster mestre). Até 32 px o desenho é outro: só a Dragoon, maior.
// Usa o sharp já instalado em site/, sem dependência nova.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { encodeIco } from './lib/icon.js';

const root = join(import.meta.dirname, '..');
const sharp = createRequire(join(root, 'site', 'package.json'))('sharp');
const L = 1024;
const TINTA = '#0a1030';

const P = (r, a, x = 0, y = 0) => `${(x + r * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(y + r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
const raios = (x, y, n, larga) => Array.from({ length: n }, (_, i) => { const a = (360 / n) * i + 9; const m = i % 2 ? larga : larga * 0.55; return `M${P(60, a, x, y)}L${P(1500, a - m, x, y)}L${P(1500, a + m, x, y)}Z`; }).join('');
const estrela = (x, y, r, n, giro = 0) => `M${Array.from({ length: n * 2 }, (_, i) => P(i % 2 ? r * 0.42 : r * (i % 4 ? 0.74 : 1), (180 / n) * i + giro, x, y)).join('L')}Z`;
const svg = (dentro) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${L}" viewBox="0 0 ${L} ${L}">${dentro}</svg>`);

const fundo = (x, y) => svg(`<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="820"><stop offset="0" stop-color="#ffe44d"/><stop offset=".34" stop-color="#ff9d1c"/><stop offset=".72" stop-color="#e8281e"/><stop offset="1" stop-color="#a30d2a"/></radialGradient></defs>
  <rect width="${L}" height="${L}" fill="url(#g)"/><path d="${raios(x, y, 14, 6)}" fill="#fff2a0" fill-opacity=".6"/>`);
const faisca = (x, y, k) => svg(`<path d="${estrela(x, y, 250 * k, 9, 12)}" fill="${TINTA}" stroke="${TINTA}" stroke-width="30" stroke-linejoin="round"/><path d="${estrela(x, y, 240 * k, 9, 12)}" fill="#ffd21f"/><path d="${estrela(x, y, 160 * k, 9, 22)}" fill="#fff"/>`);

// Cores de anime: mais contraste e saturação, contorno escuro grosso e uma linha branca por fora.
async function bey(arquivo, { largura, gira, x, y, traco }) {
  const img = await sharp(join(root, 'assets/icon', arquivo)).resize(largura).rotate(gira, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).modulate({ saturation: 1.18 }).linear(1.12, -10).png().toBuffer();
  const { width: w, height: h } = await sharp(img).metadata();
  const esq = Math.round(x - w / 2);
  const topo = Math.round(y - h / 2);
  const tela = await sharp({ create: { width: L * 2, height: L * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: img, left: esq + L / 2, top: topo + L / 2 }]).png().toBuffer();
  const cheia = await sharp(tela).extract({ left: L / 2, top: L / 2, width: L, height: L }).png().toBuffer();
  const { data } = await sharp(tela).extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  const linha = async (grosso, cor) => {
    const a = await sharp(engrossar(data, L * 2, grosso), { raw: { width: L * 2, height: L * 2, channels: 1 } }).blur(1.2).toColourspace('b-w').raw().toBuffer();
    const [r, g, b] = cor.match(/\w\w/g).map((v) => parseInt(v, 16));
    const px = Buffer.alloc(L * L * 4);
    for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) px.set([r, g, b, a[(j + L / 2) * L * 2 + i + L / 2]], (j * L + i) * 4);
    return sharp(px, { raw: { width: L, height: L, channels: 4 } }).png().toBuffer();
  };
  return [{ input: await linha(traco * 1.5, 'ffffff') }, { input: await linha(traco, TINTA.slice(1)) }, { input: cheia }];
}

// Dilatação por um disco, em duas passadas de distância (chanfro 3-4).
function engrossar(a, n, r) {
  const d = new Float32Array(n * n).fill(1e6);
  for (let i = 0; i < d.length; i++) if (a[i] > 110) d[i] = 0;
  const menor = (i, j, k) => { if (d[j] + k < d[i]) d[i] = d[j] + k; };
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; menor(i, i - 1, 1); menor(i, i - n, 1); menor(i, i - n - 1, 1.36); menor(i, i - n + 1, 1.36); }
  for (let y = n - 2; y > 0; y--) for (let x = n - 2; x > 0; x--) { const i = y * n + x; menor(i, i + 1, 1); menor(i, i + n, 1); menor(i, i + n + 1, 1.36); menor(i, i + n - 1, 1.36); }
  const s = Buffer.alloc(n * n);
  for (let i = 0; i < d.length; i++) s[i] = Math.max(0, Math.min(255, (r - d[i] + 0.5) * 255));
  return s;
}

const borda = svg(`<rect x="14" y="14" width="${L - 28}" height="${L - 28}" rx="214" fill="none" stroke="${TINTA}" stroke-width="44"/>`);
const canto = svg(`<rect width="${L}" height="${L}" rx="226" fill="#fff"/>`);
async function montar(camadas, ponto) {
  const cheio = await sharp(fundo(...ponto)).composite(camadas).png().toBuffer();
  return sharp(cheio).composite([{ input: borda }, { input: canto, blend: 'dest-in' }]).png().toBuffer();
}

const grande = await montar([
  ...(await bey('dranzer.png', { largura: 640, gira: 24, x: 700, y: 330, traco: 20 })),
  ...(await bey('dragoon.png', { largura: 760, gira: -14, x: 420, y: 668, traco: 22 })),
  { input: faisca(716, 520, 0.62) },
], [600, 470]);
const pequeno = await montar(await bey('dragoon.png', { largura: 950, gira: -14, x: 512, y: 525, traco: 34 }), [512, 500]);

const reduz = (img, n) => sharp(img).resize(n, n, { kernel: 'lanczos3' }).sharpen(n <= 48 ? 0.6 : 0.3).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(join(root, 'assets/icon/icone.png'), grande);
writeFileSync(join(root, 'public/icon-512.png'), await reduz(grande, 512));
const ico = encodeIco(await Promise.all([16, 24, 32, 48, 64, 128, 256].map(async (size) => ({ size, png: await reduz(size <= 32 ? pequeno : grande, size) }))));
writeFileSync(join(root, 'build/icon.ico'), ico);
writeFileSync(join(root, 'app/favicon.ico'), ico);
const png = (await reduz(grande, 256)).toString('base64');
const capa = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="512" height="512"><title>Beyblade Arena</title><image width="256" height="256" href="data:image/png;base64,${png}"/></svg>\n`;
for (const onde of ['app/icon.svg', 'site/public/icon.svg']) writeFileSync(join(root, onde), capa);
console.log(`ícone pronto: ico ${Math.round(ico.length / 1024)} KB, svg ${Math.round(capa.length / 1024)} KB`);
if (process.argv[2]) writeFileSync(process.argv[2], pequeno);
