import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avisoDaEstrategia, LEITURAS } from '../src/content/leituras.js';
import { RESPIRO, criarRespiro, passarRespiro, criarDiretor, FOLGA, humorDaLente, passarDiretor, pedirPlano, PLANOS, quadroDoPlano } from '../src/game/planos.js';

test('every way of reading the opponent has its own camera shot and its own words', () => {
  const nomes = ['Tyson', 'Kai'];
  const vistos = new Set();
  for (const tipo of ['aparo', 'esquiva', 'pisao', 'interrupcao']) {
    const q = quadroDoPlano(tipo, PLANOS[tipo].dura / 2);
    vistos.add([q.gira, q.dist, q.alto].map((v) => v.toFixed(2)).join());
    assert.ok(LEITURAS[tipo].titulo);
    assert.ok(avisoDaEstrategia({ type: 'leitura', tipo, slot: 0 }, { nomes, humano: (i) => !i, sozinho: true }).sub);
  }
  assert.equal(vistos.size, 4);
});

test('a light shot never cuts a heavy one and leaves the camera to the player between shots', () => {
  const d = criarDiretor();
  assert.ok(pedirPlano(d, 'punicao'));
  passarDiretor(d, 0.2);
  assert.equal(pedirPlano(d, 'interrupcao'), false);
  assert.ok(pedirPlano(d, 'critico'), 'o mais pesado entra na hora');
  passarDiretor(d, PLANOS.critico.dura + 1);
  assert.equal(pedirPlano(d, 'esquiva'), false);
  passarDiretor(d, FOLGA.leve);
  assert.ok(pedirPlano(d, 'esquiva'));
});

test('with two players only the heavy shots take the shared camera', () => {
  assert.equal(pedirPlano(criarDiretor(), 'esquiva', { dividida: true }), false);
  assert.ok(pedirPlano(criarDiretor(), 'punicao', { dividida: true }));
});

test('shots stay short, over the floor and never closer than the bey itself', () => {
  for (const [tipo, p] of Object.entries(PLANOS)) {
    assert.ok(p.dura <= 1.5, tipo);
    for (let k = 0; k <= 10; k++) {
      const q = quadroDoPlano(tipo, (k / 10) * p.dura, -1);
      assert.ok(q.alto > 0.03 && Math.hypot(q.dist, q.alto) > 0.15, `${tipo} ${JSON.stringify(q)}`);
    }
  }
});

test('the lens of the game follows what the player is doing', () => {
  const b = (o) => ({ state: 'active', attackCharge: 0, embalo: { valor: 0 }, air: 0, exposta: 0, ...o });
  assert.ok(humorDaLente(b({ attackCharge: 1 })).perto > humorDaLente(b()).perto, 'carregar fecha');
  assert.ok(humorDaLente(b({ air: 0.3 })).perto < 0, 'pular abre');
  assert.ok(humorDaLente(b({ embalo: { valor: 1 } })).fov > 0, 'correr abre a lente');
  assert.ok(humorDaLente(b({ exposta: 1 })).treme > 0);
  assert.deepEqual(humorDaLente(null), { perto: 0, baixa: 0, fov: 0, treme: 0 });
});

test('the words of the cpu being tired or predictable do not reach the player', () => {
  const quem = { nomes: ['Tyson', 'Kai'], humano: (i) => i === 0, sozinho: true };
  assert.equal(avisoDaEstrategia({ type: 'manjado', slot: 1, acao: 'cheia' }, quem), null);
  assert.ok(avisoDaEstrategia({ type: 'manjado', slot: 0, acao: 'cheia' }, quem));
  assert.equal(avisoDaEstrategia({ type: 'hit' }, quem), null);
});

// O-106: com as duas feras em campo, a câmera baixa mostrava só patas.
test('with the two beasts out the lens steps back now and then, and gives way without a jump', () => {
  const r = criarRespiro();
  let antes = 0;
  let cheio = 0;
  for (let i = 0; i < 60 * 24; i++) {
    const w = passarRespiro(r, true, !(i > 60 * 10 && i < 60 * 13), 1 / 60);
    assert.ok(Math.abs(w - antes) < 0.06, `salto em ${i}`);
    cheio += w > 0.95;
    antes = w;
  }
  assert.ok(cheio > 60 && cheio < 60 * 6, `${cheio} quadros aberta`);
  assert.equal(passarRespiro(criarRespiro(), false, true, RESPIRO.cada + 1), 0, 'com uma fera só, não');
});

// Regressão (O-125): "Rodada decisiva!" ficava 0,4 s na tela, porque o aviso seguinte escrevia por cima.
test('the notice of the round speaks alone, as the one of the last phase', () => {
  for (const nivel of [1, 2]) assert.equal(avisoDaEstrategia({ type: 'despertar', nivel }, { nomes: ['A', 'B'], humano: () => true, sozinho: false }).antes, true);
});
