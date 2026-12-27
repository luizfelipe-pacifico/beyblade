// Simulação da partida (D-006): funções puras sobre um estado serializável, em mm e segundos.
// Não importa nada de DOM, canvas, áudio ou relógio; a UI só lê o estado e os eventos de cada tick.
// Comandos do jogo de GBA (D-024): ✕ ataca e ○ defende (segurar carrega), L1 pula, R1 esquiva,
// L1+R1 soltam a fera bit e ✕+○ ativam o Engine Gear. O lançamento é automático (D-135, src/sim/launch.js).
import { nextRandom } from './rng.js';
import { modoTecnica, passoDosGolpes, usarGolpe, verAcertos } from './golpes.js';
import { passoDosPoderes } from './poderes.js';
import { passoDosCastigos, presa } from './castigo.js';
import { aprumoDoMecanismo, armarMecanismo, forcaDoMecanismo, lemeDoMecanismo, mecanismoNovo, opcaoPadrao, passoDosMecanismos, pontaFisica, rendimentoDaMola, soltarPonta, tigelaSolta, tracaoNaBorda, usouMola } from './mecanismos.js';
import { opcoesDe } from '../content/mecanismos.js';
import { comandoQueSobra, desequilibrar, guiaDaVolta, jogadaParaOCanto, pancadaNoBambo, passoDaVolta, passoDoDesequilibrio } from './desequilibrio.js';
import { inclinar } from './eixo.js';
import { olhoDoFuracao } from './tecnicas-fera.js';
import { passoDoArsenal } from './arsenal.js';
import { contraAtacar, passoDoAmbiente } from './ambiente.js';
import { comIma, pontoDeEncontro } from './ima.js';
import { passoDasReacoes } from './reacoes.js';
import { feraDaBey } from '../content/especiais.js';
import { QUEDA, custoDaQueda } from './tecnicas-fera.js';
import { POSTURA, donaDoCentro, montar, passoDaPostura, pegaBorracha, pelasCostas, quicar, tropecar } from './postura.js';
import { comecarDisputa, passoDaDisputa, podeDisputar } from './disputa.js';
import { comecarDuelo, DUELO, passoDoDuelo, podeDuelar } from './duelo.js';
import { passoDaZona, ZONA } from './zona.js';
import { acordarFeras, danoDaFase, passarVirada } from './virada.js';
import { passoDaSuprema, prontaParaSuprema, soltarSuprema } from './suprema.js';
import { LAUNCH, createLaunch, stepChoice } from './launch.js';
import {
  ARENA_RADIUS, ESCALA_ARENA, TAMANHO_BEY,
  BANK, CORRIDA, RECUPERA,
  ESCOLA,
  TURBO,
  BOWL,
  DT,
  GRAVITY,
  TIPS,
  TYPES,
  bowlHeight,
  bowlSlope,
  tipClass,
  FINISH_SECONDS,
  PHYSICS as P,
  POCKETS,
  POCKET_HALF_WIDTH,
  ROUND_OVER_SECONDS,
  ROUND_SECONDS,
  ROUNDS_TO_WIN,
  START_X,
  CRITICAL,
  EMBALO,
  PADRAO,
  ENGINE_GEAR,
  ESTRATEGIA,
  ESPECIAL,
  PONTAS,
  GOLPE,
  FERA,
  HIT_ANGLE,
  STOMP,
  TILT,
  SHIELD,
  MOTION,
  SUBSTEPS,
} from './constants.js';
import { passoDosResiduos } from './residuo.js';
import { habitosNovos } from './habitos.js';
import { extrasNovos, naRocha, passoDosExtras, ricochete, soltarNoChoque } from './extras.js';
import { empurraoNaAncora, erguer } from './firmeza.js';
import { aFavor, forcaDoPadrao, padraoNovo, seguirPadrao } from './padrao.js';
import { ajudar } from './assistencia.js';
import { danoDoEmbalo, embaloNovo, excesso, gastarEmbalo, seguirTracado, velocidadeDoEmbalo } from './embalo.js';
import { armarInvestida, armarPisao, erguerGuarda, estrategiaNova, gastarFolego, naReta, passarEstrategia, resolverChoque, resolverPisao, semLeitor } from './estrategia.js';

export const NEUTRAL_INPUT = Object.freeze({ move: Object.freeze({ x: 0, y: 0 }), held: Object.freeze({}), pressed: Object.freeze({}) });

const ticksOf = (seconds) => Math.round(seconds / DT);
// Atributos do catálogo vão de 1 a 10 (BEYBLADES.md); a física usa 0 a 1.
const unit = (v) => Math.min(1, Math.max(0, ((v ?? 5.5) - 1) / 9));

// No pulo ou levantada por um upper: a ponta não toca o piso.
const noAr = (b) => b.air > 0 || b.alto > 0;

function makeBey(def, slot) {
  const a = def.atributos ?? {};
  return {
    slot,
    x: slot === 0 ? -START_X : START_X,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    r: (def.medidas?.diametro_mm ?? 46) / 2 * TAMANHO_BEY / ESCALA_ARENA,
    mass: def.medidas?.peso_g ?? 38,
    // A ficha pode trazer uma observação depois do sentido: vale a primeira palavra.
    dir: /^esquerda/.test(def.rotacao ?? '') ? -1 : 1,
    tipo: def.tipo ?? 'balance',
    // Comportamento na arena: a ponta manda (docs/jogo/BEY_BEHAVIOR.md); o tipo cobre massa e recuo.
    tip: def.tip ?? pontaFisica(def.ponta, def.tipo),
    ponta: tipClass(def.ponta, def.tipo),
    igualou: 0,
    kind: TYPES[def.tipo] ?? TYPES.balance,
    peso: unit(a.peso),
    atk: unit(a.ataque),
    def: unit(a.defesa),
    sta: unit(a.stamina),
    vel: unit(a.velocidade),
    bal: unit(a.equilibrio),
    rko: unit(a.resistencia_knockout),
    anel: def.anel ?? { pontas: PONTAS.quantas, recuo: 0.5, vertical: 0 },
    engineGear: Boolean(def.engineGear),
    mec: def.tip ? null : mecanismoNovo(def), // a ponta e o truque próprios (D-254)
    egUsed: false,
    egCd: 0,
    ancora: 0, // 0 a 1: presa no centro pelo próprio redemoinho (D-195)
    solta: 0, // s rodando a arena depois de uma pancada forte (D-192)
    reverte: 0, // s de engrenagem ao contrário ainda sem acertar (D-191)
    egDecay: 1,
    // Desvio próprio da inclinação do eixo (radianos), além da que vem da rampa (D-053).
    tx: 0,
    ty: 0,
    corre: 0, // inclinada para a frente, de 0 a 1 (D-151)
    tropeco: 0,
    tropecou: 0,
    monta: null, // em cima da outra
    montaEspera: 0,
    arsenalEspera: 0, ars: [], marca: null, espinhos: null, desvira: 0, renasceu: false, // arsenal da fera (D-177)
    voo: null, // no alto, no tornado de fogo da Dranzer (D-152)
    levada: false, // presa no furacão da Dragoon (D-156)
    congelada: 0,
    castigo: null, castigoFolga: 0, // o que o golpe do anime faz com ela (D-253)
    leme: 1,
    bambo: 0, // desequilíbrio, de 0 a 1 (D-167)
    bamboT: 0,
    acorda: 1,
    bamboA: null,
    volta: null, // jogada para o canto, dá a volta antes de poder voltar (D-169)
    roda: 0, // s correndo em volta sem apanhar (D-172)
    recuperou: 0,
    corrida: 0, // velocidade juntada em círculos (D-166)
    turbo: 0, // acelerador segurado, de 0 a 1 (D-149)
    bank: 0, // quanto ainda vale o lançamento inclinado, de 0 a 1 (D-080)
    spin: 0,
    special: 0,
    superUsed: false,
    chamouFera: false, // nesta rodada: a ajuda de quem perde vale até a primeira (O-105)
    embalo: embaloNovo(), // voltas e pétalas (D-138)
    padrao: padraoNovo(), // o traçado do tipo (D-190)
    ...estrategiaNova(), // fôlego, abertura e golpes já vistos (D-142)
    attackCharge: 0,
    // Janela da investida perfeita depois do estalo e golpe crítico armado (D-040).
    perfectWindow: 0,
    critReady: 0,
    guardCharge: 0,
    shield: 1,
    shieldBroken: false,
    dashCd: 0,
    jumpCd: 0,
    dodgeCd: 0,
    air: 0,
    alto: 0, // altura (mm) e velocidade para cima de quem levou um upper (D-141)
    vz: 0,
    invuln: 0,
    guard: false,
    // Botões do tick anterior: soltar ✕ investe, tocar L1/R1 pula/esquiva, a não ser que tenham
    // feito parte de uma combinação (L1+R1 ou ✕+○) segurada ao mesmo tempo.
    btn: { attack: false, defend: false, jump: false, dodge: false, comboLR: false, comboAD: false },
    state: 'ready',
    effects: [],
  };
}

// Regras do cenário (D-039): atrito do piso, se há ring out, quão fácil é sair, vento e frio.
const REGRAS = { atrito: 1, corre: 1, ringOut: true, saida: 1, vento: null, giro: 1 };

// Regras da partida (D-162): até quanto vai o placar, quanto vale cada final (null: 1 por rodada), tempo, feras, quanto
// do giro perdido volta para cada um (a vantagem) e se a luta espera as beys da próxima rodada (D-163).
const PARTIDA = { alvo: ROUNDS_TO_WIN, pontos: null, segundos: ROUND_SECONDS, feras: true, ajuda: [0, 0], troca: false };

