// Orquestra sintetizada (D-239): tambores, cordas, metais, sopros, coro, órgão e cordas dedilhadas, tudo por conta, sem gravação de
// ninguém. Cada instrumento escreve num par de canais; a mesma partitura gera sempre o mesmo som. Puro: quem grava é o trilhas.js.
export const SR = 44100;
const TAU = Math.PI * 2;
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function ruido(semente = 1) { // mulberry32
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1; };
}

// `volta`: a peça é um laço, e a cauda do fim entra no começo.
export class Mesa {
  constructor(segundos, { volta = false, semente = 7 } = {}) {
    this.n = Math.round(segundos * SR);
    this.volta = volta;
    this.seco = [new Float32Array(this.n), new Float32Array(this.n)];
    this.sala = [new Float32Array(this.n), new Float32Array(this.n)]; // o que vai para a reverberação
    this.r = ruido(semente);
  }

  // `f(t, i)` devolve a amostra; `pan` de -1 a 1; `sala`: quanto ecoa.
  nota(em, dura, f, { vol = 1, pan = 0, sala = 0.25 } = {}) {
    const i0 = Math.round(em * SR);
    const n = Math.round(dura * SR);
    const [e, d] = [vol * Math.cos((pan + 1) * Math.PI / 4), vol * Math.sin((pan + 1) * Math.PI / 4)];
    for (let i = 0; i < n; i++) {
      let k = i0 + i;
      if (k >= this.n) { if (!this.volta) break; k %= this.n; }
      if (k < 0) continue;
      const s = f(i / SR, i);
      this.seco[0][k] += s * e; this.seco[1][k] += s * d;
      this.sala[0][k] += s * e * sala; this.sala[1][k] += s * d * sala;
    }
  }

  // Sala grande: quatro linhas de atraso cruzadas, com o agudo morrendo antes. No laço, roda duas vezes para a cauda dar a volta.
  misturar({ eco = 0.8, pico = 0.84, aperto = 1.6, corta = 34, brilho = 3.2, grave = 0.62, forca = null } = {}) {
    const atrasos = [1557, 1949, 2411, 3089].map((x) => ({ b: new Float32Array(x), i: 0, lp: 0 }));
    const fora = [new Float32Array(this.n), new Float32Array(this.n)];
    for (let volta = 0; volta < (this.volta ? 2 : 1); volta++) {
      for (let i = 0; i < this.n; i++) {
        const v = atrasos.map((a) => { const x = a.b[a.i]; a.lp += 0.35 * (x - a.lp); return a.lp * eco; });
        const soma = (v[0] + v[1] + v[2] + v[3]) / 2;
        atrasos.forEach((a, k) => { a.b[a.i] = this.sala[k & 1][i] + v[k] - soma; a.i = (a.i + 1) % a.b.length; });
        fora[0][i] = v[0] - v[2]; fora[1][i] = v[1] - v[3];
      }
    }
    const sai = [0, 1].map((c) => {
      const o = new Float32Array(this.n);
      const k = Math.exp(-TAU * corta / SR);
      let x1 = 0; let y1 = 0; let g = 0; let a = 0;
      // Mais presença e menos grave: sem isso, a caixa de um notebook não toca quase nada. `forca(t)`: volume ao longo da peça.
      const [kg, ka] = [1 - Math.exp(-TAU * 130 / SR), 1 - Math.exp(-TAU * 1300 / SR)];
      for (let i = 0; i < this.n; i++) {
        const x = this.seco[c][i] + fora[c][i];
        y1 = k * (y1 + x - x1); x1 = x;
        g += kg * (y1 - g); a += ka * (y1 - a);
        o[i] = (y1 + (grave - 1) * g + (brilho - 1) * (y1 - a)) * (forca ? forca(i / SR) : 1);
      }
      return o;
    });
    let m = 1e-9;
    for (const o of sai) for (const x of o) m = Math.max(m, Math.abs(x));
    for (const o of sai) for (let i = 0; i < o.length; i++) o[i] = pico * Math.tanh(aperto * o[i] / m) / Math.tanh(aperto);
    if (!this.volta) for (const o of sai) for (let i = 0; i < 4000; i++) o[o.length - 1 - i] *= i / 4000;
    return sai;
  }
}

const arco = (t, dura, sobe, desce) => Math.min(1, t / sobe) * Math.min(1, Math.max(0, (dura - t) / desce));
// Dente de serra sem o chiado do agudo (polyBLEP).
function serra(f) {
  let p = 0;
  return (k = 1) => {
    const dt = (f * k) / SR;
    p += dt; if (p >= 1) p -= 1;
    let y = 2 * p - 1;
    if (p < dt) { const x = p / dt; y -= x + x - x * x - 1; } else if (p > 1 - dt) { const x = (p - 1) / dt; y -= x * x + x + x + 1; }
    return y;
  };
}
// Filtro de estado variável: devolve grave, banda e agudo.
function filtro() {
  let g = 0; let b = 0;
  return (x, f, q = 0.8) => { const k = 2 * Math.sin(Math.PI * Math.min(0.16, f / SR)); g += k * b; const a = x - g - b / q; b += k * a; return [g, b, a]; };
}

