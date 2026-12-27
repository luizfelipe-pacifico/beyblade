import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CASTIGOS } from '../src/content/castigos.js';
import { golpesDaBey } from '../src/content/golpes.js';
import { cabeNaLente, DESENHOS, pecasDoFim, viradaDoTombo } from '../src/render/castigo-3d.js';
import { createCpu } from '../src/sim/ai.js';
import { castigar, CASTIGO, indefesa } from '../src/sim/castigo.js';
import { ARENA_RADIUS as R, DT, GRAVITY } from '../src/sim/constants.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';

const beys = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url), 'utf8'));
const longe = { ...NEUTRAL_INPUT, move: { x: 1, y: 0 } };

// The victim is at the right of who attacks; what the move does to it, tick by tick.
function pegar(tipo, { alvo = 'dranzer-g', move = NEUTRAL_INPUT, antes = () => {}, durante = () => {}, segundos = 4 } = {}) {
  const s = createMatch({ beys: [beys['dragoon-g'], beys[alvo]], seed: 5 });
  s.launch.forEach((l) => { l.pronto = true; });
  while (s.phase === 'launch') stepMatch(s);
  const [b, o] = s.beys;
  Object.assign(b, { x: -260, y: 0, vx: 0, vy: 0, spin: 0.9 });
  Object.assign(o, { x: 0, y: 0, vx: 0, vy: 0, spin: 0.9, special: 0.5, shield: 1, tx: 0, ty: 0, bank: 0, invuln: 0, air: 0, alto: 0 });
  antes(b, o, s);
  o.exposta ||= 0.1; // open: the whole punishment (D-261)
  const comecou = castigar(s, b, o, { castigo: tipo, poder: 1.2, forma: tipo === 'cerco' ? 'garras' : 'campo', n: 4, feitos: 1 }, 0);
  const r = { comecou, alto: 0, dura: 0, eventos: [], caminho: [], giro: o.spin, b, o, s };
  for (let t = 0; t < segundos / DT; t++) {
    Object.assign(b, { x: -260, y: 0, vx: 0, vy: 0 }); // only the punishment moves the victim
    durante(s, b, o, t);
    stepMatch(s, [NEUTRAL_INPUT, move]);
    r.eventos.push(...s.events);
    if (o.castigo) { r.dura += DT; r.caminho.push([o.x, o.y, o.alto]); }
    if (o.castigo || t < 12) r.alto = Math.max(r.alto, o.alto);
    if (!o.castigo && t > 12) break;
  }
  r.perdeu = r.giro - o.spin;
  return r;
}

test('every move that has a victim says what it does to it and how to escape', () => {
  for (const [id, b] of Object.entries(beys)) for (const g of golpesDaBey(id, b.tipo)) {
    if (g.papel === 'tecnica') continue;
    const defende = g.forma === 'muralha';
    if (!defende && !['Lançamento com corrida', 'Upper', 'Wave Attack'].includes(g.nome)) assert.ok(CASTIGOS[g.castigo], `${id}: ${g.nome} não faz nada próprio`);
    if (g.castigo) assert.ok(CASTIGO[g.castigo] && g.faz.includes('Para escapar'), g.nome);
  }
});

// D-253: antes, todo golpe era o mesmo empurrão com outra cor.
test('the tornado carries the victim up around its wall and the thin ones swing it in zigzag', () => {
  const orbita = pegar('orbita');
  assert.ok(orbita.alto > 150, `subiu ${orbita.alto.toFixed(0)}`);
  const angulos = orbita.caminho.map(([x, y]) => Math.atan2(y, x + 260));
  const voltas = angulos.slice(1).reduce((n, a, i) => n + Math.abs(Math.atan2(Math.sin(a - angulos[i]), Math.cos(a - angulos[i]))), 0) / (Math.PI * 2);
  assert.ok(voltas > 1.3, `${voltas.toFixed(1)} voltas`);
  const lados = pegar('cobras').caminho.map(([, y]) => Math.sign(Math.round(y / 20))).filter(Boolean);
  assert.ok(lados.filter((x, i) => i && x !== lados[i - 1]).length >= 4, 'não ziguezagueou');
});

test('the water presses the victim on the spot, the crystal holds it and the wind drags it away', () => {
  const agua = pegar('prensa');
  assert.ok(agua.alto < 5 && agua.caminho.every(([x, y]) => Math.hypot(x, y) < 12));
  assert.ok(agua.o.bambo > 0.2 && agua.perdeu > 0.012);
  const gelo = pegar('cristal');
  assert.ok(gelo.caminho.every(([x, y]) => Math.hypot(x, y) < 12) && gelo.dura > 1.2);
  const vento = pegar('arrasta');
  assert.ok(vento.caminho.at(-1)[0] > 350 && Math.abs(vento.caminho.at(-1)[1]) < 60, `foi a ${vento.caminho.at(-1)}`);
});

