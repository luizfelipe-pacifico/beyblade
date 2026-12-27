import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_RADIUS as R, DT } from '../src/sim/constants.js';
import { jogadaParaOCanto } from '../src/sim/desequilibrio.js';
import { DISPUTA } from '../src/sim/disputa.js';
import { createMatch, stepMatch, NEUTRAL_INPUT } from '../src/sim/match.js';
import { custoDaQueda, olhoDoFuracao, TECNICAS } from '../src/sim/tecnicas-fera.js';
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
  assert.ok(certo.perdeu > 0.02 && certo.longe > 900, JSON.stringify(certo));
});

test('Dragoon still in the middle raises a giant hurricane in a second, keeps it while R2 is held and pays for it', () => {
  const rodar = (segura, bate = false) => {
    const s = comFera('dragoon-g');
    const [a, b] = s.beys;
    parar(a, 0, 0);
    parar(b, 600, 0);
    a.folego = 1;
    const antes = a.spin;
    let [alto, nasceu, durou] = [0, null, 0];
    passar(s, 8, (st, t) => {
      if (bate && t > 0.4 && t < 0.5) { parar(b, 60, 0); b.vx = -900; }
      if (st.events.some((e) => e.gigante)) nasceu ??= t;
      durou += a.poder?.furacao?.gigante ? DT : 0;
      alto = Math.max(alto, b.alto);
      return [t < segura ? entrada({ acelera: true }) : NEUTRAL_INPUT, NEUTRAL_INPUT];
    });
    return { alto, nasceu, durou, gastou: antes - a.spin };
  };
  const [curto, longo] = [rodar(2), rodar(6)];
  assert.ok(longo.nasceu < 1.2, `nasceu em ${longo.nasceu}`);
  assert.ok(longo.alto > 900, `alto ${longo.alto.toFixed(0)}`);
  assert.ok(longo.durou > curto.durou + 2, `${curto.durou.toFixed(1)} s e ${longo.durou.toFixed(1)} s`);
  assert.ok(longo.gastou > curto.gastou + 0.03, 'segurar gasta giro');
  assert.ok((rodar(0.8, true).nasceu ?? 9) > 1, 'um choque antes de nascer interrompe');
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

// Regressão (D-166): guiada, a de ponta fina não saía do meio, e a de defesa levava 10 s para passar da metade.
test('every type climbs to the rim by running in circles: attack first, the others a little later and almost as fast', () => {
  const subir = (tipo, ponta) => {
    const s = luta({ tipo, ponta });
    const a = s.beys[0];
    s.beys[1].state = 'out';
    Object.assign(a, { x: 0, y: 20, vx: 50, vy: 0, bank: 0, assenta: false });
    let chegou = null;
    let v = 0;
    passar(s, 8, (st, t) => {
      const r = Math.hypot(a.x, a.y) || 1;
      const lado = Math.sign(a.x * a.vy - a.y * a.vx) || a.dir;
      const k = r < 0.75 * R ? 0.5 : -0.2;
      if (r > 0.75 * R) chegou ??= t;
      v = Math.max(v, Math.hypot(a.vx, a.vy));
      return [entrada({}, { x: (-a.y / r) * lado * 0.86 + (a.x / r) * k, y: (a.x / r) * lado * 0.86 + (a.y / r) * k }), NEUTRAL_INPUT];
    });
    return { chegou, v };
  };
  const ataque = subir('attack', 'flat');
  for (const [tipo, ponta] of [['defense', 'metal-ball'], ['stamina', 'sharp'], ['balance', 'semi-flat']]) {
    const r = subir(tipo, ponta);
    assert.ok(r.chegou && r.chegou < 7 && r.chegou > ataque.chegou, `${tipo}: ${r.chegou} s × ${ataque.chegou} s`);
    assert.ok(r.v > 0.75 * ataque.v && r.v < ataque.v, `${tipo}: ${r.v.toFixed(0)} × ${ataque.v.toFixed(0)} mm/s`);
  }
});

// D-167: a pancada forte tira do eixo; no ponto fraco, uma média já basta.
test('a very strong blow, or a medium one on the weak point, leaves the bey staggering and burning spin', async () => {
  const { desequilibrar } = await import('../src/sim/desequilibrio.js');
  const levar = (tipo, forca, onde) => { const s = luta({}, { tipo }); parar(s.beys[1], 0, 0); desequilibrar(s, s.beys[1], forca, onde); return s; };
  assert.equal(levar('attack', 0.35, 'cima').beys[1].bambo, 0);
  assert.ok(levar('defense', 0.45, 'cima').beys[1].bambo > 0.2, 'a de defesa é fraca por cima');
  assert.ok(levar('stamina', 0.45, 'baixo').beys[1].bambo > 0.2, 'a de resistência é fraca por baixo');
  assert.ok(levar('attack', 1, 'cima').beys[1].bambo > levar('attack', 0.6, 'cima').beys[1].bambo);
  const gasta = (forca) => {
    const s = levar('attack', forca, 'cima');
    s.beys[0].state = 'out';
    const antes = s.beys[1].spin;
    Object.assign(s.beys[1], { vx: 600, vy: 0 });
    const rumos = [];
    passar(s, 1.3, () => { rumos.push(s.beys[1].bambo); return [NEUTRAL_INPUT, NEUTRAL_INPUT]; });
    return { perdeu: antes - s.beys[1].spin, fim: s.beys[1].bambo };
  };
  assert.ok(gasta(1).perdeu > gasta(0).perdeu * 2 && gasta(1).fim > 0);
});

// D-169: a que era jogada para o canto voltava no mesmo segundo e quebrava o sentido da luta.
test('a bey thrown to the side runs around the arena before it can come back or rush', () => {
  const s = luta({ tipo: 'attack', ponta: 'flat' }, { tipo: 'attack', ponta: 'flat' });
  const [a, b] = s.beys;
  Object.assign(a, { x: 140, y: 0, vx: 3100, vy: 0, attackCharge: 0 });
  jogadaParaOCanto(s, Object.assign(b, { x: 200, y: 0, vx: 2600, vy: 300 }), 2900);
  assert.equal(b.volta?.sentido, 1);
  assert.ok(b.volta, 'o empurrão não tirou do traçado');
  let deu = 0;
  let quanto = 0;
  let ang = Math.atan2(b.y, b.x);
  passar(s, 3, () => {
    a.state = 'out';
    const g = Math.atan2(b.y, b.x);
    if (b.volta) { deu += DT; quanto += Math.abs(Math.atan2(Math.sin(g - ang), Math.cos(g - ang))); assert.ok(!b.bote); }
    ang = g;
    const r = Math.hypot(b.x, b.y) || 1;
    return [NEUTRAL_INPUT, entrada({ attack: s.tick % 10 < 5 }, { x: -b.x / r, y: -b.y / r })];
  });
  assert.ok(deu > 0.3 && quanto > 0.6, `${deu.toFixed(2)} s, ${quanto.toFixed(2)} rad`);
  assert.equal(b.volta, null);
});

// D-172: fugir em volta da arena devolve giro, até alguém bater.
test('running in circles without accelerating gives some spin back to a tired bey, until a hit', () => {
  const correr = (spin, held = {}) => {
    const s = luta();
    const a = s.beys[0];
    s.beys[1].state = 'out';
    Object.assign(a, { x: 500, y: 0, vx: 0, vy: 900 * a.dir, spin, bank: 0 });
    passar(s, 8, () => { const r = Math.hypot(a.x, a.y) || 1; return [entrada(held, { x: (-a.y / r) * a.dir * 0.9 - (a.x / r) * 0.1, y: (a.x / r) * a.dir * 0.9 - (a.y / r) * 0.1 }), NEUTRAL_INPUT]; });
    return a.spin - spin;
  };
  assert.ok(correr(0.4) > 0.02, `recuperou ${correr(0.4).toFixed(3)}`);
  assert.ok(correr(0.95) < 0, 'com giro cheio não há o que recuperar');
  assert.ok(correr(0.4, { acelera: true }) < 0, 'acelerando gasta');
  assert.ok(correr(0.4) < 0.12);
});

// D-174: pular na mureta com o acelerador.
test('Dragoon jumping on the wall flies up, pulls the other one into an upside down hurricane, drops it dizzy and dives', () => {
  const rodar = (guarda) => {
    const s = comFera('dragoon-g');
    const [a, b] = s.beys;
    parar(a, 850, 60);
    Object.assign(a, { vx: 700, air: 0.3, turbo: 0.8, folego: 1 });
    parar(b, -300, 0);
    const antes = b.spin;
    let alto = 0; let tonto = 0; let onde = null;
    const ev = passar(s, 9, (st) => {
      alto = Math.max(alto, a.alto);
      if (a.voo?.fase === 'mira' && onde === null) { tonto = b.bambo; onde = Math.hypot(b.x - a.voo.x, b.y - a.voo.y); }
      const bater = a.voo?.fase === 'mira' && b.alto <= 0 && a.voo.t > 0.4;
      return [{ ...entrada({ acelera: true, attack: bater }), pressed: { ...NEUTRAL_INPUT.pressed, attack: bater } }, guarda ? entrada({ defend: true }) : NEUTRAL_INPUT];
    });
    return { ev, alto, tonto, onde, perdeu: antes - b.spin };
  };
  const r = rodar(false);
  assert.ok(r.ev.some((e) => e.type === 'mureta') && r.ev.some((e) => e.invertido));
  assert.ok(r.alto > 600, `subiu ${r.alto.toFixed(0)}`);
  assert.ok(r.onde < 40, `caiu a ${r.onde} mm do centro`);
  assert.ok(r.tonto > 0.6, `tonto ${r.tonto}`);
  assert.ok(r.ev.some((e) => e.type === 'quedaDeFogo' && e.acertou));
  assert.ok(r.perdeu > 0.07, `perdeu ${r.perdeu.toFixed(3)}`);
  assert.ok(!rodar(true).ev.some((e) => e.type === 'desequilibrou' && e.forca > 0.6), 'de guarda não é levado');
});

test('the giant hurricane protects Dragoon from the hits and spends its own spin', () => {
  assert.ok(olhoDoFuracao({ poder: { furacao: { gigante: 1 } } }) < 0.5);
  assert.equal(olhoDoFuracao({ poder: { furacao: {} } }), 1);
  assert.equal(olhoDoFuracao({ poder: null }), 1);
});

// Regressão (O-10): 9 × 8 era empate, e mais de um terço das disputas não tinha vencedor.
test('one more press is enough to win the struggle', () => {
  const s = luta();
  s.disputa = { t: DISPUTA.dura - 0.001, toques: [8, 9], antes: [true, true], nx: 1, ny: 0, x: 0, y: 0 };
  for (const b of s.beys) Object.assign(b, { state: 'active', spin: 0.8 });
  const ev = [];
  for (let i = 0; i < 3 && s.disputa; i++) { stepMatch(s, []); ev.push(...s.events); }
  assert.equal(ev.find((e) => e.type === 'disputaFim').slot, 1);
});

// Regressão (O-24): parada perto do meio, com o acelerador apertado, a Dragoon fugia para a borda e o furacão não carregava.
test('holding the accelerator with the stick released charges the giant hurricane in the inner half of the dish', () => {
  for (const [x, vy] of [[150, 0], [300, 400]]) {
    const s = comFera('dragoon-g');
    const [a, o] = s.beys;
    parar(a, x, 0); a.vy = vy;
    const ev = passar(s, 3, [entrada({ acelera: true }), NEUTRAL_INPUT], () => { parar(o, -900, 0); a.spin = 0.8; });
    assert.ok(ev.some((e) => e.type === 'tecnicaFera' && e.gigante), `de ${x} mm`);
  }
});