// ---- Tambores ----
export function taiko(m, em, vol = 1, { grave = 52, dura = 1.1, pan = 0 } = {}) {
  let fase = 0; const f = filtro();
  m.nota(em, dura, (t) => { fase += (TAU * (grave + 95 * Math.exp(-t * 34))) / SR; return Math.sin(fase) * Math.exp(-t * 4.2) + 0.55 * f(m.r(), 900)[0] * Math.exp(-t * 38); }, { vol, pan, sala: 0.4 });
}
export function timpano(m, em, nota, vol = 1, dura = 1.8) {
  const w = hz(nota); const f = filtro();
  m.nota(em, dura, (t) => Math.exp(-t * 2.4) * (Math.sin(TAU * w * t * (1 + 0.02 * Math.exp(-t * 20))) + 0.45 * Math.sin(TAU * w * 1.5 * t) * Math.exp(-t * 3) + 0.25 * Math.sin(TAU * w * 1.98 * t) * Math.exp(-t * 5)) + 0.4 * f(m.r(), 1400)[0] * Math.exp(-t * 50), { vol, sala: 0.45 });
}
export function caixa(m, em, vol = 1, pan = 0.15) {
  const f = filtro();
  m.nota(em, 0.28, (t) => f(m.r(), 2600, 0.7)[2] * Math.exp(-t * 19) * 0.7 + Math.sin(TAU * 190 * t) * Math.exp(-t * 28) * 0.6, { vol, pan, sala: 0.3 });
}
export function madeira(m, em, vol = 1, nota = 84, pan = 0.3) {
  const w = hz(nota);
  m.nota(em, 0.14, (t) => (Math.sin(TAU * w * t) + 0.4 * Math.sin(TAU * w * 2.7 * t)) * Math.exp(-t * 55), { vol, pan, sala: 0.35 });
}
export function prato(m, em, vol = 1, dura = 2.6) {
  const f = filtro();
  m.nota(em, dura, (t) => f(m.r(), 5200, 0.6)[2] * Math.exp(-t * 1.9) * Math.min(1, t / 0.004), { vol, sala: 0.35 });
}
export function gongo(m, em, vol = 1, nota = 38, dura = 4.5) {
  const w = hz(nota); const p = [1, 1.51, 2.09, 2.76, 3.41, 4.53];
  m.nota(em, dura, (t) => p.reduce((s, k, i) => s + Math.sin(TAU * w * k * t + i) * Math.exp(-t * (0.7 + 0.35 * i)) / (1 + 0.6 * i), 0) * Math.min(1, t / 0.02) * 0.6, { vol, sala: 0.5 });
}
export function sino(m, em, nota, vol = 1, pan = 0, dura = 2.4) {
  const w = hz(nota);
  m.nota(em, dura, (t) => (Math.sin(TAU * w * t) + 0.5 * Math.sin(TAU * w * 2.76 * t) * Math.exp(-t * 3) + 0.25 * Math.sin(TAU * w * 5.4 * t) * Math.exp(-t * 7)) * Math.exp(-t * 2.2), { vol, pan, sala: 0.6 });
}
// Sopro que cresce até o golpe e some de uma vez.
export function subida(m, em, dura, vol = 1) {
  const f = filtro();
  m.nota(em, dura, (t) => { const k = t / dura; return f(m.r(), 300 + 5200 * k * k, 2.2)[1] * k ** 2.6; }, { vol, sala: 0.2 });
}

