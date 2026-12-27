// Banda de rock sintetizada (D-250): bateria com sub, baixo e guitarra distorcida, para os temas próprios soarem como as músicas da
// série. E o choque das beys, metal contra metal. Tudo por conta, sem gravação de ninguém; escreve na Mesa da orquestra.
import { hz, ruido, SR } from './orquestra.js';

const TAU = Math.PI * 2;
// Biquad (RBJ).
function biquad(tipo, f, q = 0.707, db = 0) {
  const w = (TAU * Math.min(f, SR * 0.45)) / SR; const c = Math.cos(w); const al = Math.sin(w) / (2 * q); const A = 10 ** (db / 40);
  const [b0, b1, b2, a0, a1, a2] = {
    baixa: [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al],
    alta: [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al],
    banda: [al, 0, -al, 1 + al, -2 * c, 1 - al],
    pico: [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A],
  }[tipo];
  let x1 = 0; let x2 = 0; let y1 = 0; let y2 = 0;
  return (x) => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}

// ---- Bateria ----
export function bumbo(m, em, vol = 1) { // o estalo da baqueta, o corpo e o sub que fica
  let p = 0; const f = biquad('banda', 3400, 0.9);
  m.nota(em, 0.42, (t) => { p += (TAU * (47 + 150 * Math.exp(-t * 60) + 34 * Math.exp(-t * 16))) / SR; return Math.tanh(1.9 * Math.sin(p)) * Math.exp(-t * 8.5) + 0.5 * f(m.r()) * Math.exp(-t * 190); }, { vol: 1.25 * vol, sala: 0.06 });
}
export function caixaRock(m, em, vol = 1) {
  const [a, b] = [biquad('alta', 1500), biquad('pico', 4200, 0.8, 6)];
  m.nota(em, 0.34, (t) => 0.75 * Math.tanh(1.6 * Math.sin(TAU * (186 + 70 * Math.exp(-t * 70)) * t)) * Math.exp(-t * 23) + 0.62 * b(a(m.r())) * Math.exp(-t * 15), { vol, pan: 0.05, sala: 0.42 });
}
export function chimbal(m, em, vol = 1, aberto = false) {
  const a = biquad('alta', 7200);
  m.nota(em, aberto ? 0.36 : 0.07, (t) => a(m.r()) * Math.exp(-t * (aberto ? 9 : 62)), { vol: 0.55 * vol, pan: 0.38, sala: 0.12 });
}
export function tom(m, em, nota, vol = 1, pan = 0) {
  let p = 0; const w = hz(nota);
  m.nota(em, 0.5, (t) => { p += (TAU * w * (1 + 0.7 * Math.exp(-t * 26))) / SR; return Math.tanh(1.5 * Math.sin(p)) * Math.exp(-t * 7) + 0.18 * m.r() * Math.exp(-t * 90); }, { vol, pan, sala: 0.35 });
}
export function ataque(m, em, vol = 1, dura = 2.4) { // prato de ataque
  const a = biquad('alta', 3200); const b = biquad('pico', 6200, 0.7, 5);
  m.nota(em, dura, (t) => b(a(m.r())) * Math.exp(-t * 2.3) * (1 + 0.8 * Math.exp(-t * 40)), { vol: 0.4 * vol, pan: -0.25, sala: 0.35 });
}

// ---- Cordas ----
const corda = (r, nota, brilho, some) => { // Karplus-Strong afinada
  const alvo = SR / hz(nota) - 0.5; const N = Math.floor(alvo); const fr = alvo - N;
  const b = Float32Array.from({ length: N + 1 }, () => r()); let i = 0; let lp = 0;
  return () => { const x = b[i] * (1 - fr) + b[(i + N) % (N + 1)] * fr; lp = brilho * x + (1 - brilho) * lp; b[i] = lp * some; i = (i + 1) % (N + 1); return x; };
};
// O alto-falante: sem ele a distorção vira abelha.
const caixaDeSom = () => { const f = [biquad('alta', 85), biquad('pico', 115, 1, 4), biquad('pico', 480, 0.8, -4), biquad('pico', 2300, 1.1, 5), biquad('baixa', 4700, 0.8), biquad('baixa', 5600, 0.7)]; return (x) => f.reduce((s, g) => g(s), x); };

