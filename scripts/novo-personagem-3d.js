// npm run art:novo -- <slug> "<Nome>" [--local]: abre a ficha de um personagem 3D novo em personagens-3d.json (D-084).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checarFicha, novaFicha } from './lib/ficha-3d.js';

// Com --local, em personagens-3d.local.json, que não vai para o git (personagem de terceiros, D-085).
const pasta = join(dirname(fileURLToPath(import.meta.url)), 'blender');
const local = process.argv.includes('--local');
const arquivo = join(pasta, local ? 'personagens-3d.local.json' : 'personagens-3d.json');
const [slug, nome] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const ler = (a) => (existsSync(a) ? JSON.parse(readFileSync(a, 'utf8')) : {});
const config = ler(arquivo);
const piloto = ler(join(pasta, 'personagens-3d.json'))['ravi-torrente'];
const erros = !slug || !nome ? ['uso: npm run art:novo -- <slug> "<Nome>"'] : config[slug] ? [`${slug} já existe`] : [];
const ficha = erros.length ? null : novaFicha(piloto, nome);
if (ficha) erros.push(...checarFicha(slug, ficha));
if (erros.length) {
  for (const e of erros) console.error(e);
  process.exit(1);
}
config[slug] = ficha;
writeFileSync(arquivo, `${JSON.stringify(config, null, 2)}\n`);
console.log(`${slug} criado em scripts/blender/${local ? 'personagens-3d.local.json' : 'personagens-3d.json'}, com roupa, cabelo e cores neutros.
Agora (docs/projeto/PROCESSOS.md, "Personagem 3D"):
  1. escreva a ficha em docs/jogo/PERSONAGENS.md e passe para o JSON (memory-ai/ficha.md explica cada campo)
  2. npm run art:personagens3d -- ${slug}
  3. confira em http://localhost:5000/design-system/personagens-3d?folha=corpo&slug=${slug}`);