// treino: sem relógio, rodadas sem placar e o P2 (boneco) não perde giro (D-035).
export function createMatch({ beys, seed = 1, treino = false, regras = {}, partida = {} }) {
  if (!Array.isArray(beys) || beys.length !== 2) throw new Error('createMatch precisa de duas beys');
  const state = {
    tick: 0,
    rng: seed >>> 0,
    seed: seed >>> 0,
    treino,
    regras: { ...REGRAS, ...regras },
    partida: { ...PARTIDA, ...partida },
    treinando: { giro: false, barra: true, repete: true, ultimo: 0, maior: 0, soma: 0, em: -999 }, // o que o treino mostra e as ajudas dele (D-164)
    defs: beys.map(fichaDaBey),
    source: beys,
    round: 1,
    wins: [0, 0],
    rounds: [],
    winner: 0,
    phase: 'launch',
    phaseTicks: 0,
    pending: null,
    hitCd: 0,
    rubCd: 0,
    beys: [],
    launch: [],
    habitos: habitosNovos(), // o que cada um costuma fazer: atravessa as rodadas (D-260)
    countdown: null, // ticks da contagem do lançamento; null enquanto alguém ainda escolhe
    events: [],
  };
  startRound(state);
  return state;
}

const fichaDaBey = (b) => ({ id: b.id, slug: b.slug, nome: b.nome, especial: b.especial ?? 'Especial' });

// A partida de três beys para no fim da rodada até a tela mandar as próximas (D-163).
export function proximaRodada(state, beys) {
  if (state.phase !== 'troca') return;
  state.source = beys;
  state.defs = beys.map(fichaDaBey);
  state.round++;
  startRound(state);
}

// Treino: as duas voltam ao começo, sem recarregar a cena.
export function recomecarRodada(state) {
  if (!state.treino) return;
  Object.assign(state.treinando, { ultimo: 0, maior: 0, soma: 0, em: -999 });
  startRound(state);
}

function startRound(state) {
  state.beys = state.source.map((def, slot) => makeBey(def, slot));
  acordarFeras(state);
  // No treino o P2 é um boneco: não tem quem confirme por ele.
  // A ponta escolhida fica marcada na rodada seguinte, se a bey for a mesma (D-254).
  state.launch = [0, 1].map((slot) => {
    const { id } = state.source[slot];
    const antes = state.pontas?.[slot];
    return createLaunch({ pronto: state.treino && slot === 1, opcoes: opcoesDe(id).length, opcao: antes && antes.id === id ? antes.opcao : opcaoPadrao(id) });
  });
  state.beys.forEach((b, slot) => armarMecanismo(state, b, state.launch[slot]));
  state.countdown = null;
  Object.assign(state, { fusao: null, fusaoEspera: 0, enormes: 0, calma: 0, tocando: 0, nevoa: [], pecas: [], elo: null, ambiente: null, misturas: [], misturaEspera: 0 });
  Object.assign(state, { fase: 0, faseEspera: 0, zona: null, zonaEspera: ZONA.primeira, zonas: 0, zonaVale: 0, duelo: null, dueloEspera: 0, suprema: null, suspiro: null, suspirou: false, silencio: 0, fundiuEm: 0 });
  state.extras = extrasNovos(state.regras);
  state.disputa = null;
  state.disputaEspera = 8; // a rodada precisa esquentar antes da primeira disputa (D-154)
  state.phase = 'launch';
  state.phaseTicks = 0;
  state.pending = null;
  state.events.push({ type: 'roundStart', round: state.round });
}

// O que a tela do lançamento mostra: quem já confirmou, o ângulo de cada um e o número da contagem.
export function launchView(state) {
  if (state.phase !== 'launch') return null;
  const contando = state.countdown !== null;
  return {
    etapa: contando ? 'contagem' : 'escolha',
    restante: contando ? Math.max(1, Math.ceil((LAUNCH.countTicks - state.countdown) * DT)) : Math.max(0, Math.ceil((LAUNCH.chooseTicks - state.phaseTicks) * DT)),
    jogadores: state.launch.map((l) => ({ ...l })),
  };
}

// Avança um tick (1/60 s). Os eventos ficam em state.events só até o próximo tick.
export function stepMatch(state, inputs = [NEUTRAL_INPUT, NEUTRAL_INPUT]) {
  verAcertos(state);
  const choques = state.events; // o que bateu no tick anterior, para os mecanismos (D-254)
  state.events = [];
  state.tick++;
  state.phaseTicks++;
  switch (state.phase) {
    case 'launch':
      stepLaunch(state, inputs);
      break;
    case 'battle': {
      const giro = state.beys.map((b) => b.spin);
      if (passoDaDisputa(state, inputs) || passoDoDuelo(state, inputs)) { // presas uma na outra: só o toque no ataque conta (D-154)
        passoDosPoderes(state, [NEUTRAL_INPUT, NEUTRAL_INPUT]);
        if (!state.duelo) { // no duelo a arena espera: ninguém perde giro sem poder reagir, nem a arena gasta o tempo dela (O-108)
          passoDasReacoes(state);
          passoDoArsenal(state);
          passoDoAmbiente(state);
        }
        simulate(state, [NEUTRAL_INPUT, NEUTRAL_INPUT], true);
        aplicarPartida(state, giro);
        break;
      }
      inputs = ajudar(state, inputs); // segurar ataca e o direcional freia, só para quem joga (D-265)
      passoDosMecanismos(state, choques);
      handleCommands(state, inputs);
      passoDaPostura(state, inputs);
      for (const b of state.beys) { passoDoDesequilibrio(b, inputs[b.slot]); passoDaVolta(b); }
      passoDosGolpes(state);
      passarEstrategia(state);
      passoDosPoderes(state, inputs);
      passoDoArsenal(state); // os dez poderes de cada fera (D-177)
      passoDoAmbiente(state); // a arena de quem soltou o golpe principal (D-198)
      passoDasReacoes(state); // os dois poderes se encontram (D-157)
      passoDosCastigos(state, inputs); // o que o golpe faz com quem ele pegou (D-253)
      passoDosExtras(state, inputs); // trilho e redemoinho do estádio (D-259)
      simulate(state, inputs, true);
      soltarNoChoque(state);
      passoDosResiduos(state); // o que a batida deixou em cada bey: fogo, água, gelo (D-256)
      passoDaSuprema(state, inputs); // a fera de corpo inteiro (D-205); depois dos choques, para ver os golpes deste tick
      passoDaZona(state); // o círculo que vale o dobro, antes das feras (D-209)
      passarVirada(state, naReta(state)); // fases da luta e a última chance de quem está atrás (D-206)
      aplicarPartida(state, giro);
      if (state.treino) treinar(state);
      else if (state.phase === 'battle' && state.phaseTicks >= ticksOf(state.partida.segundos)) decide(state);
      break;
    }
    case 'finishing':
      simulate(state, inputs, false);
      if (state.phaseTicks >= ticksOf(FINISH_SECONDS)) endRound(state);
      break;
    case 'roundOver':
      if (state.phaseTicks >= ticksOf(ROUND_OVER_SECONDS)) {
        if (state.winner) {
          state.phase = 'matchOver';
          state.phaseTicks = 0;
          state.events.push({ type: 'matchEnd', winner: state.winner, wins: [...state.wins] });
        } else if (state.partida.troca) {
          state.phase = 'troca';
          state.phaseTicks = 0;
          state.events.push({ type: 'troca' });
        } else {
          state.round++;
          startRound(state);
        }
      }
      break;
    default:
      break;
  }
  return state;
}

// Vantagem: parte do giro que a bey perdeu neste tick volta. Sem feras: a barra para antes de encher.
function aplicarPartida(state, giro) {
  const { ajuda, feras } = state.partida;
  state.beys.forEach((b, i) => {
    if (b.state === 'active' && b.spin > 0 && b.spin < giro[i]) b.spin += (giro[i] - b.spin) * (1 - P.perda); // o giro vai a 16 mil (D-184)
    if (ajuda[i] && b.state === 'active' && b.spin > 0 && b.spin < giro[i]) b.spin += (giro[i] - b.spin) * ajuda[i];
    if (!feras) b.special = Math.min(b.special, 0.99);
  });
}

// Treino: o boneco não perde giro e a barra do jogador volta depressa, para repetir os golpes à vontade.
function treinar(state) {
  const [eu, boneco] = state.beys;
  const d = state.treinando;
  const tirou = 1 - boneco.spin;
  if (tirou > 0.0015) { // abaixo disso é o desgaste normal, não um golpe
    d.soma = state.tick - d.em < 90 ? d.soma + tirou : tirou;
    d.ultimo = tirou;
    d.maior = Math.max(d.maior, tirou);
    d.em = state.tick;
  }
  boneco.spin = Math.max(boneco.spin, 1);
  boneco.folego = 1;
  if (d.repete) { boneco.acoes = []; boneco.cansada = false; } // ele repete de propósito: sem isto o golpe ficava manjado e parava no meio do caminho (D-267)
  if (d.giro) eu.spin = Math.max(eu.spin, 1);
  if (d.barra && !eu.golpe) eu.special = Math.min(1, eu.special + 0.5 * DT);
}

function stepLaunch(state, inputs) {
  if (state.countdown === null) {
    state.launch.forEach((l, slot) => {
      for (const e of stepChoice(l, inputs[slot] ?? NEUTRAL_INPUT)) {
        state.events.push({ ...e, slot });
        if (e.type === 'launchTip') armarMecanismo(state, state.beys[slot], l); // o painel já mostra a ponta marcada
      }
    });
    if (state.launch.every((l) => l.pronto) || state.phaseTicks >= LAUNCH.chooseTicks) state.countdown = 0;
    return;
  }
  const second = ticksOf(1);
  if (state.countdown % second === 0 && state.countdown < LAUNCH.countTicks) state.events.push({ type: 'countdown', n: 3 - state.countdown / second });
  if (++state.countdown > LAUNCH.countTicks) launchBeys(state);
}

