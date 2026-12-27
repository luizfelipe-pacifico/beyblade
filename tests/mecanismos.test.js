import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MECANISMOS, opcoesDe } from '../src/content/mecanismos.js';
import { MECANISMO, cpuOpcao, mecanismoNaTela, modoAtual, molaNaHora, passoDosMecanismos, pontaFisica } from '../src/sim/mecanismos.js';
import { createMatch, launchView, stepMatch, NEUTRAL_INPUT } from '../src/sim/match.js';
import { createCpu } from '../src/sim/ai.js';

// D-254: cada bey joga com o mecanismo do brinquedo dela. As fichas vêm da pesquisa, sem depender do arquivo gerado.
const fichas = (() => { try { return JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url), 'utf8')); } catch { return null; } })();
const bey = (id, tipo = 'balance', extra = {}) => ({ id, slug: id, nome: id, tipo, rotacao: 'direita', atributos: {}, medidas: { diametro_mm: 46, peso_g: 38 }, ...extra });
const input = (over = {}) => ({ move: { x: 0, y: 0 }, held: {}, pressed: {}, ...over });
const CONFIRMA = input({ pressed: { attack: true } });
const BAIXO = input({ move: { x: 0, y: 1 } });
function lutando(a, b = bey('nenhuma'), { antes = [], seed = 1 } = {}) {
  const s = createMatch({ beys: [a, b], seed });
  for (const i of antes) stepMatch(s, [i, NEUTRAL_INPUT]);
  stepMatch(s, [CONFIRMA, CONFIRMA]);
  while (s.phase === 'launch') stepMatch(s);
  return s;
}
const longe = (s) => { Object.assign(s.beys[0], { x: -400, y: 0, vx: 0, vy: 0 }); Object.assign(s.beys[1], { x: 400, y: 0, vx: 0, vy: 0 }); };

test('every playable bey has its own mechanism, with a source, and no two share the same text by accident', { skip: !fichas }, () => {
  assert.deepEqual(Object.keys(MECANISMOS).sort(), Object.keys(fichas).sort());
  for (const [id, m] of Object.entries(MECANISMOS)) {
    assert.ok(m.nome && m.fato && m.jogo && m.fontes.length && ['wiki', 'ficha', 'anime'].includes(m.base), id);
    assert.ok(m.modos.length && m.modos.every((x) => x.ponta && x.nome), `${id} sem ponta`);
    for (const x of m.modos) for (const k of ['recebe', 'firme', 'bate', 'joga', 'gasta', 'corre', 'leme', 'apruma', 'lad']) assert.ok((x[k] ?? 1) > 0.5 && (x[k] ?? 1) < 1.6, `${id}.${k} fora da faixa`);
  }
});

test('the sheet of every bey and the general table follow the data', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/beys-mecanismos.js', import.meta.url)), '--conferir'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('up and down choose the tip before the round, one per press, and left and right still set the angle', () => {
  const s = createMatch({ beys: [bey('black-dranzer'), bey('nenhuma')] });
  assert.equal(launchView(s).jogadores[0].opcao, 1, 'começa na semiplana');
  for (let i = 0; i < 20; i++) stepMatch(s, [BAIXO, NEUTRAL_INPUT]); // segurado não corre pela lista
  assert.equal(s.launch[0].opcao, 2);
  assert.match(mecanismoNaTela(s.beys[0]).texto, /Resistência/, 'o painel mostra a ponta marcada, não a anterior');
  assert.equal(s.launch[0].tilt, 0, 'a vertical não mexe no ângulo');
  stepMatch(s, [input({ move: { x: 1, y: 0 } }), NEUTRAL_INPUT]);
  assert.deepEqual([s.launch[0].tilt, s.launch[0].opcao], [1, 2]);
  assert.equal(s.launch[1].opcoes, 0, 'bey sem troca não tem o que escolher');
});

test('the chosen tip is the one that touches the floor, and it stays marked for the next round', () => {
  const s = lutando(bey('dranzer-s'), undefined, { antes: [BAIXO] });
  assert.equal(modoAtual(s.beys[0]).id, 'resistencia');
  assert.equal(s.beys[0].ponta, 'sharp');
  assert.equal(lutando(bey('dranzer-s')).beys[0].ponta, 'flat');
  s.beys[1].spin = 0;
  while (s.phase !== 'launch') stepMatch(s);
  assert.equal(s.launch[0].opcao, 1);
});

