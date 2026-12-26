// Finds the numbers of the sheet that give the measured face (D-118): the computer turns the knobs, not a guess per try.
// Gauss-Newton with the slopes measured once and corrected at each step (Broyden).

// What moves each measure, how far to turn it to feel the slope, and where the face still looks drawn.
export const BOTOES = {
  boca: { campo: 'cranio.boca_sobe', padrao: 0, passo: 0.03, faixa: [0, 0.45] },
  nariz: { campo: 'cranio.nariz_sobe', padrao: 0, passo: 0.03, faixa: [-0.1, 0.35] },
  altura: { campo: 'cranio.rosto', padrao: 0.88, passo: 0.03, faixa: [0.5, 1.05] },
  olho: { campo: 'rosto.olho_largura', padrao: 1, passo: 0.06, faixa: [0.7, 1.4] },
  entre_olhos: { campo: 'rosto.olho_x', padrao: 0.52, passo: 0.03, faixa: [0.44, 0.64] },
  largura_boca: { campo: 'rosto.boca', padrao: 1, passo: 0.1, faixa: [0.5, 2] },
  maxilar: { campo: 'cranio.gonio', padrao: 0.74, passo: 0.04, faixa: [0.4, 0.95] },
  queixo: { campo: 'cranio.queixo', padrao: 0.2, passo: 0.04, faixa: [0.03, 0.4] },
};

export const ler = (ficha, campo) => campo.split('.').reduce((o, k) => o?.[k], ficha);

export function escrever(ficha, valores) {
  const nova = structuredClone(ficha);
  for (const [campo, v] of Object.entries(valores)) {
    const [grupo, nome] = campo.split('.');
    (nova[grupo] ??= {})[nome] = v;
  }
  return nova;
}

/** Solves A x = b by elimination with pivoting; a measure nothing moves gives a zero step. */
export function resolver(A, b) {
  const n = b.length;
  const m = A.map((l, i) => [...l, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    [m[c], m[p]] = [m[p], m[c]];
    if (Math.abs(m[c][c]) < 1e-9) { m[c].fill(0); m[c][c] = 1; }
    for (let i = 0; i < n; i++) {
      if (i === c) continue;
      const f = m[i][c] / m[c][c];
      if (f) for (let k = c; k <= n; k++) m[i][k] -= f * m[c][k];
    }
  }
  return m.map((l, i) => l[n] / l[i]);
}

/** `medir(lista de fichas)` gives the measures of each one. Returns the best sheet values found. */
export async function ajustar({ ficha, alvo, medir, voltas = 4, perto = 0.01 }) {
  // With `triangulo` the jaw and the chin are one V, and one number sharpens it.
  const botoes = Object.entries(BOTOES).filter(([k]) => k in alvo)
    .filter(([k]) => !(ficha.cranio?.triangulo && k === 'queixo'))
    .map(([k, b]) => [k, ficha.cranio?.triangulo && k === 'maxilar' ? { campo: 'cranio.triangulo', padrao: 1, passo: -0.08, faixa: [0.6, 1.15] } : b]);
  const nomes = botoes.map(([k]) => k);
  if (!nomes.length) throw new Error('sem medida do anime para ajustar');
  const inicio = (k, b) => (k === 'nariz' ? ler(ficha, b.campo) ?? 0.7 * (ler(ficha, 'cranio.boca_sobe') ?? 0) : Number(ler(ficha, b.campo) ?? b.padrao));
  let x = botoes.map(([k, b]) => inicio(k, b));
  const valores = (v) => Object.fromEntries(botoes.map(([, b], i) => [b.campo, Math.round(v[i] * 1e4) / 1e4]));
  const erro = (m) => nomes.map((k) => alvo[k] - m[k]);
  const nota = (m) => Math.hypot(...erro(m));
  const provar = async (lista) => medir(lista.map((v) => escrever(ficha, valores(v))));
  const [base, ...toques] = await provar([x, ...x.map((_, i) => x.map((v, j) => (i === j ? v + botoes[i][1].passo : v)))]);
  const J = nomes.map((k) => toques.map((m, i) => (m[k] - base[k]) / botoes[i][1].passo));
  let atual = base;
  let melhor = { x, m: base };
  for (let volta = 0; volta < voltas && nota(atual) > perto; volta++) {
    const dx = resolver(J, erro(atual));
    const novo = x.map((v, i) => Math.min(botoes[i][1].faixa[1], Math.max(botoes[i][1].faixa[0], v + dx[i])));
    const andou = novo.map((v, i) => v - x[i]);
    const soma = andou.reduce((s, d) => s + d * d, 0);
    if (soma < 1e-10) break; // every knob is at its end
    const [m] = await provar([novo]);
    nomes.forEach((k, l) => {
      const falta = m[k] - atual[k] - andou.reduce((s, d, i) => s + J[l][i] * d, 0);
      andou.forEach((d, i) => { J[l][i] += (falta * d) / soma; });
    });
    [x, atual] = [novo, m];
    if (nota(m) < nota(melhor.m)) melhor = { x, m };
  }
  return { valores: valores(melhor.x), antes: base, depois: melhor.m };
}
