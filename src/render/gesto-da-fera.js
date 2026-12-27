// What the body of each bit beast does (D-203): walk, run, jump, roar, strike, flap. Pure: gives how much every bone turns.
// Angles in radians, on the joint. X+ bends ahead and down, Y+ turns to the right of the picture, Z+ lifts the right side.
const { sin, cos, max, min, abs, floor, PI } = Math;
export const CORPO = {
  driger: 'quatro', galeon: 'quatro', wolborg: 'quatro', zeus: 'quatro',
  dragoon: 'dois', 'gaia-dragoon': 'dois', draciel: 'dois', griffolyon: 'dois',
  dranzer: 'ave', 'black-dranzer': 'ave', falborg: 'ave',
};
const VOA = new Set(['dranzer', 'black-dranzer', 'falborg', 'griffolyon', 'gaia-dragoon', 'zeus', 'driger', 'wolborg']);
// How hard each one flaps when it is only watching, and how fast (rad/s): the large sail of the dragon is slow.
const ASAS = { dranzer: [0.34, 5.2], 'black-dranzer': [0.38, 5.6], falborg: [0.42, 5], griffolyon: [0.26, 4.6], 'gaia-dragoon': [0.22, 3.4], zeus: [0.2, 3.6], driger: [0.05, 2.4, 0.2], wolborg: [0.09, 3, 0.34] }; // the third: how far at most, for wings that do not fly
const RABO = { dragoon: [0.1, 1.5, 0.75], 'gaia-dragoon': [0.09, 1.4, 0.8], draciel: [0.12, 1.2, 0.7], driger: [0.2, 2.2, 0.8], galeon: [0.2, 1.9, 0.8], wolborg: [0.18, 2.6, 0.7], zeus: [0.3, 2.4, 0.6], griffolyon: [0.22, 2.1, 0.8], falborg: [0.1, 2, 0.6], dranzer: [0.08, 1.7, 0.9], 'black-dranzer': [0.08, 1.7, 0.9] };
const suave = (x) => { const k = min(1, max(0, x)); return k * k * (3 - 2 * k); };
const faixa = (k, a, b, c, d) => suave((k - a) / (b - a)) * (1 - suave((k - c) / (d - c)));