// Guitarra base: as notas entram juntas na distorção, e a palheta abafada morre logo.
export function guitarra(m, em, notas, dura, vol = 1, { abafa = false, pan = 0, ganho = 9 } = {}) {
  const cs = notas.map((n) => corda(m.r, n, abafa ? 0.42 : 0.72, abafa ? 0.965 : 0.9985));
  const [antes, cab] = [biquad('alta', 130), caixaDeSom()];
  m.nota(em, dura, (t) => {
    let x = 0; for (const c of cs) x += c();
    const e = Math.min(1, t / 0.002) * Math.min(1, Math.max(0, (dura - t) / 0.03)) * (abafa ? Math.exp(-t * 9) : 1);
    return cab(Math.tanh(ganho * antes(x) * (abafa ? Math.exp(-t * 5) : 1) + 0.12) - 0.119) * e * 0.55;
  }, { vol, pan, sala: 0.1 });
}
// Duas gravações da mesma parte, uma em cada lado: é o que dá o tamanho.
export function parede(m, em, raiz, dura, vol = 1, o = {}) {
  const notas = [raiz, raiz + 7, raiz + 12];
  guitarra(m, em, notas, dura, vol, { ...o, pan: -0.85 });
  guitarra(m, em + 0.006, notas, dura, vol, { ...o, pan: 0.85 });
}
// Guitarra solo, com a nota que sobe até o lugar e o vibrato no fim.
export function solo(m, em, nota, dura, vol = 1, { pan = 0.12, de = -0.6 } = {}) {
  let p = 0; const w = hz(nota); const [a, cab] = [biquad('alta', 260), caixaDeSom()];
  m.nota(em, dura, (t) => {
    const vib = 0.35 * Math.sin(TAU * 5.8 * t) * Math.min(1, Math.max(0, (t - 0.18) * 4));
    p += (w * 2 ** ((de * Math.exp(-t * 42) + vib) / 12)) / SR; p %= 1;
    const x = 2 * p - 1 + 0.5 * Math.sin(TAU * p);
    return cab(Math.tanh(4.5 * a(x))) * Math.min(1, t / 0.006) * Math.min(1, Math.max(0, (dura - t) / 0.05)) * (0.85 + 0.15 * Math.exp(-t * 5)) * 0.5;
  }, { vol, pan, sala: 0.42 });
}
export function baixo(m, em, nota, dura, vol = 1) { // a corda e, embaixo, o sub limpo
  const c = corda(m.r, nota, 0.5, 0.997); const f = biquad('baixa', 900); const w = hz(nota);
  m.nota(em, dura, (t) => (0.55 * Math.tanh(2.6 * f(c())) + 0.62 * Math.sin(TAU * w * t)) * Math.min(1, t / 0.004) * Math.min(1, Math.max(0, (dura - t) / 0.03)) * Math.exp(-t * 0.8), { vol, sala: 0.03 });
}

// ---- Choque das beys ----
// Dois discos de metal girando batem de raspão: estalo, um punhado de modos que não combinam entre si e morrem em centésimos (sem
// nota nenhuma, senão vira sino, D-241), o arranhado dos dentes e o peso. `semente` muda o ponto do contato.
export function choque(semente, forte = true) {
  const r = ruido(semente * 7919);
  const dura = forte ? 0.75 : 0.2; const n = Math.round(dura * SR);
  const base = (forte ? 1250 : 2100) * (1 + 0.12 * r());
  const modos = [1, 1.43, 1.93, 2.37, 2.96, 3.71, 4.55, 5.62].map((k) => ({ f: base * k * (1 + 0.05 * r()), g: 0.5 + 0.5 * Math.abs(r()), d: (forte ? 21 : 48) * (1 + 0.28 * k) * (1 + 0.3 * r()) }));
  const dentes = forte ? [0, 0.012 + 0.006 * Math.abs(r()), 0.031 + 0.01 * Math.abs(r())] : [0, 0.009 + 0.004 * Math.abs(r())]; // as pontas batem mais de uma vez
  const [estalo, raspa, corpo] = [biquad('alta', 2600), biquad('banda', forte ? 3300 : 4600, 1.3), biquad('baixa', 420)];
  let p = 0;
  const o = Float32Array.from({ length: n }, (_, i) => {
    const t = i / SR; let x = 0;
    dentes.forEach((em, k) => {
      const u = t - em; if (u < 0) return;
      const g = 0.62 ** k;
      for (const q of modos) x += g * 0.16 * q.g * Math.sin(TAU * q.f * u) * Math.exp(-u * q.d);
      x += g * 0.9 * estalo(r()) * Math.exp(-u * 420);
    });
    x += 0.35 * raspa(r()) * (0.5 + 0.5 * Math.sign(Math.sin(TAU * (190 - 90 * t) * t))) * Math.exp(-t * (forte ? 17 : 55));
    if (forte) { p += (TAU * (52 + 120 * Math.exp(-t * 38))) / SR; x += 0.85 * Math.sin(p) * Math.exp(-t * 11) + 0.6 * corpo(r()) * Math.exp(-t * 26); }
    return Math.tanh(1.7 * x) * Math.min(1, (dura - t) / 0.03);
  });
  const pico = o.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
  const e = o.map((x) => (0.92 * x) / pico);
  // Sala curta: o som sai da arena, não de dentro do ouvido.
  const [esq, dir] = [Float32Array.from(e), Float32Array.from(e)];
  for (const [ms, g, l] of [[11, 0.16, 0], [17, 0.15, 1], [29, 0.1, 0], [37, 0.09, 1], [53, 0.05, 0], [61, 0.05, 1]]) { const k = Math.round((ms * SR) / 1000); const c = l ? dir : esq; for (let i = k; i < n; i++) c[i] += g * e[i - k]; }
  for (const c of [esq, dir]) for (let i = 0; i < n; i++) c[i] = Math.max(-1, Math.min(1, c[i] * 0.95));
  return [esq, dir];
}