test('a hit on the caged victim launches it and breaks the crystal before its time', () => {
  const bate = (tipo) => { let n = 0; return pegar(tipo, { durante: (s, b, o) => { if (o.castigo?.t > 0.8 && !n++) s.events.push({ type: 'hit', slot: 0 }); } }); };
  const penas = bate('penas');
  assert.ok(penas.eventos.some((e) => e.type === 'castigoFim' && e.lancou) && penas.o.vz > 500, `vz ${penas.o.vz}`);
  assert.ok(bate('cristal').dura < pegar('cristal').dura - 0.4);
});

test('the fire keeps burning after the hit, and a dodge puts it out', () => {
  const fogo = pegar('queima');
  assert.ok(fogo.dura > 2 && fogo.perdeu > 0.012, `${fogo.dura.toFixed(1)} s, ${fogo.perdeu.toFixed(3)}`);
  assert.ok(pegar('queima', { durante: (s, b, o, t) => { if (t === 30) o.invuln = 0.2; } }).dura < 0.8);
});

test('the hit in flames throws the victim away, as in the episode 5 of the anime', () => {
  const anda = (tipo) => { let ini; let longe = 0; pegar(tipo, { durante: (s, b, o, t) => { ini ??= { x: o.x, y: o.y }; if (t < 40) longe = Math.max(longe, Math.hypot(o.x - ini.x, o.y - ini.y)); } }); return longe; };
  assert.ok(anda('queima') > 80, `${anda('queima').toFixed(0)}`);
});

test('the black flame really turns the victim upside down and gives it back on its tip', () => {
  const vira = (u) => Math.cos(viradaDoTombo({ t: u, dura: 1 }));
  assert.ok(vira(0) > 0.99 && vira(0.5) < -0.99 && vira(1) > 0.99);
  // In the air while it turns: it was back on the floor in 0.2 s and turned hidden inside the flame.
  const { caminho } = pegar('tombo');
  assert.ok(caminho.filter((p) => p[2] > 90).length > 0.5 * caminho.length, `${Math.max(...caminho.map((p) => p[2])).toFixed(0)} mm`);
});

// "To the sky" was 60 mm, and the slabs of the floor lifted the victim 26 mm: on the screen it never left the ground.
test('what throws the victim up is seen from the stands', () => {
  const sobe = (tipo, mais = {}) => { let alto = 0; pegar(tipo, { segundos: 2, ...mais, durante: (s, b, o, t) => { alto = Math.max(alto, o.alto); mais.durante?.(s, b, o, t); } }); return alto; };
  assert.ok(sobe('erupcao') > 150, `erupcao ${sobe('erupcao').toFixed(0)} mm`);
  assert.ok(CASTIGO.cerco.ceu ** 2 / (2 * GRAVITY) > 150 && CASTIGO.penas.sobe ** 2 / (2 * GRAVITY) > 150);
});

test('the claws come from both sides and only the last one sends the victim to the sky', () => {
  const s = pegar('cerco').s;
  const [b, o] = s.beys;
  const lados = [1, 2, 3, 4].map((feitos, i, _, e = (s.golpeTeste ??= { castigo: 'cerco', forma: 'garras', n: 4, poder: 1 })) => {
    Object.assign(o, { vx: 0, vy: 0, vz: 0, alto: 0 });
    e.feitos = feitos;
    castigar(s, b, o, e, 0);
    return [Math.sign(Math.round(o.vy)), o.vz];
  });
  assert.equal(lados[0][0], -lados[1][0]);
  assert.equal(lados[1][0], -lados[2][0]);
  assert.ok(lados[3][1] > 2 * lados[2][1]);
});

test('Zeus hits four times inside the dark, the ground rises twice and the black flame steals the bar', () => {
  const n = (r) => r.eventos.filter((e) => e.type === 'castigoPancada').length;
  assert.equal(n(pegar('trevas')), 4);
  const terra = pegar('erupcao');
  assert.equal(n(terra), 2);
  assert.ok(terra.o.shield < 0.8);
  const negro = pegar('tombo', { segundos: 0.1 });
  assert.ok(negro.o.special < 0.4 && negro.b.special > 0.1);
});

test('steering away frees the victim sooner, and the Dragoon surfs out of the water', () => {
  for (const tipo of ['orbita', 'cobras', 'prensa', 'cristal', 'trevas']) assert.ok(pegar(tipo, { move: longe }).dura < pegar(tipo).dura - 0.1, tipo);
  const surfa = pegar('prensa', { alvo: 'dragoon-g', move: longe });
  assert.ok(surfa.eventos.some((e) => e.type === 'surfou') && surfa.o.bambo < 0.1);
  assert.ok(!pegar('prensa', { move: longe }).eventos.some((e) => e.type === 'surfou'));
});

test('guard and dodge avoid it, and one never follows right after another', () => {
  for (const mais of [{ guard: true }, { invuln: 1 }, { air: 0.3 }]) assert.equal(pegar('orbita', { antes: (b, o) => Object.assign(o, mais), segundos: 0.1 }).comecou, false);
  const r = pegar('prensa');
  assert.equal(castigar(r.s, r.b, r.o, { castigo: 'cristal', poder: 1, forma: 'campo' }), false);
});