function launchBeys(state) {
  state.beys.forEach((b, slot) => {
    const { tilt, opcao } = state.launch[slot];
    b.spin = LAUNCH.spin;
    armarMecanismo(state, b, { opcao, tilt });
    (state.pontas ??= [])[slot] = { id: state.source[slot].id, opcao };
    b.bank = tilt;
    b.assenta = Boolean(tilt) && ['defense', 'stamina'].includes(b.tipo);
    // Reto é o Lançamento Relâmpago: sai de lado e abre em círculos por fora. Inclinado é o Impetuoso: mergulha
    // pelo centro (D-138). As duas entram no mesmo sentido em volta do centro, com a mesma força; só a direção tem
    // um desvio sorteado (com semente): lançamentos idênticos fariam trajetórias espelhadas que nunca se cruzam.
    const lado = slot === 0 ? -1 : 1; // -1: a bey começa à esquerda
    if (tilt) {
      const aim = (nextRandom(state) - 0.5) * 0.25;
      const speed = Math.min(P.maxSpeed * b.kind.cap, Math.sqrt(2 * GRAVITY * Math.max(0, bowlHeight(banca(b).entra * ARENA_RADIUS) - bowlHeight(Math.hypot(b.x, b.y)))));
      // Ponta fina ou bola não corta o meio: desce em espiral, girando em volta do centro até tomá-lo (D-155).
      const entra = aim + (banca(b) === BANK.centro ? BANK.espiral * b.dir : 0);
      b.vx = -lado * Math.cos(entra) * speed;
      b.vy = -lado * Math.sin(entra) * speed;
    } else {
      const aim = (nextRandom(state) - 0.5) * 0.9;
      b.vx = Math.sin(aim) * P.launchSpeed * lado + (slot === 0 ? P.launchDrift : -P.launchDrift);
      b.vy = Math.cos(aim) * P.launchSpeed * lado;
    }
    b.state = 'active';
  });
  state.phase = 'battle';
  state.phaseTicks = 0;
  state.events.push({ type: 'go' });
}

function other(state, b) {
  return state.beys[b.slot === 0 ? 1 : 0];
}

function handleCommands(state, inputs) {
  for (const b of state.beys) {
    if (b.state !== 'active') continue;
    if (b.voo || b.levada || b.congelada > 0 || presa(b)) { // nada responde; o que estava apertado não vira golpe na volta
      Object.assign(b.btn, { attack: false, defend: false, jump: false, dodge: false, comboLR: true, comboAD: true });
      Object.assign(b, { attackCharge: 0, guard: false });
      continue;
    }
    const inp = inputs[b.slot] ?? NEUTRAL_INPUT;
    b.parada = Math.hypot(inp.move.x, inp.move.y) > 0.2 || Object.values(inp.held).some(Boolean) ? 0 : (b.parada ?? 0) + DT;
    let h = modoTecnica(state, b, inp, other(state, b)); // L2 segurado: os botões encerram a sequência de um golpe (D-143)
    const prev = b.btn;
    if (b.volta) h = { ...h, attack: h.attack && h.defend, jump: h.jump && h.dodge }; // ainda se apruma na borda: só defende, esquiva e solta a fera
    if (state.disputaFolga > 0) h = { ...h, attack: false }; // quem ainda batucava no botão não investe sem querer
    // O jogo tirou o ataque, não o dedo: sem isto saía uma investida sem carga, que gastava o fôlego (D-265).
    if (prev.attack && !h.attack && inp.held.attack && !inp.held.tecnica) { prev.attack = false; b.attackCharge = 0; b.perfectWindow = 0; }

    // L1 + R1 juntos: com a barra cheia, a fera bit sai; de novo, com ela fora, é o ataque especial (D-136).
    // Tocar só um deles: pulo ou esquiva.
    const lr = Boolean(h.jump && h.dodge);
    // Quem ganhou o duelo respira antes da próxima cena grande (O-130); segurado, sai assim que puder.
    if (lr && !prev.comboLR && !(state.calma > DUELO.calma - DUELO.respira)) {
      prev.comboLR = true;
      if (prontaParaSuprema(state, b)) soltarSuprema(state, b);
      else if (!feraAtiva(b)) {
        if (b.special >= 1 && state.partida.feras) summonFera(state, b);
      }
      else if (!b.superUsed) usarGolpe(state, b, other(state, b), 0);
    }
    if (prev.jump && !h.jump && !prev.comboLR) jump(state, b, inp.move);
    if (prev.dodge && !h.dodge && !prev.comboLR) dodge(state, b, inp.move);
    if (!h.jump && !h.dodge) prev.comboLR = false;

    // ✕ + ○ segurados: Engine Gear, uma vez por rodada e só em bey com a peça.
    const ad = Boolean(h.attack && h.defend);
    if (ad && !prev.comboAD) {
      prev.comboAD = true;
      b.attackCharge = 0;
      if (b.engineGear && b.egCd <= 0) engineGear(state, b);
      else soltarPonta(state, b); // a Dranzer V2 antecipa a troca (D-254)
    }
    // ✕: segurar carrega, soltar investe. Avisa uma vez quando a carga enche (o render dá o "estalo").
    if (h.attack && !prev.comboAD) {
      const antes = b.attackCharge;
      b.attackCharge = Math.min(1, b.attackCharge + DT);
      if (antes < 1 && b.attackCharge === 1) {
        b.perfectWindow = CRITICAL.perfectWindow;
        state.events.push({ type: 'chargeFull', slot: b.slot });
      } else b.perfectWindow = Math.max(0, b.perfectWindow - DT);
    }
    // R2 segurado: acelera (D-149). Com a guarda alta não dá.
    const quer = h.acelera && !b.guard && b.exposta <= 0 ? (b.cansada ? TURBO.cansada : 1) : 0;
    const antes = b.turbo;
    b.turbo = quer > b.turbo ? Math.min(quer, b.turbo + DT / TURBO.enche) : Math.max(quer, b.turbo - DT / TURBO.esvazia);
    if (antes < 1 && b.turbo === 1) state.events.push({ type: 'turbo', slot: b.slot });
    b.critReady = Math.max(0, b.critReady - DT);
    if (prev.attack && !h.attack && !prev.comboAD) attack(state, b, inp.move);
    if (!h.attack && !h.defend) prev.comboAD = false;

    // ○: segurar defende; quanto mais tempo, mais firme.
    // Escudo quebrado não levanta até recarregar um pouco; parado, recarrega devagar.
    if (b.shieldBroken && b.shield >= SHIELD.minToRaise) b.shieldBroken = false;
    b.guard = Boolean(h.defend && !ad && !b.shieldBroken && b.exposta <= 0);
    erguerGuarda(b);
    b.guardCharge = b.guard ? Math.min(1, b.guardCharge + DT) : 0;
    if (!b.guard) b.shield = Math.min(1, b.shield + SHIELD.regen * DT);

    prev.attack = Boolean(h.attack);
    prev.defend = Boolean(h.defend);
    prev.jump = Boolean(h.jump);
    prev.dodge = Boolean(h.dodge);
  }
}

// A investida sempre vai na outra bey, mirando onde ela vai estar (antecipa até 0,5 s, pela curva da tigela). O direcional
// só corrige a mira em até ±25° para o lado que o jogador aponta; antes ele trocava o alvo
// e o ataque saía para qualquer lugar.
const AIM_BEND = (25 * Math.PI) / 180;

export function aimAt(state, b, move, speed) {
  const opp = other(state, b);
  move = comIma(b, opp, move);
  const p = pontoDeEncontro(b, opp, speed);
  const alvo = Math.atan2(p.y - b.y, p.x - b.x);
  const forca = Math.min(1, Math.hypot(move.x, move.y));
  if (forca < 0.25) return { x: Math.cos(alvo), y: Math.sin(alvo) };
  let desvio = Math.atan2(move.y, move.x) - alvo;
  desvio = Math.atan2(Math.sin(desvio), Math.cos(desvio));
  const a = alvo + Math.max(-AIM_BEND, Math.min(AIM_BEND, desvio)) * forca;
  return { x: Math.cos(a), y: Math.sin(a) };
}

function attack(state, b, move) {
  const charge = b.attackCharge;
  const perfeita = charge >= 1 && b.perfectWindow > 0;
  b.attackCharge = 0;
  b.perfectWindow = 0;
  if (b.dashCd > 0) return;
  if (perfeita) b.critReady = CRITICAL.hitWindow;
  const forca = armarInvestida(state, b, charge);
  const power = P.dashSpeed * (0.8 + 0.4 * b.atk) * (0.7 + 0.8 * charge) * (0.7 + 0.3 * forca);
  const d = aimAt(state, b, move, power);
  // A investida troca a direção em vez de somar: somada à velocidade de órbita, ela errava o alvo.
  const keep = Math.max(0, b.vx * d.x + b.vy * d.y);
  b.vx = d.x * (power + 0.5 * keep);
  b.vy = d.y * (power + 0.5 * keep);
  b.spin = Math.max(0, b.spin - P.dashSpinCost * (1 + charge));
  b.dashCd = P.dashCooldown;
  state.events.push({ type: 'attack', slot: b.slot, charge, perfeita, forca });
}

function jump(state, b, move) {
  if (noAr(b) || b.jumpCd > 0) return;
  b.air = P.jumpTime;
  b.jumpCd = P.jumpCooldown;
  const pisao = armarPisao(state, b, move);
  state.events.push({ type: 'jump', slot: b.slot, pisao });
}

function dodge(state, b, move) {
  if (b.dodgeCd > 0) return;
  const opp = other(state, b);
  let dx = opp.x - b.x;
  let dy = opp.y - b.y;
  const m = Math.hypot(dx, dy) || 1;
  dx /= m;
  dy /= m;
  // De lado em relação ao adversário; o direcional escolhe o lado (sem direcional, para a esquerda).
  const side = move.x * -dy + move.y * dx < 0 ? -1 : 1;
  const inteira = gastarFolego(state, b, ESTRATEGIA.custo.esquiva);
  const v = P.dodgeSpeed * (inteira ? 1 : ESTRATEGIA.fraca);
  b.vx += -dy * side * v;
  b.vy += dx * side * v;
  b.dodgeCd = P.dodgeCooldown;
  if (inteira) b.invuln = P.dodgeInvuln;
  state.events.push({ type: 'dodge', slot: b.slot });
}

