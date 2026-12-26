import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// Regressão: no Windows, `new URL(...).pathname` vira "/D:/..." e o arquivo não abre; o CI de lá falhava inteiro.
test('no file path comes from the pathname of a URL, which breaks on Windows', () => {
  for (const pasta of ['tests', 'scripts', 'scripts/lib']) {
    for (const f of readdirSync(new URL(`../${pasta}/`, import.meta.url)).filter((n) => /\.c?js$/.test(n) && n !== 'caminhos.test.js')) {
      assert.doesNotMatch(readFileSync(new URL(`../${pasta}/${f}`, import.meta.url), 'utf8'), /new URL\(.*\)\.pathname/, `${pasta}/${f}`);
    }
  }
});