test('the attack tip runs farther from the centre than the endurance tip of the same bey', () => {
  const raio = (antes) => {
    const s = lutando(bey('dranzer-f'), undefined, { antes });
    let soma = 0;
    for (let i = 0; i < 600; i++) { Object.assign(s.beys[1], { x: 0, y: 0, vx: 0, vy: 0, alto: 9999, vz: 0, spin: 1 }); stepMatch(s); s.beys[1].alto = 9999; soma += Math.hypot(s.beys[0].x, s.beys[0].y); }
    return soma / 600;
  };
  const [ataque, resistencia] = [raio([input({ move: { x: 0, y: -1 } })]), raio([BAIXO])];
  assert.ok(ataque > resistencia * 1.3, `${ataque.toFixed(0)} × ${resistencia.toFixed(0)} mm`);
});

test("Kai's Dranzer V2 pulls the sharp tip in by itself in the middle of the fight, and never goes back in the round", () => {
  const s = lutando(bey('dranzer-v2'));
  const b = s.beys[0];
  assert.equal(b.ponta, 'sharp');
  longe(s); b.spin = 0.7; stepMatch(s);
  assert.equal(b.ponta, 'sharp', 'cedo demais');
  assert.equal(mecanismoNaTela(b).forte, false);
  longe(s); b.spin = b.mec.em + 0.03; stepMatch(s);
  assert.match(mecanismoNaTela(b).texto, /vai recolher/, 'o painel avisa antes');
  longe(s); b.spin = 0.45; stepMatch(s);
  assert.equal(b.ponta, 'flat');
  assert.ok(b.bank > 0.5, 'corre em pétalas');
  assert.ok(s.events.some((e) => e.type === 'ponta' && e.motivo === 'giro'));
  longe(s); b.spin = 1; stepMatch(s);
  assert.equal(b.ponta, 'flat');
});

test('every clutch lets go at its own point, always inside the range', () => {
  const pontos = [1, 2, 3, 4, 5].map((seed) => lutando(bey('dranzer-v2'), undefined, { seed }).beys[0].mec.em);
  assert.ok(new Set(pontos).size > 3 && pontos.every((p) => p >= 0.5 && p <= 0.66), pontos.join());
});

test('attack + defend makes the Dranzer V2 change the tip early, and does nothing on a bey without it', () => {
  const s = lutando(bey('dranzer-v2'), bey('draciel-s', 'defense'));
  longe(s);
  const aperta = input({ held: { attack: true, defend: true } });
  stepMatch(s, [aperta, aperta]);
  assert.equal(s.beys[0].ponta, 'flat');
  assert.equal(s.events.filter((e) => e.type === 'ponta').length, 1);
});

test('Driger F starts attacking and its shaft goes free as the spin falls: each hit costs less', () => {
  const s = lutando(bey('driger-f'));
  assert.equal(modoAtual(s.beys[0]).id, 'ataque');
  longe(s); s.beys[0].spin = 0.5; stepMatch(s);
  assert.equal(modoAtual(s.beys[0]).id, 'resistencia');
  assert.ok(modoAtual(s.beys[0]).recebe < 1);
  longe(s); s.beys[0].spin = 0.6; stepMatch(s);
  assert.equal(modoAtual(s.beys[0]).id, 'resistencia', 'não pisca perto do limite');
});

test('Driger S stands on the point, falls onto the flat part when tilted and stands up again', () => {
  const s = lutando(bey('driger-s'));
  const b = s.beys[0];
  longe(s); stepMatch(s);
  assert.equal(b.ponta, 'sharp');
  b.tx = 0.3; stepMatch(s);
  assert.equal(modoAtual(b).nome, 'Inclinada');
  assert.equal(b.ponta, 'semi-flat');
  for (let i = 0; i < 240; i++) { longe(s); stepMatch(s); }
  assert.equal(b.ponta, 'sharp');
});