// What each one does when it is only watching: a habit of its own every few seconds, one after the other (D-213). Without it, a beast
// that was not striking only breathed. k: 0 to 1 along the habit; v: how much it counts, zero at both ends.
const vaiEVem = (k, n) => sin(k * PI * 2 * n);
const HABITO = {
  escava: (k, v, { soma }) => { const s = max(0, vaiEVem(k, 2)); soma('bracoD', -0.75 * v * s - 0.1 * v); soma('antebracoD', 0.9 * v * s); soma('maoD', -0.5 * v * s); soma('peito', 0.08 * v, 0, -0.05 * v); soma('pescoco', 0.3 * v); soma('cabeca', 0.1 * v); },
  sacode: (k, v, { soma, dois }) => { const s = vaiEVem(k, 5); soma('raiz', 0, 0, 0.07 * v * s); soma('peito', 0, 0.12 * v * vaiEVem(k + 0.03, 5), 0.12 * v * s); soma('pescoco', 0.15 * v, 0.2 * v * vaiEVem(k + 0.06, 5), 0.25 * v * s); soma('cabeca', 0, 0.15 * v * s, 0.35 * v * vaiEVem(k + 0.08, 5)); soma('cauda1', 0, 0.3 * v * s); dois('asa1', 0, 0, 0.35 * v + 0.12 * v * s); },
  espreita: (k, v, { soma, dois }) => { soma('raiz', 0, 0.05 * v * vaiEVem(k, 2), 0, 0, -0.13 * v, -0.05 * v); dois('coxa', -0.35 * v); dois('canela', 0.5 * v); dois('tarso', -0.45 * v); dois('pe', 0.3 * v); dois('braco', -0.4 * v); dois('antebraco', 0.62 * v); soma('peito', 0.12 * v); soma('pescoco', 0.1 * v); soma('cabeca', -0.3 * v); for (let i = 1; i <= 5; i++) soma(`cauda${i}`, 0, 0.2 * v * vaiEVem(k - i * 0.05, 3)); },
  fareja: (k, v, { soma }) => { soma('pescoco', 0.75 * v, 0.35 * v * vaiEVem(k, 1.5)); soma('cabeca', -0.2 * v + 0.07 * v * vaiEVem(k, 9), 0.2 * v * vaiEVem(k, 1.5)); soma('peito', 0.14 * v); },
  uiva: (k, v, { soma }) => { soma('peito', -0.1 * v); soma('pescoco', -0.45 * v); soma('cabeca', -0.4 * v, 0.06 * v * vaiEVem(k, 2)); soma('mandibula', 0.4 * v); },
  pateia: (k, v, { soma, dois }) => { const s = max(0, vaiEVem(k, 3)); soma('raiz', -0.12 * v); soma('bracoE', -0.9 * v * s); soma('antebracoE', 1.1 * v * s); dois('ombro', -0.35 * v, 0.2 * v, 0.2 * v); dois('punho', -0.4 * v); dois('asa1', 0, 0, 0.3 * v); soma('pescoco', -0.1 * v, 0.2 * v * vaiEVem(k, 1)); },
  desafia: (k, v, { soma, dois }) => { const s = max(0, vaiEVem(k, 2)); soma('peito', -0.2 * v); dois('braco', -0.35 * v, 0.35 * v, 0.5 * v); dois('antebraco', -0.6 * v - 0.35 * v * s); dois('mao', 0.5 * v * s); soma('nuca', 0.2 * v, 0.2 * v * vaiEVem(k, 1)); soma('mandibula', 0.25 * v); dois('asa1', 0, 0, 0.4 * v); dois('asa2', 0, 0, 0.2 * v); },
  serpenteia: (k, v, { soma }) => { const a = (f) => vaiEVem(k - f, 1.5); soma('raiz', 0, 0.12 * v * a(0)); soma('ventre', 0, 0.14 * v * a(0.05), 0.1 * v * a(0.05)); soma('peito', 0, -0.16 * v * a(0.1)); soma('pescoco', 0.1 * v, 0.32 * v * a(0.18)); soma('nuca', 0.1 * v * a(0.1), 0.34 * v * a(0.26)); soma('cabeca', -0.1 * v, -0.3 * v * a(0.3)); for (let i = 1; i <= 8; i++) soma(`cauda${i}`, 0, 0.12 * v * a(0.1 + i * 0.06)); },
  recolhe: (k, v, { soma, dois }) => { const s = 0.5 - 0.5 * cos(k * PI * 4); soma('pescoco', 0.1 * v * s, 0, 0, 0, -0.03 * v * s, -0.24 * v * s); soma('raiz', 0, 0, 0.06 * v * vaiEVem(k, 1)); dois('braco', -0.2 * v * s, -0.35 * v * s); },
  bate: (k, v, { soma }) => { const s = max(0, vaiEVem(k, 3)); soma('peito', 0.05 * v, 0.1 * v * vaiEVem(k, 3)); soma('bracoE', -0.5 * v, -0.5 * v, 0); soma('antebracoE', -0.2 * v, -0.4 * v); soma('bracoD', -0.35 * v + 0.2 * v * s, -0.2 * v - 0.5 * v * s); soma('antebracoD', -0.3 * v * s, -0.6 * v * s); soma('pescoco', 0.1 * v); },
  alisa: (k, v, { soma }) => { const s = vaiEVem(k, 7); soma('pescoco', 0.35 * v, 0.95 * v, 0.15 * v); soma('cabeca', 0.45 * v + 0.07 * v * s, 0.6 * v); soma('mandibula', 0.1 * v * max(0, s)); soma('asa1D', 0, -0.25 * v, 0.35 * v); soma('asa2D', 0, 0, -0.3 * v); },
  estica: (k, v, { soma, dois }) => { dois('asa1', 0, 0.12 * v, -0.4 * v); dois('asa2', 0, 0, -0.3 * v); dois('asa3', 0, 0, -0.25 * v + 0.05 * v * vaiEVem(k, 6)); soma('peito', -0.14 * v); soma('pescoco', -0.2 * v); soma('cabeca', 0.12 * v, 0, 0.2 * v * vaiEVem(k, 1)); dois('braco', 0.2 * v, 0.2 * v, 0.35 * v); },
  inclina: (k, v, { soma }) => { const s = Math.sign(vaiEVem(k, 1.5)) * min(1, 6 * abs(vaiEVem(k, 1.5))); soma('pescoco', 0.12 * v, 0.2 * v * s); soma('cabeca', 0, 0.15 * v * s, 0.45 * v * s); }, // a bird looks with one eye, then with the other
};
export const MANIAS = {
  driger: ['escava', 'espreita', 'sacode'], galeon: ['sacode', 'escava', 'espreita'], wolborg: ['fareja', 'uiva', 'sacode'], zeus: ['pateia', 'desafia', 'escava'],
  dragoon: ['serpenteia', 'desafia'], 'gaia-dragoon': ['desafia', 'estica', 'serpenteia'], draciel: ['bate', 'recolhe', 'desafia'], griffolyon: ['estica', 'inclina', 'alisa'],
  dranzer: ['alisa', 'estica', 'inclina'], 'black-dranzer': ['estica', 'inclina', 'alisa'], falborg: ['inclina', 'estica', 'alisa'],
};
export const MANIA = { cada: 5.6, dura: 2.6, curta: 1.2, espera: 0.5 }; // s; curta: in the middle of the fight (O-111)
const PERNAS = /^(coxa|canela|tarso|pe)[ED]?$/;
const PATAS = /^(coxa|canela|tarso|pe|braco|antebraco|mao)[ED]?$/;

