// Where to look for Blender (D-059): $BLENDER first, then the PATH, then the portable
// build from blender.org unpacked in ~/Tools (no sudo needed) and the Windows installer.
import { join } from 'node:path';

export function candidatosBlender({ env = {}, home = '', platform = 'linux', ferramentas = [] } = {}) {
  const lista = [];
  if (env.BLENDER) lista.push(env.BLENDER);
  lista.push(platform === 'win32' ? 'blender.exe' : 'blender');
  // Newest portable build first (names like blender-5.3.1-linux-x64).
  const portateis = ferramentas
    .filter((n) => /^blender-\d+\.\d+(\.\d+)?-/.test(n))
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  for (const n of portateis) lista.push(join(home, 'Tools', n, platform === 'win32' ? 'blender.exe' : 'blender'));
  if (platform === 'win32') lista.push('C:\\Program Files\\Blender Foundation\\Blender\\blender.exe');
  return lista;
}
