// `npm run beys:equilibrio [-- partidas]`: quanto o mecanismo de cada bey (D-254) muda as chances dela. Cada uma joga contra um
// painel de cinco, com e sem o mecanismo dela, com CPUs de nível 4 e lados trocados. Uso: node scripts/beys-equilibrio.js [n] [id...]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { createCpu } from '../src/sim/ai.js';
import { pontaFisica } from '../src/sim/mecanismos.js';

const beys = JSON.parse(readFileSync(path.join(import.meta.dirname, '..', 'src/content/beys.generated.json'), 'utf8'));
const N = Number(process.argv[2] ?? 12);
const quais = process.argv.length > 3 ? process.argv.slice(3) : Object.keys(beys);
const PAINEL = ['dragoon-g', 'draciel-s', 'galeon', 'zeus', 'driger-g'];
const sem = (d) => ({ ...d, tip: pontaFisica(d.ponta, d.tipo) }); // com a ponta fixa, a simulação não arma o mecanismo

function vence(eu, ele, seed) {
  const lado = seed % 2;
  const s = createMatch({ beys: lado ? [ele, eu] : [eu, ele], seed: 500 + seed * 7919 });
  const cpus = [0, 1].map((slot) => createCpu({ slot, nivel: 4, seed: 900 + seed * 31 + slot }));
  while (s.phase !== 'matchOver' && s.tick < 60 * 1200) stepMatch(s, cpus.map((c) => c.pensar(s)));
  return s.winner ? (s.winner - 1 === lado ? 1 : 0) : 0.5;
}
const taxa = (eu) => { let v = 0; for (const p of PAINEL) for (let i = 0; i < N; i++) v += vence(eu, sem(beys[p]), i); return (100 * v) / (N * PAINEL.length); };

console.log(`${'bey'.padEnd(32)} sem   com   diferença (margem de ±${Math.round(98 / Math.sqrt(N * PAINEL.length))})`);
for (const id of quais) {
  const [antes, depois] = [taxa(sem(beys[id])), taxa(beys[id])];
  console.log(`${id.padEnd(32)} ${antes.toFixed(0).padStart(3)}%  ${depois.toFixed(0).padStart(3)}%  ${(depois - antes >= 0 ? '+' : '') + (depois - antes).toFixed(0)}`);
}
