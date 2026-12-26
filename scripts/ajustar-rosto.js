// `npm run ajustar:rosto -- <slug> [--gravar]`: turns the sheet until the face has the measures of the anime (D-118).
// Each try builds only the head, in about 4 seconds. Without --gravar it only shows the numbers.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { BOTOES, ajustar, escrever } from './lib/ajuste-rosto.js';
import { candidatosBlender } from './lib/blender.js';
import { checarFicha } from './lib/ficha-3d.js';
import { cabecaDoModelo, compararRosto, medirRosto } from './lib/rosto-medidas.js';
import { erroDeSelo, travadas } from './lib/selos.js';
import { esperarVez } from './lib/vez.js';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const pasta = join(raiz, 'scripts', 'blender');
const slug = process.argv.slice(2).find((a) => !a.startsWith('--'));
const sair = (texto) => { console.error(texto); process.exit(1); };
const arquivo = ['personagens-3d.local.json', 'personagens-3d.json'].map((f) => join(pasta, f)).find((f) => existsSync(f) && slug in JSON.parse(readFileSync(f, 'utf8')));
if (!slug || !arquivo) sair('Uso: npm run ajustar:rosto -- <slug com ficha> [--gravar]');
const medidas = JSON.parse(readFileSync(join(pasta, 'rosto-referencia.json'), 'utf8'))[slug] ?? {};
const alvo = Object.fromEntries(Object.entries(medidas).filter(([k]) => k in BOTOES));
if (!Object.keys(alvo).length) sair(`${slug}: sem medida do anime em scripts/blender/rosto-referencia.json (só com arte de frente, D-117)`);
const ferramentas = existsSync(join(homedir(), 'Tools')) ? readdirSync(join(homedir(), 'Tools')) : [];
const blender = candidatosBlender({ env: process.env, home: homedir(), platform: process.platform, ferramentas })
  .find((b) => spawnSync(b, ['--version'], { stdio: 'ignore' }).status === 0);
if (!blender) sair('Blender não encontrado (docs/arte/ART.md).');

const ficha = JSON.parse(readFileSync(arquivo, 'utf8'))[slug];
const temp = mkdtempSync(join(tmpdir(), 'ajuste-3d-'));
let vez = 0;
async function medirUma(nova) {
  const n = vez++;
  const [config, saida] = [join(temp, `${n}.json`), join(temp, `${n}.glb`)];
  writeFileSync(config, JSON.stringify({ [slug]: nova }));
  const soltar = await esperarVez(join(tmpdir(), 'beyblade-blender.vez'), {});
  try {
    const texto = await new Promise((fim) => {
      let t = '';
      const p = spawn(blender, ['-b', '--python', join(process.env.GERADOR_3D ?? pasta, 'personagem.py'), '--', '--slug', slug, '--saida', saida, '--config', config, '--etapa', 'rosto']);
      for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d) => { t += d; });
      p.on('close', () => fim(t));
    });
    if (!texto.includes('EXPORTADO')) throw new Error(texto.split('\n').filter((l) => /Error/.test(l)).join('\n') || 'falhou no Blender');
  } finally {
    soltar();
  }
  return medirRosto(await cabecaDoModelo(saida));
}

const inicio = Date.now();
try {
  const r = await ajustar({ ficha, alvo, medir: (lista) => Promise.all(lista.map(medirUma)) });
  const [antes, depois] = [compararRosto(r.antes, alvo), compararRosto(r.depois, alvo)];
  console.log(`${slug}: ${vez} cabeças em ${((Date.now() - inicio) / 1000).toFixed(0)} s\n  antes depois  anime`);
  depois.forEach((l, i) => l.doAnime && console.log(`${[antes[i].valor, l.valor, l.alvo].map((v) => v.toFixed(2).padStart(6)).join('')}  ${l.destoa ? 'DESTOA ' : '       '}${l.nome}`));
  console.log(JSON.stringify(r.valores));
  if (process.argv.includes('--gravar')) {
    const todas = JSON.parse(readFileSync(arquivo, 'utf8')); // read again: another terminal may have changed its own
    const nova = escrever(todas[slug], r.valores);
    const erros = checarFicha(slug, nova);
    const presas = travadas(todas[slug], nova);
    if (presas.length) erros.push(erroDeSelo(slug, presas));
    if (erros.length) sair(erros.join('\n'));
    const novo = `${arquivo}.novo-${process.pid}`;
    writeFileSync(novo, `${JSON.stringify({ ...todas, [slug]: nova }, null, 2)}\n`);
    renameSync(novo, arquivo);
    console.log('gravado na ficha');
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
