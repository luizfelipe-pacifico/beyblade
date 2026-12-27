import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DEPENDENCIAS, semCaminho } from '../scripts/empacotar.js';

test('the installer does not carry the folder, nor the user name, of who built it', () => {
  assert.equal(semCaminho('{"appDir":"/home/fulano/jogo/dist/limpo"}', '/home/fulano/jogo/dist/limpo'), '{"appDir":"."}');
  assert.equal(semCaminho(String.raw`{"a":"C:\\Users\\Fulano\\jogo","b":"C:/Users/Fulano/jogo"}`, String.raw`C:\Users\Fulano\jogo`), '{"a":".","b":"."}');
});

test('what the installed server needs is a real dependency of the game', () => {
  const { dependencies } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  for (const d of DEPENDENCIAS) assert.ok(dependencies[d], d);
});

test('anime music, videos and images stay out of git, and so out of the installer (D-246, D-266)', () => {
  const fora = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8').split(/\r?\n/);
  for (const p of ['/public/audio/musica', '/public/video', '/public/cards', '/public/3d/elenco', '/public/3d/chips', '/public/rom', '/public/ps1', '/assets-usuario']) assert.ok(fora.includes(p), p);
});
