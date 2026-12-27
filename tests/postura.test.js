import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_RADIUS as R, DT } from '../src/sim/constants.js';
import { DISPUTA } from '../src/sim/disputa.js';
import { createMatch, stepMatch, NEUTRAL_INPUT } from '../src/sim/match.js';
import { custoDaQueda, TECNICAS } from '../src/sim/tecnicas-fera.js';
import { PODERES } from '../src/content/poderes.js';

// Inclinação, contato, disputa, traçado e técnicas das feras (D-151 a D-156).
const attrs = { ataque: 7, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (x = {}) => ({ id: 'x', slug: 'x', nome: 'X', tipo: 'balance', ponta: 'semi-flat', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, ...x });
const entrada = (held = {}, move = { x: 0, y: 0 }) => ({ held, move, pressed: {} });
function luta(a = {}, b = {}, tilt = [0, 0]) {
  const s = createMatch({ beys: [bey(a), bey(b)], seed: 5 });
  s.launch.forEach((l, i) => { l.pronto = true; l.tilt = tilt[i]; });
  while (s.phase === 'launch') stepMatch(s);
  s.disputaEspera = 99;
  return s;
}
const parar = (b, x, y) => Object.assign(b, { x, y, vx: 0, vy: 0 });
function passar(s, segundos, entradas = [NEUTRAL_INPUT, NEUTRAL_INPUT], arruma = () => {}) {
  const ev = [];
  for (let t = 0; t < segundos / DT; t++) { arruma(s, t * DT); stepMatch(s, typeof entradas === 'function' ? entradas(s, t * DT) : entradas); ev.push(...s.events); }
  return ev;
}

test('a faster bey that hits a leaning one from behind trips it, and hardly feels it', () => {
  const bater = (corre) => {
    const s = luta();
    const [a, b] = s.beys;
    Object.assign(a, { x: -60, y: 0, vx: 1900, vy: 0 });
    Object.assign(b, { x: 0, y: 0, vx: 500, vy: 0, corre });
    const antes = [a.spin, b.spin];
    const ev = passar(s, 1.2, [NEUTRAL_INPUT, entrada({ acelera: corre > 0 }, { x: corre, y: 0 })]);
    return { ev, perdeu: [antes[0] - a.spin, antes[1] - b.spin] };
  };
  const [reta, inclinada] = [bater(0), bater(1)];
  assert.ok(inclinada.ev.some((e) => e.type === 'costas') && !reta.ev.some((e) => e.type === 'costas'));
  assert.ok(inclinada.ev.some((e) => e.type === 'land' && e.slot === 1), 'não quicou no chão');
  assert.ok(inclinada.perdeu[1] > reta.perdeu[1] + 0.008 && inclinada.perdeu[0] < inclinada.perdeu[1] * 0.5, JSON.stringify([reta.perdeu, inclinada.perdeu]));
});

function montada({ dir = 'esquerda', ponta = 'grip', giros = [0.9, 0.7], reage = null }) {
  const s = luta({ rotacao: dir, ponta }, {});
  const [a, b] = s.beys;
  parar(b, 0, 0);
  Object.assign(a, { x: -30, y: 0, vx: 0, vy: 0, air: 0.02, bote: { tipo: 'pisao', t: 0.5, forca: 1 } });
  [a.spin, b.spin] = giros;
  const ev = passar(s, 0.1, [entrada({}, { x: 1, y: 0 }), NEUTRAL_INPUT]);
  const antes = [a.spin, b.spin];
  ev.push(...passar(s, 1, (st, t) => [entrada({}, { x: 1, y: 0 }), reage && t > 0.1 && t < 0.2 ? entrada({ [reage]: true }) : NEUTRAL_INPUT]));
  return { s, ev, perdeu: [antes[0] - a.spin, antes[1] - b.spin] };
}

test('on top of the other: opposite spin and a rubber tip drain it, and the slower one always loses', () => {
  const forte = montada({});
  assert.ok(forte.ev.some((e) => e.type === 'montou'));
  assert.ok(forte.perdeu[1] > 0.02 && forte.perdeu[0] < 0, JSON.stringify(forte.perdeu));
  assert.ok(montada({ dir: 'direita' }).perdeu[1] < forte.perdeu[1] * 0.7, 'giro igual não pode drenar tanto');
  assert.ok(montada({ ponta: 'flat' }).perdeu[1] < forte.perdeu[1] * 0.75, 'sem borracha agarra menos');
  const fraca = montada({ giros: [0.6, 0.9] });
  assert.ok(fraca.perdeu[0] > fraca.perdeu[1], 'quem está em cima girando menos é quem perde');
  const livre = montada({ reage: 'dodge' });
  assert.ok(livre.ev.some((e) => e.type === 'derrubou'), 'a esquiva não livrou a de baixo');
});

test('a leaning rubber tip throws farther and passes more spin between opposite spins', () => {
  const bater = (ponta) => {
    const s = luta({ rotacao: 'esquerda', ponta }, {});
    const [a, b] = s.beys;
    Object.assign(a, { x: -60, y: 0, vx: 1500, vy: 0, corre: 1, spin: 0.5 });
    Object.assign(b, { x: 0, y: 0, vx: -100, vy: 0, spin: 0.95 });
    const ev = passar(s, 0.1, [entrada({}, { x: 1, y: 0 }), NEUTRAL_INPUT]);
    return { empurrao: ev.find((e) => e.type === 'hit').empurrao[1], a: a.spin };
  };
  const [borracha, plastico] = [bater('grip'), bater('flat')];
  assert.ok(borracha.empurrao > plastico.empurrao * 1.15 && borracha.a > plastico.a + 0.005, JSON.stringify([borracha, plastico]));
});

function disputar(ritmos) {
  const s = luta();
  s.disputaEspera = 0;
  Object.assign(s.beys[0], { x: -60, y: 0, vx: 1400, vy: 0 });
  Object.assign(s.beys[1], { x: 60, y: 0, vx: -1400, vy: 0 });
  const ev = passar(s, 2.6, (st, t) => ritmos.map((r) => entrada({ attack: r > 0 && Math.floor(t * r * 2) % 2 === 1 })));
  return { s, ev, fim: ev.find((e) => e.type === 'disputaFim') };
}

test('in a head-on clash, who taps attack more in 2 seconds throws the other far', () => {
  const r = disputar([7, 3]);
  assert.ok(r.ev.some((e) => e.type === 'disputaComeca'));
  assert.equal(r.fim.slot, 0);
  assert.ok(r.fim.toques[0] > r.fim.toques[1]);
  assert.equal(DISPUTA.dura, 2);
  assert.ok(Math.hypot(r.s.beys[1].x, r.s.beys[1].y) > 250, 'a perdedora não foi longe');
  assert.equal(disputar([5, 5]).fim.slot, null);
  assert.ok(!r.ev.some((e) => e.type === 'attack'), 'toque da disputa virou investida');
});

test('the flower belongs to who steers, not to the launch', () => {
  const guiar = (tilt, alvo) => {
    const s = luta({ tipo: 'attack', ponta: 'flat' }, {}, [tilt, 0]);
    const a = s.beys[0];
    s.beys[1].state = 'out';
    let maior = 0;
    passar(s, 9, () => {
      const r = Math.hypot(a.x, a.y) || 1;
      maior = Math.max(maior, a.bank);
      return [entrada({}, alvo(a, r)), NEUTRAL_INPUT];
    });
    return { bank: a.bank, maior };
  };
  // Lançada reta, mergulhando pelo meio sempre que sobe: vira flor.
  const flor = guiar(0, (a, r) => (r > 0.2 * R ? { x: -a.x / r, y: -a.y / r } : { x: a.vx / (Math.hypot(a.vx, a.vy) || 1), y: a.vy / (Math.hypot(a.vx, a.vy) || 1) }));
  assert.ok(flor.maior > 0.5, `flor ${flor.maior.toFixed(2)}`);
  // Lançada inclinada, guiada em volta: a flor se desfaz.
  const volta = guiar(1, (a, r) => ({ x: -a.y / r, y: a.x / r }));
  assert.ok(volta.bank < 0.05, `sobrou ${volta.bank.toFixed(2)}`);
});

test('defense launched tilted comes down around the middle, takes it and holds; stamina saves spin there', () => {
  const s = luta({ tipo: 'defense', ponta: 'metal-ball' }, {}, [1, 0]);
  s.beys[1].state = 'out';
  passar(s, 6);
  assert.ok(Math.hypot(s.beys[0].x, s.beys[0].y) < 0.25 * R, 'não tomou o centro');
  const empurrada = (x) => {
    const l = luta({}, { tipo: 'defense', ponta: 'metal-ball' });
    Object.assign(l.beys[0], { x: x - 60, y: 0, vx: 1300, vy: 0 });
    parar(l.beys[1], x, 0);
    return passar(l, 0.1).find((e) => e.type === 'hit').empurrao;
  };
  assert.ok(empurrada(0)[1] < empurrada(400)[1] * 0.8, 'no centro ela precisa ficar firme');
  const gasta = (x) => {
    const l = luta({ tipo: 'stamina', ponta: 'sharp' });
    l.beys[1].state = 'out';
    const antes = l.beys[0].spin;
    passar(l, 5, undefined, () => parar(l.beys[0], x, 0));
    return antes - l.beys[0].spin;
  };
  assert.ok(gasta(0) < gasta(500) * 0.7, 'no centro ela precisa poupar giro');
});

const comFera = (id) => {
  const s = luta({ id, tipo: 'attack' });
  s.beys[0].effects.push({ t: 40, fx: 'fera' });
  passar(s, 0.8, undefined, () => { parar(s.beys[0], -300, 0); parar(s.beys[1], 200, 0); });
  return s;
};

test('Dranzer rises in a tornado of fire, aims from above and the hit sends the other very far', () => {
  const voar = (mira) => {
    const s = comFera('dranzer-g');
    const [a, b] = s.beys;
    let alto = 0;
    const antes = b.spin;
    const ev = passar(s, 5, (st, t) => {
      if (!st.beys[0].voo && t < 1.6) { parar(a, -300, 0); parar(b, 200, 0); }
      alto = Math.max(alto, a.alto);
      if (!a.voo) return [t < 1.6 ? entrada({ acelera: true }) : NEUTRAL_INPUT, NEUTRAL_INPUT];
      parar(b, 200, 0);
      const d = 200 - a.voo.x;
      return [entrada({ acelera: true, attack: a.voo.t > 1.6 }, { x: mira ? Math.max(-1, Math.min(1, d / 60)) : 0, y: 0 }), NEUTRAL_INPUT];
    });
    return { alto, queda: ev.find((e) => e.type === 'quedaDeFogo'), perdeu: antes - b.spin, longe: Math.max(...ev.filter((e) => e.type === 'land' && e.slot === 1).map((e) => e.queda ?? 0), 0) };
  };
  const [certo, errado] = [voar(true), voar(false)];
  assert.ok(certo.alto > 400, `subiu só ${certo.alto.toFixed(0)} mm`);
  assert.ok(certo.queda.acertou && !errado.queda.acertou);
  assert.ok(certo.perdeu > 0.03 && certo.longe > 900, JSON.stringify(certo));
});

test('Dragoon accelerating in a tight circle becomes a hurricane that pulls, lifts and throws', () => {
  const s = comFera('dragoon-g');
  const [a, b] = s.beys;
  let alto = 0;
  const ev = passar(s, 6, (st, t) => {
    if (!a.poder.furacao && !ev0.solto) { a.x = 0; a.y = 0; parar(b, 230, 0); }
    if (st.events.some((e) => e.type === 'tecnicaFera')) ev0.solto = true;
    alto = Math.max(alto, b.alto);
    const v = Math.hypot(a.vx, a.vy) || 1;
    return [t < 5 ? entrada({ acelera: true }, { x: -a.vy / v * a.dir, y: a.vx / v * a.dir }) : NEUTRAL_INPUT, NEUTRAL_INPUT];
  });
  assert.ok(ev.some((e) => e.type === 'tecnicaFera'), 'não virou furacão');
  assert.ok(alto > 500, `levantou só ${alto.toFixed(0)} mm`);
  assert.ok(!b.levada);
});
const ev0 = {};

test('falling costs spin by the height, almost nothing for a plain jump, and less for a beast that flies', () => {
  const cai = (fera, vel, poder = null) => custoDaQueda({ poder }, fera, vel);
  assert.ok(cai('draciel', 3500) > cai('draciel', 1500) * 3);
  assert.ok(cai('dragoon', 3000) < cai('draciel', 3000) && cai('dragoon', 3000, {}) < cai('dragoon', 3000));
  const s = luta();
  const semPular = luta();
  passar(s, 1, (st, t) => [entrada({ jump: t < 0.05 }), NEUTRAL_INPUT]);
  passar(semPular, 1);
  assert.ok(Math.abs(s.beys[0].spin - semPular.beys[0].spin) < 0.002, 'o pulo simples pesou');
});

test('every beast has a technique of the accelerator', () => {
  assert.deepEqual(Object.keys(TECNICAS).sort(), Object.keys(PODERES).sort());
  for (const [f, G] of Object.entries(TECNICAS)) assert.ok(['parado', 'circulo', 'embalada', 'salto'].includes(G.gesto) && G.espera >= 5, f);
});
