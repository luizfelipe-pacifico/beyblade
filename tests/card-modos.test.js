import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (f) => readFileSync(new URL(`../src/components/game/${f}`, import.meta.url), 'utf8');

// Regressão: a largura do card do elenco valia para todos, e o texto dos modos vazava para fora do card.
test('the width of the blader card does not reach the cards of the modes and the arcade', () => {
  const css = ler('select.css');
  const regra = css.match(/^\.sel-card \{([^}]*)\}/m)[1];
  assert.doesNotMatch(regra, /(^|\s)width:/);
  assert.match(css, /\.sel-card\[role='option'\] \{\s*width:/);
  for (const f of ['mode-select.jsx', 'arcade-screen.jsx']) {
    for (const [tag] of ler(f).matchAll(/<(button|li)\b[^]*?sel-card/g)) assert.doesNotMatch(tag.slice(tag.lastIndexOf('<')), /role="option"/, f);
  }
});
