import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { lerFonte } from '../scripts/schema-sqlite.js';
import { migrar } from '../src/db-sqlite.js';

// O caminho tem espaço e acento de propósito: é o que a pasta de um usuário do Windows costuma ter.
const pasta = mkdtempSync(path.join(os.tmpdir(), 'beyblade não é '));
process.env.BEYBLADE_SQLITE = path.join(pasta, 'jogo', 'beyblade.db');
const store = await import('../src/db.js');
after(async () => { await store.prisma.$disconnect(); try { rmSync(pasta, { recursive: true, force: true }); } catch { /* o Windows às vezes ainda segura o arquivo */ } });

const partida = (winner = 1) => ({
  p1: { name: 'Ana', bey: 'dragoon-g', score: 2 }, p2: { name: 'ana', bey: 'zeus', score: 1 }, winner, targetPoints: 2, durationMs: 90_000,
  rounds: [{ winner: 1, finish: 'spin', points: 1 }, { winner: 2, finish: 'ringout', points: 1 }, { winner: 1, finish: 'xtreme', points: 1 }],
});

test('the installed game saves and reads everything in SQLite, with no server (D-014)', async () => {
  assert.deepEqual(await store.getConfigs(), { 1: null, 2: null });
  await store.saveConfig(1, { deadzone: 0.2 });
  await store.saveConfig(1, { deadzone: 0.3 });
  assert.deepEqual((await store.getConfigs())[1], { deadzone: 0.3 });
  await store.setSetting('lastSetup', { p1: 'kai-hiwatari' });
  assert.deepEqual(await store.getSetting('lastSetup'), { p1: 'kai-hiwatari' });
  await store.insertMatch(partida());
  const id = await store.insertMatch(partida(2));
  const [ultima, primeira] = await store.listMatches(10);
  assert.equal(ultima.id, id);
  assert.deepEqual(primeira.rounds.map((r) => r.finish), ['spin', 'ringout', 'xtreme']);
  const stats = await store.getStats();
  assert.equal(stats.players.length, 1, 'Ana e ana são a mesma pessoa');
  assert.equal(stats.players[0].matches, 4);
});

test('the database refuses what the validation should have refused', async () => {
  await assert.rejects(store.insertMatch(partida(3)));
  await assert.rejects(store.saveConfig(5, {}));
});

test('opening again keeps the data, and a new version copies the file before changing it', () => {
  const arquivo = path.join(pasta, 'velho.db');
  const migracoes = mkdtempSync(path.join(pasta, 'm-'));
  writeFileSync(path.join(migracoes, '0001-a.sql'), 'CREATE TABLE a (x INTEGER);');
  assert.equal(migrar(arquivo, migracoes), 1);
  assert.equal(migrar(arquivo, migracoes), 1);
  writeFileSync(path.join(migracoes, '0002-b.sql'), 'CREATE TABLE b (x INTEGER); CREATE TABLE a (x INTEGER);');
  assert.throws(() => migrar(arquivo, migracoes), /0002-b/);
  writeFileSync(path.join(migracoes, '0002-b.sql'), 'CREATE TABLE b (x INTEGER);');
  assert.equal(migrar(arquivo, migracoes), 2, 'a migração que falhou não deixou nada pela metade');
  assert.ok(existsSync(`${arquivo}.antes-da-2`));
});

test('the SQLite schema follows the main one', () => {
  assert.equal(readFileSync(new URL('../prisma/sqlite/schema.prisma', import.meta.url), 'utf8').replaceAll('\r\n', '\n'), lerFonte().replaceAll('\r\n', '\n'), 'rode npm run db:sqlite');
});
