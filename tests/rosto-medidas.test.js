import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Vector3 } from 'three';
import { MEDIDAS, MEDIDAS_CORPO, compararRosto, medirCorpo, medirRosto, sobrancelhaSobreCabelo } from '../scripts/lib/rosto-medidas.js';

const v = (x, y, z = 0, osso = 'head') => ({ x, y, z, osso });
const quadro = (material, x0, x1, y0, y1, osso) => [
  { material, tri: [v(x0, y0, 0, osso), v(x1, y0, 0, osso), v(x1, y1, 0, osso)] },
  { material, tri: [v(x0, y0, 0, osso), v(x1, y1, 0, osso), v(x0, y1, 0, osso)] },
];
// A square face, 2 wide: crown at 2, eyes at 1, chin at 0.
const rosto = (boca) => [
  ...quadro('pele', -1, 1, 0, 2), ...quadro('raspado', -1, 1, 0.5, 2),
  ...quadro('raspado', 0.2, 0.6, 1.25, 1.35, 'face_sobrancelha_l'),
  ...quadro('olho', 0.2, 0.6, 0.9, 1.1), ...quadro('olho', -0.6, -0.2, 0.9, 1.1),
  ...quadro('pele_sombra', -0.1, 0.1, 0.55, 0.59), ...quadro('boca', -0.3, 0.3, boca - 0.01, boca + 0.01),
];

test('the face is measured in the terms of drawing: thirds, five eyes and the eye line', () => {
  const m = medirRosto(rosto(0.38));
  const perto = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`);
  perto(m.linha_dos_olhos, 0.5);
  perto(m.nariz, 0.43);
  perto(m.boca, 0.62);
  perto(m.olho, 0.2);
  perto(m.entre_olhos, 1);
  perto(m.largura_boca, 0.3);
  perto(m.maxilar, 1);
});

test('a mouth sitting on the chin is out of the drawing, and the canon alone only informs', () => {
  // Regression: Ray had the mouth at 82% of the way from the eyes to the chin; the reviewer only said "short chin".
  const boca = (referencia) => compararRosto(medirRosto(rosto(0.18)), referencia).find((l) => l.chave === 'boca');
  assert.equal(boca({ boca: 0.62 }).destoa, true);
  assert.equal(boca().destoa, false);
  assert.equal(compararRosto(medirRosto(rosto(0.38)), { boca: 0.62 }).find((l) => l.chave === 'boca').destoa, false);
});

test('a mark on the forehead in the color of the lips is not taken for the mouth', () => {
  // Regression: the scar of Daichi pulled the mouth up to the eyes and the ruler stopped with "sem o traço do nariz".
  const cicatriz = quadro('boca', -0.1, 0.1, 1.4, 1.6);
  assert.deepEqual(medirRosto([...rosto(0.38), ...cicatriz]), medirRosto(rosto(0.38)));
});

test('the measures taken from the anime use known names and sane shares', async () => {
  const fichas = JSON.parse(await readFile(new URL('../scripts/blender/rosto-referencia.json', import.meta.url), 'utf8'));
  for (const [slug, medidas] of Object.entries(fichas)) {
    for (const [chave, valor] of Object.entries(medidas)) assert.ok((chave in MEDIDAS && valor > 0 && valor < 2) || (chave in MEDIDAS_CORPO && valor > 0 && valor < 10), `${slug}: ${chave} ${valor}`);
  }
});

test('an ear that hangs beside the mouth is not taken for the jaw', () => {
  // Regression: the lobe of Daichi came down to the mouth and the jaw jumped from 0.75 to 1.12 of the face.
  const orelha = quadro('pele', 1.05, 1.3, 0.3, 0.9);
  assert.equal(medirRosto([...rosto(0.38), ...orelha]).maxilar, medirRosto(rosto(0.38)).maxilar);
});

test('the body is measured in widths of the face', () => {
  const partes = [
    ...rosto(0.38),
    ...quadro('pele', -1.5, 1.5, -2, -0.2, 'spine_02'), ...quadro('pele', -1, 1, -4, -2.5, 'pelvis'),
    ...quadro('pele', -1, 1, -10, -5, 'calf_l'), ...quadro('pele', 2, 2.5, -1, -0.8, 'upperarm_l'),
  ];
  const juntas = { upperarm_l: new Vector3(2, -0.5, 0), lowerarm_l: new Vector3(2, -3, 0), thigh_l: new Vector3(0.5, -5, 0) };
  const m = medirCorpo({ partes, juntas });
  const perto = (a, b) => assert.ok(Math.abs(a - b) < 0.02, `${a} is not ${b}`);
  perto(m.corpo, 5);
  perto(m.pernas, 0.5);
  perto(m.cintura, 2 / 3);
  assert.ok(m.ombros > 2 && m.ombros < 2.6, `${m.ombros}`);
});

test('the ruler sees a brow drawn over the lock that should cover it (D-122)', () => {
  const plano = (material, osso, z, lado = 1) => ({ material, tri: [[-lado, -lado], [lado, -lado], [0, lado]].map(([x, y]) => ({ x, y, z, osso })) });
  const cabeca = (sobrancelha, mecha) => [plano('pele', 'head', 0), plano('raspado', 'face_sobrancelha_l', sobrancelha, 0.2), plano('cabelo', 'head', mecha)];
  assert.equal(sobrancelhaSobreCabelo(cabeca(0.01, 0.005)), 1);
  assert.equal(sobrancelhaSobreCabelo(cabeca(0.003, 0.005)), 0);
  const solta = plano('cabelo', 'mecha_3', 0.02); // a loose lock, with its own bone, covers the brow
  assert.equal(sobrancelhaSobreCabelo([...cabeca(0.01, 0.005), solta]), 0);
  assert.equal(sobrancelhaSobreCabelo(cabeca(0.003, -0.01)), 0, 'the root inside the skull does not count');
});

test('a face drawn without a brow is measured without the thirds', () => {
  // Regression: Robert has no brow in the anime; the ruler would show NaN.
  const m = medirRosto(rosto(0.38).filter((p) => !p.tri[0].osso?.startsWith('face_sobrancelha')));
  assert.equal('tercos' in m, false);
  const linhas = compararRosto(m, { boca: 0.62 });
  assert.ok(linhas.length > 5 && linhas.every((l) => Number.isFinite(l.valor)));
});
