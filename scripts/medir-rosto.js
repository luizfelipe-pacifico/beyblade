// `npm run medir:rosto -- <slug> [--corpo]`: the face in the terms of drawing, against the anime and the canon (D-117),
// and with --corpo the proportions of the body, in widths of the face (D-118).
import { access, readFile } from 'node:fs/promises';
import { MEDIDAS, MEDIDAS_CORPO, cabecaDe, compararRosto, lerModelo, medirCorpo, medirRosto, sobrancelhaSobreCabelo } from './lib/rosto-medidas.js';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const slugs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const referencias = JSON.parse(await readFile(`${raiz}scripts/blender/rosto-referencia.json`, 'utf8'));
const existe = (f) => access(f).then(() => true, () => false);
if (!slugs.length || slugs.some((s) => !/^[a-z0-9-]+$/.test(s))) {
  console.error('Uso: npm run medir:rosto -- <slug> [--corpo]');
  process.exit(1);
}
for (const slug of slugs) {
  const pastas = process.argv.includes('--corpo') ? ['corpos'] : ['personagens', 'elenco', 'corpos'];
  const arquivos = pastas.map((p) => `${raiz}public/3d/${p}/${slug}.glb`);
  let arquivo;
  for (const f of arquivos) if (!arquivo && (await existe(f))) arquivo = f;
  if (!arquivo) { console.error(`${slug}: modelo não encontrado`); process.exitCode = 1; continue; }
  const modelo = await lerModelo(arquivo);
  const linhas = compararRosto(medirRosto(cabecaDe(modelo)), referencias[slug]);
  if (arquivo.includes('/corpos/')) linhas.push(...compararRosto(medirCorpo(modelo), referencias[slug], MEDIDAS_CORPO));
  const camadas = sobrancelhaSobreCabelo(modelo.partes);
  const n = (v) => v.toFixed(2).padStart(6);
  console.log(`\n${slug} (${arquivo.replace(raiz, '')})\n  nosso  anime cânone`);
  for (const l of linhas) console.log(` ${n(l.valor)} ${l.doAnime ? n(l.alvo) : '     -'} ${l.canone === undefined ? '     -' : n(l.canone)}  ${l.destoa ? 'DESTOA ' : '       '}${l.nome}`);
  console.log(` ${n(camadas)}   0.00      -  ${camadas > 0.02 ? 'DESTOA ' : '       '}Sobrancelha por cima do cabelo (camadas, D-122)`);
}
