// Ajuda de quem joga (D-265): só vale para o comando marcado `assistido`, que a tela põe nas pessoas e nunca na CPU.
// Não muda regra nem número de combate: segurar o ataque persegue e solta a investida cheia, e virar o direcional freia a bey.
import { ARENA_RADIUS as R, DT, ESTRATEGIA, PHYSICS as P } from './constants.js';
import { pontoDeEncontro } from './ima.js';

export const ASSISTE = {
  toque: 0.14, // s: até aqui é um toque, e a bey não sai atrás de ninguém
  alcance: 0.7, // × raio da arena: de mais longe, continua perseguindo em vez de investir no vazio
  segue: 0.75, // força do direcional na perseguição: menos que a de quem guia na mão
  freia: 6, vira: 4.5, // 1/s que perde ao apontar para trás; rad/s a mais na curva
  firma: 2, // quem guia a bey depois de uma pancada a recupera três vezes mais depressa (a pancada a deixa solta por até 4 s)
  largura: 0.9, // cosseno: apontando quase para onde já vai, nada muda
};

const livre = (b) => b.state === 'active' && !b.voo && !b.levada && !(b.congelada > 0) && !b.golpe && !b.castigo && !b.volta;

function virar(b, move) {
  const m = Math.hypot(move.x, move.y);
  const v = Math.hypot(b.vx, b.vy);
  if (m > 0.3 && b.solta > 0) b.solta = Math.max(0, b.solta - ASSISTE.firma * DT);
  // Investida, pulo, guarda e quem foi jogada longe seguem a física inteira.
  if (m < 0.3 || v < 100 || b.air > 0 || b.alto > 0 || b.bote || b.solta > 0 || b.guard) return;
  const cos = (b.vx * move.x + b.vy * move.y) / (v * m);
  if (cos > ASSISTE.largura) return;
  const erro = Math.atan2(b.vx * move.y - b.vy * move.x, b.vx * move.x + b.vy * move.y);
  const forca = Math.min(1, m);
  const a = Math.sign(erro) * Math.min(Math.abs(erro), ASSISTE.vira * forca * DT);
  const k = Math.exp(-ASSISTE.freia * Math.max(0, -cos) * forca * DT);
  const [c, s] = [Math.cos(a) * k, Math.sin(a) * k];
  [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c];
}

function atacar(b, o, inp) {
  const { held } = inp;
  if (!held.attack || held.defend || held.jump || held.dodge || b.btn.comboAD || o.state !== 'active' || b.attackCharge < ASSISTE.toque) return inp;
  const longe = Math.hypot(o.x - b.x, o.y - b.y);
  // O instante perfeito continua de quem solta na hora: a ajuda só solta depois que ele passou.
  const solta = b.attackCharge >= 1 && !(b.perfectWindow > 0) && !(b.dashCd > 0) && b.folego >= ESTRATEGIA.custo.cheia && longe < ASSISTE.alcance * R;
  let { move } = inp;
  if (Math.hypot(move.x, move.y) < 0.3) {
    const p = pontoDeEncontro(b, o, P.dashSpeed);
    const d = Math.hypot(p.x - b.x, p.y - b.y) || 1;
    move = { x: ((p.x - b.x) / d) * ASSISTE.segue, y: ((p.y - b.y) / d) * ASSISTE.segue };
  }
  return { ...inp, move, held: solta ? { ...held, attack: false } : held };
}

export function ajudar(state, inputs) {
  if (!inputs.some((i) => i?.assistido)) return inputs;
  return inputs.map((inp, i) => {
    const b = state.beys[i];
    if (!inp?.assistido || !livre(b) || inp.held.tecnica) return inp;
    const novo = atacar(b, state.beys[1 - i], inp);
    virar(b, novo.move);
    return novo;
  });
}
