import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checarFicha, novaFicha, paleta, CORES_DA_FICHA } from '../scripts/lib/ficha-3d.js';

const ler = (nome) => JSON.parse(readFileSync(new URL(`../scripts/blender/${nome}`, import.meta.url)));

test('every versioned character sheet is complete (D-084)', () => {
  for (const nome of ['personagens-3d.json', 'prova-3d.json']) {
    for (const [slug, ficha] of Object.entries(ler(nome))) assert.deepEqual(checarFicha(slug, ficha), [], slug);
  }
});

test('a new character starts valid and does not share the base sheet', () => {
  const base = ler('base-3d.json');
  const nova = novaFicha(base, 'Nova');
  assert.deepEqual(checarFicha('nova-pessoa', nova), []);
  assert.equal(nova.traje.emblema, null);
  // The body and the places of the face the user approved (D-121) come with it.
  assert.deepEqual([nova.porte, nova.estilo, nova.rosto], [base.porte, base.estilo, base.rosto]);
  nova.corpo.weight = 0.9;
  assert.notEqual(base.corpo.weight, 0.9);
});

test('the check names what is wrong before Blender opens', () => {
  const ficha = novaFicha(ler('base-3d.json'), 'Nova');
  ficha.altura = 2.4;
  ficha.cores.pele = 'azul';
  ficha.cabelo.estilo = 'moicano';
  ficha.traje.munhequeira = { lado: 'r', de: 0.9, ate: 0.6 };
  const erros = checarFicha('Nova Pessoa', ficha).join(' | ');
  for (const parte of ['slug', 'altura', 'cores.pele', 'cabelo.estilo', 'munhequeira']) assert.ok(erros.includes(parte), parte);
});

test('seven colors give the whole palette', () => {
  const p = paleta({ pele: '#d6a07c', cabelo: '#4a4e5c', olho: '#5a6b8a', principal: '#6b7280', clara: '#e5e7eb', calca: '#3a3d47', destaque: '#9aa3b2' });
  assert.deepEqual(CORES_DA_FICHA.filter((c) => !/^#[0-9a-f]{6}$/.test(p[c] ?? '')), []);
});

test('accepts the big-headed kid of the anime but not a smaller body', () => {
  const erros = (cabecas) => checarFicha('teste', { cranio: { cabecas } }).filter((e) => e.startsWith('cranio.cabecas'));
  assert.deepEqual(erros(3.8), []);
  assert.deepEqual(erros(3.7), ['cranio.cabecas: 3.7 fora de 3.8 a 6.6']);
});