test('no punishment breaks the physics, costs a whole round or leaves the arena', () => {
  for (const tipo of Object.keys(CASTIGO).filter((k) => CASTIGO[k].dura)) for (const [x, y] of [[0, 0], [600, 300]]) {
    const r = pegar(tipo, { antes: (b, o) => Object.assign(o, { x, y }), segundos: 6 });
    assert.ok(r.comecou, tipo);
    assert.ok(r.caminho.every((p) => p.every(Number.isFinite) && Math.hypot(p[0], p[1]) < R), tipo);
    assert.equal(r.o.castigo, null, tipo);
    assert.ok(r.perdeu > 0 && r.perdeu < 0.07, `${tipo} tirou ${r.perdeu.toFixed(3)}`);
  }
});

test('each punishment is drawn in its own way, finite and around the victim', () => {
  const nomes = Object.keys(CASTIGO).filter((k) => CASTIGO[k].dura);
  assert.deepEqual(Object.keys(DESENHOS).sort(), nomes.sort());
  const retratos = nomes.map((n) => {
    for (const t of [0, 0.3, 1, 2.2]) for (const p of [...DESENHOS[n](t, Math.min(1, t / 2), 0.4, 0.7), ...pecasDoFim(n, t)]) {
      assert.ok([p.a, p.r, p.y, p.inclina, p.giro, ...p.tam].every(Number.isFinite), n);
      assert.ok(p.r < 1.2, `${n}: longe demais da vítima`);
    }
    return DESENHOS[n](1, 0.5, 0.4, 0).map((p) => p.forma + p.cor).join();
  });
  assert.equal(new Set(retratos).size, nomes.length);
});

// Regressão: o castigo pesava igual para os dois, e ler o outro deixou de valer (5 e 9 vitórias em 12).
test('a CPU that reads raises the guard when the move comes, and one that does not is caught', () => {
  const levanta = (ajuste) => {
    let n = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { s } = pegar('orbita', { antes: (b, o) => Object.assign(o, { invuln: 1 }), segundos: 0.05 });
      const cpu = createCpu({ slot: 1, seed, nivel: 5, ajuste });
      Object.assign(s.beys[1], { invuln: 0, attackCharge: 0 });
      s.beys[0].golpe = { castigo: 'orbita', t: 0.3 };
      if (cpu.pensar(s).held.defend) n++;
    }
    return n;
  };
  assert.ok(levanta({}) >= 14, `levantou ${levanta({})} de 20`);
  assert.ok(levanta({ leitura: 0 }) <= 6);
});

// Regressão: com as duas beys coladas na lente, as lajes tampavam a luta inteira.
test('no piece takes more of the picture when the lens is close', () => {
  // The drag leaves a straight groove as long as the way it went, and it stays a moment after.
  const longo = (l) => Math.max(...l.filter((p) => p.forma === 'risco' && p.reto?.[0] < -0.2).map((p) => p.tam[1]));
  assert.ok(longo(DESENHOS.arrasta(0.3, 0.5, 0, 0.7, 0.8)) > 0.8 && longo(pecasDoFim('arrasta', 0.2, 0.7, 0.8)) > 0.8);
  assert.equal(cabeNaLente(1.5), 1);
  // What flies off when it lets go is dust, not blocks as big as the bey (the pink and brown cubes of the first version).
  for (const n of ['tombo', 'erupcao', 'coluna', 'prensa']) for (const p of pecasDoFim(n, 0.05)) assert.ok(Math.max(...p.tam) < 0.04, `${n}: ${p.tam}`);
  for (const longe of [0.3, 0.6, 0.9]) assert.ok(cabeNaLente(longe) / longe <= 1.001 / 1.15);
});

// Half of the punishments took the victim in less than 0.35 s of the move: nobody could answer.
test('a move by surprise holds only who is defenceless; who is firm has time to answer and takes less (D-261)', () => {
  const luta = (como) => {
    const s = createMatch({ beys: [beys['dragoon-g'], beys['dranzer-g']], seed: 5 });
    s.launch.forEach((l) => { l.pronto = true; });
    while (s.phase === 'launch') stepMatch(s);
    const [b, o] = s.beys;
    Object.assign(o, { x: 0, y: 0, shield: 1, invuln: 0, air: 0, alto: 0, exposta: 0, folego: 1, cansada: false, momento: null, ...como });
    return [s, b, o];
  };
  const golpe = (t) => ({ castigo: 'prensa', poder: 1, forma: 'campo', t });
  const firme = luta();
  assert.equal(indefesa(firme[0], firme[2]), false);
  assert.equal(castigar(...firme, golpe(0.1)), false);
  assert.equal(castigar(...firme, golpe(CASTIGO.aviso + 0.1)), true);
  for (const como of [{ exposta: 0.5 }, { cansada: true }, { momento: { tipo: 'apanhou', tick: firme[0].tick } }]) {
    const aberta = luta(como);
    assert.equal(castigar(...aberta, golpe(0.1)), true, JSON.stringify(como));
    assert.ok(aberta[2].castigo.dura > firme[2].castigo.dura && aberta[2].castigo.forca > firme[2].castigo.forca);
  }
});
