// Modo supremo (D-205): quem domina ganha o laço com a fera, e o próximo L1 + R1 a traz de corpo inteiro. Sólida e enorme, ela
// desce para a arena e caça o oponente por conta própria, enquanto o jogador segue na bey e dá as ordens: atacar a manda dar o
// bote, defender a chama para perto. O golpe dela tem marca no chão, e bater na bey dona ou nas patas dela a enfraquece.
// O laço fica guardado até ser usado, mesmo se a fera voltar para o bit (O-67); e, enquanto ela luta, ninguém solta golpe
// principal, que a esconderia (O-64). Uma vez por rodada. Determinístico, sem DOM; o desenho lê `state.suprema`.
import { ARENA_RADIUS as R, DT, PHYSICS as P } from './constants.js';
import { noChao, inclinar } from './eixo.js';
import { erguer, firmeza } from './firmeza.js';

export const SUPREMA = {
  respiro: 6, laco: 7, // jogadas boas com a fera em campo que valem um laço; vencer o duelo dá inteiro
  desce: 1.1, onda: 480, // s até tocar o chão; raio da onda da chegada (mm)
  anda: 680, vira: 3.4, alcance: 330, bote: 900, // mm/s, rad/s, mm: de onde bate e de onde salta por ordem
  arma: 0.62, trava: 0.24, bate: 0.26, volta: 0.6, pausa: 0.4, cansa: 1, raio: 235, // s; raio do golpe (mm)
  giro: 0.036, empurra: 1500, sobe: 950, tomba: 0.55, guarda: 0.45, // o que o golpe faz; quanto passa pela guarda
  perto: 380, patas: 175, // até onde protege a dona; até onde uma investida pega as patas
  ordenada: 1.25, sozinha: 0.6,
  tira: 1.6, tonta: 0.8, // s a menos por golpe que a dona ou as patas levam; s sem agir
  cura: 0.005, // a de resistência devolve giro à dona, por segundo
};
export const TIPO_SUPREMO = {
  attack: { dura: 10, dano: 1.3, anda: 1.1, faz: 'Bate mais forte e atravessa a guarda', guarda: 0.8 },
  defense: { dura: 13, dano: 0.85, anda: 0.85, faz: 'Fica de escudo: a dona sente metade', dono: { dmgIn: 0.55, knockIn: 0.5 } },
  stamina: { dura: 13, dano: 0.85, anda: 0.95, faz: 'Devolve giro à dona', cura: true },
  balance: { dura: 11.5, dano: 1.05, anda: 1.25, faz: 'Anda e se refaz mais depressa', volta: 0.6 },
};

const fera = (b) => b.effects.find((e) => e.fx === 'fera');
export const prontaParaSuprema = (state, b) => Boolean(b.laco && !b.supremaUsada && !state.suprema && !state.duelo && !state.ambiente);

export function soltarSuprema(state, b) {
  const T = TIPO_SUPREMO[b.tipo] ?? TIPO_SUPREMO.balance;
  const o = state.beys[1 - b.slot];
  b.laco = false;
  b.supremaUsada = true;
  let f = fera(b);
  if (!f) b.effects.push(f = { t: 0, fx: 'fera', saiu: 0 }); // vem direto, sem passar pelo espírito
  f.t = Math.max(f.t, SUPREMA.desce + T.dura + 1);
  state.suprema = { slot: b.slot, t: T.dura, total: T.dura, etapa: 'desce', e: 0, x: b.x * 0.4, y: b.y * 0.4, ang: Math.atan2(o.y - b.y, o.x - b.x), alvo: null, espera: 0, corre: 0, golpes: 0 };
  if (T.dono) b.effects.push({ t: T.dura + SUPREMA.desce, fx: 'suprema', ...T.dono });
  state.events.push({ type: 'suprema', slot: b.slot, faz: T.faz });
}

const muda = (S, etapa) => Object.assign(S, { etapa, e: 0 });

