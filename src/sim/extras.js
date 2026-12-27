// O que alguns estádios têm para usar (D-259), no espírito dos estádios de trilho e de redemoinho: servem para atacar e para escapar,
// e valem para as duas. Regras do lugar em src/content/cenarios.js (trilhos, ciclones); desenho em src/render/extras-3d.js. Determinístico.
//
// Trilho: um arco perto da parede. Quem chega nele correndo, no sentido do arco, engata e acelera; sai no fim lançada para dentro,
// ou antes, apontando para o centro: escolher a hora de sair é a jogada. Pancada ou guarda soltam.
// Paredão (D-262): quem bate forte nele apontando para dentro ricocheteia para onde aponta, em vez de perder a velocidade.
// Rocha (D-263): um morro no meio. Só sobe quem chega correndo ou cai em cima; ela escorre para fora, então é preciso guiar para ficar.
// Lá em cima o fôlego volta mais depressa, e descer apontando dá força à pancada. Quem é derrubado desce sem ganhar nada.
// Redemoinho: quem passa por cima é jogada para onde o direcional aponta, leve por um instante. Depois ele descansa, para as duas.
import { ARENA_RADIUS as R, DT, PHYSICS as P } from './constants.js';
import { noChao } from './eixo.js';
import { erguer } from './firmeza.js';

export const TRILHO = {
  larga: 0.06, entra: 0.34, // meia largura (× R) e velocidade para engatar (× a máxima)
  puxa: 1.5, teto: 1.28, // quanto ganha por segundo e até onde (× a máxima)
  minimo: 0.18, sai: 0.55, // s antes de poder sair; quanto precisa apontar para o centro
  dentro: 0.62, // na saída, quanto da velocidade vira para o centro
  forca: 1.18, dura: 0.9, folego: 0.05, espera: 5, // quanto a pancada vale depois de sair, por quantos s, o que custa de fôlego e s até engatar de novo
};
export const CICLONE = { joga: 1.12, sobe: 260, leve: 0.6, dura: 0.7, descansa: 7 };
export const PAREDAO = {
  forte: 0.42, abre: 1.05, // velocidade contra a pedra (× a máxima) e até quanto a saída vira a partir do centro (rad)
  rapida: 1.05, teto: 1.2, // velocidade mínima e máxima na volta (× a máxima)
  forca: 1.15, dura: 0.8, folego: 0.05, espera: 3, // quanto a pancada vale depois, por quantos s, fôlego e s até valer de novo
};

export const ROCHA = {
  sobe: 0.5, guia: 0.2, perde: 0.92, // velocidade contra o pé dela (× a máxima), quanto precisa apontar para o meio e o que a subida deixa
  escorre: 1100, folego: 0.05, // mm/s² para fora na beira; fôlego a mais por segundo lá em cima
  devolve: 0.3, rola: 0.3, // devagar, bate no pé e o giro a faz rolar em volta, até esta velocidade (× a máxima)
  desce: 0.72, forca: 1.2, dura: 0.9, espera: 3, // velocidade mínima na descida guiada, força da pancada, s que vale e s até subir de novo
};

const volta = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
/** O ângulo está no arco? */
export const noArco = (T, a) => volta(a - T.de) <= volta(T.ate - T.de);

export const extrasNovos = (regras) => ({ ciclones: (regras.ciclones ?? []).map((c) => ({ ...c, falta: 0 })), trilhos: regras.trilhos ?? [], paredao: regras.paredao ?? false, rocha: regras.rocha ?? null });
const livre = (b) => b.state === 'active' && noChao(b) && !b.castigo && !b.volta && b.invuln <= 0;

function largar(state, b, lancada) {
  const { T, lado } = b.trilho;
  b.trilho = null;
  b.trilhoEspera = TRILHO.espera;
  if (!lancada) return;
  const r = Math.hypot(b.x, b.y) || 1;
  const [ux, uy] = [b.x / r, b.y / r];
  const v = Math.max(Math.hypot(b.vx, b.vy), 0.6 * P.maxSpeed);
  const [x, y] = [-uy * lado * (1 - TRILHO.dentro) - ux * TRILHO.dentro, ux * lado * (1 - TRILHO.dentro) - uy * TRILHO.dentro];
  const n = Math.hypot(x, y);
  [b.vx, b.vy] = [(x / n) * v, (y / n) * v];
  b.effects.push({ t: TRILHO.dura, fx: 'trilho', dmgOut: TRILHO.forca });
  state.events.push({ type: 'trilhoSai', slot: b.slot, x: b.x, y: b.y, r: T.r });
}

