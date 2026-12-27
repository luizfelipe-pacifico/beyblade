import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { INSTRUMENTAL, proximaMusica, sorteiaMusica } from '../src/audio/playlist.js';
import { MUSICAS, musicaDe } from '../src/content/musicas.js';
import { FERAS_3D } from '../src/content/feras-3d.js';
import { lugarNoCarrossel, passo, VIZINHAS } from '../src/game/biblioteca.js';

const gerador = (r) => () => (r = (r * 7.31 + 0.137) % 1);

// D-246: na luta, a ordem é sorteada e nenhuma música volta antes de todas tocarem.
test('the songs of the fight come in random order, and all of them play before any comes back', () => {
  const ordens = new Set();
  for (let s = 1; s <= 20; s++) {
    const random = gerador(s / 21);
    let ouvidas = [];
    const ordem = [];
    for (let i = 0; i < MUSICAS.length; i++) { const p = proximaMusica(ouvidas, random); ouvidas = p.ouvidas; ordem.push(p.slug); }
    assert.ok(new Set(ordem).size >= MUSICAS.length - 1, ordem.join()); // a última pode ser a outra versão da que acabou de tocar
    ordens.add(ordem.join());
  }
  assert.ok(ordens.size > 15);
});

test('the same song never follows itself, not even in the longer version', () => {
  const random = gerador(0.4);
  const obra = (slug) => musicaDe(slug).versaoDe ?? slug;
  let ouvidas = [];
  let antes = null;
  for (let i = 0; i < 400; i++) {
    const p = proximaMusica(ouvidas, random);
    if (antes) assert.notEqual(obra(p.slug), obra(antes));
    antes = p.slug;
    ouvidas = p.ouvidas;
  }
});

test('only the fight plays the songs; the start screen has the instrumental', () => {
  assert.ok(sorteiaMusica('batalha') && sorteiaMusica('decisiva'));
  for (const c of ['inicio', 'menus', 'selecao']) assert.equal(sorteiaMusica(c), false);
  assert.ok(existsSync(`pesquisa-bakuten/trilhas/${INSTRUMENTAL.split('/').at(-1)}`));
});

test('every song has a name, its own image, a drawing of ours for when it is missing, and short stories', () => {
  assert.equal(new Set(MUSICAS.map((m) => m.imagem)).size, MUSICAS.length);
  for (const m of MUSICAS) {
    assert.ok(m.nome && m.temporada && FERAS_3D[m.fera], m.slug);
    assert.ok(m.ganho > 0 && m.ganho <= 1);
    assert.ok(m.historia.length >= 1, m.slug);
    for (const h of m.historia) assert.ok(h.titulo.length < 40 && h.texto.length < 170, `${m.slug}: ${h.titulo}`);
  }
});

test('the recordings of the anime never go to git', () => {
  const fora = readFileSync('.gitignore', 'utf8');
  for (const p of ['/public/audio/musica', '/public/video']) assert.ok(fora.includes(p));
});

test('the carousel goes around and shows the same number of covers on each side', () => {
  const n = MUSICAS.length;
  assert.equal(passo(0, -1, n), n - 1);
  assert.equal(passo(n - 1, 1, n), 0);
  for (let foco = 0; foco < n; foco++) {
    const d = MUSICAS.map((_, i) => lugarNoCarrossel(i, foco, n)).filter((l) => l.visivel).map((l) => l.distancia).sort((a, b) => a - b);
    assert.deepEqual(d, Array.from({ length: 2 * VIZINHAS + 1 }, (_, k) => k - VIZINHAS));
  }
});