/** In the fight the habit starts when the beast has a moment of peace, and gives way softly to any order. `cena`: the lens is on it, and it may take its time. */
export function passarMania(m, livre, dt, cena = false) {
  m.peso += (Number(livre) - m.peso) * (1 - Math.exp(-(livre ? 8 : 16) * dt));
  m.calma = livre ? m.calma + dt : 0;
  if (m.q >= 1 || (!livre && m.peso < 0.05 && m.q > 0)) Object.assign(m, { q: 0, vez: m.vez + Number(m.q >= 0.6), calma: m.q >= 1 ? -1 : 0 }); // cut in the middle, the same one starts again
  if (m.q > 0 || m.calma > MANIA.espera) m.q += dt / (cena ? MANIA.dura : MANIA.curta);
  return m;
}
export const semMania = (vez = 0) => ({ vez, q: 0, peso: 0, calma: 0 });

/**
 * @param {{ t?: number, passo?: number, fase?: number, corre?: number, folego?: number, rugido?: number, golpe?: string | null, k?: number, agacha?: number,
 *   mao?: number, voa?: number, guarda?: number, apanha?: number, ferida?: number, olha?: number, mexe?: number, mania?: { vez: number, q: number, peso: number } }} e
 * passo: walking (0 to 1); corre: how much of it is a gallop; golpe and k: the blow and how far into it; guarda: closed; apanha: just took a hit; ferida: marked by a main attack
 */
