// npm run art:personagens3d [-- <slug>...]: generates the 3D characters in Blender (D-059)
// from scripts/blender/personagens-3d.json and optimizes them (npm run art:3d).
// npm run art:prova: does the same with the three dummies of prova-3d.json, in a temporary folder, and runs the
// model tests on them: what works only for one body fails here (D-084).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { candidatosBlender } from './lib/blender.js';
import { checarFicha } from './lib/ficha-3d.js';
import { pronto } from './lib/selos.js';
import { esperarVez } from './lib/vez.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const prova = process.argv.includes('--prova');
// --corpo (D-115): só o corpo, o rosto e o cabelo, de short branco, na pasta `corpos` (fora do git).
// --rascunho (D-118): o mesmo corpo sem textura e só com a pose parada, em um terço do tempo, para acertar a forma.
const rascunho = process.argv.includes('--rascunho');
const soCorpo = rascunho || process.argv.includes('--corpo');
// personagens-3d.local.json (fora do git, D-085): personagens feitos só para este PC, na pasta `elenco`.
const fontes = (prova ? [['prova-3d.json', 'personagens']] : [['personagens-3d.json', 'personagens'], ['personagens-3d.local.json', 'elenco']])
  .map(([nome, pasta]) => ({ arquivo: join(raiz, 'scripts', 'blender', nome), pasta }))
  .filter((f) => existsSync(f.arquivo))
  .map((f) => ({ ...f, fichas: JSON.parse(readFileSync(f.arquivo, 'utf8')) }));
const config = Object.assign({}, ...fontes.map((f) => f.fichas));
const fonteDe = (slug) => fontes.find((f) => f.fichas[slug]);
const temporaria = prova ? mkdtempSync(join(tmpdir(), 'prova-3d-')) : null;
const origem = prova ? join(temporaria, 'assets') : join(raiz, 'assets', '3d');
const destino = prova ? join(temporaria, 'public', '3d') : join(raiz, 'public', '3d');
const pedidos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
// Personagem pronto não se refaz (D-124): o gerador muda, e o modelo aprovado mudaria junto.
const selado = (s) => pronto(config[s]) && existsSync(join(destino, fonteDe(s).pasta, `${s}.glb`));
const slugs = (pedidos.length ? pedidos : Object.keys(config)).filter((s) => !config[s] || !selado(s) || console.log(`${s}: com selo de pronto, não foi refeito`));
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

// Na prova, a mesma ficha dá sempre o mesmo modelo: com vários núcleos o tecido simulado variava (um só leva o dobro
// do tempo, por isso é só nela), e com endereços de memória
// sorteados mudava a ordem dos conjuntos de vértices. Cada rodada da prova falhava num teste diferente.
const semSorteio = process.platform === 'linux' && spawnSync('setarch', ['-R', 'true'], { stdio: 'ignore' }).status === 0;
const [comando, ...antes] = semSorteio ? ['setarch', '-R', blender] : [blender];

async function gerar(slug, etapa = rascunho ? 'rascunho' : soCorpo ? 'corpo' : null) {
  const { arquivo } = fonteDe(slug);
  const pasta = etapa ? 'corpos' : fonteDe(slug).pasta;
  const saida = join(origem, pasta, slug, `${slug}.glb`);
  const soltar = await esperarVez(join(tmpdir(), 'beyblade-blender.vez'), { avisar: () => console.log(`${slug}: esperando uma vaga do Blender...`) });
  console.log(`${slug}: gerando no Blender...`);
  const linhas = [];
  const status = await new Promise((fim) => {
    const p = spawn(comando, [...antes, '-b', ...(prova ? ['-t', '1'] : []), '--python-use-system-env', '--python', join(raiz, 'scripts', 'blender', 'personagem.py'), '--', '--slug', slug, '--saida', saida, '--config', arquivo, ...(etapa ? ['--etapa', etapa] : [])], { env: { ...process.env, PYTHONHASHSEED: '0' } });
    let texto = '';
    for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (t) => { texto += t; });
    p.on('close', (codigo) => { linhas.push(...texto.split('\n')); fim(codigo); });
  });
  soltar();
  for (const l of linhas) if (/^(TRIANGULOS|EXPORTADO|JOELHO)|Error|Traceback|File .*scripts.blender/.test(l)) console.log(`  ${slug}: ${l}`);
  if (status !== 0 || !linhas.some((l) => l.startsWith('EXPORTADO'))) {
    console.error(`${slug}: falhou no Blender`);
    return false;
  }
  return otimizar(slug, pasta);
}

// Só o modelo que mudou: refazer todos levava minutos e mexia no que outro terminal estava vendo.
function otimizar(slug, pasta) {
  return new Promise((fim) => {
    spawn(process.execPath, [join(raiz, 'scripts', 'otimizar-3d.js'), pasta, slug], { stdio: 'inherit', env: { ...process.env, ORIGEM_3D: origem, DESTINO_3D: destino } })
      .on('close', (codigo) => fim(codigo === 0));
  });
}

// Cada personagem espera a própria vaga. Um que falha não derruba os outros.
const certos = await Promise.all([...slugs.filter((s) => !config[s].so_corpo).map((s) => gerar(s)), ...(prova ? slugs.map((s) => gerar(s, 'rascunho')) : [])]); // a prova mede também o corpo sem roupa (D-119)
if (!prova || certos.includes(false)) process.exit(certos.includes(false) ? 1 : 0);
console.log(`modelos da prova em ${destino}`);
const testes = spawnSync(process.execPath, ['--test', join(raiz, 'tests', 'personagens-3d.test.js')], { stdio: 'inherit', env: { ...process.env, MODELOS_3D: join(temporaria, 'public') } });
// /tmp fica na memória: cada prova deixava 80 MB ocupados. Só sobra a que falhou, para olhar.
if (testes.status === 0) rmSync(temporaria, { recursive: true, force: true });
process.exit(testes.status ?? 1);