function andarNoTrilho(state, b, move) {
  const { T, lado } = b.trilho;
  const r = Math.hypot(b.x, b.y) || 1;
  const a = Math.atan2(b.y, b.x);
  b.trilho.t += DT;
  if (!livre(b) || b.guard) return largar(state, b, false);
  const praDentro = -(move.x * b.x + move.y * b.y) / r;
  if (!noArco(T, a + lado * 0.03) || (b.trilho.t > TRILHO.minimo && praDentro > TRILHO.sai)) return largar(state, b, true);
  const v = Math.min(TRILHO.teto, Math.hypot(b.vx, b.vy) / P.maxSpeed + TRILHO.puxa * DT) * P.maxSpeed;
  const radial = (T.r * R - r) * 14; // o dente segura a bey na linha
  b.vx = (-b.y / r) * lado * v + (b.x / r) * radial;
  b.vy = (b.x / r) * lado * v + (b.y / r) * radial;
}

/** Depois dos choques: a pancada tira do trilho quem está nele. */
export function soltarNoChoque(state) {
  if (state.extras?.trilhos.length && state.events.some((e) => e.type === 'hit')) for (const b of state.beys) if (b.trilho) largar(state, b, false);
}

/** Depois da batida comum na parede. `(nx, ny)`: para fora. */
export function ricochete(state, b, vOut, nx, ny) {
  if (!state.extras?.paredao || !livre(b) || b.guard || b.cansada || b.paredaoEspera > 0 || vOut < PAREDAO.forte * P.maxSpeed) return;
  const { x, y } = b.aponta ?? { x: 0, y: 0 };
  if (-(x * nx + y * ny) < 0.3) return; // sem apontar para dentro, é só uma batida na pedra
  const centro = Math.atan2(-ny, -nx);
  const desvio = volta(Math.atan2(y, x) - centro + Math.PI) - Math.PI;
  const a = centro + Math.max(-PAREDAO.abre, Math.min(PAREDAO.abre, desvio));
  const v = Math.min(PAREDAO.teto, Math.max(PAREDAO.rapida, Math.hypot(b.vx, b.vy) / P.maxSpeed)) * P.maxSpeed;
  [b.vx, b.vy] = [Math.cos(a) * v, Math.sin(a) * v];
  b.paredaoEspera = PAREDAO.espera;
  b.folego = Math.max(0, b.folego - PAREDAO.folego);
  b.effects.push({ t: PAREDAO.dura, fx: 'ricochete', dmgOut: PAREDAO.forca });
  state.events.push({ type: 'ricochete', slot: b.slot, x: b.x, y: b.y, a });
}

/** Depois do movimento e dos choques de cada subpasso: o pé da rocha é parede para quem vem devagar. */
export function naRocha(state, b) {
  const Q = state.extras?.rocha;
  if (!Q || b.state === 'out') return;
  const raio = Q.r * R;
  const d = Math.hypot(b.x, b.y) || 1e-6;
  if (d >= raio) {
    if (!b.rocha) return;
    b.rocha = false;
    b.rochaEspera = ROCHA.espera;
    const { x, y } = b.guiaRocha ?? { x: 0, y: 0 };
    if (!livre(b) || b.guard || (x * b.x + y * b.y) / d < 0.3 || b.folego < 0.08) return;
    const v = Math.max(ROCHA.desce * P.maxSpeed, Math.hypot(b.vx, b.vy));
    const n = Math.hypot(x, y);
    [b.vx, b.vy] = [(x / n) * v, (y / n) * v];
    b.effects.push({ t: ROCHA.dura, fx: 'rocha', dmgOut: ROCHA.forca });
    state.events.push({ type: 'rochaDesce', slot: b.slot, x: b.x, y: b.y });
    return;
  }
  if (b.rocha || !noChao(b) && b.state === 'active') return;
  const [nx, ny] = [b.x / d, b.y / d];
  const entra = -(b.vx * nx + b.vy * ny);
  const g = b.guiaRocha ?? { x: 0, y: 0 };
  const caiu = d < 0.75 * raio; // veio do alto, ou foi levada: já está em cima
  if (caiu || (livre(b) && !(b.rochaEspera > 0) && entra > ROCHA.sobe * P.maxSpeed && -(g.x * nx + g.y * ny) > ROCHA.guia)) {
    b.rocha = true;
    if (!caiu) { b.vx *= ROCHA.perde; b.vy *= ROCHA.perde; }
    if (b.state === 'active') state.events.push({ type: 'rochaSobe', slot: b.slot, x: b.x, y: b.y });
    return;
  }
  [b.x, b.y] = [nx * raio, ny * raio];
  if (entra <= 0) return;
  const lateral = (b.vy * nx - b.vx * ny) * b.dir;
  const rola = b.state === 'active' ? b.dir * Math.min(Math.max(0, ROCHA.rola * b.spin * P.maxSpeed - lateral), 12) : 0;
  b.vx += (1 + ROCHA.devolve) * entra * nx - ny * rola;
  b.vy += (1 + ROCHA.devolve) * entra * ny + nx * rola;
}

