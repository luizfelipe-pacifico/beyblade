import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { alvos, criarIntensidade, INTENSIDADE, perseguir } from '../src/audio/intensidade.js';
import { PLAYLISTS, proximaFaixa, RESERVA, TRILHA_DAS_FERAS } from '../src/audio/playlist.js';
import { CENAS_DAS_FERAS } from '../src/content/especiais.js';
import { BATIDA, somDaBatida } from '../src/audio/batida.js';
import { PHYSICS } from '../src/sim/constants.js';
import { FERAS, GOLPE, toque } from '../scripts/trilhas.js';

const TRILHAS = path.join(import.meta.dirname, '..', 'pesquisa-bakuten', 'trilhas');
const arquivo = (url) => path.join(TRILHAS, path.basename(url));

// D-239: o usuário quer o tema da abertura tocando na luta. A lista sorteava, e ele podia nem aparecer.
test('the battle opens with the opening theme, and without the files it is never silent', () => {
  assert.equal(proximaFaixa('batalha', null, { inicio: true }), 'abertura');
  assert.ok(PLAYLISTS.batalha.faixas.includes('abertura'));
  for (const url of [TRILHA_DAS_FERAS, ...Object.values(RESERVA)]) assert.ok(existsSync(arquivo(url)), url);
});

test('every beast has its own entrance music', () => {
  for (const f of FERAS) assert.ok(existsSync(path.join(TRILHAS, `entrada-${f}.ogg`)), f);
  assert.deepEqual([...FERAS].sort(), Object.keys(CENAS_DAS_FERAS).sort());
});

// O vídeo é mudo até o rugido, aos 4,8 s: a ameaça cresce, cala por um instante, e o golpe cai junto com ele.
test('the entrance music grows, holds its breath and strikes with the roar', () => {
  const [e, d] = toque('dragoon');
  const forca = (a, b) => { let s = 0; const [i, f] = [a, b].map((t) => Math.round(t * 44100)); for (let k = i; k < f; k++) s += e[k] ** 2 + d[k] ** 2; return Math.sqrt(s / (f - i)); };
  assert.ok(e.every(Number.isFinite) && e.every((x) => Math.abs(x) <= 1));
  assert.ok(forca(3.2, 4.4) > 1.3 * forca(0.2, 1.4), 'cresce');
  assert.ok(forca(GOLPE, GOLPE + 0.4) > 1.8 * forca(3.2, 4.4), 'o golpe sobra');
  assert.ok(forca(GOLPE - 0.12, GOLPE - 0.02) < forca(3.8, 4.4), 'um instante de vácuo');
});

test('the music of the beasts comes with them and does not flicker', () => {
  const i = criarIntensidade();
  const s = { phase: 'battle' };
  const por = (seg, estado = s, ev = []) => { let on = 0; for (let t = 0; t < seg; t += 0.1) on += i.passar(estado, t ? [] : ev, 0.1) ? 0.1 : 0; return on; };
  assert.equal(por(5), 0);
  assert.ok(Math.abs(por(30, s, [{ type: 'fera', slot: 0 }]) - INTENSIDADE.fera) < 0.3);
  assert.ok(por(1, { ...s, duelo: {} }) > 0.8, 'entra com o duelo');
  assert.ok(por(20) > INTENSIDADE.minimo - 1.5, 'um duelo curto não liga e desliga');
  assert.equal(i.passar({ phase: 'roundOver', duelo: {} }, [], 0.1), false);
});

test('one music at a time, and none over the entrance video', () => {
  assert.deepEqual(alvos({ intensa: false, video: false }), { tema: 1, feras: 0 });
  assert.deepEqual(alvos({ intensa: true, video: false, abafada: 0.22 }), { tema: 0, feras: 0.22 });
  assert.deepEqual(alvos({ intensa: true, video: true }), { tema: 0, feras: 0 });
});

// Regressão (D-241): mais de 50 avisos apitavam na luta, e a batida leve soava como um sino sem parar.
test('in the fight only the countdown, the clash, the low life and the entrance of the beast make a sound', () => {
  const tela = readFileSync(path.join(import.meta.dirname, '..', 'src', 'components', 'game', 'battle-screen.jsx'), 'utf8');
  const toca = [...tela.matchAll(/sons\.play\(([^,)]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(toca)].sort(), ["'contagem'", "'coracao'", '`entrada${e.slot}`', 'som.id'].sort());
  assert.equal(toca.filter((x) => x === "'contagem'").length, 1, 'a contagem não serve de aviso');
});

test('a scrape is silent, and clashes in a row do not ring like a bell', () => {
  const leve = PHYSICS.strongImpact * 0.6;
  assert.equal(somDaBatida(PHYSICS.strongImpact * BATIDA.minimo * 0.9, 9999), null);
  assert.equal(somDaBatida(leve, 100), null);
  assert.equal(somDaBatida(leve, 9999).id, 'choqueLeve');
  assert.equal(somDaBatida(PHYSICS.strongImpact * 1.2, 150).id, 'choqueForte', 'a pancada forte passa na frente');
});

// Regressão: um quadro com o relógio atrasado dava volume -0.001, o navegador lançava erro e a troca de música parava.
test('the volume never leaves the range, even with a step backwards', () => {
  assert.equal(perseguir(0, 0.4, -0.01), 0);
  assert.equal(perseguir(0.005, 0, 0.02), 0);
  assert.equal(perseguir(0.1, 0.4, 0.05), 0.15000000000000002);
});