// ---- Cordas, metais, sopros e vozes ----
// `treme`: arcadas por segundo; `abre`: corte do filtro.
export function cordas(m, em, nota, dura, vol = 1, { sobe = 0.12, desce = 0.18, abre = 2600, treme = 0, pan = -0.2, vozes = 5, cresce = 0 } = {}) {
  const v = Array.from({ length: vozes }, (_, i) => serra(hz(nota) * 2 ** (((i - (vozes - 1) / 2) * 7) / 1200)));
  const f = filtro();
  m.nota(em, dura, (t) => { const vib = 1 + 0.0035 * Math.sin(TAU * 5.4 * t) * Math.min(1, t * 2); let s = 0; for (const o of v) s += o(vib); return f(s / vozes, abre, 0.75)[0] * arco(t, dura, sobe, desce) * (treme ? 0.55 + 0.45 * Math.abs(Math.sin(Math.PI * treme * t)) : 1) * (cresce ? 0.25 + 0.75 * (t / dura) ** cresce : 1); }, { vol, pan, sala: 0.35 });
}
export const espicato = (m, em, nota, vol = 1, pan = -0.3) => cordas(m, em, nota, 0.17, vol, { sobe: 0.006, desce: 0.13, abre: 3200, vozes: 3, pan });
// O filtro abre com o ataque: é isso que faz soar metal, e não órgão.
export function metal(m, em, nota, dura, vol = 1, { brilho = 2600, pan = 0.2, sobe = 0.045, cresce = 0 } = {}) {
  const v = [-5, 0, 6].map((c) => serra(hz(nota) * 2 ** (c / 1200)));
  const [f, g] = [filtro(), filtro()];
  m.nota(em, dura, (t) => { const e = arco(t, dura, sobe, 0.14) * (cresce ? 0.2 + 0.8 * (t / dura) ** cresce : 0.75 + 0.25 * Math.exp(-t * 6)); const s = (v[0]() + v[1]() + v[2]()) / 3; const c = 240 + brilho * e * e; return Math.tanh(1.7 * g(f(s, c, 1)[0], c, 0.8)[0]) * e; }, { vol, pan, sala: 0.35 });
}
// Flauta de bambu: seno com sopro e a nota que chega por baixo.
export function flauta(m, em, nota, dura, vol = 1, { pan = 0.25, sopro = 0.5 } = {}) {
  const w = hz(nota); const f = filtro(); let p = 0;
  m.nota(em, dura, (t) => { const e = arco(t, dura, 0.06, 0.16); p += (TAU * w * (1 - 0.035 * Math.exp(-t * 16) + 0.007 * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 1.6))) / SR; return e * (Math.sin(p) + 0.28 * Math.sin(2 * p) + 0.1 * Math.sin(3 * p) + sopro * f(m.r(), Math.min(6500, w * 2.4), 3)[1] * (0.35 + 0.9 * Math.exp(-t * 14))); }, { vol, pan, sala: 0.55 });
}
// Corda dedilhada (Karplus-Strong).
export function dedilha(m, em, nota, vol = 1, { dura = 1.1, pan = -0.1, brilho = 0.62 } = {}) {
  const N = Math.max(2, Math.round(SR / hz(nota))); const b = Float32Array.from({ length: N }, () => m.r()); let i = 0; let a = 0;
  m.nota(em, dura, (t) => { const x = b[i]; a = brilho * x + (1 - brilho) * a; b[i] = a * 0.996; i = (i + 1) % N; return x * Math.min(1, (dura - t) / 0.1); }, { vol, pan, sala: 0.3 });
}
const VOGAL = { a: [[730, 1], [1090, 0.55], [2440, 0.25]], o: [[500, 1], [850, 0.5], [2400, 0.12]], u: [[330, 1], [700, 0.3], [2300, 0.06]] };
export function coro(m, em, nota, dura, vol = 1, { vogal = 'o', sobe = 0.35, cresce = 0, pan = 0 } = {}) {
  const v = [-14, -6, 1, 8, 15].map((c, i) => ({ s: serra(hz(nota) * 2 ** (c / 1200)), w: 4.6 + 0.37 * i }));
  const F = VOGAL[vogal].map(([f, g]) => [f, g, filtro()]);
  m.nota(em, dura, (t) => { let x = 0; for (const o of v) x += o.s(1 + 0.005 * Math.sin(TAU * o.w * t)); let y = 0; for (const [f, g, q] of F) y += g * q(x / 5, f, 7)[1] / 3; return y * arco(t, dura, sobe, 0.3) * (cresce ? 0.2 + 0.8 * (t / dura) ** cresce : 1); }, { vol: vol * 1.6, pan, sala: 0.6 });
}
export function orgao(m, em, nota, dura, vol = 1, { cresce = 0 } = {}) {
  const w = hz(nota); const reg = [[0.5, 0.7], [1, 1], [2, 0.7], [3, 0.35], [4, 0.4], [6, 0.18], [8, 0.2]];
  m.nota(em, dura, (t) => reg.reduce((s, [k, g], i) => s + g * Math.sin(TAU * w * k * t * (1 + 0.0004 * i)), 0) * 0.35 * arco(t, dura, 0.03, 0.2) * (cresce ? 0.3 + 0.7 * (t / dura) ** cresce : 1), { vol, sala: 0.5 });
}
export function fundo(m, em, nota, dura, vol = 1) { // o grave que se sente mais do que se ouve
  const w = hz(nota); const f = filtro(); const s = serra(w * 1.003);
  m.nota(em, dura, (t) => (0.8 * Math.sin(TAU * w * t) + 0.6 * f(s(), 190 + 70 * Math.sin(t * 1.7), 1.6)[0]) * arco(t, dura, 0.4, 0.5), { vol, sala: 0.2 });
}

export function wav([e, d]) {
  const b = Buffer.alloc(44 + e.length * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + e.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(e.length * 4, 40);
  for (let i = 0; i < e.length; i++) { b.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, e[i]))), 44 + i * 4); b.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, d[i]))), 46 + i * 4); }
  return b;
}
