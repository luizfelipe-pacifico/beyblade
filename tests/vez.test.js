import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { esperarVez, pegarVaga, primeiroDaFila, soltarVez, tentarVez, tirarSenha } from '../scripts/lib/vez.js';

const GB = 2 ** 30;
const novo = () => join(mkdtempSync(join(tmpdir(), 'vez-')), 'blender.vez');
const depois = () => Date.now() + 60_000; // the last Blender has already taken its memory
const morto = () => spawnSync(process.execPath, ['-e', '']).pid;

test('with little memory only one Blender runs, and the turn passes on (D-100)', async () => {
  // Regression: several Blenders at once left the machine out of memory and the game server was killed.
  const arquivo = novo();
  assert.equal(pegarVaga(arquivo, `${process.ppid}-1`, { livre: 0.5 * GB }), arquivo);
  assert.equal(pegarVaga(arquivo, process.pid, { livre: 1.5 * GB, agora: depois() }), null);
  soltarVez(arquivo, process.pid); // only the owner lets go
  assert.ok(existsSync(arquivo));
  let avisos = 0;
  setTimeout(() => soltarVez(arquivo, `${process.ppid}-1`), 40);
  const soltar = await esperarVez(arquivo, { pausa: 10, avisar: () => { avisos++; }, livre: () => GB });
  assert.equal(avisos, 1);
  assert.ok(existsSync(arquivo));
  soltar();
  assert.ok(!existsSync(arquivo));
});

test('free memory opens up to three slots, one at a time (D-105)', () => {
  const arquivo = novo();
  const pegar = (n, opcoes) => pegarVaga(arquivo, `${process.pid}-${n}`, { livre: 8 * GB, agora: depois(), ...opcoes });
  assert.ok(pegar(1));
  assert.equal(pegar(2, { agora: Date.now() }), null); // the first one has not taken its memory yet
  assert.ok(pegar(2));
  assert.ok(pegar(3));
  assert.equal(pegar(4), null);
});

test('a terminal closed by force does not hold a slot forever (D-100)', () => {
  const arquivo = novo();
  writeFileSync(arquivo, `${morto()}-1`);
  assert.equal(pegarVaga(arquivo, process.pid, { livre: 0 }), arquivo);
});

test('the turn goes by order of arrival', async () => {
  // Regression: a terminal that generated again got the turn before others that had waited longer.
  const arquivo = novo();
  tirarSenha(arquivo, morto(), 1);
  const antes = tirarSenha(arquivo, process.ppid, 2);
  assert.equal(primeiroDaFila(arquivo), String(process.ppid));
  let soltar = null;
  const espera = esperarVez(arquivo, { pausa: 5 }).then((s) => { soltar = s; });
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(soltar, null); // the slot is free, but someone came first
  rmSync(antes);
  await espera;
  assert.notEqual(tentarVez(arquivo, process.ppid), null);
  soltar();
});

test('every 3d generator waits for a Blender slot', () => {
  // Regression: beys, arenas and feras skipped the queue and, next to a character, the machine ran out of memory.
  const pasta = new URL('../scripts/', import.meta.url);
  const geradores = readdirSync(pasta).filter((a) => /^gerar-.*3d\.js$/.test(a));
  assert.ok(geradores.length >= 4);
  for (const a of geradores) assert.match(readFileSync(new URL(a, pasta), 'utf8'), /await esperarVez\(/, a);
});
