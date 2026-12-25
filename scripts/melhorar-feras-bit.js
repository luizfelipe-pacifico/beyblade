// npm run art:feras-bit: the real bit chip art of each bey, only on the user's PC (D-092). Reads
// assets-usuario/feras-bit/original/<chip>.png (the sticker cropped in a square), enlarges it with
// Real-ESRGAN when installed (sharp otherwise) and writes public/3d/chips/, both out of git.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { chipsDasBeys, LADO_CHIP, RAIO_CHIP } from './lib/feras-bit.js';

const raiz = join(import.meta.dirname, '..');
const origem = join(raiz, 'assets-usuario', 'feras-bit', 'original');
const destino = join(raiz, 'public', '3d', 'chips');
const pedidos = process.argv.slice(2);
if (!existsSync(origem)) throw new Error(`Falta ${origem}: um PNG por chip (docs/personagens-3d/BEYS_3D.md)`);
const chips = readdirSync(origem).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).filter((c) => !pedidos.length || pedidos.includes(c));
if (!chips.length) throw new Error(`Nenhum chip em ${origem}`);
mkdirSync(destino, { recursive: true });

const [entra, sai] = ['entra', 'sai'].map((n) => mkdtempSync(join(tmpdir(), `chips-${n}-`)));
try {
  for (const c of chips) copyFileSync(join(origem, `${c}.png`), join(entra, `${c}.png`));
  const r = spawnSync('realesrgan-ncnn-vulkan', ['-i', entra, '-o', sai, '-n', 'realesrgan-x4plus-anime', '-s', '4'], { stdio: 'ignore' });
  const ampliou = r.status === 0;
  if (!ampliou) console.log('Real-ESRGAN não disponível: ampliando sem melhorar o traço.');
  const d = Math.round(LADO_CHIP * RAIO_CHIP);
  const mascara = Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}"/></svg>`);
  for (const c of chips) {
    const { width: w } = await sharp(join(ampliou ? sai : entra, `${c}.png`)).metadata();
    const sobra = Math.round(w * 0.018); // the edge of the photo may show the plastic around the sticker
    const cheio = await sharp(join(ampliou ? sai : entra, `${c}.png`)).removeAlpha()
      .extract({ left: sobra, top: sobra, width: w - 2 * sobra, height: w - 2 * sobra }).resize(d, d, { kernel: 'lanczos3' }).png().toBuffer();
    const disco = await sharp(cheio).composite([{ input: mascara, blend: 'dest-in' }]).png().toBuffer();
    // Outside the circle goes the colour of the rim, so no filtering brings a foreign colour in.
    const { data } = await sharp(cheio).extract({ left: Math.round(d * 0.02), top: Math.round(d / 2) - 4, width: 8, height: 8 }).resize(1, 1).raw().toBuffer({ resolveWithObject: true });
    await sharp({ create: { width: LADO_CHIP, height: LADO_CHIP, channels: 3, background: { r: data[0], g: data[1], b: data[2] } } })
      .composite([{ input: disco }]).webp({ quality: 92 }).toFile(join(destino, `${c}.webp`));
  }
} finally {
  for (const p of [entra, sai]) rmSync(p, { recursive: true, force: true });
}
const prontos = readdirSync(destino).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5));
const pesquisa = join(raiz, 'pesquisa-bakuten', 'personagens');
const fichas = readdirSync(pesquisa, { recursive: true }).filter((f) => /[\\/]beyblades[\\/][^\\/]+[\\/]dados\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(pesquisa, f), 'utf8')));
const indice = chipsDasBeys(fichas, prontos);
writeFileSync(join(destino, 'index.json'), `${JSON.stringify(indice)}\n`);
console.log(`${chips.length} chips melhorados; ${Object.keys(indice).length} beys com a arte original.`);
