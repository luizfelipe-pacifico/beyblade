import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = (f) => readFileSync(new URL(`../src/components/game/${f}`, import.meta.url), 'utf8');

// Seen at 1280 x 720: the commands take two lines there and the line of the commentator covered them.
test('the commentator stays above the commands when they take two lines', () => {
  const sobe = /@media \(min-width: 75\.01rem\) and \(max-width: (\d+)rem\) \{ \.comentario \{ bottom: ([\d.]+)rem; \} \}/.exec(css('moldura.css'));
  assert.ok(sobe, 'a regra existe');
  assert.ok(Number(sobe[1]) >= 88, 'vale até onde os comandos cabem numa linha');
  assert.ok(Number(sobe[2]) >= 6.5, 'acima de duas linhas');
  assert.match(css('battle.css'), /@media \(max-width: 75rem\) \{\s*\.hud-comandos \{ display: none; \}/, 'abaixo disso eles somem');
});
