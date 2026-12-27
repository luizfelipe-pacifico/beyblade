// The exchange of the duel as one scene of two animals, not two blows side by side (D-215): attack on attack locks and pushes, the
// guard holds and answers, the dodge goes around. Pure: from what each one did and who won, where each one is and what it does.
import { BLOQUEIO, quandoPega } from '../sim/duelo.js';

const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const faixa = (k, a, b, c, d) => suave((k - a) / (b - a)) * (1 - suave((k - c) / (d - c)));
// The clock of the blow: threatens slowly, hits fast, stops a moment on the contact and comes back.
const PASSOS = (em) => [[em - 0.34, 0], [em - 0.1, 0.16], [em, 0.34], [em + 0.13, 0.38], [Math.min(1, em + 0.62), 1]];
export function golpeNoTempo(q, em, segura = 0) {
  const p = PASSOS(em);
  if (segura) { p[3][0] += segura; p[4][0] = Math.max(p[4][0], p[3][0] + 0.2); }
  if (q <= p[0][0]) return 0;
  for (let i = 1; i < p.length; i++) if (q < p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (q - p[i - 1][0])) / (p[i][0] - p[i - 1][0]);
  return 1;
}

const PARADA = () => ({ perto: 0, arco: 0, golpe: 0, guarda: 0, cai: 0, apanha: 0, treme: 0, segue: 1, busca: 0 });
const bate = (x, q, em, ate, segura) => { x.golpe = golpeNoTempo(q, em, segura); x.perto = -0.1 * faixa(q, em - 0.34, em - 0.12, em - 0.1, em - 0.02) + ate * faixa(q, em - 0.1, em, em + 0.12 + (segura ?? 0), Math.min(1, em + 0.4 + (segura ?? 0))); };
const leva = (x, q, em, forca = 0.28) => { x.cai = forca * faixa(q, em, em + 0.1, em + 0.3, 1); x.apanha = faixa(q, em - 0.01, em + 0.03, em + 0.1, em + 0.4); };

/**
 * @param {string[]} fez what each one did; @param {number | null} ponto who won; @param {number} q 0 to 1 along the exchange
 * @returns {{ perto, arco, golpe, guarda, cai, apanha, treme, segue }[]} perto: metres ahead; arco: how far it goes around the other
 *   (rad); golpe: the instant of its blow; cai: thrown back; segue: how much it keeps looking at the other; busca: metres towards where the other one really is
 */
