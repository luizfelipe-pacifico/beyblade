// `npm run selo [-- <slug> <corpo|rosto|roupa|tudo> [--tirar]]`: dá ou tira o selo de pronto, ou mostra todos (D-124).
// Só com a aprovação do usuário.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SELOS, pronto } from './lib/selos.js';
import { fileURLToPath } from 'node:url';

const pasta = join(fileURLToPath(new URL('..', import.meta.url)), 'scripts', 'blender');
const arquivos = ['personagens-3d.json', 'personagens-3d.local.json'].map((f) => join(pasta, f)).filter((f) => existsSync(f));
const ler = (f) => JSON.parse(readFileSync(f, 'utf8'));
const [slug, etapa] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (slug) {
  const arquivo = arquivos.find((f) => Object.hasOwn(ler(f), slug));
  const etapas = etapa === 'tudo' ? Object.keys(SELOS) : [etapa];
  if (!arquivo || !etapas.every((e) => Object.hasOwn(SELOS, e ?? ''))) {
    console.error('Uso: npm run selo -- <slug com ficha> <corpo|rosto|roupa|tudo> [--tirar]');
    process.exit(1);
  }
  const todas = ler(arquivo);
  const selos = { ...todas[slug].selos };
  for (const e of etapas) process.argv.includes('--tirar') ? delete selos[e] : selos[e] ??= new Date().toISOString().slice(0, 10);
  todas[slug] = { ...todas[slug], selos };
  writeFileSync(`${arquivo}.novo-${process.pid}`, `${JSON.stringify(todas, null, 2)}\n`);
  renameSync(`${arquivo}.novo-${process.pid}`, arquivo);
}
for (const f of arquivos) for (const [s, ficha] of Object.entries(ler(f))) {
  console.log(`${s.padEnd(20)} ${Object.keys(SELOS).map((e) => `${ficha.selos?.[e] ? '✔' : '·'} ${e}`).join('  ')}${pronto(ficha) ? '  PRONTO' : ''}`);
}