function atingir(state, S, T, o, raio, forca) {
  const d = Math.hypot(o.x - S.alvo.x, o.y - S.alvo.y);
  const pegou = o.state === 'active' && d < raio + o.r && noChao(o) && o.invuln <= 0;
  if (pegou) {
    const k = forca * T.dano * (o.guard ? T.guarda ?? SUPREMA.guarda : 1);
    const [nx, ny] = d > 1 ? [(o.x - S.alvo.x) / d, (o.y - S.alvo.y) / d] : [Math.cos(S.ang), Math.sin(S.ang)];
    const v = (SUPREMA.empurra * k) / Math.max(0.8, firmeza(o));
    o.vx += nx * v;
    o.vy += ny * v;
    erguer(o, SUPREMA.sobe * k);
    o.spin -= SUPREMA.giro * k;
    inclinar(o, nx, ny, SUPREMA.tomba * k);
    if (o.guard) o.shield = Math.max(0, (o.shield ?? 1) - 0.4);
  }
  state.events.push({ type: 'supremaBate', slot: S.slot, pegou, x: S.alvo.x, y: S.alvo.y, chegada: S.etapa === 'desce' });
}

// Mira à frente de quem corre, e a marca fica presa no chão no último instante: quem segue reto apanha, quem muda de rumo escapa.
function mirar(S, o) {
  // Pela curva, e não em linha reta: na tigela a bey corre em volta do centro.
  const falta = Math.max(0, SUPREMA.arma + SUPREMA.bate - (S.etapa === 'arma' ? S.e : 0));
  const r0 = Math.hypot(o.x, o.y) || 1;
  const w = r0 > 150 ? ((o.x * o.vy - o.y * o.vx) / (r0 * r0)) * falta : 0;
  const [c, s] = [Math.cos(w), Math.sin(w)];
  S.alvo = r0 > 150 ? { x: o.x * c - o.y * s, y: o.x * s + o.y * c } : { x: o.x + o.vx * falta * 0.5, y: o.y + o.vy * falta * 0.5 };
  const r = Math.hypot(S.alvo.x, S.alvo.y);
  if (r > 0.92 * R) { S.alvo.x *= (0.92 * R) / r; S.alvo.y *= (0.92 * R) / r; }
  S.ang = Math.atan2(S.alvo.y - S.y, S.alvo.x - S.x);
}

// Cada jogada boa com a fera em campo aperta o laço.
function contarLaco(state) {
  for (const e of state.events) {
    if (!['leitura', 'punicao', 'critical', 'contraAmbiente'].includes(e.type)) continue;
    const b = state.beys[e.slot];
    if (!b || !fera(b) || b.laco || b.supremaUsada) continue;
    b.jogadas = (b.jogadas ?? 0) + 1;
    if (b.jogadas >= SUPREMA.laco) b.laco = true;
  }
  for (const b of state.beys) {
    if (!fera(b) && !b.laco) b.jogadas = 0;
    if (b.laco && !b.lacoVisto) state.events.push({ type: 'laco', slot: b.slot });
    b.lacoVisto = Boolean(b.laco);
  }
}