export function gesto(fera, e = {}) {
  const { t = 0, passo = 0, fase = 0, corre = 0, folego = 0, rugido = 0, golpe = null, k = 0, mao = 1, voa = 0, guarda = 0, olha = 0, mexe = 1, ferida = 0, agacha = 0 } = e;
  const p = {};
  const soma = (osso, x = 0, y = 0, z = 0, tx = 0, ty = 0, tz = 0) => { const q = (p[osso] ??= [0, 0, 0, 0, 0, 0]); q[0] += x; q[1] += y; q[2] += z; q[3] += tx; q[4] += ty; q[5] += tz; };
  const dois = (osso, x, y = 0, z = 0) => { soma(`${osso}E`, x, -y, -z); soma(`${osso}D`, x, y, z); }; // the same on the two sides, mirrored
  const corpo = CORPO[fera];
  const quatro = corpo === 'quatro';
  const treme = rugido * 0.02 * mexe;

  // Alive even when still: the chest breathes, the weight goes from side to side, the head looks around.
  const ar = sin(t * 1.9) * mexe;
  soma('peito', -0.025 * ar);
  soma('pescoco', 0.035 * ar + 0.03 * sin(t * 0.7) * mexe, 0.5 * olha + 0.07 * sin(t * 0.53) * mexe);
  soma('cabeca', -0.03 * ar + treme * sin(t * 61), 0.5 * olha + 0.09 * sin(t * 0.53 + 0.6) * mexe, 0.04 * sin(t * 0.41) * mexe + treme * sin(t * 47));
  soma('mandibula', -0.16 * (1 - rugido) + 0.03 * ar);
  const [r0, rw, rl] = RABO[fera] ?? [0.1, 2, 0.8];
  const ra = 1.6 * r0; // it looked stuck (D-243)
  const solta = fera === 'dranzer' || fera === 'black-dranzer' ? 1 : 0.35; // feathers in the wind never repeat (D-258)
  for (let i = 1; i <= 8; i++) {
    const vento = (a) => 0.55 * sin(t * rw * 1.73 - i * rl * 1.31 + a) + 0.42 * sin(t * rw * 2.89 - i * rl * 0.7 + 2.1 * a) + 0.3 * sin(t * rw * 0.37 + i * 1.9 + a);
    const cresce = 1 + solta * 0.16 * (i - 1);
    const s = (sin(t * rw - i * rl) * (1 - 0.45 * solta) + solta * vento(1.3)) * mexe * cresce;
    const c = (cos(t * rw * 0.7 - i * rl) * (1 - 0.45 * solta) + solta * vento(4.1)) * mexe * cresce;
    soma(`cauda${i}`, 0.4 * ra * c * (1 + rugido), ra * s * (1 + 0.9 * rugido + 0.8 * passo), 0.5 * ra * s);
  }

  if (quatro) {
    // A walk moves the legs one by one, crossed; a gallop throws the front pair and the back pair, and the spine opens and closes.
    const perna = (nome, f, tras) => {
      const s = sin(f);
      const sobe = max(0, cos(f));
      const a = passo * (0.42 + 0.4 * corre);
      soma(nome[0], -a * s - (tras ? -0.1 : 0.12) * sobe * passo);
      soma(nome[1], (0.75 + 0.5 * corre) * sobe * passo);
      if (tras) soma(nome[2], -(0.7 + 0.3 * corre) * sobe * passo);
      soma(tras ? nome[3] : nome[2], (tras ? 0.45 : 0.6) * sobe * passo);
    };
    const F = (x) => [`braco${x}`, `antebraco${x}`, `mao${x}`];
    const T = (x) => [`coxa${x}`, `canela${x}`, `tarso${x}`, `pe${x}`];
    const cruza = PI * (1 - 0.86 * corre);
    perna(F('E'), fase, false); perna(F('D'), fase + cruza, false);
    perna(T('E'), fase + PI * (1 - 0.15 * corre), true); perna(T('D'), fase + PI * (1 - 0.15 * corre) + cruza, true);
    soma('raiz', 0.13 * corre * passo * sin(fase + 0.6), 0, 0.03 * sin(fase) * passo * (1 - corre), 0, 0.05 * corre * passo * cos(fase * 2));
    soma('peito', -0.2 * corre * passo * sin(fase + 0.6));
    soma('pescoco', 0.12 * corre * passo * sin(fase));
    // Roar: sinks on the paws with the breath, opens the chest and throws the head up and ahead.
    soma('raiz', 0.1 * folego - 0.1 * rugido, 0, 0, 0, -0.05 * folego, -0.1 * folego + 0.06 * rugido);
    soma('peito', 0.14 * folego - 0.24 * rugido);
    dois('coxa', -0.1 * folego + 0.1 * rugido);
    dois('braco', -0.12 * folego + 0.02 * rugido, 0, 0.07 * rugido);
    dois('antebraco', 0.18 * folego);
    dois('braco', 0.3 * rugido); // the paws stay on the floor while the chest rises
    if (fera === 'driger' || fera === 'wolborg') { dois('asa1', 0, 0, 0.12 * folego - 0.5 * rugido); dois('asa2', 0, 0, -0.2 * rugido); } // the roar opens them wide
    if (fera === 'zeus' || fera === 'wolborg') { // the horse rears, the wolf howls at the sky
      const empina = (fera === 'zeus' ? 0.5 : 0.12) * rugido;
      soma('raiz', -empina); dois('coxa', empina * 0.9); dois('braco', -0.7 * empina); dois('antebraco', 1.3 * empina);
    }
  } else if (corpo === 'dois') {
    if (agacha) { // the fall taken by the legs, one hand on the ground
      soma('raiz', 0.34 * agacha, 0, 0, 0, -0.2 * agacha, 0.04 * agacha); soma('ventre', 0.16 * agacha); soma('peito', 0.2 * agacha); soma('nuca', -0.35 * agacha); soma('pescoco', -0.3 * agacha);
      dois('coxa', -0.75 * agacha); dois('canela', 0.95 * agacha); dois('pe', -0.5 * agacha);
      dois('braco', -0.35 * agacha, 0, 0.25 * agacha); soma('antebracoD', 0.4 * agacha);
    }
    const s = sin(fase);
    for (const [x, l] of [['E', -1], ['D', 1]]) {
      const f = fase + (l < 0 ? 0 : PI);
      const sobe = max(0, cos(f));
      soma(`coxa${x}`, -0.6 * sin(f) * passo - 0.45 * sobe * passo);
      soma(`canela${x}`, 0.7 * sobe * passo);
      soma(`pe${x}`, -0.2 * sobe * passo);
      soma(`braco${x}`, 0.4 * sin(f) * passo, 0.05 * l * ar, 0.05 * l * sin(t * 1.3 + l) * mexe);
      soma(`antebraco${x}`, 0.1 * sin(t * 1.6 + l) * mexe);
      soma(`mao${x}`, 0.12 * sin(t * 2.1 + l * 2) * mexe);
    }
    soma('raiz', 0.14 * corre * passo, 0.18 * s * passo, 0.08 * s * passo, 0, 0.03 * abs(cos(fase)) * passo);
    soma('peito', 0.02, -0.16 * s * passo);
    if (fera === 'dragoon' || fera === 'gaia-dragoon') { // a dragon is a snake with arms: a wave goes up the body
      soma('ventre', 0.04 * sin(t * 1.5) * mexe, 0, 0.05 * sin(t * 1.1) * mexe);
      soma('pescoco', 0.07 * sin(t * 1.5 - 0.8) * mexe, 0.08 * sin(t * 1.1 - 0.8) * mexe);
      soma('nuca', 0.09 * sin(t * 1.5 - 1.6) * mexe - 0.25 * folego + 0.15 * rugido, 0.09 * sin(t * 1.1 - 1.6) * mexe);
    }
    soma('peito', -0.12 * folego - 0.06 * rugido);
    dois('braco', 0.15 * folego - 0.25 * rugido, 0.15 * rugido, -0.12 * folego + 0.4 * rugido);
    dois('antebraco', -0.2 * rugido, 0.2 * rugido);
  } else {
    // In the air the legs go back; the talons open only to grab.
    const solta = 1 - 0.8 * passo;
    dois('coxa', 0.55 * solta * mexe + 0.06 * sin(t * 2.6) * mexe);
    dois('canela', 0.35 * solta * mexe);
    dois('pe', 0.35 * solta * mexe);
    soma('raiz', 0, 0, 0.05 * sin(t * 1.2) * mexe);
    soma('peito', -0.1 * folego);
    const s = sin(fase);
    soma('coxaE', -0.45 * s * passo); soma('coxaD', 0.45 * s * passo);
    soma('canelaE', 0.6 * max(0, cos(fase)) * passo); soma('canelaD', 0.6 * max(0, -cos(fase)) * passo);
  }

  // The head of the roar, the same for all: back and closed with the breath, then ahead with the mouth wide open.
  soma('pescoco', -0.35 * folego - 0.12 * rugido);
  soma('cabeca', 0.25 * folego - 0.34 * rugido);
  soma('mandibula', -0.12 * folego + 0.55 * rugido);

  if (!quatro) { // the ones on two legs and the birds roared with the neck still (O-107): pull back, then throw the whole chest ahead
    soma('raiz', 0.12 * rugido - 0.1 * folego, 0, 0, 0, 0, 0.12 * rugido - 0.08 * folego);
    soma('peito', 0.24 * rugido - 0.08 * folego);
    soma('pescoco', 0.34 * rugido - 0.15 * folego);
    soma('nuca', 0.12 * rugido - 0.12 * folego);
    soma('cabeca', -0.42 * rugido);
  }
  if (fera === 'zeus') { // a horse standing never rests on the four legs at once, and the man over it keeps an eye on the other
    const peso = sin(t * 0.62) * mexe * (1 - passo);
    const descansa = (l) => max(0, l * peso) ** 2;
    soma('raiz', 0, 0.05 * peso, 0.05 * peso, 0.03 * peso);
    soma('garupa', 0, -0.07 * peso, -0.03 * peso);
    for (const [x, l] of [['E', -1], ['D', 1]]) { const d = descansa(l); soma(`coxa${x}`, -0.3 * d); soma(`canela${x}`, 0.5 * d); soma(`tarso${x}`, -0.35 * d); soma(`pe${x}`, 0.5 * d); soma(`braco${x}`, -0.22 * descansa(-l)); soma(`antebraco${x}`, 0.4 * descansa(-l)); }
    soma('peito', 0, 0.35 * olha + 0.08 * sin(t * 0.8) * mexe);
    dois('ombro', 0.08 * ar, 0, 0.06 * ar);
  }
  if (ferida) { // it goes on fighting, but one side hangs, the head is low and the breath is heavy
    const arfa = 0.05 * sin(t * 4.6) * mexe;
    soma('peito', ferida * (0.12 + arfa)); soma('pescoco', ferida * (0.24 - arfa)); soma('mandibula', ferida * (0.14 + 2 * arfa));
    soma('raiz', 0, 0, ferida * (0.07 + 0.05 * passo * sin(fase)), 0, -0.03 * ferida);
    if (quatro) { soma('bracoD', -0.28 * ferida); soma('antebracoD', 0.5 * ferida); soma('maoD', 0.25 * ferida); } // one paw does not hold the weight
    else if (corpo === 'dois') { soma('bracoE', 0.3 * ferida, 0, 0.12 * ferida); soma('antebracoE', 0.35 * ferida); }
    if (VOA.has(fera)) { soma('asa1E', 0, 0, 0.42 * ferida); soma('asa2E', 0, 0, 0.3 * ferida); soma('asa3E', 0, 0, 0.2 * ferida); }
    for (let i = 1; i <= 5; i++) soma(`cauda${i}`, 0.07 * ferida);
  }

  // Wings: the arm beats, the hand comes late and folds on the way up. With the breath they rise; with the roar they open.
  if (VOA.has(fera)) {
    const [a, w, teto = 0.75] = ASAS[fera];
    const forca = max(voa, 0.5 * corre);
    const f = t * w * (1 + 0.9 * forca);
    const abre = (a + (teto - a) * forca) * mexe * (1 - 0.6 * rugido);
    const bate = sin(f);
    const volta = max(0, cos(f - 0.5));
    dois('asa1', 0.1 * forca, -0.16 * cos(f) * abre, abre * bate + 0.3 * folego - 0.14 * rugido);
    dois('asa2', 0, 0.12 * volta * abre, abre * 0.55 * sin(f - 0.7) - 0.25 * volta * abre - 0.12 * rugido);
    dois('asa3', 0, 0, abre * 0.7 * sin(f - 1.3) - 0.12 * rugido);
    soma('raiz', 0, 0, 0, 0, -0.05 * bate * abre * (corpo === 'ave' ? 1.6 : 0.8));
  }

  // The habit: with a clock of its own in the fight (passarMania), by the time on the stage and in the menu.
  const lista = MANIAS[fera];
  const m = e.mania ?? { vez: floor(t / MANIA.cada), q: (t % MANIA.cada - (MANIA.cada - MANIA.dura)) / MANIA.dura, peso: golpe || rugido || folego || guarda ? 0 : 1 };
  if (lista && m.peso > 0.01 && m.q > 0 && m.q < 1) {
    const v = mexe * m.peso * faixa(m.q, 0, 0.2, 0.78, 1);
    const pernas = max(0, 1 - 2.5 * passo); // while it walks the legs are busy: the habit is of the neck, the wings and the tail
    const cabe = (o) => (o === 'raiz' || (quatro ? PATAS : PERNAS).test(o) ? pernas : 1);
    const so = (f) => (o, ...r) => f(o, ...r.map((x) => x * cabe(o)));
    HABITO[lista[m.vez % lista.length]](m.q, v, { soma: so(soma), dois: so(dois) });
  }

  if (golpe && k > 0 && k < 1) bater(golpe, k, { soma, dois, fera, corpo, quatro, x: mao < 0 ? 'E' : 'D', l: mao < 0 ? -1 : 1 });

  if (guarda) { // closed: the turtle goes into the shell, the others cover the chest
    if (fera === 'draciel') { soma('pescoco', 0.1 * guarda, 0, 0, 0, -0.04 * guarda, -0.3 * guarda); dois('braco', -0.3 * guarda, -0.7 * guarda); dois('antebraco', 0, -0.5 * guarda); }
    else if (quatro) { soma('peito', 0.18 * guarda); dois('braco', -0.2 * guarda); dois('antebraco', 0.3 * guarda); soma('pescoco', 0.2 * guarda); }
    else { soma('peito', 0.14 * guarda); dois('braco', -0.4 * guarda, -0.6 * guarda); dois('antebraco', 0, -0.4 * guarda); }
    if (VOA.has(fera)) { dois('asa1', 0, -0.75 * guarda, -0.15 * guarda); dois('asa2', 0, -0.4 * guarda); }
  }
  if (e.apanha) { // twice what it was: nobody saw it (O-60). The hit throws the head and the chest back
    const apanha = 2 * e.apanha;
    soma('raiz', -0.12 * apanha, 0.2 * apanha * mao, 0, 0, 0, -0.08 * apanha);
    soma('peito', -0.2 * apanha, 0.18 * apanha * mao);
    soma('pescoco', -0.25 * apanha, 0.3 * apanha * mao);
    soma('mandibula', 0.25 * apanha);
    if (VOA.has(fera)) dois('asa1', 0, 0.2 * apanha, 0.35 * apanha);
    if (!quatro) dois('braco', -0.2 * apanha, 0.3 * apanha, 0.3 * apanha);
  }
  return p;
}

