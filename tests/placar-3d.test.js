import test from 'node:test';
import assert from 'node:assert/strict';
import { TAMANHO, desenharPlacar } from '../src/render/placar-3d.js';
import { colors } from '../src/design/tokens.js';

// A canvas that only writes down what was drawn.
function desenhar(estado) {
  const textos = [];
  const cheios = [];
  let arco = null;
  const g = new Proxy({}, {
    get: (alvo, nome) => alvo[nome] ?? ((...a) => {
      if (nome === 'fillText') textos.push({ texto: a[0], x: a[1] });
      if (nome === 'arc') arco = a;
      if (nome === 'fill' && arco[2] === 22) cheios.push({ x: arco[0], cor: alvo.fillStyle });
    }),
  });
  desenharPlacar(g, estado);
  return { textos, cheios };
}

const bladers = [{ nome: 'Tyson' }, { nome: 'Kai' }];

test('the scoreboard shows the two bladers and the points of each one on their own side (D-132)', () => {
  const { textos } = desenhar({ bladers, wins: [2, 1] });
  const lado = (t) => (textos.find((x) => x.texto === t).x < TAMANHO.w / 2 ? 'left' : 'right');
  assert.equal(lado('TYSON'), 'left');
  assert.equal(lado('KAI'), 'right');
  assert.equal(lado('2'), 'left');
  assert.equal(lado('1'), 'right');
});

test('one mark fills for each round won, besides the number', () => {
  const { cheios } = desenhar({ bladers, wins: [1, 2] });
  assert.deepEqual([cheios.filter((c) => c.cor === colors.p1).length, cheios.filter((c) => c.cor === colors.p2).length], [1, 2]);
  assert.equal(desenhar({ bladers }).cheios.length, 0);
});

// The first drawing comes before the portrait loads, and the address of the image stopped the whole scoreboard.
test('the scoreboard draws names and points while the portrait is still loading', () => {
  const recusa = (r) => { if (typeof r === 'string') throw new TypeError('not an image'); };
  const textos = [];
  const g = new Proxy({}, { get: (alvo, nome) => alvo[nome] ?? ((...a) => { if (nome === 'drawImage') recusa(a[0]); if (nome === 'fillText') textos.push(a[0]); }) });
  desenharPlacar(g, { bladers: bladers.map((b) => ({ ...b, retrato: '/retrato.svg' })), wins: [0, 1] });
  assert.ok(textos.includes('TYSON') && textos.includes('KAI') && textos.includes('VS'));
});