export function passoDaSuprema(state, inputs) {
  contarLaco(state);
  const S = state.suprema;
  if (!S) return;
  const [b, o] = [state.beys[S.slot], state.beys[1 - S.slot]];
  const T = TIPO_SUPREMO[b.tipo] ?? TIPO_SUPREMO.balance;
  S.e += DT;
  if (S.etapa !== 'desce') S.t -= DT;
  if (S.t <= 0 || b.state !== 'active' || o.state !== 'active') {
    state.suprema = null;
    b.effects = b.effects.filter((e) => e.fx !== 'suprema');
    for (const x of state.beys) { x.superUsed = true; x.superVolta = Math.max(x.superVolta ?? 0, SUPREMA.respiro); } // um clímax de cada vez
    state.events.push({ type: 'supremaFim', slot: S.slot, x: S.x, y: S.y });
    return;
  }
  if (T.cura) b.spin = Math.min(1, b.spin + SUPREMA.cura * DT);
  S.espera = Math.max(0, S.espera - DT);
  S.tonta = Math.max(0, (S.tonta ?? 0) - DT);

  // Quem bate na dona, ou acerta as patas numa investida, tira tempo dela e a faz errar.
  const nasPatas = S.etapa !== 'desce' && S.etapa !== 'bate' && Boolean(o.bote) && noChao(o) && Math.hypot(o.x - S.x, o.y - S.y) < SUPREMA.patas;
  const naDona = state.events.some((e) => (e.type === 'critical' || e.type === 'punicao') && e.slot === o.slot);
  if (!S.tonta && (nasPatas || naDona)) {
    S.t -= SUPREMA.tira;
    S.tonta = SUPREMA.tonta;
    if (S.etapa === 'arma') muda(S, 'volta');
    state.events.push({ type: 'supremaSente', slot: S.slot, patas: nasPatas, x: S.x, y: S.y });
  }

  const h = inputs?.[S.slot]?.held;
  const mandou = Boolean(h?.attack) && !S.antes;
  S.antes = Boolean(h?.attack);
  const [dx, dy] = [o.x - S.x, o.y - S.y];
  const d = Math.hypot(dx, dy) || 1;
  const quer = Math.atan2(dy, dx);
  if (S.etapa !== 'bate' && S.etapa !== 'arma') {
    const falta = Math.atan2(Math.sin(quer - S.ang), Math.cos(quer - S.ang));
    S.ang += Math.max(-SUPREMA.vira * DT, Math.min(SUPREMA.vira * DT, falta));
  }
  S.corre = 0;
  if (S.etapa === 'desce') {
    if (S.e < SUPREMA.desce) return;
    S.alvo = { x: S.x, y: S.y };
    atingir(state, S, T, o, SUPREMA.onda, 0.45);
    return void muda(S, 'caca');
  }
  if (S.etapa === 'caca') {
    if (S.tonta) return;
    const perto = b.guard; // de guarda, a dona a chama
    const [ax, ay] = perto ? [(b.x + o.x) / 2, (b.y + o.y) / 2] : [o.x, o.y];
    const [mx, my] = [ax - S.x, ay - S.y];
    const m = Math.hypot(mx, my) || 1;
    if (m > (perto ? 60 : SUPREMA.alcance * 0.7)) {
      const v = Math.min(m / DT, SUPREMA.anda * T.anda);
      S.x += (mx / m) * v * DT;
      S.y += (my / m) * v * DT;
      S.corre = 1;
      const r = Math.hypot(S.x, S.y);
      if (r > 0.78 * R) { S.x *= (0.78 * R) / r; S.y *= (0.78 * R) / r; }
    }
    // Quem só corre em volta não escapa: sem alcançar, ela salta.
    if (S.espera > 0 || !(d < SUPREMA.alcance || ((mandou || S.e > SUPREMA.cansa) && d < SUPREMA.bote))) return;
    mirar(S, o);
    S.salta = d > SUPREMA.alcance;
    S.ordem = mandou || h?.attack; // com a ordem do jogador ela bate com tudo; sozinha, sem capricho
    S.de = { x: S.x, y: S.y };
    state.events.push({ type: 'supremaArma', slot: S.slot, x: S.alvo.x, y: S.alvo.y });
    return void muda(S, 'arma');
  }
  if (S.etapa === 'arma') { if (S.e < SUPREMA.trava) mirar(S, o); else if (S.e >= SUPREMA.arma) muda(S, 'bate'); return; }
  if (S.etapa === 'bate') {
    const k = Math.min(1, S.e / SUPREMA.bate);
    const ate = S.salta ? 0.75 : 0.3; // o bote leva o corpo; a patada, só um passo
    S.x = S.de.x + (S.alvo.x - S.de.x) * ate * k;
    S.y = S.de.y + (S.alvo.y - S.de.y) * ate * k;
    if (k < 1) return;
    S.golpes++;
    atingir(state, S, T, o, SUPREMA.raio, S.ordem ? SUPREMA.ordenada : SUPREMA.sozinha);
    return void muda(S, 'volta');
  }
  if (S.e >= SUPREMA.volta * (T.volta ?? 1)) { S.espera = SUPREMA.pausa * (T.volta ?? 1); muda(S, 'caca'); }
}
