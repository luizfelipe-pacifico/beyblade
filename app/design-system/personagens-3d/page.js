import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Visualizador } from './visualizador';

export const metadata = { title: 'Personagens 3D · Beyblade Arena' };
export const dynamic = 'force-dynamic'; // o selo muda na ficha, fora do build

// Selos de pronto de cada personagem (D-124), lidos das fichas; no jogo empacotado elas não existem.
function lerSelos() {
  const fichas = ['personagens-3d.json', 'personagens-3d.local.json']
    .map((f) => join(process.cwd(), 'scripts', 'blender', f))
    .filter((f) => existsSync(f))
    .map((f) => JSON.parse(readFileSync(f, 'utf8')));
  return Object.fromEntries(Object.entries(Object.assign({}, ...fichas)).map(([slug, f]) => [slug, Object.keys(f.selos ?? {})]));
}

export default function Page() {
  return <Visualizador selos={lerSelos()} />;
}
