// A luta esquenta e pode virar (D-206). As fases seguem o giro, e não o relógio: a rodada costuma acabar aos quatro minutos, e
// a reta final dos sete quase nunca chegava. Quem está para perder ganha uma chance, uma vez por rodada: ler o outro uma vez
// em poucos segundos devolve giro e fôlego. Só regras; quem mostra é o render e a tela.
import { DT } from './constants.js';

export const FASES = { de: [1, 0.66, 0.36], respira: [1, 1.1, 1.3], dano: [1, 1.08, 1.25] }; // de: o giro da mais cansada que abre cada fase
export const VIRADA = { jaera: 0.12, giro: 0.28, atras: 0.1, dura: 8, teto: 15, devolve: 0.1, tira: 0.03, barra: 0.35 };

export const AVISO_DA_FASE = 1.7; // s sem golpe principal depois da mudança, para o aviso ser lido
// Quem vencer esta rodada pode fechar a partida, seja quem for.
export const decisiva = ({ partida: p, wins }) => p.alvo > 1 && wins.every((w) => p.alvo - w <= (p.pontos?.ringout ?? 1));
// O golpe que acabou de encerrar a rodada também encerra a partida? (D-219)
export const fechaAPartida = ({ partida: p, wins, pending, treino }) => Boolean(!treino && pending?.winner && wins[pending.winner - 1] + (p.pontos ? p.pontos[pending.finish] ?? 1 : 1) >= p.alvo);
// Cada rodada começa de um ponto diferente (D-227): na primeira, só as beys; depois as feras já acordaram; na que decide, estão
// prontas para sair. Igual para os dois: muda a história, não quem ganha.
export const DESPERTA = { barra: [0, 0.4, 0.75], aviso: 1.6, volta: 4 }; // barra da fera no começo; s até o aviso, depois do Go Shoot
export const historiaDa = (state) => (state.treino || !state.partida.feras || state.round < 2 ? 0 : decisiva(state) ? 2 : 1);
export function acordarFeras(state) {
  const barra = DESPERTA.barra[historiaDa(state)];
  for (const b of state.beys) b.special = Math.max(b.special, barra);
}
// Rodada decidida (O-128): na reta final, quem já gastou a última chance e está muito atrás para mais depressa. Eram até 74 s sem nada.
export const DECIDIDA = { giro: 0.15, atras: 0.25, gasta: 0.005 }; // giro por s a mais
// Último suspiro (D-235): na decisiva, com as duas no fim do giro, o lugar apaga até a próxima batida. Uma vez, e só imagem e som:
// nenhum número da luta muda.
export const SUSPIRO = { giro: 0.15, fio: 0.06, outra: 0.25, minimo: 0.7, dura: 6 };
// Ou uma por um fio e a outra perto (O-136): com 1% contra 17%, o final mais apertado de todos passava em branco.
const noFim = (beys) => { const [a, b] = beys.map((x) => x.spin).sort((x, y) => x - y); return b < SUSPIRO.giro || (a < SUSPIRO.fio && b < SUSPIRO.outra); };
function suspirar(state, limpa) {
  const S = state.suspiro;
  const ativas = state.beys.every((b) => b.state === 'active');
  if (!S) {
    if ((state.fase ?? 0) < 2 || state.faseEspera > 0) return; // um aviso de cada vez
    if (state.suspirou || !limpa || !ativas || state.ambiente || state.fusao || state.disputa || historiaDa(state) !== 2 || !noFim(state.beys) || state.beys.some((b) => b.virada > 0)) return;
    state.suspirou = true;
    state.suspiro = { t: 0 };
    state.events.push({ type: 'suspiro' });
    return;
  }
  S.t += DT;
  const bateu = S.t > SUSPIRO.minimo && state.chocou;
  if (!bateu && ativas && !state.duelo && S.t < SUSPIRO.dura) return;
  state.suspiro = null;
  state.events.push({ type: 'suspiroFim', bateu: Boolean(bateu) });
}
// Silêncio (O-135): muito tempo sem cena grande enche mais depressa a barra das duas feras e o golpe principal, igual para as duas.
// Só o que se carrega acelera: quem decide a hora de soltar continua sendo o jogador.
export const CALMARIA = { de: 20, cresce: 10, barra: 0.06, volta: 1.5, teto: 2 }; // s de paciência; s até o passo seguinte; por s; quanto o relógio do golpe anda a mais; passos
function passarSilencio(state, limpa) {
  state.silencio = limpa && !state.ambiente ? (state.silencio ?? 0) + DT : 0;
  const k = Math.min(CALMARIA.teto, (state.silencio - CALMARIA.de) / CALMARIA.cresce);
  if (k <= 0) return;
  for (const b of state.beys) {
    if (!b.effects.some((e) => e.fx === 'fera')) b.special = Math.min(1, b.special + CALMARIA.barra * k * DT);
    if (b.superVolta > CALMARIA.volta * k * DT) b.superVolta -= CALMARIA.volta * k * DT;
  }
}
export const danoDaFase = (state) => FASES.dano[state.fase ?? 0];
export const respiroDaFase = (state) => FASES.respira[state.fase ?? 0];

