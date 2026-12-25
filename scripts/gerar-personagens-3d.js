// npm run art:personagens3d [-- <slug>...]: generates the 3D characters in Blender (D-059)
// from scripts/blender/personagens-3d.json and optimizes them (npm run art:3d).
// npm run art:prova: does the same with the two dummies of prova-3d.json, in a temporary folder, and runs the
// model tests on them: what works only for the pilot fails here (D-084).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { candidatosBlender } from './lib/blender.js';
import { checarFicha } from './lib/ficha-3d.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const prova = process.argv.includes('--prova');
// personagens-3d.local.json (fora do git, D-085): personagens feitos só para este PC, na pasta `elenco`.
const fontes = (prova ? [['prova-3d.json', 'personagens']] : [['personagens-3d.json', 'personagens'], ['personagens-3d.local.json', 'elenco']])
  .map(([nome, pasta]) => ({ arquivo: join(raiz, 'scripts', 'blender', nome), pasta }))
  .filter((f) => existsSync(f.arquivo))
  .map((f) => ({ ...f, fichas: JSON.parse(readFileSync(f.arquivo, 'utf8')) }));
const config = Object.assign({}, ...fontes.map((f) => f.fichas));
const fonteDe = (slug) => fontes.find((f) => f.fichas[slug]);
const temporaria = prova ? mkdtempSync(join(tmpdir(), 'prova-3d-')) : null;
const origem = prova ? join(temporaria, 'assets') : join(raiz, 'assets', '3d');
const pedidos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const slugs = pedidos.length ? pedidos : Object.keys(config);
const desconhecidos = slugs.filter((s) => !config[s]);
if (desconhecidos.length) {
  console.error(`Sem configuração em personagens-3d.json: ${desconhecidos.join(', ')}`);
  process.exit(1);
}

const erros = slugs.flatMap((s) => checarFicha(s, config[s]).map((e) => `${s}: ${e}`));
if (erros.length) {
  for (const e of erros) console.error(e);
  process.exit(1);
}

let ferramentas = [];
try {
  ferramentas = readdirSync(join(homedir(), 'Tools'));
} catch {
  // sem ~/Tools: fica só com $BLENDER e o PATH
}
const blender = candidatosBlender({ env: process.env, home: homedir(), platform: process.platform, ferramentas })
  .find((b) => spawnSync(b, ['--version'], { stdio: 'ignore' }).status === 0);
if (!blender) {
  console.error('Blender não encontrado. Instale (docs/arte/ART.md, "Personagens 3D") ou aponte BLENDER=/caminho/blender.');
  process.exit(1);
}

async function gerar(slug) {
  const { arquivo, pasta } = fonteDe(slug);
  const saida = join(origem, pasta, slug, `${slug}.glb`);
  console.log(`${slug}: gerando no Blender...`);
  const linhas = [];
  const status = await new Promise((fim) => {
    const p = spawn(blender, ['-b', '--python', join(raiz, 'scripts', 'blender', 'personagem.py'), '--', '--slug', slug, '--saida', saida, '--config', arquivo]);
    let texto = '';
    for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (t) => { texto += t; });
    p.on('close', (codigo) => { linhas.push(...texto.split('\n')); fim(codigo); });
  });
  for (const l of linhas) if (/^(TRIANGULOS|EXPORTADO)|Error|Traceback|File .*scripts.blender/.test(l)) console.log(`  ${slug}: ${l}`);
  if (status !== 0 || !linhas.some((l) => l.startsWith('EXPORTADO'))) {
    console.error(`${slug}: falhou no Blender`);
    return false;
  }
  return true;
}

// Três por vez: cada Blender usa perto de 1 GB. Um que falha não derruba os outros.
const fila = [...slugs];
const certos = await Promise.all([1, 2, 3].map(async () => {
  let ok = true;
  while (fila.length) ok = (await gerar(fila.shift())) && ok;
  return ok;
}));
if (prova && certos.includes(false)) process.exit(1);
const destino = prova ? join(temporaria, 'public', '3d') : join(raiz, 'public', '3d');
const otimizar = spawnSync(process.execPath, [join(raiz, 'scripts', 'otimizar-3d.js')], { stdio: 'inherit', env: { ...process.env, ORIGEM_3D: origem, DESTINO_3D: destino } });
if (!prova || otimizar.status) process.exit(otimizar.status || (certos.includes(false) ? 1 : 0));
console.log(`modelos da prova em ${destino}`);
const testes = spawnSync(process.execPath, ['--test', join(raiz, 'tests', 'personagens-3d.test.js')], { stdio: 'inherit', env: { ...process.env, MODELOS_3D: join(temporaria, 'public') } });
process.exit(testes.status ?? 1);
