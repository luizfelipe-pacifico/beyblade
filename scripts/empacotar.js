// npm run empacotar [-- --pasta]: gera dist/BeybladeArena-Setup.exe (D-266). Funciona no Windows e no Linux.
// Sai sempre de uma cópia limpa do último commit: músicas, vídeos e imagens do anime, que só existem no PC do usuário
// (.gitignore), nunca entram no instalador. `--pasta` só monta o jogo descompactado, para testar mais depressa.
// `--so-instalador` refaz só a última etapa, com o jogo que já está em dist/app.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const raiz = path.join(import.meta.dirname, '..');
const dist = path.join(raiz, 'dist');
const limpo = path.join(dist, 'limpo');
const palco = path.join(dist, 'app');
// Só o que o servidor usa em produção; o que é do navegador já está dentro do build do Next.
export const DEPENDENCIAS = ['@prisma/adapter-libsql', '@prisma/client', 'express', 'next', 'react', 'react-dom'];
const NO_JOGO = ['electron', 'server.js', 'src/db.js', 'src/db-sqlite.js', 'src/validate.js', 'src/generated/prisma-sqlite', 'prisma/sqlite/migracoes', 'next.config.mjs', 'LICENSE', 'public', 'build'];

function rodar(comando, args, cwd, env = {}) {
  console.log(`\n> ${comando} ${args.join(' ')}`);
  const r = spawnSync(comando, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`${comando} ${args[0]} falhou`);
}
const git = (...args) => execFileSync('git', args, { cwd: raiz, encoding: 'utf8' }).trim();
function tirarCopia() {
  if (!existsSync(limpo)) return;
  try { git('worktree', 'remove', '--force', limpo); } catch { rmSync(limpo, { recursive: true, force: true }); git('worktree', 'prune'); }
}

// O Next grava no build o caminho da pasta em que ele rodou, com o nome de usuário de quem empacotou.
export function semCaminho(texto, pasta) {
  const formas = [pasta, pasta.replaceAll('\\', '\\\\'), pasta.replaceAll('\\', '/')].sort((a, b) => b.length - a.length);
  return formas.reduce((t, f) => t.replaceAll(f, '.'), texto);
}
function apagarCaminhos(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (!e.isFile() || !/\.(js|json|html|rsc|map|txt|mjs|cjs|meta|body)$/.test(e.name)) continue;
    const arquivo = path.join(e.parentPath, e.name);
    const antes = readFileSync(arquivo, 'utf8');
    const depois = semCaminho(semCaminho(antes, limpo), raiz);
    if (depois !== antes) writeFileSync(arquivo, depois);
  }
}

function montar() {
  if (git('status', '--porcelain')) console.warn('Atenção: o que não está em commit fica fora do instalador.');
  tirarCopia();
  rmSync(palco, { recursive: true, force: true });
  mkdirSync(palco, { recursive: true });
  git('worktree', 'add', '--detach', limpo, 'HEAD');
  try {
    const env = { DATABASE_URL: 'postgresql://x:x@127.0.0.1:5432/x', NEXT_TELEMETRY_DISABLED: '1' };
    rodar('npm', ['ci', '--no-audit', '--no-fund'], limpo, env);
    rodar('node', ['scripts/sync-art.js'], limpo);
    rodar('npx', ['next', 'build'], limpo, env);
    for (const item of NO_JOGO) cpSync(path.join(limpo, item), path.join(palco, item), { recursive: true });
    cpSync(path.join(limpo, '.next'), path.join(palco, '.next'), { recursive: true, filter: (de) => !/[\\/]\.next[\\/](cache|dev|trace.*|types|diagnostics)([\\/]|$)/.test(de) });
    apagarCaminhos(path.join(palco, '.next'));

    const pacote = JSON.parse(readFileSync(path.join(limpo, 'package.json'), 'utf8'));
    writeFileSync(path.join(palco, 'package.json'), JSON.stringify({
      name: pacote.name, version: pacote.version, description: 'Beyblade Arena', author: 'Beyblade Arena', type: 'module', main: pacote.main, private: true,
      dependencies: Object.fromEntries(DEPENDENCIAS.map((d) => [d, pacote.dependencies[d]])),
    }, null, 2));
    cpSync(path.join(limpo, 'package-lock.json'), path.join(palco, 'package-lock.json')); // as mesmas versões testadas
    rodar('npm', ['install', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund', '--os=win32', '--cpu=x64'], palco);
    // Compilador e otimizador de imagem: só o build usa.
    for (const pesado of ['@next', '@img']) {
      const dir = path.join(palco, 'node_modules', pesado);
      if (existsSync(dir)) for (const d of readdirSync(dir)) if (/^(swc|sharp)/.test(d)) rmSync(path.join(dir, d), { recursive: true, force: true });
    }
    rmSync(path.join(palco, 'package-lock.json'));
  } finally {
    tirarCopia();
  }
}

function empacotar() {
  if (!process.argv.includes('--so-instalador')) montar();
  // No Linux, o NSIS roda no Wine: pasta própria e sem Mono nem Gecko, que abriam uma janela e travavam a geração.
  const wine = process.platform === 'win32' ? {} : { WINEPREFIX: path.join(dist, 'wine'), WINEDEBUG: '-all', WINEDLLOVERRIDES: 'mscoree,mshtml=' };
  // Criada durante a geração, a pasta passava do tempo limite do electron-builder.
  if (wine.WINEPREFIX && !existsSync(path.join(wine.WINEPREFIX, 'system.reg'))) rodar('wineboot', ['-i'], raiz, wine);
  const soPasta = process.argv.includes('--pasta');
  rodar('npx', ['electron-builder', '--win', soPasta ? 'dir' : 'nsis', '--x64', '--publish', 'never', '--config', 'electron-builder.json'], raiz, wine);
  if (soPasta) return;
  const exe = path.join(dist, 'BeybladeArena-Setup.exe');
  const soma = createHash('sha256').update(readFileSync(exe)).digest('hex').toUpperCase();
  writeFileSync(`${exe}.sha256`, `${soma}  BeybladeArena-Setup.exe\n`);
  console.log(`\n${exe}\n${(statSync(exe).size / 1048576).toFixed(0)} MB\nSHA-256 ${soma}`);
}

if (import.meta.main) empacotar();
