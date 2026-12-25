import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { candidatosBlender } from '../scripts/lib/blender.js';

test('looks for $BLENDER, then the PATH, then the newest portable build in ~/Tools', () => {
  const lista = candidatosBlender({
    env: { BLENDER: '/opt/b/blender' },
    home: '/home/u',
    platform: 'linux',
    ferramentas: ['blender-4.5.2-linux-x64', 'outra-coisa', 'blender-5.3.1-linux-x64', 'blender-5.10.0-linux-x64'],
  });
  assert.deepEqual(lista, [
    '/opt/b/blender',
    'blender',
    join('/home/u', 'Tools', 'blender-5.10.0-linux-x64', 'blender'),
    join('/home/u', 'Tools', 'blender-5.3.1-linux-x64', 'blender'),
    join('/home/u', 'Tools', 'blender-4.5.2-linux-x64', 'blender'),
  ]);
});

test('uses the windows executable and the default install folder on windows', () => {
  const lista = candidatosBlender({ platform: 'win32' });
  assert.deepEqual(lista, ['blender.exe', 'C:\\Program Files\\Blender Foundation\\Blender\\blender.exe']);
});