// D-254: ela ficava 88% da luta inclinada, e o mecanismo virava só a ponta de ataque.
test('Driger S really alternates between standing and tilted in a fight between CPUs', () => {
  let [inclinada, ticks] = [0, 0];
  for (const seed of [1, 2, 3]) {
    const s = createMatch({ beys: [bey('driger-s', 'balance', { ponta: 'metal-sharp' }), bey('nenhuma', 'attack', { ponta: 'flat' })], seed });
    const cpus = [0, 1].map((slot) => createCpu({ slot, nivel: 4, seed: seed + slot }));
    while (s.phase !== 'matchOver' && s.tick < 60 * 300) { stepMatch(s, cpus.map((c) => c.pensar(s))); if (s.phase === 'battle') { ticks++; inclinada += s.beys[0].mec.modo; } }
  }
  const parte = inclinada / ticks;
  assert.ok(parte > 0.15 && parte < 0.7, `${Math.round(100 * parte)}% inclinada`);
});

test('the launch angle decides the round of the Galeon', () => {
  assert.equal(modoAtual(lutando(bey('galeon')).beys[0]).nome, 'Reta');
  assert.equal(modoAtual(lutando(bey('galeon'), undefined, { antes: [input({ move: { x: 1, y: 0 } })] }).beys[0]).nome, 'Inclinada');
});

test('each engine gear opens at its own time: at the launch, after a hit, in the middle', () => {
  const eg = (id) => bey(id, 'balance', { engineGear: true });
  const s = lutando(eg('dragoon-g'), eg('dranzer-g'));
  stepMatch(s);
  const [first, final] = s.beys;
  assert.ok(first.effects.some((e) => e.fx === 'engine') && !final.effects.some((e) => e.fx === 'engine'));
  assert.equal(first.egCd, 0, 'o ✕ + ○ continua disponível');
  assert.equal(molaNaHora(final), false);
  s.events.push({ type: 'hit', impact: 1e6, slot: 0 }); longe(s); stepMatch(s);
  assert.equal(molaNaHora(final), true);
  final.mec.solta = true; final.mec.janela = 0; // já usada, mas recarregada
  s.events.push({ type: 'hit', impact: 1e6, slot: 0 }); longe(s); stepMatch(s);
  assert.equal(molaNaHora(final), true, 'a trava abre de novo na mesma rodada');
  assert.deepEqual([0.9, 0.4].map((x) => { first.spin = x; return molaNaHora(first); }), [true, false], 'First Clutch: cedo');
  const gt = lutando(eg('dranzer-gt')).beys[0];
  assert.deepEqual([0.9, 0.5, 0.2].map((x) => { gt.spin = x; return molaNaHora(gt); }), [false, true, false]);
});

// D-254: com arranque de 0,4 a Dragoon G ficava a rodada toda na borda, em vez de dar só um arranque no começo.
test('the spring that opens at the launch is a burst, not a new orbit for the whole round', () => {
  const raio = (b) => {
    let soma = 0;
    for (const seed of [1, 2, 3, 4]) {
      const s = lutando(b, bey('nenhuma', 'defense'), { seed });
      for (let i = 0; i < 1200 && s.phase === 'battle'; i++) { Object.assign(s.beys[1], { x: 0, y: 0, vx: 0, vy: 0, alto: 9999, spin: 1 }); stepMatch(s); if (i > 180) soma += Math.hypot(s.beys[0].x, s.beys[0].y); }
    }
    return soma;
  };
  const dragoon = bey('dragoon-g', 'attack', { ponta: 'metal-semi-flat', rotacao: 'esquerda' });
  const razao = raio(dragoon) / raio({ ...dragoon, tip: pontaFisica('metal-semi-flat', 'attack') });
  assert.ok(razao > 0.9 && razao < 1.1, `${razao.toFixed(2)} do raio sem a mola`);
});

test('an engine gear used at the right time gives more spin back than at any time', () => {
  const ganho = (naHora) => {
    const s = lutando(bey('dranzer-g', 'balance', { engineGear: true }));
    longe(s); s.beys[0].spin = 0.6; s.beys[0].mec.janela = naHora ? 1 : 0;
    stepMatch(s, [input({ held: { attack: true, defend: true } }), NEUTRAL_INPUT]);
    return s.beys[0].spin - 0.6;
  };
  assert.ok(ganho(true) > ganho(false) * 1.2);
});