// Caiu do pulo em cima da outra: o peso de quem cai empurra a de baixo para longe e a desequilibra.
function pisar(state, b, move) {
  const o = other(state, b);
  if (o.state !== 'active' || noAr(o)) return;
  const dx = o.x - b.x;
  const dy = o.y - b.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= (b.r + o.r) * (b.bote?.tipo === 'pisao' ? 1.7 : 1.05)) return;
  const guardava = o.guard;
  const { forca, extra } = resolverPisao(state, b, o);
  if (!forca) return;
  const nx = dist > 1e-6 ? dx / dist : 1;
  const ny = dist > 1e-6 ? dy / dist : 0;
  const ficou = !guardava && montar(state, b, o, dist, move); // fica em cima em vez de empurrar (D-151)
  const share = b.mass * b.kind.mass / (b.mass * b.kind.mass + o.mass * o.kind.mass);
  const empurrao = STOMP.push * 2 * share * (0.5 + 0.5 * Math.max(0, b.spin)) * (0.6 + 0.4 * forca);
  if (!ficou) {
    o.vx += nx * empurrao;
    o.vy += ny * empurrao;
    b.vx -= nx * empurrao * 0.3;
    b.vy -= ny * empurrao * 0.3;
  }
  inclinar(o, nx, ny, TILT.stomp * 2 * share);
  desequilibrar(state, o, 0.45 + 0.35 * forca, 'cima');
  if (guardava) quebrarEscudo(state, o);
  else o.spin -= STOMP.damage * 2 * share * forca + extra;
  state.events.push({ type: 'stomp', slot: b.slot, x: o.x, y: o.y, nx, ny });
}

function engineGear(state, b) {
  const rende = rendimentoDaMola(b); // a trava da base aberta na hora certa (D-254)
  b.egUsed = true;
  b.egCd = ENGINE_GEAR.cooldown;
  b.egDecay = ENGINE_GEAR.decayAfter;
  b.spin = Math.min(1, b.spin + (b.tipo === 'attack' ? ENGINE_GEAR.recoverAttack : ENGINE_GEAR.recover) * rende);
  usouMola(b);
  b.effects.push({ t: ENGINE_GEAR.seconds, fx: 'engine', speed: 1.3, dmgOut: 1.3 });
  const v = Math.hypot(b.vx, b.vy);
  const kick = P.maxSpeed * b.kind.cap * ENGINE_GEAR.arranque * rende;
  // Reversão (D-191): dá meia-volta na hora; se a outra vem atrás, vai direto nela.
  const G = ENGINE_GEAR.reverte;
  const o = state.beys[1 - b.slot];
  const d = Math.hypot(o.x - b.x, o.y - b.y) || 1;
  const [ox, oy] = [(o.x - b.x) / d, (o.y - b.y) / d];
  let [ux, uy] = v > 1 ? [-b.vx / v, -b.vy / v] : [Math.cos(b.angle), Math.sin(b.angle)];
  if (o.state === 'active' && (v <= 1 || ux * ox + uy * oy > G.mira)) [ux, uy] = [ox, oy];
  b.vx = ux * (0.6 * v + kick);
  b.vy = uy * (0.6 * v + kick);
  if (!(b.desvira > 0)) b.dir *= -1;
  b.desvira = G.dura;
  b.reverte = G.dura;
  state.events.push({ type: 'engineGear', slot: b.slot, rende });
}

// A pancada da engrenagem: quem estava perseguindo leva mais, porque vem de encontro.
function baterRevertendo(state, b, o, ux, uy, vinha) {
  if (!(b.reverte > 0) || o.state !== 'active') return;
  const G = ENGINE_GEAR.reverte;
  const k = vinha ? G.perseguida : 1;
  b.reverte = 0;
  if (o.guard) return;
  o.spin -= G.giro * k;
  o.vx += ux * G.empurra * k;
  o.vy += uy * G.empurra * k;
  erguer(o, G.levanta);
  desequilibrar(state, o, G.bambo * k, 'reversao');
  state.events.push({ type: 'reversao', slot: b.slot, alvo: o.slot, perseguida: vinha, x: o.x, y: o.y });
}

function soltarDoRumo(b, empurrao) {
  const S = PADRAO.solta;
  const f = empurrao / P.maxSpeed;
  if (f <= S.minimo || b.guard) return;
  const r = Math.hypot(b.x, b.y) || 1;
  b.vx += (-b.y / r) * b.dir * empurrao * S.leva;
  b.vy += (b.x / r) * b.dir * empurrao * S.leva;
  b.solta = Math.max(b.solta, Math.min(S.teto, S.base + S.forca * (f - S.minimo)));
}

function passarReversao(b, h) {
  if (!(b.reverte > 0) || (b.reverte -= h) > 0) return;
  b.reverte = 0;
  b.exposta = Math.max(b.exposta, ENGINE_GEAR.reverte.errou);
}

export const feraAtiva = (b) => b.effects.some((e) => e.fx === 'fera');

// A fera sai e paira em espírito sobre a bey: ataque, defesa, peso, resistência a KO, velocidade (e o teto
// do tipo) e stamina sobem juntos por FERA.seconds.
function summonFera(state, b) {
  const k = FERA.boost;
  b.special = 0;
  b.superUsed = false;
  b.chamouFera = true;
  b.effects.push({ t: FERA.seconds, fx: 'fera', mass: k, dmgOut: k, dmgIn: 1 / k, knockIn: 1 / k, speed: FERA.velocidade, sta: FERA.stamina, giro: FERA.giro });
  state.events.push({ type: 'fera', slot: b.slot, segundos: FERA.seconds });
}

function mods(b) {
  const m = { mass: 1, dmgIn: 1, dmgOut: danoDoEmbalo(b) * (1 + TURBO.dano * b.turbo), knockIn: 1, knockOut: 1, steal: 0, speed: Math.max(velocidadeDoEmbalo(b), 1 + TURBO.velocidade * b.turbo), sta: 1 };
  if (b.guard) {
    m.mass *= 1.8;
    m.knockIn *= 0.6 - 0.25 * b.guardCharge;
    // O escudo segura todo o desgaste do choque; quem bateu perde giro normalmente.
    m.dmgIn = 0;
  }
  if (b.invuln > 0) m.dmgIn = 0;
  forcaDoMecanismo(b, m);
  const pd = forcaDoPadrao(b);
  for (const k of Object.keys(pd)) m[k] *= pd[k];
  m.knockIn *= empurraoNaAncora(b);
  m.dmgIn *= 1 - 0.35 * b.ancora;
  if (donaDoCentro(b)) { // firme no meio: a de defesa aguenta e repele, a de resistência poupa giro (D-155)
    if (b.tipo === 'defense') { m.knockIn *= POSTURA.centro.firme; m.knockOut *= POSTURA.centro.repele; }
    else m.sta *= POSTURA.centro.poupa;
  }
  for (const e of b.sofre ? [...b.effects, b.sofre] : b.effects) { // `sofre`: o poder da fera do outro (D-148)
    m.mass *= e.mass ?? 1;
    m.dmgIn *= e.dmgIn ?? 1;
    m.dmgOut *= e.dmgOut ?? 1;
    m.knockIn *= e.knockIn ?? 1;
    m.knockOut *= e.knockOut ?? 1;
    m.steal += e.steal ?? 0;
    m.speed *= e.speed ?? 1;
    m.sta *= e.sta ?? 1;
  }
  return m;
}

function simulate(state, inputs, control) {
  const h = DT / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    const finishes = [];
    for (const b of state.beys) moveBey(state, b, h, control ? inputs[b.slot] ?? NEUTRAL_INPUT : null);
    const [a, b] = state.beys;
    if (isOnStage(a) && isOnStage(b)) collide(state, a, b, finishes);
    igualarGiro(state, h);
    for (const bey of state.beys) { wall(state, bey, finishes); naRocha(state, bey); }
    for (const bey of state.beys) {
      if (bey.state === 'active' && bey.spin <= 0) {
        finishes.push({ loser: bey.slot, finish: 'spin', left: bey.spin });
        bey.spin = 0;
        bey.state = 'stopped';
        bey.guard = false;
      }
    }
    state.hitCd = Math.max(0, state.hitCd - h);
    state.rubCd = Math.max(0, (state.rubCd ?? 0) - h);
    if (finishes.length && state.phase === 'battle') resolveFinish(state, finishes);
  }
}

const isOnStage = (b) => b.state !== 'out';

