import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, stepMatch, NEUTRAL_INPUT } from '../src/sim/match.js';
import { createCpu, praDentro } from '../src/sim/ai.js';
import { ESTRATEGIA } from '../src/sim/constants.js';

// IA da CPU (D-051).
const attrs = { ataque: 7, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const ataque = { slug: 'a', nome: 'A', tipo: 'attack', ponta: 'flat', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 }, engineGear: true };
const defesa = { ...ataque, slug: 'd', nome: 'D', tipo: 'defense', ponta: 'metal-ball', engineGear: false };

function cpuXcpu({ seed = 3, niveis = [3, 3], beys = [ataque, defesa], ticks = 60 * 120 } = {}) {
  const s = createMatch({ beys, seed });
  const cpus = [0, 1].map((slot) => createCpu({ slot, nivel: niveis[slot], seed: seed + slot }));
  const eventos = [];
  const entradas = [];
  for (let t = 0; t < ticks && s.phase !== 'matchOver'; t++) {
    const c = cpus.map((x) => x.pensar(s));
    entradas.push(JSON.stringify(c));
    stepMatch(s, c);
    eventos.push(...s.events);
  }
  return { s, cpus, eventos, entradas };
}

test('the same seed gives the same CPU inputs (deterministic, own random)', () => {
  const a = cpuXcpu({ ticks: 60 * 30 });
  const b = cpuXcpu({ ticks: 60 * 30 });
  assert.deepEqual(a.entradas, b.entradas);
});

test('the CPU picks the launch angle of its type and is ready without waiting for the time limit (D-135)', () => {
  const { eventos } = cpuXcpu({ ticks: 60 * 4 });
  const prontas = eventos.filter((e) => e.type === 'launchReady');
  assert.deepEqual(prontas.map((e) => [e.slot, e.tilt]), [[0, 0], [1, 0]]);
});

test('the CPU attacks, defends and uses the bit-beast and the Engine Gear during a match', () => {
  // Duas partidas: numa só, um ring out cedo pode acabar com ela antes de a barra da fera encher.
  const jogos = [3, 4].map((seed) => cpuXcpu({ seed, ticks: 60 * 260 }));
  const eventos = jogos.flatMap((j) => j.eventos);
  const cpus = jogos.flatMap((j) => j.cpus);
  const tem = (tipo, slot) => eventos.some((e) => e.type === tipo && (slot === undefined || e.slot === slot));
  assert.ok(tem('attack'), 'ninguém investiu');
  assert.ok(tem('fera'), 'ninguém soltou a fera');
  assert.ok(tem('special'), 'ninguém usou o ataque especial');
  assert.ok(tem('engineGear', 0), 'a ataque com Engine Gear não usou');
  assert.ok(cpus.some((c) => c.log.some((l) => l.intencao === 'defender')), 'ninguém defendeu');
  // Cada decisão tem um motivo legível (é o "raciocínio" do relatório).
  for (const c of cpus) for (const l of c.log) assert.ok(l.motivo && l.intencao, JSON.stringify(l));
});

test('a harder CPU releases at the full-charge flash more often than an easy one', () => {
  const perfeitas = (nivel) => {
    let p = 0;
    let total = 0;
    for (let seed = 1; seed <= 12; seed++) { // com 4 partidas, a conta balançava mais do que a diferença entre os níveis
      const { eventos } = cpuXcpu({ seed, niveis: [nivel, nivel], ticks: 60 * 150 });
      for (const e of eventos) if (e.type === 'attack' && e.charge >= ESTRATEGIA.cargaCheia) { // a rápida nunca chega ao estalo (D-142)
        total++;
        if (e.perfeita) p++;
      }
    }
    return p / Math.max(1, total);
  };
  assert.ok(perfeitas(5) > 1.6 * perfeitas(1), `nível 5 ${perfeitas(5).toFixed(2)} × nível 1 ${perfeitas(1).toFixed(2)}`);
});

