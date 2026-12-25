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

test('a new character starts valid and is not a copy of the pilot', () => {
  const piloto = ler('personagens-3d.json')['ravi-torrente'];
  const nova = novaFicha(piloto, 'Nova');
  assert.deepEqual(checarFicha('nova-pessoa', nova), []);
  assert.notEqual(nova.cabelo.estilo, piloto.cabelo.estilo);
  assert.equal(nova.traje.emblema, null);
  for (const cor of ['cabelo', 'jaqueta', 'faixa', 'lancador', 'bey']) assert.notEqual(nova.cores[cor], piloto.cores[cor], cor);
  nova.corpo.weight = 0.9;
  assert.notEqual(piloto.corpo.weight, 0.9, 'the new sheet must not share objects with the pilot');
});

test('the check names what is wrong before Blender opens', () => {
  const ficha = novaFicha(ler('personagens-3d.json')['ravi-torrente'], 'Nova');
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