function moveBey(state, b, h, inp) {
  if (b.state === 'out') {
    b.x += b.vx * h;
    b.y += b.vy * h;
    b.angle += b.dir * 8 * h;
    return;
  }
  const spin = Math.max(0, b.spin);
  if (inp && b.volta) inp = { ...inp, move: guiaDaVolta(b, inp.move) }; // jogada para o canto: primeiro dá a volta (D-169)
  else if (inp && b.state === 'active') inp = { ...inp, move: comIma(b, other(state, b), inp.move) }; // ímã suave (D-199)
  const m = mods(b);
  const r = Math.hypot(b.x, b.y);
  const ux = r > 1e-6 ? b.x / r : 0;
  const uy = r > 1e-6 ? b.y / r : 0;
  const slope = bowlSlope(r);
  // 1) Gravidade na rampa: puxa para o fundo, mais forte perto da parede.
  const desce = b.solta > 0 && b.state === 'active' && !noAr(b) ? PADRAO.solta.rampa : 1; // solta, demora a descer para o meio (D-192)
  let ax = -GRAVITY * slope * ux * desce;
  let ay = -GRAVITY * slope * uy * desce;
  const speed0 = Math.hypot(b.vx, b.vy);
  // Quanto o jogador aponta para o fundo: é o mergulho, que tira a bey do círculo por mais rápida que venha (D-138).
  b.mergulho = inp ? Math.max(0, -(inp.move.x * ux + inp.move.y * uy)) : 0;
  if (b.state === 'active') {
    // A corda da mola vai acabando: mais forte no começo.
    const mola = 1 + ENGINE_GEAR.motor * ((b.effects.find((e) => e.fx === 'engine')?.t ?? 0) / ENGINE_GEAR.seconds);
    const cansa = b.cansada ? ESCOLA.cansada : { fwd: 1, drive: 1 };
    // Inclinada na rampa, a bola encosta uma parte maior da esfera: guiada pelo jogador, pega velocidade e contra-ataca.
    const agarra = b.ponta === 'bola' ? 1 + ESCOLA.bola * Math.min(1, r / (ESCOLA.bolaLonge * ARENA_RADIUS)) : 1;
    const tip = { ...b.tip, drive: b.tip.drive * mola * cansa.drive, fwd: b.tip.fwd * mola * cansa.fwd * (feraAtiva(b) ? FERA.velocidade : 1), mu: b.tip.mu * Math.sqrt(mola) * tracaoNaBorda(b, r) };
    tip.fwd *= tracaoNaBorda(b, r);
    // 2) Ponta: inclinada na rampa, empurra a bey de lado no sentido da rotação. Giro baixo inclina mais.
    const wobble = spin < BOWL.wobbleSpin ? ((BOWL.wobbleSpin - spin) / BOWL.wobbleSpin) * BOWL.wobbleTilt : 0;
    // Inclinação total: a da rampa (para fora) mais o desvio próprio da bey (D-053).
    const rampa = slope * (1 - b.bank) + wobble;
    const lx = ux * rampa + b.tx;
    const ly = uy * rampa + b.ty;
    const lm = Math.hypot(lx, ly);
    const tilt = Math.min(TILT.max, lm);
    const desvio = Math.hypot(b.tx, b.ty);
    // Desequilibrada, a ponta perde tração (raspa a borda no chão).
    const tracao = tip.mu * (b.sofre?.mu ?? 1) * GRAVITY * state.regras.atrito * (1 - TILT.loseGrip * Math.min(1, desvio / TILT.max));
    const lado = Math.min(tracao, tip.drive * spin * tilt * GRAVITY * (noAr(b) ? 0 : 1));
    // A ponta inclinada rola de lado em relação à inclinação, no sentido do giro: sem desvio é a órbita
    // de sempre; com desvio, a bey sai para onde foi empurrada.
    const px = lm > 1e-6 ? lx / lm : -uy;
    const py = lm > 1e-6 ? ly / lm : ux;
    ax += -py * lado * b.dir;
    ay += px * lado * b.dir;
    // A borda da ponta, girando no chão, empurra a bey para frente (também limitada pela tração).
    if (speed0 > 1 && !noAr(b)) {
      const frente = Math.min(tracao, tip.fwd * spin * GRAVITY + EMBALO.empurra * tracao * Math.min(1, b.embalo.valor)) + CORRIDA.empurra * b.corrida * GRAVITY + (TURBO.empurra * b.turbo + POSTURA.corre.empurra * b.corre) * tracao;
      ax += (b.vx / speed0) * frente;
      ay += (b.vy / speed0) * frente;
    }
    // Lançamento Impetuoso (D-138): inclinada, a bey corre reto para o fundo e o giroscópio desvia a trajetória aos
    // poucos, sempre para o mesmo lado. Quem parte do centro assim volta sempre a ele: é o traçado de pétalas.
    if (b.bank > 0.05 && !noAr(b) && speed0 > 1) {
      const desvia = b.dir * BANK.curva * Math.min(1, b.bank * 1.6) * h;
      const [cos, sin] = [Math.cos(desvia), Math.sin(desvia)];
      [b.vx, b.vy] = [b.vx * cos - b.vy * sin, b.vx * sin + b.vy * cos];
      // Energia para subir só até o limite: abaixo dela a ponta empurra, acima dela a bey se segura.
      const limite = Math.min(GRAVITY * bowlHeight(banca(b).sobe * ARENA_RADIUS), (P.maxSpeed * b.kind.cap * BANK.corre) ** 2 / 2);
      const falta = 1 - (speed0 ** 2 / 2 + GRAVITY * bowlHeight(r)) / limite;
      const f = b.assenta ? 0 : falta > 0 ? GRAVITY * BANK.empurra * 0.2 * b.bank * spin * Math.min(1, falta * 4) : -GRAVITY * BANK.segura * Math.min(1, -falta * 4) * Math.min(1, b.bank * 2);
      ax += (b.vx / speed0) * f;
      ay += (b.vy / speed0) * f;
    }
    // Excesso de voltas: a força centrífuga vence a aderência e abre o círculo até a borda.
    const passou = excesso(b) * (1 - b.mergulho);
    if (passou > 0 && r > 1 && !noAr(b)) {
      const vt = (b.vy * b.x - b.vx * b.y) / r;
      ax += ux * EMBALO.centrifuga * passou * (vt * vt / r);
      ay += uy * EMBALO.centrifuga * passou * (vt * vt / r);
    }
    // O giro desvia quem corre, sempre para o mesmo lado (D-189): por isso giros opostos se encontram de frente.
    if (speed0 > 120 && !noAr(b) && !b.assenta && b.tip.mu > 0 && !(passou > 0)) {
      const c = b.dir * PADRAO.curva * spin * h;
      const [cos, sin] = [Math.cos(c), Math.sin(c)];
      [b.vx, b.vy] = [b.vx * cos - b.vy * sin, b.vx * sin + b.vy * cos];
    }
    if (b.solta > 0 && !noAr(b)) {
      b.solta = Math.max(0, b.solta - h);
      const v = Math.hypot(b.vx, b.vy);
      if (v > 60 && r > 1) { // a trajetória se abre em volta do centro, para o lado do giro
        const falta = Math.atan2(b.vx * ux * b.dir + b.vy * uy * b.dir, -b.vx * uy * b.dir + b.vy * ux * b.dir);
        const c = Math.max(-1, Math.min(1, falta * 2)) * PADRAO.solta.roda * h;
        const [cos, sin] = [Math.cos(c), Math.sin(c)];
        [b.vx, b.vy] = [b.vx * cos - b.vy * sin, b.vx * sin + b.vy * cos];
      }
    }
    if (b.tipo === 'attack' && inp && !noAr(b) && !b.guard && !b.cansada && speed0 > 1 && speed0 < PADRAO.inquieta.vel * P.maxSpeed) {
      ax += (b.vx / speed0) * PADRAO.inquieta.empurra * GRAVITY * spin;
      ay += (b.vy / speed0) * PADRAO.inquieta.empurra * GRAVITY * spin;
    }
    // Vento do cenário (terraço): empurra quem está no chão, como uma força própria (tem teto).
    const vento = state.regras.vento;
    if (vento && !noAr(b)) {
      ax += vento.x;
      ay += vento.y;
    }
    // 4) Jogador guia a bey: uma parte empurra (com teto na tração da ponta) e o resto curva a
    // trajetória para o lado do comando, sem ganhar velocidade: arco, não zigue-zague (D-032).
    if (inp && !noAr(b) && !b.congelada && !presa(b)) {
      const manda = b.solta > 0 ? PADRAO.solta.manda : 1; // jogada para longe, demora a obedecer
      const f = Math.max(CORRIDA.arranca * GRAVITY, tracao * agarra * (0.6 + 0.6 * b.vel)) * (0.4 + 0.6 * spin) * (b.guard ? 0.4 : 1) * m.speed * manda;
      ax += inp.move.x * f * MOTION.steerPush;
      ay += inp.move.y * f * MOTION.steerPush;
      const forca = Math.min(1, Math.hypot(inp.move.x, inp.move.y));
      if (forca > 0.1 && speed0 > 1) {
        const lado = (b.vx * inp.move.y - b.vy * inp.move.x) / (speed0 * forca);
        const giro = Math.max(-1, Math.min(1, lado)) * MOTION.steerRate * b.leme * lemeDoMecanismo(b) * manda * comandoQueSobra(b) * (b.sofre?.vira ?? 1) * (b.terreno?.vira ?? 1) * (1 + (EMBALO.desce + EMBALO.mergulho * Math.min(1, b.embalo.valor)) * b.mergulho) * forca * (0.4 + 0.6 * spin) * h;
        const cos = Math.cos(giro);
        const sin = Math.sin(giro);
        [b.vx, b.vy] = [b.vx * cos - b.vy * sin, b.vx * sin + b.vy * cos];
      }
    }
  }
  // 3) Atrito contra o piso. Parada e com a rampa puxando menos que o atrito, a bey não se mexe
  // (atrito estático); sem isso ela "rastejava" alguns mm/s a cada subpasso.
  const slide = (b.state === 'active' ? b.tip.slide * (b.guard ? 2 : 1) : BOWL.stoppedSlide) * GRAVITY * state.regras.atrito;
  if (b.state !== 'active' && speed0 <= slide * h && GRAVITY * slope <= slide) {
    b.vx = 0;
    b.vy = 0;
    return;
  }
  if (speed0 > 1e-6 && !noAr(b)) {
    const freio = Math.min(slide, speed0 / h);
    ax -= (b.vx / speed0) * freio;
    ay -= (b.vy / speed0) * freio;
  }
  // Teto do tipo: a força própria não leva a bey acima dele (pode mudar a direção, não ganhar
  // velocidade); o excesso que veio de choque ou investida decai com meia-vida curta.
  const alcance = b.kind.cap + Math.max(0, CORRIDA.teto - b.kind.cap) * b.corrida;
  const lado = r > 0.3 * ARENA_RADIUS ? (aFavor(b) ? 1 : PADRAO.corre) : 1;
  const teto = P.maxSpeed * alcance * m.speed * state.regras.corre * lado;
  // Corrida em círculos (D-166): enche enquanto o direcional leva a bey em volta do centro, no sentido em que ela já vai.
  const leva = inp && !noAr(b) && !b.guard && r > 1 ? ((b.x * inp.move.y - b.y * inp.move.x) / r) * Math.sign(b.x * b.vy - b.y * b.vx) : 0;
  b.roda = leva > 0.35 && b.turbo < 0.05 && !b.volta && r > 0.3 * ARENA_RADIUS && b.state === 'active' ? b.roda + h : 0;
  if (b.roda > RECUPERA.espera && b.spin < RECUPERA.abaixo && b.recuperou < RECUPERA.teto) {
    const ganha = RECUPERA.porSegundo * Math.min(1, Math.hypot(b.vx, b.vy) / (0.5 * P.maxSpeed)) * h;
    if (b.roda - h <= RECUPERA.espera) state.events.push({ type: 'recupera', slot: b.slot });
    b.spin += ganha;
    b.recuperou += ganha;
  }
  b.corrida = Math.max(0, Math.min(1, b.corrida + (leva > 0.35 ? h / CORRIDA.enche[b.tipo] : -h / CORRIDA.esvazia)));
  const antes = Math.hypot(b.vx, b.vy);
  b.vx += ax * h;
  b.vy += ay * h;
  if (!noAr(b)) {
    // Lançada inclinada, a dona do centro assenta nele; guiando para longe, solta (D-155).
    const guiada = inp && Math.hypot(inp.move.x, inp.move.y) > 0.3;
    // Defesa e resistência se plantam no centro quando guiadas para ele (D-190).
    const paraFora = guiada && inp.move.x * b.x + inp.move.y * b.y > 0.2 * r;
    const firma = b.state === 'active' && !b.bote && !(b.solta > 0) && guiada && !paraFora && r < PADRAO.ate * ARENA_RADIUS ? PADRAO.planta[b.tipo] ?? 0 : 0;
    const k = Math.exp(-(BOWL.drag * (b.solta > 0 ? PADRAO.solta.arrasto : 1) / (state.regras.corre * (b.sofre?.speed ?? 1)) ** 2 + (b.assenta && !guiada && b.state === 'active' ? BANK.assenta : 0) + firma) * h);
    b.vx *= k;
    b.vy *= k;
  }
  if (b.state === 'active') {
    const depois = Math.hypot(b.vx, b.vy);
    const limite = Math.max(teto, antes);
    let alvo = depois > limite ? limite : depois;
    if (alvo > teto) alvo = teto + (alvo - teto) * Math.exp((-Math.LN2 / MOTION.excessHalfLife) * h);
    if (depois > 1e-6 && alvo < depois) {
      b.vx *= alvo / depois;
      b.vy *= alvo / depois;
    }
  }
  const speed = Math.hypot(b.vx, b.vy);
  const cap = P.maxSpeed * 1.5;
  if (speed > cap) {
    b.vx *= cap / speed;
    b.vy *= cap / speed;
  }
  b.x += b.vx * h;
  b.y += b.vy * h;
  if (b.state === 'active') {
    // Peso gasta giro e ponta de mais tração também (defesa perde para resistência na Parada).
    const desgaste = (0.6 + b.tip.mu) * (0.85 + 0.05 * (1 + 9 * b.peso)) * b.egDecay;
    // O giro endireita o eixo (efeito giroscópico): quanto mais giro, mais rápido o desvio some.
    const endireita = Math.exp(-TILT.recover * aprumoDoMecanismo(b) * (0.2 + spin) * h);
    b.tx *= endireita;
    b.ty *= endireita;
    // Inclinada, a borda raspa o chão e gasta giro.
    b.spin -= TILT.scrape * Math.hypot(b.tx, b.ty) * h;
    b.bank *= Math.exp((-Math.LN2 / banca(b).halfLife) * h);
    // Guiar de lado, em volta do centro, desfaz a flor: ela não prende ninguém do começo ao fim (D-155).
    if (inp && b.bank > 0.05 && r > 1) b.bank *= Math.exp(-BANK.sai * Math.max(0, Math.abs(inp.move.x * uy - inp.move.y * ux) - 0.4) * h);
    b.egCd = Math.max(0, b.egCd - h);
    passarReversao(b, h);
    const correndo = P.gastoParada + P.gastoCorrendo[b.tipo] * Math.min(1.3, Math.hypot(b.vx, b.vy) / P.maxSpeed);
    b.spin = Math.min(1, b.spin + b.effects.reduce((g, e) => g + (e.giro ?? 0), 0) * h);
    const queima = b.turbo > 0 ? TURBO.gasto[0] + (TURBO.gasto[1] - TURBO.gasto[0]) * b.turbo : 1;
    b.spin -= ((P.spinDecay * queima * correndo * (1.4 - 0.55 * b.sta) * desgaste * state.regras.giro) / m.sta + (b.guard ? P.guardDrain : 0)) * h;
    const atras = b.chamouFera || state.phaseTicks * DT < FERA.atras[2] ? 0 : Math.min(1, Math.max(0, (state.beys[1 - b.slot].spin - b.spin) / FERA.atras[1]));
    b.special = Math.min(1, b.special + P.specialPassive * (1 + FERA.atras[0] * atras) * h);
    b.dashCd = Math.max(0, b.dashCd - h);
    b.jumpCd = Math.max(0, b.jumpCd - h);
    b.dodgeCd = Math.max(0, b.dodgeCd - h);
    b.invuln = Math.max(0, b.invuln - h);
    if (b.alto > 0 || b.vz > 0) {
      b.vz -= GRAVITY * h;
      b.alto += b.vz * h;
      if (b.alto <= 0) {
        b.alto = 0;
        const queda = -b.vz;
        if (queda > 200) { b.spin -= custoDaQueda(b, feraDaBey(state.defs[b.slot].id), queda); quicar(b); }
        b.vz = queda > GOLPE.subida * 0.4 ? queda * GOLPE.quica : 0;
        state.events.push({ type: 'land', slot: b.slot, queda });
      }
    }
    if (b.air > 0) {
      b.air = Math.max(0, b.air - h);
      if (b.air === 0) {
        b.spin -= QUEDA.pulo;
        state.events.push({ type: 'land', slot: b.slot });
        pisar(state, b, inp?.move ?? NEUTRAL_INPUT.move);
      }
    }
    if (state.phase === 'battle') {
      const fez = seguirTracado(b, h, Boolean(inp) && Math.hypot(inp.move.x, inp.move.y) > 0.3);
      // O traçado é de quem guia, não do lançamento (D-155): a pétala guiada vira flor, e a volta guiada sai dela.
      if (fez === 'petala' && inp && Math.hypot(inp.move.x, inp.move.y) > 0.3) b.bank = Math.max(b.bank, BANK.guiada);
      else if (fez === 'volta') b.bank *= 0.3;
      seguirPadrao(state, b, state.beys[1 - b.slot], fez, h);
      if (fez) state.events.push({ type: 'embalo', slot: b.slot, traco: fez, valor: b.embalo.valor });
    }
    const antes = feraAtiva(b);
    b.effects = b.effects.filter((e) => (e.t -= h) > 0);
    if (antes && !feraAtiva(b)) state.events.push({ type: 'feraEnd', slot: b.slot });
  }
  b.angle += b.dir * (6 + 60 * spin) * h;
}