// Depois dos choques do tick. `reta`: o relógio também leva à última fase, se a rodada chegar até lá.
export function passarVirada(state, reta) {
  if (state.treino || state.phase !== 'battle') return;
  if (state.phaseTicks === Math.round(DESPERTA.aviso / DT) && historiaDa(state)) state.events.push({ type: 'despertar', nivel: historiaDa(state) });
  const menor = Math.min(...state.beys.map((b) => b.spin));
  const quer = reta || menor < FASES.de[2] ? 2 : menor < FASES.de[1] ? 1 : 0;
  // Espera a tela limpa (O-83): no meio de um golpe principal, duelo ou supremo ninguém vê a virada de fase.
  state.faseEspera = Math.max(0, (state.faseEspera ?? 0) - DT);
  const limpa = !state.duelo && !state.suprema && !state.fusao?.enorme && !state.beys.some((b) => b.effects.some((e) => e.fx === 'furia'));
  suspirar(state, limpa);
  passarSilencio(state, limpa);
  if (quer > (state.fase ?? 0) && limpa) {
    state.faseEspera = AVISO_DA_FASE;
    state.fase = quer; // nunca volta: recuperar giro não esfria a luta
    // Na decisiva, a reta final devolve a fera e o golpe principal às duas (O-124): é aí que a fusão enorme guardada sai.
    if (quer === 2 && historiaDa(state) === 2) for (const b of state.beys) { b.special = 1; if (b.superUsed) b.superVolta = Math.min(b.superVolta || DESPERTA.volta, DESPERTA.volta); }
    state.events.push(quer === 2 ? { type: 'retaFinal' } : { type: 'esquentou' });
  }
  state.beys.forEach((b, i) => {
    const o = state.beys[1 - i];
    if (b.state !== 'active' || o.state !== 'active') return;
    // Também espera a tela limpa (O-101), a não ser que já esteja no fim: melhor ninguém ver do que não ter a chance.
    if (!b.virou && b.spin < VIRADA.giro && o.spin - b.spin > VIRADA.atras && (limpa || b.spin < VIRADA.jaera)) {
      b.virou = true;
      b.virada = VIRADA.dura;
      b.viradaAberta = 0;
      state.events.push({ type: 'viradaAbre', slot: i, segundos: VIRADA.dura });
      return;
    }
    if (b.virou && !(b.virada > 0) && !state.duelo && state.fase >= 2 && b.spin < DECIDIDA.giro && o.spin - b.spin > DECIDIDA.atras) b.spin = Math.max(0, b.spin - DECIDIDA.gasta * DT);
    if (!(b.virada > 0)) return;
    if (state.events.some((e) => (e.type === 'leitura' || e.type === 'punicao' || e.type === 'critical') && e.slot === i)) {
      b.virada = 0;
      b.spin = Math.min(1, b.spin + VIRADA.devolve);
      o.spin -= VIRADA.tira;
      b.folego = 1;
      b.cansada = false;
      b.special = Math.min(1, b.special + VIRADA.barra);
      state.events.push({ type: 'virada', slot: i, x: b.x, y: b.y });
    } else if ((b.viradaAberta = (b.viradaAberta ?? 0) + DT) > VIRADA.teto || (limpa && (b.virada -= DT) <= 0)) { // o relógio para no meio de um golpe principal, mas não para sempre: já ficou 52 s aberta (O-104)
      b.virada = 0;
      state.events.push({ type: 'viradaFecha', slot: i });
    }
  });
}
