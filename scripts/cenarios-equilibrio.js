// `npm run cenarios:equilibrio [-- <partidas> <cenário>]`: cada cenário é justo? (docs/jogo/PLAYTEST.md)
// Joga duas coisas em cada lugar: a CPU contra quem só deixa girar (quem joga tem de vencer) e a mesma bey com a mesma
// CPU dos dois lados (nenhum lado pode ter vantagem). O playtest usa um ataque de roteiro, que não se adapta ao lugar.
import { CENARIOS, regrasDe } from '../src/content/cenarios.js';
import { confronto } from './estrategia.js';

const N = Number(process.argv[2] ?? 20);
const so = process.argv[3];
for (const c of CENARIOS.filter((c) => !so || c.slug === so)) {
  const regras = regrasDe(c);
  const joga = confronto(['dragoon-g', 4], ['draciel-g', 'só gira'], N, { regras });
  const lado = confronto(['dranzer-g', 4], ['dranzer-g', 4], N, { regras, troca: false });
  console.log(`${c.slug.padEnd(24)} joga × parada ${String(joga.vitorias[0]).padStart(3)}/${N} (${joga.media.toFixed(0)} s)   lado esquerdo ${String(lado.vitorias[0]).padStart(3)}/${N} (${lado.media.toFixed(0)} s)  ${JSON.stringify(lado.fins)}`);
}