// De PONTAS.piso (entre duas pontas) a 1 (a ponta pegou em cheio), vezes o quanto o anel é agressivo.
export function pontaEmCheio(b, direcao) {
  const fase = Math.cos(b.anel.pontas * (direcao - b.angle));
  return (PONTAS.piso + (1 - PONTAS.piso) * Math.max(0, fase) ** 2) * Math.max(0, b.spin) * b.atk;
}

// A pancada em cheio joga para cima (rampa) ou contra o piso (ponta reta), além de para trás.
function jogar(state, quem, alvo, cheio, forca, ux, uy) {
  const f = Math.min(1, cheio * Math.min(1, forca / 1.4)) * Math.abs(quem.anel.vertical);
  if (f < GOLPE.minimo || alvo.state !== 'active') return 1;
  const massa = Math.min(1.25, (quem.mass * quem.kind.mass) / (alvo.mass * alvo.kind.mass));
  const segura = Math.min(1, mods(alvo).knockIn);
  const sobe = quem.anel.vertical > 0;
  // O lado que levou a pancada sobe com a rampa e desce com a ponta reta.
  const lado = sobe ? 1 : -1;
  inclinar(alvo, ux * lado, uy * lado, GOLPE.inclina * f * segura);
  if (sobe) alvo.vz = Math.max(alvo.vz, GOLPE.subida * Math.sqrt(f * massa) * segura);
  else alvo.spin -= GOLPE.prensa * f * segura;
  state.events.push({ type: sobe ? 'upper' : 'smash', slot: quem.slot, alvo: alvo.slot, forca: f });
  desequilibrar(state, alvo, f * segura, sobe ? 'baixo' : 'cima');
  return 1 + ((sobe ? GOLPE.danoUpper : GOLPE.danoSmash) - 1) * f;
}