test('a CPU raises the shield against an incoming charged rush', () => {
  const s = createMatch({ beys: [ataque, defesa], seed: 4 });
  while (s.phase === 'launch') stepMatch(s);
  const cpu = createCpu({ slot: 1, nivel: 5, seed: 9 });
  const [A, D] = s.beys;
  let defendeu = false;
  for (let t = 0; t < 60 && !defendeu; t++) {
    // O P1 (humano parado) segura ✕ carregando bem perto.
    Object.assign(A, { x: -100, y: 0, vx: 0, vy: 0, attackCharge: 0.9 });
    Object.assign(D, { x: 60, y: 0 });
    const c = cpu.pensar(s);
    defendeu = c.held.defend;
    stepMatch(s, [NEUTRAL_INPUT, c]);
  }
  assert.ok(defendeu, 'a CPU não defendeu');
});

// Regressão (D-159): seis feras nunca usavam a técnica do acelerador, e a CPU andava sempre do mesmo jeito.
test('the CPU fights with everything: technique of every bit beast, accelerator and more than one way of moving, on both sides', async () => {
  const { readFileSync } = await import('node:fs');
  const { TECNICAS } = await import('../src/sim/tecnicas-fera.js');
  const { feraDaBey } = await import('../src/content/especiais.js');
  const reais = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url)));
  const usou = new Set();
  for (const [i, id] of ['dranzer-g', 'dragoon-g', 'draciel-g', 'zeus', 'driger-g', 'galeon-2', 'falborg-2', 'gaia-dragoon-g', 'black-dranzer', 'wolborg-4', 'griffolyon'].entries()) {
    const { eventos, cpus } = cpuXcpu({ seed: 20 + i, niveis: [4, 4], beys: [reais[id], reais['dranzer-g']], ticks: 60 * 420 });
    // A fera fica pouco em campo (D-183): uma segunda luta tira a sorte da conta.
    const tecnica = (ev) => ev.some((e) => e.type === 'tecnicaFera' && e.slot === 0);
    if (tecnica(eventos) || tecnica(cpuXcpu({ seed: 60 + i, niveis: [4, 4], beys: [reais[id], reais['dranzer-g']], ticks: 60 * 420 }).eventos)) usou.add(feraDaBey(id));
    for (const slot of [0, 1]) for (const tipo of ['attack', 'dodge']) assert.ok(eventos.some((e) => e.type === tipo && e.slot === slot), `${id}: P${slot + 1} sem ${tipo}`);
    assert.ok(new Set(cpus[0].log.map((l) => l.intencao ?? l.acao ?? l[1]).filter((x) => String(x).startsWith('andar-'))).size > 1, `${id}: um jeito só de andar`);
  }
  assert.ok(usou.size >= Object.keys(TECNICAS).length - 1, `usaram: ${[...usou]}`);
});

// Regressão (O-82): a CPU punia e interrompia sempre com a rápida, e metade das investidas saía "Manjado!".
// Neste par, eram 70%.
test('a good CPU mixes its attacks instead of repeating a stale one', () => {
  let [ataques, manjados] = [0, 0];
  for (const seed of [3, 11, 29, 47]) {
    const { eventos } = cpuXcpu({ seed, niveis: [4, 4], ticks: 60 * 150 });
    ataques += eventos.filter((e) => e.type === 'attack').length;
    manjados += eventos.filter((e) => e.type === 'manjado' && (e.acao === 'rapida' || e.acao === 'cheia')).length;
  }
  assert.ok(ataques > 60 && manjados / ataques < 0.4, `${manjados} de ${ataques}`);
});

// Regressão (O-51): na frente no placar, a CPU esquivou para fora da arena sozinha.
test('near the rim the dodge of the CPU never points outside', () => {
  for (let a = 0; a < 6.28; a += 0.3) for (let g = 0; g < 6.28; g += 0.3) {
    const eu = { x: Math.cos(a) * 700, y: Math.sin(a) * 700 };
    const d = praDentro(eu, { x: Math.cos(g), y: Math.sin(g) });
    assert.ok(d.x * eu.x + d.y * eu.y < 0);
  }
});
