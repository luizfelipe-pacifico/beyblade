// npm run art:cards: prepara os cards da seleção (D-133). Lê os originais do Gemini em assets-usuario/cards/
// (bladers/<slug>.* em 3:4, arenas/<slug>.* em 4:3) e grava public/cards/<tipo>/<slug>.webp, com o index.json que as
// telas usam. As beys (beys/<slug>.png) são fotos do modelo 3D: recorta a sobra transparente e centra num quadro 1:1.
// WebP sem perdas e na resolução original: os pixels são os mesmos. Tudo fora do git.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { roster } from '../src/content/roster.js';
import { CENARIOS } from '../src/content/cenarios.js';
import { FERAS_3D } from '../src/content/feras-3d.js';

const raiz = path.join(import.meta.dirname, '..');
// Beys que têm modelo 3D (npm run art:beys3d).
function beys3d() {
  const indice = path.join(raiz, 'public', '3d', 'beys', 'index.json');
  return existsSync(indice) ? JSON.parse(readFileSync(indice, 'utf8')).beys : [];
}

async function quadrada(arquivo) {
  const { data, info } = await sharp(arquivo).trim().png().toBuffer({ resolveWithObject: true });
  const lado = Math.round(Math.max(info.width, info.height) * 1.06);
  const [x, y] = [lado - info.width, lado - info.height];
  return sharp(data).extend({ left: x >> 1, right: x - (x >> 1), top: y >> 1, bottom: y - (y >> 1), background: '#0000' });
}

const TIPOS = {
  bladers: { slugs: roster.map((c) => c.slug), proporcao: 3 / 4 },
  arenas: { slugs: CENARIOS.map((c) => c.slug), proporcao: 4 / 3 },
  beys: { slugs: beys3d(), proporcao: 1 },
  feras: { slugs: Object.keys(FERAS_3D), proporcao: 1 }, // rosto da fera 3D, para o painel da batalha (D-137)
};

rmSync(path.join(raiz, 'public', 'cards'), { recursive: true, force: true });
const indice = {};
for (const [tipo, { slugs, proporcao }] of Object.entries(TIPOS)) {
  const origem = path.join(raiz, 'assets-usuario', 'cards', tipo);
  const destino = path.join(raiz, 'public', 'cards', tipo);
  mkdirSync(destino, { recursive: true });
  const arquivos = existsSync(origem) ? readdirSync(origem) : [];
  indice[tipo] = [];
  for (const slug of slugs) {
    const arquivo = arquivos.find((f) => /\.(jpe?g|png|webp)$/i.test(f) && path.parse(f).name === slug);
    if (!arquivo) continue;
    const { width, height } = await (tipo === 'beys' ? await quadrada(path.join(origem, arquivo)) : sharp(path.join(origem, arquivo))).webp({ lossless: true, effort: 6 }).toFile(path.join(destino, `${slug}.webp`));
    if (Math.abs(width / height / proporcao - 1) > 0.03) console.warn(`cards: ${tipo}/${slug} veio em ${width}x${height}, fora da proporção`);
    indice[tipo].push(slug);
  }
  const faltam = slugs.filter((s) => !indice[tipo].includes(s));
  console.log(`cards: ${indice[tipo].length} ${tipo}${faltam.length ? `; faltam ${faltam.join(', ')}` : ''}`);
}
writeFileSync(path.join(raiz, 'public', 'cards', 'index.json'), `${JSON.stringify(indice)}\n`);