function collide(state, a, b, finishes) {
  // Uma bey no ar passa por cima da outra (é para isso que serve o pulo).
  if (a.air > 0 || b.air > 0 || Math.abs(a.alto - b.alto) > 25) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minD = a.r + b.r;
  if (dist >= minD || dist === 0) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const ma_ = mods(a);
  const mb_ = mods(b);
  const ma = a.mass * a.kind.mass * ma_.mass;
  const mb = b.mass * b.kind.mass * mb_.mass;
  const tot = ma + mb;
  const overlap = minD - dist;
  a.x -= nx * overlap * (mb / tot);
  a.y -= ny * overlap * (mb / tot);
  b.x += nx * overlap * (ma / tot);
  b.y += ny * overlap * (ma / tot);

  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  // Só encostando (sem velocidade de aproximação): o atrito das bordas girando tira giro, empurra uma
  // para longe da outra pelo giro e solta faísca. Escudo levantado gasta por tempo de contato (D-048).
  if (vn >= 0) return raspar(state, a, b, nx, ny, ma, mb, tot, ma_, mb_);
  const impact = -vn;
  // Lado do golpe (D-053), com as velocidades de ANTES do empurrão (medir depois invertia o lado).
  // n aponta de A para B: para B, o golpe vem pelas costas se B já andava na direção de n.
  const lado_ = (x, ux, uy) => {
    const v = Math.hypot(x.vx, x.vy);
    return v > 60 ? (x.vx * ux + x.vy * uy) / v : 0;
  };
  const cA = lado_(a, -nx, -ny);
  const cB = lado_(b, nx, ny);
  baterRevertendo(state, a, b, nx, ny, cB < -0.3);
  baterRevertendo(state, b, a, -nx, -ny, cA < -0.3);
  // Crítico: quem tem a investida perfeita armada e bate de frente no outro (D-040).
  const deFrente = (x, ux, uy) => {
    const v = Math.hypot(x.vx, x.vy);
    return v > 1 && (x.vx * ux + x.vy * uy) / v >= CRITICAL.minAlign;
  };
  // ...e no ponto certo: empurrando o alvo para fora, rumo à parede e aos bolsos.
  const paraFora = (alvo, ux, uy) => {
    const r = Math.hypot(alvo.x, alvo.y);
    return r > 1 && (alvo.x * ux + alvo.y * uy) / r >= CRITICAL.minOutward;
  };
  const critA = a.critReady > 0 && deFrente(a, nx, ny) && paraFora(b, nx, ny);
  const critB = b.critReady > 0 && deFrente(b, -nx, -ny) && paraFora(a, -nx, -ny);
  if (critA) a.critReady = 0;
  if (critB) b.critReady = 0;
  const sr = (Math.max(0, a.spin) + Math.max(0, b.spin)) / 2;
  // Mesmo sentido: as superfícies se chocam de frente, mais recuo. Oposto: menos recuo e o giro se equaliza.
  const same = a.dir === b.dir;
  const j = ((1 + P.restitution) * impact) / (1 / ma + 1 / mb);
  // O recuo do giro cresce com a força do choque: toque leve afasta pouco, pancada afasta muito.
  const forca = Math.min(2.5, Math.max(0.3, impact / P.strongImpact));
  const repel = P.repel * sr * (same ? 1.3 : 0.8) * forca;
  const rumo = Math.atan2(ny, nx);
  const [pA, pB] = [pontaEmCheio(a, rumo), pontaEmCheio(b, rumo + Math.PI)];
  const smashA = 1 + PONTAS.forca * (pB + 2 * a.anel.recuo * PONTAS.volta * pA); // o que A recebe
  const smashB = 1 + PONTAS.forca * (pA + 2 * b.anel.recuo * PONTAS.volta * pB);
  // Recuo próprio pelo tipo (ataque se joga mais, defesa absorve), BEY_BEHAVIOR.md.
  // No crítico, o recuo do tipo e a defesa segurada do alvo quase não protegem.
  const recuo = (x, m, crit) => (crit ? Math.max(1, x.kind.recoil) * Math.max(0.8, m.knockIn) * CRITICAL.knock : x.kind.recoil * m.knockIn);
  let knockA = (1.3 - 0.6 * a.rko) * recuo(a, ma_, critB) * mb_.knockOut;
  let knockB = (1.3 - 0.6 * b.rko) * recuo(b, mb_, critA) * ma_.knockOut;
  if (critA) knockA *= CRITICAL.selfKnock;
  if (critB) knockB *= CRITICAL.selfKnock;
  // Teto físico do empurrão: a parte do impulso que cabe a cada um (j/m, conservação do momento) mais
  // um empurrão normal do giro. No crítico, o giro no ponto certo rende até CRITICAL.pushShare vezes essa
  // parte. Antes o crítico multiplicava tudo e jogava a defesa a ~3,5 m/s, mais rápido do que o ataque
  // chegou: energia do nada (achado do playtest, D-043).
  const giroMax = P.repel * sr * 1.3;
  // Bater por trás em quem corre inclinado faz tropeçar; bater com a borracha joga mais longe (D-151).
  const [trasA, trasB] = [pelasCostas(a, cA, forca), pelasCostas(b, cB, forca)];
  const [borA, borB] = [pegaBorracha(a), pegaBorracha(b)];
  const maisA = (1 + POSTURA.costas.empurra * trasA) * (1 + POSTURA.borracha.empurra * borB);
  const maisB = (1 + POSTURA.costas.empurra * trasB) * (1 + POSTURA.borracha.empurra * borA);
  const tetoA = (j / ma) * (critB ? CRITICAL.pushShare : 1) + giroMax * smashA;
  const tetoB = (j / mb) * (critA ? CRITICAL.pushShare : 1) + giroMax * smashB;
  const pushA = maisA * Math.min(tetoA, (j / ma + repel * smashA * (mb / tot) * 2) * knockA);
  const pushB = maisB * Math.min(tetoB, (j / mb + repel * smashB * (ma / tot) * 2) * knockB);
  // O choque inclina o eixo de quem foi empurrado, na direção do empurrão.
  // Investida, crítico, borracha e tropeço juntos passavam de 6 m/s (achado do playtest, D-208).
  const TETO = P.maxSpeed * 2.4;
  inclinar(a, -nx, -ny, TILT.perHit * Math.min(1, pushA / P.maxSpeed));
  inclinar(b, nx, ny, TILT.perHit * Math.min(1, pushB / P.maxSpeed));
  jogadaParaOCanto(state, a, pushA);
  jogadaParaOCanto(state, b, pushB);
  soltarDoRumo(a, pushA);
  soltarDoRumo(b, pushB);
  a.vx -= nx * pushA;
  a.vy -= ny * pushA;
  b.vx += nx * pushB;
  b.vy += ny * pushB;
  for (const x of [a, b]) { const v = Math.hypot(x.vx, x.vy); if (v > TETO) { x.vx *= TETO / v; x.vy *= TETO / v; } }
  contraAtacar(state, a, b, nx, ny, impact);
  contraAtacar(state, b, a, -nx, -ny, impact);
  // A ponta também arrasta de lado, no sentido em que gira.
  const ladoB = PONTAS.lado * repel * (smashB - 1) * (ma / tot) * a.dir;
  const ladoA = PONTAS.lado * repel * (smashA - 1) * (mb / tot) * b.dir;
  b.vx -= ny * ladoB;
  b.vy += nx * ladoB;
  a.vx += ny * ladoA;
  a.vy -= nx * ladoA;

  // Os atributos pesam pouco: bey forte ajuda, mas não decide (D-142).
  const base = impact * P.hitDamage + P.contactDamage * sr;
  const sameMul = same ? 1 : 0.85;
  let dmgA = (base * (0.8 + 0.4 * b.atk)) / (0.8 + 0.4 * a.def) * mb_.dmgOut * ma_.dmgIn * sameMul;
  let dmgB = (base * (0.8 + 0.4 * a.atk)) / (0.8 + 0.4 * b.def) * ma_.dmgOut * mb_.dmgIn * sameMul;
  // Força do golpe (D-053): a parte da massa de quem bate e o giro dele (a velocidade já está no impacto).
  // O peso do giro é moderado: maior, ele virava bola de neve (quem perde giro primeiro bate cada vez
  // mais fraco e perde sempre), como o playtest mostrou.
  const forca_ = (x, mx) => (2 * mx / tot) * (0.75 + 0.25 * Math.max(0, x.spin));
  dmgB *= forca_(a, ma);
  dmgA *= forca_(b, mb);
  dmgA *= cA > 0 ? 1 + HIT_ANGLE.back * cA : 1 - HIT_ANGLE.front * -cA;
  dmgB *= cB > 0 ? 1 + HIT_ANGLE.back * cB : 1 - HIT_ANGLE.front * -cB;
  if (cA < 0 && cB < 0) {
    // De frente: as duas sentem parecido.
    const k = HIT_ANGLE.share * Math.min(-cA, -cB);
    const media = (dmgA + dmgB) / 2;
    dmgA += (media - dmgA) * k;
    dmgB += (media - dmgB) * k;
  }
  // Quem bateu por trás quase não sente.
  if (trasB) { dmgA *= 1 - POSTURA.costas.volta * trasB; dmgB += tropecar(state, a, b, trasB, nx, ny); }
  if (trasA) { dmgB *= 1 - POSTURA.costas.volta * trasA; dmgA += tropecar(state, b, a, trasA, -nx, -ny); }
  const travam = cA < -0.5 && cB < -0.5 && !critA && !critB && podeDisputar(state, impact);
  const [golpeA, golpeB] = [resolverChoque(state, a, b, impact), resolverChoque(state, b, a, impact)];
  dmgB *= golpeA.dano * golpeB.volta;
  dmgA *= golpeB.dano * golpeA.volta;
  const quente = Math.max(danoDaFase(state), naReta(state) ? ESTRATEGIA.danoReta : 1);
  dmgA *= quente;
  dmgB *= quente;
  if (semLeitor(a)) { dmgA *= ESTRATEGIA.semLeitor.dano; dmgB *= ESTRATEGIA.semLeitor.volta; }
  if (semLeitor(b)) { dmgB *= ESTRATEGIA.semLeitor.dano; dmgA *= ESTRATEGIA.semLeitor.volta; }
  dmgA *= olhoDoFuracao(a);
  dmgB *= olhoDoFuracao(b);
  dmgA *= tigelaSolta(a, b);
  dmgB *= tigelaSolta(b, a);
  if (critB) dmgA *= CRITICAL.damage;
  if (critA) dmgB *= CRITICAL.damage;
  // Contato limpo no crítico: quem acertou sente menos o choque.
  if (critA) dmgA *= CRITICAL.selfDamage;
  if (critB) dmgB *= CRITICAL.selfDamage;
  if (impact > P.hitEventImpact) {
    if (impact > P.strongImpact) for (const x of [a, b]) x.corrida *= CORRIDA.pancada;
    a.roda = b.roda = 0;
    dmgA *= pancadaNoBambo(state, a, impact / P.maxImpact);
    dmgB *= pancadaNoBambo(state, b, impact / P.maxImpact);
    dmgB *= jogar(state, a, b, pA, forca, nx, ny);
    dmgA *= jogar(state, b, a, pB, forca, -nx, -ny);
  }
  // O escudo absorve o choque e perde vida pela força dele (crítico tira em dobro).
  if (a.guard && !golpeB.aparou) baterNoEscudo(state, a, impact, critB);
  if (b.guard && !golpeA.aparou) baterNoEscudo(state, b, impact, critA);
  for (const [quem, crit] of [[a, critA], [b, critB]]) {
    if (crit) state.events.push({ type: 'critical', slot: quem.slot, impact, x: a.x + nx * a.r, y: a.y + ny * a.r });
  }
  dmgA += golpeB.extra * (critB ? CRITICAL.damage : 1);
  dmgB += golpeA.extra * (critA ? CRITICAL.damage : 1);
  if (a.state === 'active') a.spin -= dmgA;
  if (b.state === 'active') b.spin -= dmgB;
  if (ma_.steal && a.state === 'active') a.spin = Math.min(1, a.spin + dmgB * ma_.steal);
  if (mb_.steal && b.state === 'active') b.spin = Math.min(1, b.spin + dmgA * mb_.steal);
  if (!same && impact > P.equalizeImpact && a.state === 'active' && b.state === 'active' && !semLeitor(a.spin > b.spin ? b : a)) { // quem largou o controle não ganha giro de graça
    // Só em rotação oposta; quem recebe aproveita conforme o "life after death" do tipo.
    const transfer = (a.spin - b.spin) * (P.equalization + POSTURA.borracha.passa * Math.max(borA, borB)); // a borracha passa mais giro
    a.spin -= transfer * (transfer < 0 ? a.kind.lad : 1);
    b.spin += transfer * (transfer > 0 ? b.kind.lad : 1);
  }
  a.special = Math.min(1, a.special + impact * P.specialPerImpact);
  b.special = Math.min(1, b.special + impact * P.specialPerImpact);

  if (impact > P.hitEventImpact && state.hitCd <= 0) {
    state.hitCd = 0.06;
    // A pancada gasta o embalo das duas; quem vinha embalado aparece no evento.
    const embalo = [gastarEmbalo(a), gastarEmbalo(b)];
    for (const x of [a, b]) x.bank *= BANK.hit;
    state.events.push({ type: 'hit', impact, x: a.x + nx * a.r, y: a.y + ny * a.r, nx, ny, empurrao: [pushA, pushB], embalo, ponta: Math.max(pA, pB) });
    if (podeDuelar(state, impact)) comecarDuelo(state);
    else if (travam && a.state === 'active' && b.state === 'active') comecarDisputa(state, nx, ny);
  } else if (impact <= P.hitEventImpact && state.rubCd <= 0) {
    // Toque leve: sem estrondo, mas solta faísca (D-048).
    state.rubCd = P.rubSparkCooldown;
    state.events.push({ type: 'contato', x: a.x + nx * a.r, y: a.y + ny * a.r, nx, ny, forca: sr });
  }
}

