// Firmeza (D-195): quanto uma bey resiste a sair do lugar, tombar ou ser erguida. Vem da física, igual para todas: peso,
// giro (o efeito giroscópico segura o eixo), estar parada no fundo da tigela, a guarda e a própria água. 1 é o normal.
import { ARENA_RADIUS as R, DT, PHYSICS as P } from './constants.js';
import { noChao } from './eixo.js';

const F = {
  massa: 39, // g, a bey média
  giro: [0.65, 0.45], // parada e quanto o giro cheio soma
  centro: { raio: 0.24, soma: 0.25 },
  guarda: 0.25,
  ancora: { raio: 0.34, sobe: 1.1, desce: 1.6, soma: 2.4, empurrao: 0.4 }, // o redemoinho da Draciel com ela no meio
  leva: 1.9, // acima disto nem o furacão a carrega
};

export function firmeza(b) {
  if (!noChao(b)) return 0.7; // no ar não há piso nem ponta que segure
  const parada = 1 - Math.min(1, Math.hypot(b.vx, b.vy) / (0.4 * P.maxSpeed));
  const meio = Math.hypot(b.x, b.y) < F.centro.raio * R ? F.centro.soma * parada : 0;
  return Math.sqrt((b.mass * b.kind.mass) / F.massa) * (F.giro[0] + F.giro[1] * Math.max(0, b.spin)) * (b.terreno?.firme ?? 1) * (1 + meio + (b.guard ? F.guarda : 0) + F.ancora.soma * (b.ancora ?? 0));
}

// Erguer pede vencer o peso e o giro: a mesma pancada sobe menos em quem está firme.
export const erguer = (b, vz) => { b.vz = Math.max(b.vz, vz / Math.max(0.8, firmeza(b)) ** 0.7); };
export const seguraNoChao = (b) => firmeza(b) > F.leva;
export const empurraoNaAncora = (b) => 1 - (1 - F.ancora.empurrao) * (b.ancora ?? 0);

// A água prende quem a fez: dentro do próprio redemoinho, no centro, a Draciel vai afundando no lugar.
export function passoDaAncora(state, b) {
  const agua = b.poder?.elemento === 'agua' || state.pecas?.some((p) => p.slot === b.slot && p.m.des === 'agua');
  const dentro = agua && b.state === 'active' && noChao(b) && Math.hypot(b.x, b.y) < F.ancora.raio * R;
  b.ancora = Math.max(0, Math.min(1, (b.ancora ?? 0) + (dentro ? F.ancora.sobe : -F.ancora.desce) * DT));
}