export function encenar(fez, ponto, q) {
  const r = [PARADA(), PARADA()];
  const em = quandoPega(fez, ponto);
  const outro = ponto === null ? null : 1 - ponto;
  if (fez[0] === fez[1]) {
    if (fez[0] === 'ataque') { // the two meet, lock and push; the stronger one breaks through
      const solta = 0.68;
      r.forEach((x, i) => {
        bate(x, q, em, 0.17, 0.22);
        x.treme = faixa(q, em, em + 0.03, solta - 0.06, solta);
        if (ponto !== null) x.perto += (i === ponto ? 0.16 : -0.05) * faixa(q, em + 0.1, solta, 0.78, 1); // gains ground
        if (i !== ponto) leva(x, q, solta - 0.08, ponto === null ? 0.14 : 0.3);
      });
    } else if (fez[0] === 'defesa') { // shield against shield: no blow, only weight
      r.forEach((x, i) => {
        x.guarda = faixa(q, 0, 0.18, 0.8, 1);
        x.perto = 0.15 * faixa(q, 0.12, em, 0.7, 0.95) + (ponto === null ? 0 : (i === ponto ? 0.09 : -0.09) * faixa(q, em, 0.62, 0.72, 1));
        x.treme = 0.6 * faixa(q, em - 0.02, em + 0.02, 0.6, 0.7);
      });
    } else { // the two go around each other, looking for the back
      r.forEach((x) => { x.arco = 1.15 * faixa(q, 0.02, 0.45, 0.5, 1); });
      if (ponto !== null) { bate(r[ponto], q, em, 0.26); leva(r[outro], q, em, 0.16); }
    }
    return r;
  }
  const quem = (e) => fez.indexOf(e);
  if (fez.includes('esquiva')) {
    const foge = r[quem('esquiva')];
    const i = quem('esquiva');
    const o = r[1 - i];
    if (fez[1 - i] === 'ataque') {
      if (ponto === i || ponto === null) { // out of the way by a hair, and the blow goes through where it was
        foge.arco = 1.05 * faixa(q, 0.1, 0.3, 0.72, 1);
        bate(o, q, 0.34, 0.3);
        o.segue = 1 - 0.95 * faixa(q, 0.12, 0.24, 0.5, 0.75);
        if (ponto === i) { bate(foge, q, em, 0.12); leva(o, q, em, 0.18); }
      } else { // read: the attack turns with it and catches it on the way
        foge.arco = 0.6 * faixa(q, 0.06, em, 0.75, 1);
        bate(o, q, em, 0.12);
        o.busca = 0.22 * faixa(q, em - 0.12, em, em + 0.14, Math.min(1, em + 0.4)); // turns with it: before, the other fell untouched (O-109)
        leva(foge, q, em, 0.24);
      }
    } else { // goes around the shield while it turns, always late
      foge.arco = 1.3 * faixa(q, 0.04, 0.44, 0.74, 1);
      o.guarda = faixa(q, 0, 0.15, em - 0.02, em + 0.1);
      if (ponto === i) { o.segue = 1 - 0.7 * faixa(q, 0.08, 0.3, em, 0.95); bate(foge, q, em, 0.14); leva(o, q, em, 0.2); } else if (ponto !== null) { bate(o, q, em, 0.16); leva(foge, q, em, 0.2); }
    }
    return r;
  }
  const [a, d] = [r[quem('ataque')], r[quem('defesa')]];
  d.guarda = faixa(q, 0, 0.14, 0.5, 0.62);
  if (ponto === quem('ataque')) { bate(a, q, em, 0.34); leva(d, q, em, 0.3); return r; } // broke the guard
  bate(a, q, BLOQUEIO, 0.33, 0.08); // stops on the shield, touching it (O-110), and is pushed off before the answer
  a.perto *= 1 - 0.7 * suave((q - 0.48) / 0.14);
  d.cai = 0.08 * faixa(q, 0.32, 0.4, 0.5, 0.62);
  [a, d].forEach((x) => { x.treme = 0.8 * faixa(q, 0.32, 0.35, 0.42, 0.5); });
  if (ponto !== null) { bate(d, q, em, 0.34); leva(a, q, em, 0.3); }
  return r;
}

/**
 * Where the beast `j` is from the middle of the duel, in metres. One that dodges alone goes around the other one, by the far side of
 * the lens; when both do, they circle the middle.
 * @param {ReturnType<typeof encenar> | null} cena @param {number[]} corpos how far from the middle this one and the other stand
 */
export function lugarNaCena(cena, j, [meu, dele], eixo) {
  const l = noEixo(cena, j, [meu, dele], eixo);
  const busca = cena?.[j].busca ?? 0;
  if (!busca) return l;
  const o = noEixo(cena, 1 - j, [dele, meu], eixo);
  const d = Math.hypot(o[0] - l[0], o[1] - l[1]) || 1;
  return l.map((v, n) => v + ((o[n] - v) / d) * busca);
}

function noEixo(cena, j, [meu, dele], eixo) {
  const c = cena?.[j];
  const z = j ? 1 : -1;
  const longe = meu - (c ? c.perto - c.cai : 0);
  const arco = c?.arco ?? 0;
  if (!arco || cena[1 - j].arco) { const a = eixo - arco; return [z * Math.cos(a) * longe, -z * Math.sin(a) * longe]; }
  const a = eixo + z * arco;
  const raio = longe + dele * (1 - 0.56 * suave(arco / 1.3)); // closer as it goes around, or it left the dish
  return [-z * Math.cos(eixo) * dele + z * Math.cos(a) * raio, z * Math.sin(eixo) * dele - z * Math.sin(a) * raio];
}