// Até onde a bey inclinada sobe: pétalas para ponta larga, banking para fina e bola.
const banca = (b) => (b.ponta === 'sharp' || b.ponta === 'bola' ? BANK.centro : BANK);

// Giro oposto colado: a mais rápida passa giro para a mais lenta até igualar, e nunca passa do ponto (D-145).
function igualarGiro(state, h) {
  const [a, b] = state.beys;
  if (a.dir === b.dir || a.state !== 'active' || b.state !== 'active' || noAr(a) || noAr(b)) return;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d = Math.hypot(dx, dy) || 1;
  const perto = d / (a.r + b.r);
  // Devagar e no fundo, as duas engatam e rodam lado a lado; quem investe ou foge arranca fácil.
  if (perto < ESCOLA.engata.ate && Math.hypot(b.vx - a.vx, b.vy - a.vy) < ESCOLA.engata.vel && Math.hypot(a.x + b.x, a.y + b.y) / 2 < ESCOLA.grudaRaio * ARENA_RADIUS) {
    const f = ESCOLA.engata.puxa * h / 2;
    a.vx += (dx / d) * f;
    a.vy += (dy / d) * f;
    b.vx -= (dx / d) * f;
    b.vy -= (dy / d) * f;
  }
  if (perto > ESCOLA.igualaPerto) return;
  const [forte, fraca] = a.spin > b.spin ? [a, b] : [b, a];
  if (semLeitor(fraca)) return;
  const dif = forte.spin - fraca.spin;
  const passa = Math.min((dif / 2) * ESCOLA.iguala * h, ESCOLA.igualaTeto - fraca.igualou);
  if (passa <= 0) return;
  fraca.igualou += passa;
  forte.spin -= passa;
  fraca.spin += passa * fraca.kind.lad;
}

function raspar(state, a, b, nx, ny, ma, mb, tot, ma_, mb_) {
  const h = DT / SUBSTEPS;
  const sr = (Math.max(0, a.spin) + Math.max(0, b.spin)) / 2;
  const same = a.dir === b.dir;
  // Empurrão do giro, dividido pela massa como no choque (a mais leve se afasta mais).
  // Giros opostos engrenam e rodam coladas no fundo; iguais se jogam para longe.
  const noFundo = Math.hypot(a.x + b.x, a.y + b.y) / 2 < ESCOLA.grudaRaio * ARENA_RADIUS;
  const push = P.repel * sr * (same ? 1.3 : noFundo ? 0.8 * ESCOLA.gruda : 0.8) * P.rubPush;
  a.vx -= nx * push * (mb / tot);
  a.vy -= ny * push * (mb / tot);
  b.vx += nx * push * (ma / tot);
  b.vy += ny * push * (ma / tot);
  const perda = P.rubDamage * sr * h;
  for (const [x, m] of [[a, ma_], [b, mb_]]) {
    if (x.state !== 'active') continue;
    if (x.guard) gastarEscudo(state, x, SHIELD.contactWear * h);
    else x.spin -= perda * m.dmgIn;
  }
  if (state.rubCd <= 0) {
    state.rubCd = P.rubSparkCooldown;
    state.events.push({ type: 'contato', x: a.x + nx * a.r, y: a.y + ny * a.r, nx, ny, forca: sr });
  }
}

function quebrarEscudo(state, b) {
  b.shield = 0;
  b.shieldBroken = true;
  b.guard = false;
  b.guardCharge = 0;
  state.events.push({ type: 'shieldBreak', slot: b.slot, x: b.x, y: b.y });
}

function gastarEscudo(state, b, quanto) {
  b.shield -= quanto;
  if (b.shield > 0) return;
  quebrarEscudo(state, b);
}

function baterNoEscudo(state, b, impact, critico) {
  // Até perHit por pancada (duas fortes quebram); qualquer toque gasta um pouco (D-048).
  b.shield -= SHIELD.perHit * Math.max(0.06, Math.min(1, impact / P.strongImpact)) * (critico ? 2 : 1);
  if (b.shield > 0) return;
  quebrarEscudo(state, b);
}

function angleDiff(a, b) {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

function wall(state, b, finishes) {
  if (!isOnStage(b)) return;
  const d = Math.hypot(b.x, b.y);
  if (d + b.r <= ARENA_RADIUS) return;
  const nx = b.x / d;
  const ny = b.y / d;
  const vOut = b.vx * nx + b.vy * ny;
  if (vOut > 0) {
    const ang = Math.atan2(b.y, b.x);
    const { ringOut } = state.regras;
    // Primeiro se cansa, depois se joga para fora (D-142): firme, a bey não sai com um empurrão; fraca, sai mais fácil.
    const preso = (de, ate) => Math.max(0, Math.min(1, (b.spin - de) / (ate - de)));
    const saida = state.regras.saida * (1 + P.firmeNoPrato * preso(0.5, 0.8) * (1 - excesso(b)) - P.fracaNoPrato * (1 - preso(0.2, 0.5)))
      * (feraAtiva(b) ? FERA.velocidade : 1) * (1 + TURBO.saida * b.turbo); // a pressa da fera não joga a própria bey para fora (D-147)
    // Num bolso não há parede que segure a força centrífuga: quem passou do ponto nas voltas sai por ali.
    const solta = Math.abs(b.vy * nx - b.vx * ny) * EMBALO.escapa * excesso(b) * (1 - b.mergulho);
    // Parede alta (sem ring out): bolso e borda viram parede.
    const pocket = ringOut && POCKETS.some((p) => angleDiff(ang, p) < POCKET_HALF_WIDTH);
    if (ringOut && ((pocket && vOut + solta > P.pocketOutSpeed * saida) || vOut > P.rimOutSpeed * saida)) {
      b.state = 'out';
      finishes.push({ loser: b.slot, finish: 'ringout' });
      state.events.push({ type: 'ringout', slot: b.slot });
      return;
    }
    b.vx -= (1 + P.wallRestitution) * vOut * nx;
    b.vy -= (1 + P.wallRestitution) * vOut * ny;
    if (b.state === 'active') b.spin -= vOut * P.wallDamage * (feraAtiva(b) ? FERA.parede : 1);
    if (vOut > P.wallEventSpeed) state.events.push({ type: 'wall', slot: b.slot, impact: vOut, x: b.x + nx * b.r, y: b.y + ny * b.r });
    ricochete(state, b, vOut, nx, ny);
  }
  const k = (ARENA_RADIUS - b.r) / d;
  b.x *= k;
  b.y *= k;
}

const FINISH_PRIORITY = { ringout: 2, spin: 1 };

function resolveFinish(state, finishes) {
  const losers = new Set(finishes.map((f) => f.loser));
  if (losers.size > 1) {
    // As duas pararam no mesmo subpasso: perde a que passou mais do zero, isto é, a que parou antes.
    const [x, y] = finishes;
    if (finishes.length === 2 && x.finish === 'spin' && y.finish === 'spin' && x.left !== y.left) {
      const loser = x.left < y.left ? x.loser : y.loser;
      return setPending(state, loser === 0 ? 2 : 1, 'spin');
    }
    return setPending(state, 0, 'draw');
  }
  const f = finishes.reduce((best, x) => (FINISH_PRIORITY[x.finish] > FINISH_PRIORITY[best.finish] ? x : best));
  setPending(state, f.loser === 0 ? 2 : 1, f.finish);
}

function decide(state) {
  const [a, b] = state.beys;
  if (Math.abs(a.spin - b.spin) < 0.01) setPending(state, 0, 'draw');
  else setPending(state, a.spin > b.spin ? 1 : 2, 'decision');
}

function setPending(state, winner, finish) {
  state.pending = { winner, finish };
  state.phase = 'finishing';
  state.phaseTicks = 0;
  state.events.push({ type: 'finish', winner, finish });
}

function endRound(state) {
  const { winner, finish } = state.pending;
  const { alvo, pontos: tabela } = state.partida;
  const pontos = !winner ? 0 : tabela ? tabela[finish] ?? 1 : 1;
  if (winner && !state.treino) state.wins[winner - 1] += pontos;
  state.rounds.push({ winner, finish, pontos });
  if (state.wins[0] >= alvo) state.winner = 1;
  else if (state.wins[1] >= alvo) state.winner = 2;
  state.phase = 'roundOver';
  state.phaseTicks = 0;
  state.events.push({ type: 'roundEnd', winner, finish, pontos, wins: [...state.wins] });
}
