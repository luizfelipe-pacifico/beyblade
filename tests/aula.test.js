import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarAula, licaoDe, LICOES, passarAula } from '../src/game/aula.js';
import { BONECO, criarBoneco } from '../src/sim/boneco.js';
import { DT } from '../src/sim/constants.js';
import { createMatch, NEUTRAL_INPUT, stepMatch } from '../src/sim/match.js';
import { roster } from '../src/content/roster.js';
import { readFileSync } from 'node:fs';

const beys = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url)));
const f = (held = {}, move = { x: 0, y: 0 }) => ({ move, held, pressed: {}, assistido: true });
// Quem joga faz só o que o aviso pede, com o reflexo de uma pessoa comum.
const ALUNO = {
  mover: (s) => f({}, { x: Math.cos(s.tick / 40), y: Math.sin(s.tick / 40) }),
  toque: (s) => f({ attack: s.tick % 90 < 5 }),
  segurar: () => f({ attack: true }),
  defender: (s) => f({ defend: Boolean(s.beys[1].bote) }),
  esquivar: (s) => {
    const [a, b] = s.beys;
    return b.bote && Math.hypot(a.x - b.x, a.y - b.y) < 300 ? f({ dodge: s.tick % 8 < 4 }, { x: 0, y: 1 }) : f(); // a esquiva sai ao soltar
  },
  fera: (s) => f({ jump: s.tick % 60 < 10, dodge: s.tick % 60 < 10 }),
};
function jogar(aluno, segundos, seed = 3) {
  const state = createMatch({ beys: [beys['dragoon-g'], beys['draciel-g']], seed, treino: true });
  state.treinando.giro = true;
  const aula = criarAula();
  let boneco = criarBoneco({ modo: licaoDe(aula).boneco, seed });
  const tempos = {};
  let desde = 0;
  for (let k = 0; k < segundos / DT && licaoDe(aula); k++) {
    const { id } = licaoDe(aula);
    const comando = state.phase === 'launch' ? f({ attack: k % 20 < 5 }) : aluno(id, state);
    if (state.phase === 'launch') comando.pressed = { attack: k % 20 === 0, confirm: k % 20 === 0 };
    stepMatch(state, [comando, boneco.pensar(state) ?? NEUTRAL_INPUT]);
    if (passarAula(aula, state, comando, state.events) === 'passou') {
      tempos[id] = (state.tick - desde) * DT;
      desde = state.tick;
      if (licaoDe(aula)) boneco = criarBoneco({ modo: licaoDe(aula).boneco, seed });
    }
  }
  return { aula, tempos };
}
if (process.env.VER) for (const s of [1, 2, 3, 4, 5, 6, 7, 8]) console.log(s, JSON.stringify(jogar((id, x) => ALUNO[id](x), 240, s).tempos));

test('whoever does what each lesson asks finishes them all (D-267)', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { aula, tempos } = jogar((id, s) => ALUNO[id](s), 240, seed);
    assert.equal(licaoDe(aula), null, `semente ${seed}: parou em ${licaoDe(aula)?.id} (${JSON.stringify(tempos)})`);
  }
});

test('a lesson waits for the right move: doing nothing, or only attacking, teaches nothing', () => {
  assert.equal(licaoDe(jogar(() => f(), 20).aula).id, 'mover');
  const { aula } = jogar((id, s) => (['mover', 'toque', 'segurar'].includes(id) ? ALUNO[id](s) : f({ attack: true })), 90);
  assert.equal(licaoDe(aula).id, 'defender');
});

test('every lesson uses a dummy that exists and says the button and the key', () => {
  for (const l of LICOES) {
    assert.ok(BONECO[l.boneco], l.id);
    assert.ok(l.tecla && l.acao && l.titulo && l.texto, l.id);
  }
  for (const slug of ['tyson-granger', 'max-tate']) assert.ok(roster.some((r) => r.slug === slug)); // os dois da aula
});

test('the dummy that repeats an attack in the training keeps its strength (it went stale and stopped halfway)', () => {
  const state = createMatch({ beys: [beys['dragoon-g'], beys['draciel-g']], seed: 1, treino: true });
  state.treinando.giro = true;
  const boneco = criarBoneco({ modo: 'rapida', seed: 1 });
  const forcas = [];
  for (let k = 0; k < 60 / DT && forcas.length < 8; k++) {
    // Quem treina anda em volta: parado, ninguém lê e o golpe nunca fica manjado (D-208).
    const comando = state.phase === 'launch' ? { ...f({ attack: k % 20 < 5 }), pressed: { attack: k % 20 === 0, confirm: k % 20 === 0 } } : f({}, { x: Math.cos(k / 40), y: Math.sin(k / 40) });
    stepMatch(state, [comando, boneco.pensar(state) ?? NEUTRAL_INPUT]);
    for (const e of state.events) if (e.type === 'attack' && e.slot === 1) forcas.push(e.forca);
  }
  assert.ok(forcas.length >= 8);
  assert.ok(Math.min(...forcas) > 0.95, forcas.join(', '));
});