// The blow: gathers, hits near a third of the way and comes back.
function bater(golpe, k, { soma, dois, fera, corpo, quatro, x, l }) {
  const arma = faixa(k, 0, 0.16, 0.18, 0.34);
  const bate = faixa(k, 0.18, 0.34, 0.44, 0.85);
  const boca = faixa(k, 0.1, 0.3, 0.5, 0.8);
  soma('mandibula', 0.4 * boca);
  soma('cabeca', -0.2 * boca);
  if (golpe === 'bote' && quatro) { // the jump of the tiger: crouches, flies stretched and lands on the front paws
    const agacha = faixa(k, 0, 0.14, 0.16, 0.28);
    const voo = faixa(k, 0.16, 0.32, 0.42, 0.6);
    const pousa = faixa(k, 0.45, 0.6, 0.65, 0.95);
    soma('raiz', 0.12 * agacha - 0.32 * voo + 0.2 * pousa, 0, 0, 0, -0.16 * agacha + 0.12 * voo - 0.06 * pousa, -0.08 * agacha);
    soma('peito', 0.1 * agacha - 0.18 * voo + 0.1 * pousa);
    soma('pescoco', -0.1 * agacha + 0.15 * voo - 0.2 * pousa);
    dois('coxa', -0.55 * agacha + 1.05 * voo - 0.5 * pousa); dois('canela', 0.7 * agacha - 0.35 * voo + 0.5 * pousa); dois('tarso', -0.6 * agacha + 0.3 * voo - 0.3 * pousa); dois('pe', 0.4 * agacha + 0.5 * voo);
    dois('braco', -0.45 * agacha - 0.7 * voo - 0.3 * pousa, 0.1 * voo); dois('antebraco', 0.75 * agacha - 0.25 * voo + 0.4 * pousa); dois('mao', -0.4 * voo);
    if (fera === 'zeus') { dois('ombro', -1.2 * voo + 0.5 * agacha, 0.2 * voo); dois('punho', -0.5 * voo); }
    dois('asa1', 0, -0.3 * voo, 0.4 * agacha - 0.2 * voo);
    return;
  }
  if (golpe === 'patada' && quatro) { // one paw up and across, the weight on the others
    soma('raiz', -0.1 * arma - 0.12 * bate, -0.1 * l * bate);
    soma('peito', -0.22 * arma - 0.1 * bate, l * (0.25 * arma - 0.35 * bate), -0.1 * l * arma);
    soma(`braco${x}`, -1.25 * arma - 1.35 * bate, l * (0.55 * arma - 0.75 * bate), l * 0.3 * arma);
    soma(`antebraco${x}`, 0.75 * arma - 0.25 * bate); soma(`mao${x}`, -0.6 * arma + 0.7 * bate);
    dois('coxa', 0.18 * (arma + bate));
    soma('pescoco', 0.1 * bate, -l * 0.25 * bate);
    if (fera === 'zeus') { soma(`ombro${x}`, -1.5 * arma + 0.5 * bate, l * (0.5 * arma - 0.8 * bate)); soma(`punho${x}`, -0.6 * arma + 0.3 * bate); }
    return;
  }
  if (golpe === 'cauda') { // the whole body whips the tail around
    const chicote = sin(PI * suave(k));
    for (let i = 1; i <= 8; i++) soma(`cauda${i}`, 0, -l * 0.16 * chicote, 0);
    soma('peito', 0.2 * chicote, -l * 0.4 * chicote); soma('pescoco', 0, -l * 0.3 * chicote);
    dois('braco', 0, 0.2 * chicote, 0.35 * chicote); dois('asa1', 0, 0, 0.3 * chicote);
    return;
  }
  if (golpe === 'chute' || golpe === 'rasante') { // birds: brakes with the wings open and grabs with the talons
    soma('raiz', -0.35 * bate + 0.15 * arma);
    const pernas = golpe === 'chute' && corpo !== 'ave' ? [[x, 1]] : [['E', 0.9], ['D', 1]];
    for (const [q, f] of pernas) { soma(`coxa${q}`, f * (0.4 * arma - 1.35 * bate)); soma(`canela${q}`, f * (0.5 * arma - 0.75 * bate)); soma(`pe${q}`, f * (-0.4 * bate)); soma(`tarso${q}`, f * 0.4 * bate); }
    dois('asa1', 0, -0.35 * bate, 0.55 * arma + 0.35 * bate); dois('asa2', 0, 0, 0.3 * arma);
    dois('braco', 0.2 * arma - 0.7 * bate, 0.2 * arma); dois('antebraco', -0.3 * bate);
    soma('pescoco', 0.35 * bate);
    return;
  }
  // The punch or the claw: the trunk turns, the arm goes far back and crosses the body.
  soma('raiz', 0, l * (0.12 * arma - 0.15 * bate));
  soma('ventre', 0, l * (0.12 * arma - 0.15 * bate));
  soma('peito', 0.18 * bate, l * (0.35 * arma - 0.5 * bate));
  soma(`braco${x}`, -0.6 * arma + 0.55 * bate, l * (0.6 * arma - 0.9 * bate), l * 0.35 * arma);
  soma(`antebraco${x}`, -0.45 * arma + 0.3 * bate, -l * 0.35 * bate); soma(`mao${x}`, -0.4 * arma + 0.6 * bate);
  const y = x === 'E' ? 'D' : 'E';
  soma(`braco${y}`, 0.35 * bate, -l * 0.3 * bate);
  soma('pescoco', 0.15 * bate, -l * 0.2 * bate);
  if (golpe === 'bote') { dois('coxa', -0.25 * bate); soma('pescoco', 0.25 * bate); }
}
