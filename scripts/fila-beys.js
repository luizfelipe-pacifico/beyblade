// npm run beys:fila: which bey each session is modelling (D-093).
//   ver | pegar <nome da sessão> [--chrome] | terminar <slug> | soltar <slug>
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { proxima } from './lib/fila-beys.js';
import { dono, tentar } from './lib/trava.js';

const raiz = join(import.meta.dirname, '..');
const fila = join(resolve(raiz, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: raiz, encoding: 'utf8' }).trim()), 'equipe', 'beys');
const fotos = process.env.FOTOS_BEYS ?? join(raiz, '..', 'beyblade-referencias');
const pasta = join(raiz, 'pesquisa-bakuten', 'personagens');
const beys = readdirSync(pasta, { recursive: true }).filter((f) => /[\\/]beyblades[\\/][^\\/]+[\\/]dados\.json$/.test(f))
  .map((f) => ({ ficha: join(pasta, f), ...JSON.parse(readFileSync(join(pasta, f), 'utf8')) }));
const estado = () => [...new Map(beys.map((b) => [b.id, b])).values()].map((b) => {
  const d = dono(join(fila, b.id));
  const p = join(fotos, b.id, 'wiki');
  return { slug: b.id, sistema: b.sistema, ficha: b.ficha, pronta: d?.fim || (!d && existsSync(join(raiz, 'public', '3d', 'beys', `${b.id}.glb`))), dono: d?.nome ?? null, fotos: existsSync(p) ? readdirSync(p).length : 0, pasta: p };
});

const args = process.argv.slice(2);
const chrome = args.includes('--chrome');
const [acao = 'ver', alvo] = args.filter((a) => a !== '--chrome');
if (acao === 'pegar') {
  if (!alvo) throw new Error('diga o nome da sessão: npm run beys:fila -- pegar <nome>');
  for (;;) {
    const b = proxima(estado(), { chrome });
    if (!b) { console.log('FILA VAZIA: nenhuma bey livre com fotos.'); break; }
    if (!tentar(join(fila, b.slug), { nome: alvo, desde: new Date().toISOString() })) continue;
    console.log(`BEY: ${b.slug} (${b.sistema})\nFotos (${b.fotos}): ${b.pasta}\nFicha da pesquisa: ${b.ficha}${b.fotos ? '' : '\nSem fotos: capture pelo Chrome (docs/personagens-3d/BEYS_3D.md, passo 1)'}`);
    break;
  }
} else if (acao === 'terminar' || acao === 'soltar') {
  const p = join(fila, alvo ?? '');
  if (!alvo || !dono(p)) throw new Error(`bey não está com ninguém: ${alvo}`);
  if (acao === 'soltar') rmSync(p, { recursive: true });
  else writeFileSync(join(p, 'dono.json'), JSON.stringify({ ...dono(p), fim: true }));
  console.log(`${alvo}: ${acao === 'soltar' ? 'de volta à fila' : 'terminada'}`);
} else {
  for (const b of estado()) console.log(`${b.pronta ? 'pronta  ' : b.dono ? 'fazendo ' : b.fotos ? 'livre   ' : 'sem foto'} ${b.slug.padEnd(30)} ${b.dono ?? ''}`);
}
