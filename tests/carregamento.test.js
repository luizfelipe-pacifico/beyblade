import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { criarProgresso, ESPERA, etapaDoArquivo, seguraMais } from '../src/game/carregamento.js';
import { DICAS, ordemDasDicas, tempoDaDica } from '../src/content/dicas.js';

test('a short wait shows nothing and a shown loader never blinks (D-150)', () => {
  assert.equal(seguraMais(ESPERA.atraso - 50), 0);
  assert.equal(seguraMais(ESPERA.atraso + 100), ESPERA.minimo - 100);
  assert.equal(seguraMais(5000), 0);
});

test('the progress never goes back, ignores repeats and only ends when the scene is ready', () => {
  const p = criarProgresso(2);
  const vistos = [p.pronto('a'), p.pronto('a'), p.pronto('b'), p.pronto('c')];
  assert.deepEqual(vistos, [...vistos].sort((x, y) => x - y));
  assert.equal(vistos[0], vistos[1]);
  assert.ok(vistos.at(-1) < 1);
  assert.equal(p.acabar(), 1);
});

test('each model says what is being loaded', () => {
  assert.equal(etapaDoArquivo('/3d/arenas/piscina-publica.glb'), 'Montando o estádio');
  assert.equal(etapaDoArquivo('/3d/elenco/lee.glb'), 'Chamando os bladers');
  assert.equal(etapaDoArquivo('/outro.glb'), null);
});

test('the tips open with the matchup, never repeat and stay long enough to be read', () => {
  const ordem = ordemDasDicas(5, ['stamina', 'attack']);
  assert.deepEqual(ordem[0].tipos, ['attack', 'stamina']);
  assert.equal(new Set(ordem).size, DICAS.length);
  assert.equal(ordemDasDicas(5)[0], DICAS[5]);
  for (const d of DICAS) assert.ok(tempoDaDica(d.texto) >= 5000 && d.texto.length <= 150, d.texto);
});

test('every screen of the game has a loading state (D-150)', () => {
  const raiz = new URL('../app/(jogo)/', import.meta.url);
  for (const tela of ['arcade', 'batalha', 'personagens']) assert.ok(readdirSync(new URL(`${tela}/`, raiz)).includes('loading.js'), tela);
  assert.match(readFileSync(new URL('error.js', raiz), 'utf8'), /reset/);
});
