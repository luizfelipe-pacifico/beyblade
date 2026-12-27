'use client';

// Mesa de som do jogo (D-250): tudo passa por ela. O bumbo e o baixo ganham corpo, com os harmônicos do sub (a caixa do notebook não
// toca 50 Hz, e são os harmônicos que fazem o ouvido escutar o grave), e uma sala grande, o hall, em volta.
export const MESA = {
  prateleira: { f: 95, db: 4 }, // tudo o que é grave
  bumbo: { f: 62, q: 1.1, db: 3.5 },
  harmonicos: { corte: 115, de: 90, ate: 260, forca: 0.5 }, // o que está abaixo do corte vira 2º e 3º harmônicos nesta faixa
  hall: { dura: 2.6, antes: 0.028, corta: 260, abafa: 5200, musica: 0.2, efeito: 0.28 }, // s; Hz; quanto volta da sala
};

// Resposta da sala: poucos ecos no começo e uma cauda que perde o agudo primeiro. Puro, para testar.
export function salaGrande(taxa, { dura, antes } = MESA.hall, random = Math.random) {
  const n = Math.round(taxa * dura);
  const lados = [new Float32Array(n), new Float32Array(n)];
  const inicio = Math.round(antes * taxa);
  for (const l of lados) {
    let lp = 0;
    let energia = 0;
    for (let i = inicio; i < n; i++) {
      const t = (i - inicio) / taxa;
      const a = 0.85 * Math.exp(-t * 1.1) + 0.05;
      lp += a * (random() * 2 - 1 - lp);
      l[i] = lp * Math.exp((-6.9 * t) / dura) * Math.min(1, t / 0.012);
    }
    for (const [ms, g] of [[31, 0.5], [47, 0.38], [71, 0.3], [97, 0.22]]) l[Math.round(((ms + random() * 9) / 1000) * taxa)] += g;
    for (const x of l) energia += x * x;
    const k = 1 / Math.sqrt(energia);
    for (let i = 0; i < n; i++) l[i] *= k;
  }
  return lados;
}
// Curva torta só de um lado: nasce o 2º harmônico, o do peso; a parte dos dois lados dá o 3º.
export const curva = (n = 1024) => Float32Array.from({ length: n }, (_, i) => { const x = (2 * i) / (n - 1) - 1; return Math.tanh(3 * x) * 0.6 + 0.4 * (x * x * 2 - 1) * Math.min(1, Math.abs(x) * 6); });

let ctx = null;
let bus = null;
const ligados = new WeakSet();

function montar() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const no = (tipo, o) => { const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = o.f; if (o.q) f.Q.value = o.q; if (o.db) f.gain.value = o.db; return f; };
  const ganho = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const liga = (...nos) => { nos.reduce((a, b) => (a.connect(b), b)); };
  const saida = ganho(1);
  const teto = ctx.createDynamicsCompressor(); // segura só o que passaria do limite
  teto.threshold.value = -6; teto.knee.value = 6; teto.ratio.value = 14; teto.attack.value = 0.003; teto.release.value = 0.12;
  liga(saida, teto, ctx.destination);

  if (window.location.search.includes('auto=1')) window.__mesa = { ctx, saida }; // para medir o que sai
  const entrada = ganho(1);
  liga(entrada, no('lowshelf', MESA.prateleira), no('peaking', MESA.bumbo), saida);
  const H = MESA.harmonicos;
  const forma = ctx.createWaveShaper(); forma.curve = curva(); forma.oversample = '2x';
  liga(entrada, no('lowpass', { f: H.corte }), ganho(2.5), forma, no('highpass', { f: H.de }), no('lowpass', { f: H.ate }), ganho(H.forca / 2.5), saida);

  const sala = ctx.createConvolver();
  sala.normalize = false;
  const ir = ctx.createBuffer(2, Math.round(ctx.sampleRate * MESA.hall.dura), ctx.sampleRate);
  salaGrande(ctx.sampleRate).forEach((l, i) => ir.copyToChannel(l.subarray(0, ir.length), i));
  sala.buffer = ir;
  liga(sala, saida);
  const envio = (v) => { const g = ganho(v); liga(g, no('highpass', { f: MESA.hall.corta }), no('lowpass', { f: MESA.hall.abafa }), sala); return g; }; // grave na sala vira lama
  return { entrada, musica: envio(MESA.hall.musica), efeito: envio(MESA.hall.efeito) };
}

// Passa um <audio> ou <video> pela mesa. `tipo`: 'musica' ou 'efeito'. Sem Web Audio, ele toca direto, como antes.
export function ligarNaMesa(el, tipo = 'musica') {
  if (typeof window === 'undefined' || ligados.has(el)) return el;
  try {
    bus ??= montar();
    if (!bus) return el;
    const fonte = ctx.createMediaElementSource(el);
    ligados.add(el);
    fonte.connect(bus.entrada);
    fonte.connect(bus[tipo]);
    if (ctx.state === 'suspended') acordar();
  } catch (e) { console.warn('[som] sem a mesa', e); }
  return el;
}

// O navegador só libera o som depois de um gesto; o Electron libera de saída.
function acordar() {
  ctx.resume().catch(() => {});
  const denovo = () => { ctx.resume().catch(() => {}); for (const t of ['pointerdown', 'keydown']) window.removeEventListener(t, denovo); };
  for (const t of ['pointerdown', 'keydown']) window.addEventListener(t, denovo);
}
