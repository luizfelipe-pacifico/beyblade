import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipeDaEtapa, faseDaCaminhada, viradaDoLado, slugsComModelo, modelo3d, CLIPES } from '../src/content/personagens-3d.js';
import { WALK_IN, walkInPose } from '../src/game/walk-in.js';

test('selection idles while choosing and takes the anime launch pose when locked', () => {
  assert.equal(clipeDaEtapa('character'), 'parado');
  assert.equal(clipeDaEtapa('bey'), 'parado');
  assert.equal(clipeDaEtapa('ready'), 'pronto');
  assert.equal(clipeDaEtapa('qualquer'), 'parado');
  for (const nome of ['parado', 'andando', 'pronto', 'comemorando']) assert.ok(CLIPES[nome]);
});

test('walk phase follows the distance walked, so the feet do not slide while braking', () => {
  // Same distance → same phase, whatever the clock says.
  const a = faseDaCaminhada({ fase: 'andando', avanco: 0.5 }, WALK_IN.passadas);
  const b = faseDaCaminhada({ fase: 'andando', avanco: 0.5 }, WALK_IN.passadas);
  assert.deepEqual(a, b);
  // Near the end the walker brakes: fewer phase per tick than at the start.
  const passo = (t) => {
    const f0 = faseDaCaminhada(walkInPose(t), WALK_IN.passadas);
    const f1 = faseDaCaminhada(walkInPose(t + 1), WALK_IN.passadas);
    return (f1.fase - f0.fase + 1) % 1;
  };
  assert.ok(passo(10) > passo(WALK_IN.andar - 5) * 2);
  // Two steps per cycle: the whole path is passadas / 2 cycles.
  const fim = faseDaCaminhada({ fase: 'andando', avanco: 1 }, 9);
  assert.equal(fim.fase, 0.5);
});

test('stops walking and takes the launch pose once at the bowl', () => {
  const r = faseDaCaminhada(walkInPose(WALK_IN.andar + 3), WALK_IN.passadas);
  assert.deepEqual(r, { clipe: 'pronto', fase: null });
});

test('each side turns toward the centre', () => {
  assert.ok(viradaDoLado(0, 'selecao') > 0 && viradaDoLado(1, 'selecao') < 0);
  assert.equal(viradaDoLado(0, 'entrada'), Math.PI / 2);
  assert.equal(viradaDoLado(1, 'entrada'), -Math.PI / 2);
});

test('index only lists valid slugs', () => {
  const s = slugsComModelo({ personagens: ['tyson-granger', '../x', 'Kai', 3] });
  assert.deepEqual([...s], ['tyson-granger']);
  assert.equal(slugsComModelo(null).size, 0);
  assert.equal(modelo3d('tyson-granger'), '/3d/personagens/tyson-granger.glb');
});

test('3d characters stay slim kids in loose clothes, not muscular bodies in painted clothes', async () => {
  // Tyson v1 and v2 were rejected: an athletic MPFB body and clothes that followed every muscle.
  const { readFile } = await import('node:fs/promises');
  const cfg = JSON.parse(await readFile(new URL('../scripts/blender/personagens-3d.json', import.meta.url)));
  for (const [slug, p] of Object.entries(cfg)) {
    assert.ok(p.corpo.muscle <= 0.2, `${slug}: muscle`);
    assert.ok(p.corpo.proportions <= 0.6, `${slug}: proportions (1.0 is the athletic ideal)`);
    assert.ok(p.estilo.cabeca >= 1.2, `${slug}: anime head`);
    for (const peca of ['jaqueta', 'camiseta', 'calca']) assert.ok((p.roupa.folga?.[peca] ?? 0) >= 0.5, `${slug}: loose ${peca}`);
  }
});
