// `npm run estrategia`: prova que a batalha se ganha por estratégia (D-142, docs/jogo/ESTRATEGIA.md).
// Joga estilos de uma nota só (só ataca, só carrega, só defende, só gira) contra quem lê e se adapta, e bey fraca bem
// jogada contra bey forte mal jogada. Uso: node scripts/estrategia.js [partidas por confronto, padrão 10]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createCpu } from '../src/sim/ai.js';
import * as K from '../src/sim/constants.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';

const beys = JSON.parse(readFileSync(path.join(import.meta.dirname, '../src/content/beys.generated.json'), 'utf8'));
for (const [tabela, valores] of Object.entries(JSON.parse(process.env.TUNE || '{}'))) Object.assign(K[tabela], valores);
const N = Number(process.argv[2] ?? 10);
const segura = (held, move = { x: 0, y: 0 }) => ({ move, held, pressed: held });
const PRONTO = segura({ attack: true });

// Uma nota só: cada um usa sempre o mesmo recurso.
export const ESTILOS = {
  'só gira': () => () => NEUTRAL_INPUT,
  'só ataca': () => (s) => segura({ attack: s.tick % 60 < 8 }),
  'só carrega': () => (s, b) => segura({ attack: b.attackCharge < 1 && b.dashCd <= 0 }),
  'só defende': () => (s, b) => segura({ defend: !b.shieldBroken && b.shield > 0.1 }),
};
const jogador = (tipo, slot, seed) => {
  if (ESTILOS[tipo]) return ESTILOS[tipo]();
  // 'teimoso': a mesma CPU de nível 4, mas que não lê o outro nem muda de plano.
  const cpu = createCpu({ slot, seed, ...(tipo === 'teimoso' ? { nivel: 4, ajuste: { leitura: 0 } } : { nivel: tipo }) });
  return (s) => cpu.pensar(s);
};

// `regras`: as do cenário; `troca: false` mantém os lados, para medir se um deles leva vantagem.
export function confronto([p1, j1], [p2, j2], n = N, { regras, troca: alterna = true } = {}) {
  const r = { vitorias: [0, 0], rodadas: 0, tempo: 0, fins: {}, conta: [{}, {}] };
  for (let i = 0; i < n; i++) {
    const troca = alterna ? i % 2 : 0; // metade das partidas de cada lado
    const seed = 3000 + i * 104729;
    const lados = troca ? [[p2, j2], [p1, j1]] : [[p1, j1], [p2, j2]];
    const s = createMatch({ beys: lados.map(([b]) => beys[b]), seed, regras });
    const js = lados.map(([, j], slot) => jogador(j, slot, seed + slot));
    while (s.phase !== 'matchOver' && s.tick < 60 * 1800) {
      const batalha = s.phase === 'battle';
      stepMatch(s, js.map((j, k) => (s.phase === 'launch' ? PRONTO : j(s, s.beys[k]))));
      for (const e of s.events) {
        if (e.type === 'finish' && batalha) { r.rodadas++; r.fins[e.finish] = (r.fins[e.finish] ?? 0) + 1; }
        if (['leitura', 'punicao', 'attack', 'special'].includes(e.type)) { const c = r.conta[troca ? 1 - e.slot : e.slot]; const k = e.type === 'leitura' ? e.tipo : e.type; c[k] = (c[k] ?? 0) + 1; }
      }
      if (batalha) r.tempo = r.tempo + K.DT;
    }
    if (s.winner) r.vitorias[troca ? 2 - s.winner : s.winner - 1]++;
  }
  r.media = r.tempo / Math.max(1, r.rodadas);
  return r;
}

if (process.argv[1] === import.meta.filename) {
  const mostrar = (titulo, a, b) => {
    const r = confronto(a, b);
    console.log(`${titulo.padEnd(52)} ${String(r.vitorias[0]).padStart(2)} × ${String(r.vitorias[1]).padEnd(2)}  rodada ${r.media.toFixed(0).padStart(3)} s  ${JSON.stringify(r.fins)}${process.env.CONTA ? `\n   ${JSON.stringify(r.conta)}` : ''}`);
    return r;
  };
  console.log('Quem se adapta (nível 4), com a bey de equilíbrio, contra quem só faz uma coisa:');
  for (const estilo of Object.keys(ESTILOS)) for (const b of ['dragoon-g', 'draciel-g', 'zeus']) mostrar(`  dranzer-f (4) × ${b} (${estilo})`, ['dranzer-f', 4], [b, estilo]);
  console.log('\nBey fraca bem jogada (5) × bey forte mal jogada (1):');
  for (const [f, g] of [['driger-ms', 'draciel-g'], ['galeon', 'zeus'], ['draciel-s', 'dragoon-gt'], ['dragoon-v', 'draciel-g']]) mostrar(`  ${f} (5) × ${g} (1)`, [f, 5], [g, 1]);
  console.log('\nSó a adaptação muda: nível 4 × nível 4 que não lê o outro, com a mesma bey:');
  for (const b of ['dragoon-g', 'draciel-g', 'dranzer-g', 'zeus']) mostrar(`  ${b} (4) × ${b} (teimoso)`, [b, 4], [b, 'teimoso']);
  console.log('\nTipos com jogadores iguais (4 × 4):');
  for (const [f, g] of [['dragoon-g', 'draciel-g'], ['dragoon-g', 'zeus'], ['draciel-g', 'zeus'], ['dranzer-g', 'dragoon-g'], ['dranzer-g', 'draciel-g'], ['dranzer-g', 'zeus']]) mostrar(`  ${f} × ${g}`, [f, 4], [g, 4]);
}