test('opposite magnets pull, equal ones push away and a bey without a magnet feels nothing', () => {
  const aproxima = (a, b) => {
    const s = lutando(bey(a), bey(b));
    const mede = createMatch({ beys: [bey('x'), bey('y')] });
    for (const t of [s, mede]) { t.phase = 'battle'; for (const k of [0, 1]) Object.assign(t.beys[k], { state: 'active', spin: 1, x: k ? 90 : -90, y: 0, vx: 0, vy: 0, dir: 1, bank: 0, effects: [] }); }
    stepMatch(s); stepMatch(mede);
    return (s.beys[0].vx - s.beys[1].vx) - (mede.beys[0].vx - mede.beys[1].vx);
  };
  assert.ok(aproxima('draciel-v', 'driger-v') > 4, 'Norte e Sul se puxam');
  assert.ok(aproxima('gaia-dragoon-v', 'driger-v') < -4, 'Sul e Sul se afastam');
  assert.ok(Math.abs(aproxima('driger-v', 'draciel-s')) < 4, 'sem ímã, nada');
});

test('the Dragoon V2 turns its magnetic disc and the HMS beys choose the side of the spin', () => {
  assert.deepEqual(opcoesDe('dragoon-v2').map((m) => m.polo), [1, -1]);
  const ms = bey('dragoon-ms', 'attack', { rotacao: 'esquerda' });
  assert.equal(lutando(ms).beys[0].dir, -1, 'como no anime');
  assert.equal(lutando(ms, undefined, { antes: [BAIXO] }).beys[0].dir, 1);
});

test('the rubber of the Wolborg 2 anchors it on the floor, but not in the air', () => {
  const empurra = (id, alto) => {
    const s = lutando(bey(id), bey('nenhuma', 'attack'));
    const [a, b] = s.beys;
    Object.assign(a, { x: 0, y: 0, vx: 0, vy: 0, alto, effects: [] }); Object.assign(b, { x: a.r + b.r + 2, y: 0, vx: -900, vy: 0, alto, effects: [] });
    let v = 0;
    for (let i = 0; i < 4; i++) { stepMatch(s); v = Math.max(v, Math.hypot(a.vx, a.vy)); }
    return v;
  };
  assert.ok(empurra('wolborg-2', 0) < empurra('nenhuma', 0) * 0.9);
});

test('the CPU answers the other type with the tip and still launches in time', () => {
  const s = createMatch({ beys: [bey('dranzer-ms'), bey('nenhuma', 'attack')] });
  assert.equal(MECANISMOS['dranzer-ms'].modos[cpuOpcao(s.beys[0], s.beys[1], 5)].id, 'resistencia');
  assert.equal(cpuOpcao(s.beys[0], s.beys[1], 1), 0, 'a fácil usa o padrão');
  const cpu = createCpu({ slot: 0, nivel: 5, seed: 1 });
  for (let i = 0; i < 240 && !s.launch[0].pronto; i++) stepMatch(s, [cpu.pensar(s), NEUTRAL_INPUT]);
  assert.deepEqual([s.launch[0].pronto, s.launch[0].opcao], [true, 1]);
});

// D-254: a Wolborg 4 vencia 97% porque dar corda encurtava a mola em 6 s a cada 3 s.
test('hits wind the Wolborg 4 up, but never pay for the spin and the spring by themselves', () => {
  const s = lutando(bey('wolborg-4', 'balance', { engineGear: true }));
  const b = s.beys[0];
  let ganho = 0;
  b.egCd = 100;
  for (let i = 0; i < 60 * 60; i++) { const antes = b.spin = 0.5; b.spin = antes; passoDosMecanismos(s, [{ type: 'hit', impact: 0 }]); ganho += b.spin - antes; }
  assert.ok(ganho > 0.02 && ganho < 0.1, `${ganho.toFixed(3)} de giro por minuto apanhando sem parar`);
  assert.ok(b.egCd > 75, 'a espera não encolhe mais que 25 s por minuto');
});

test('mechanisms never break determinism', () => {
  const roda = () => { const s = lutando(bey('dranzer-v2'), bey('driger-s'), { seed: 7 }); for (let i = 0; i < 1500; i++) stepMatch(s); return JSON.stringify(s.beys); };
  assert.equal(roda(), roda());
  assert.ok(MECANISMO.volta > 0);
});