export function passoDosExtras(state, inputs) {
  const E = state.extras;
  if (E?.rocha) for (const b of state.beys) {
    b.rochaEspera = Math.max(0, (b.rochaEspera ?? 0) - DT);
    b.guiaRocha = inputs[b.slot]?.move;
    if (!b.rocha || !noChao(b)) continue;
    b.vx += (b.x / (E.rocha.r * R)) * ROCHA.escorre * DT;
    b.vy += (b.y / (E.rocha.r * R)) * ROCHA.escorre * DT;
    if (livre(b)) b.folego = Math.min(1, b.folego + ROCHA.folego * DT);
  }
  if (E?.paredao) for (const b of state.beys) {
    b.paredaoEspera = Math.max(0, (b.paredaoEspera ?? 0) - DT);
    b.aponta = inputs[b.slot]?.move;
  }
  if (!E?.ciclones.length && !E?.trilhos.length) return;
  for (const c of E.ciclones) c.falta = Math.max(0, c.falta - DT);
  for (const b of state.beys) {
    b.trilhoEspera = Math.max(0, (b.trilhoEspera ?? 0) - DT);
    const move = inputs[b.slot]?.move ?? { x: 0, y: 0 };
    if (b.trilho) { andarNoTrilho(state, b, move); continue; }
    if (!livre(b)) continue;
    const r = Math.hypot(b.x, b.y) || 1;
    const lateral = (b.x * b.vy - b.y * b.vx) / r;
    if (!b.guard && !b.cansada && b.trilhoEspera <= 0 && Math.abs(lateral) > TRILHO.entra * P.maxSpeed && Math.abs(lateral) > 0.7 * Math.hypot(b.vx, b.vy)) {
      const T = E.trilhos.find((t) => Math.abs(r - t.r * R) < TRILHO.larga * R && noArco(t, Math.atan2(b.y, b.x)));
      if (T) {
        b.trilho = { T, lado: Math.sign(lateral), t: 0 };
        b.folego = Math.max(0, b.folego - TRILHO.folego);
        state.events.push({ type: 'trilhoEntra', slot: b.slot, x: b.x, y: b.y });
        continue;
      }
    }
    const c = E.ciclones.find((q) => q.falta <= 0 && Math.hypot(b.x - q.x * R, b.y - q.y * R) < q.r * R);
    if (!c || b.guard) continue; // de guarda, a bey se firma e ele não a leva
    c.falta = CICLONE.descansa;
    const m = Math.hypot(move.x, move.y);
    const v0 = Math.hypot(b.vx, b.vy) || 1;
    const [x, y] = m > 0.3 ? [move.x / m, move.y / m] : [b.vx / v0, b.vy / v0];
    [b.vx, b.vy] = [x * CICLONE.joga * P.maxSpeed, y * CICLONE.joga * P.maxSpeed];
    erguer(b, CICLONE.sobe);
    b.effects.push({ t: CICLONE.dura, fx: 'ciclone', dmgIn: CICLONE.leve, knockIn: CICLONE.leve });
    state.events.push({ type: 'ciclone', slot: b.slot, x: b.x, y: b.y });
  }
}
