// Trilhas originais (D-239): o toque de entrada de cada fera (o vídeo tem 7 s e é mudo até o rugido, aos 4,8 s) e a música das
// feras em campo, em duas intensidades que andam juntas. `npm run audio:trilhas [-- <nome>]`; precisa do ffmpeg.
// Partituras próprias: nenhuma melodia do anime. A saída fica em pesquisa-bakuten/trilhas/, e o sync-art copia para o jogo.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import * as O from './lib/orquestra.js';

const FORA = path.join(import.meta.dirname, '..', 'pesquisa-bakuten', 'trilhas');
export const GOLPE = 4.8; // s em que a fera ruge no vídeo
const DURA = 7.4;

// raiz: nota grave (MIDI); escala: graus em semitons; motivo: [tempo em s, grau, duração]; voz: quem canta; pulso: quem marca.
const TOQUES = {
  dragoon: { raiz: 38, escala: [0, 2, 3, 7, 8], motivo: [[0.7, 4, 0.7], [1.5, 3, 0.35], [1.9, 2, 1.1], [3.2, 5, 0.3], [3.55, 6, 0.9]], voz: 'flauta', pulso: 'taiko', cama: 'redemoinho', vogal: 'u' },
  'gaia-dragoon': { raiz: 36, escala: [0, 1, 3, 5, 7], motivo: [[0.8, 0, 1], [2, 1, 0.5], [2.6, 0, 0.9], [3.7, 3, 0.8]], voz: 'tuba', pulso: 'timpano', cama: 'terra', vogal: 'o' },
  dranzer: { raiz: 40, escala: [0, 2, 3, 7, 11], motivo: [[0.8, 0, 0.4], [1.25, 3, 0.9], [2.4, 2, 0.4], [2.85, 4, 0.5], [3.4, 5, 1.1]], voz: 'trompa', pulso: 'timpano', cama: 'tremulo', vogal: 'a' },
  'black-dranzer': { raiz: 36, escala: [0, 1, 3, 6, 8], motivo: [[0.6, 5, 0.6], [1.25, 4, 0.6], [1.9, 3, 0.6], [2.55, 1, 1], [3.7, 3, 0.9]], voz: 'orgao', pulso: 'sino', cama: 'coro', vogal: 'a' },
  driger: { raiz: 45, escala: [0, 1, 5, 7, 10], motivo: [[0.6, 5, 0.2], [0.8, 6, 0.2], [1, 5, 0.6], [1.8, 3, 0.2], [2, 4, 0.2], [2.2, 3, 0.6], [3, 6, 0.15], [3.2, 7, 0.15], [3.4, 8, 0.15], [3.6, 9, 0.9]], voz: 'shamisen', pulso: 'madeira', cama: 'tremulo', vogal: 'o' },
  draciel: { raiz: 35, escala: [0, 2, 3, 7, 8], motivo: [[1, 0, 1.3], [2.5, 2, 0.7], [3.3, 1, 1.3]], voz: 'violoncelo', pulso: 'gongo', cama: 'coro', vogal: 'o' },
  wolborg: { raiz: 42, escala: [0, 2, 3, 7, 11], motivo: [[0.6, 7, 1.2], [1.9, 6, 0.5], [2.45, 5, 0.9], [3.5, 9, 1.1]], voz: 'violino', pulso: 'sininhos', cama: 'gelo', vogal: 'u' },
  falborg: { raiz: 43, escala: [0, 1, 4, 5, 7], motivo: [[0.6, 5, 0.25], [0.85, 7, 0.25], [1.1, 9, 0.8], [2.2, 8, 0.25], [2.45, 7, 0.25], [2.7, 5, 0.7], [3.6, 10, 1]], voz: 'flauta', pulso: 'caixa', cama: 'redemoinho', vogal: 'u' },
  galeon: { raiz: 40, escala: [0, 1, 4, 5, 7], motivo: [[0.9, 0, 0.3], [1.2, 1, 0.3], [1.5, 2, 0.9], [2.7, 1, 0.3], [3, 0, 0.5], [3.6, 3, 0.9]], voz: 'tuba', pulso: 'tribo', cama: 'terra', vogal: 'a' },
  griffolyon: { raiz: 38, escala: [0, 2, 3, 7, 9], motivo: [[0.8, 5, 0.18], [1, 5, 0.18], [1.2, 7, 0.9], [2.4, 5, 0.18], [2.6, 7, 0.18], [2.8, 8, 0.9], [3.8, 10, 0.8]], voz: 'trompete', pulso: 'caixa', cama: 'tremulo', vogal: 'a' },
  zeus: { raiz: 36, escala: [0, 2, 3, 7, 8], motivo: [[0.9, 0, 0.9], [1.9, 3, 0.9], [2.9, 4, 0.9], [3.8, 5, 0.85]], voz: 'coral', pulso: 'timpano', cama: 'coro', vogal: 'a' },
};
const grau = (p, g, oitava = 0) => p.raiz + 12 * (oitava + Math.floor(g / p.escala.length)) + p.escala[((g % p.escala.length) + p.escala.length) % p.escala.length];
const VOZ = {
  flauta: (m, t, n, d, v) => O.flauta(m, t, n + 24, d + 0.25, 0.75 * v),
  tuba: (m, t, n, d, v) => { O.metal(m, t, n, d + 0.1, 1.1 * v, { brilho: 1100 }); O.metal(m, t, n - 12, d + 0.1, 0.8 * v, { brilho: 700, pan: -0.2 }); },
  trompa: (m, t, n, d, v) => O.metal(m, t, n + 12, d + 0.12, v, { brilho: 1700, sobe: 0.07 }),
  trompete: (m, t, n, d, v) => O.metal(m, t, n + 12, d + 0.06, 0.85 * v, { brilho: 3600, sobe: 0.025 }),
  orgao: (m, t, n, d, v) => { O.orgao(m, t, n + 12, d + 0.1, 0.7 * v); O.orgao(m, t, n + 18, d + 0.1, 0.3 * v); }, // com o trítono, o intervalo do diabo
  shamisen: (m, t, n, d, v) => { O.dedilha(m, t, n + 12, 0.9 * v, { dura: 0.5 + d }); O.dedilha(m, t + 0.012, n, 0.5 * v, { dura: 0.5 + d, pan: 0.2 }); },
  violoncelo: (m, t, n, d, v) => O.cordas(m, t, n + 12, d + 0.3, 1.2 * v, { abre: 1500, vozes: 3, pan: 0 }),
  violino: (m, t, n, d, v) => O.cordas(m, t, n + 24, d + 0.3, 0.75 * v, { abre: 3800, vozes: 2, pan: 0.15, sobe: 0.16 }),
  coral: (m, t, n, d, v) => { O.coro(m, t, n + 12, d + 0.3, 0.9 * v, { vogal: 'a', sobe: 0.12 }); O.coro(m, t, n, d + 0.3, 0.8 * v, { vogal: 'o', sobe: 0.12 }); },
};
const PULSO = {
  taiko: (m, t, v) => O.taiko(m, t, v),
  timpano: (m, t, v, p) => O.timpano(m, t, p.raiz, v),
  sino: (m, t, v, p) => { O.sino(m, t, p.raiz + 12, 0.7 * v); O.taiko(m, t, 0.5 * v, { grave: 40 }); },
  madeira: (m, t, v, p) => { O.madeira(m, t, 0.6 * v, p.raiz + 45); O.taiko(m, t, 0.7 * v, { grave: 62, dura: 0.6 }); },
  gongo: (m, t, v, p) => { O.taiko(m, t, v, { grave: 38, dura: 1.6 }); O.gongo(m, t, 0.25 * v, p.raiz, 2); },
  sininhos: (m, t, v, p) => { O.sino(m, t, p.raiz + 48, 0.22 * v, 0.4); O.sino(m, t + 0.09, p.raiz + 51, 0.16 * v, -0.4); O.taiko(m, t, 0.55 * v, { grave: 46 }); },
  caixa: (m, t, v) => { O.caixa(m, t, 0.45 * v); O.taiko(m, t, 0.6 * v, { grave: 58, dura: 0.6 }); },
  tribo: (m, t, v) => { O.taiko(m, t, v, { grave: 60, pan: -0.4, dura: 0.7 }); O.taiko(m, t + 0.13, 0.6 * v, { grave: 88, pan: 0.4, dura: 0.4 }); },
};
const CAMA = {
  redemoinho: (m, p) => { for (let t = 1, i = 0; t < GOLPE - 0.15; t += 0.115, i++) O.espicato(m, t, grau(p, [0, 1, 2, 3, 4, 3, 2, 1][i % 8], 2), 0.12 + 0.4 * (t / GOLPE) ** 3, Math.sin(i * 0.7) * 0.8); },
  terra: (m, p) => { O.fundo(m, 0.3, p.raiz - 7, GOLPE - 0.5, 0.5); O.cordas(m, 1.4, p.raiz + 1, GOLPE - 1.55, 0.6, { abre: 700, treme: 9, cresce: 1.6 }); },
  tremulo: (m, p) => { for (const [g, pan] of [[0, -0.5], [2, 0], [3, 0.5]]) O.cordas(m, 0.6, grau(p, g, 2), GOLPE - 0.75, 0.42, { treme: 13, cresce: 2, pan }); },
  coro: (m, p) => { for (const [g, o] of [[0, 1], [2, 1], [3, 1]]) O.coro(m, 0.7, grau(p, g, o), GOLPE - 0.85, 0.42, { vogal: p.vogal, cresce: 1.7, pan: g / 3 - 0.4 }); },
  gelo: (m, p) => { O.cordas(m, 0.3, p.raiz + 36, GOLPE - 0.45, 0.24, { abre: 5200, cresce: 1.2, vozes: 3 }); O.cordas(m, 1.8, p.raiz + 37, GOLPE - 1.95, 0.2, { abre: 5200, cresce: 1.8, vozes: 3, pan: 0.5 }); },
};

export function toque(slug) {
  const p = TOQUES[slug];
  const m = new O.Mesa(DURA, { semente: 11 + Object.keys(TOQUES).indexOf(slug) * 97 });
  // A ameaça: o grave, um golpe só e quem canta, sozinho.
  O.fundo(m, 0, p.raiz - 12, GOLPE - 0.1, 0.75);
  PULSO[p.pulso](m, 0.02, 0.9, p);
  O.gongo(m, 0.02, 0.35, p.raiz, 3.5);
  CAMA[p.cama](m, p);
  for (const [t, g, d] of p.motivo) VOZ[p.voz](m, t, grau(p, g), d, 0.55 + 0.45 * (t / GOLPE));
  // Os tambores apertam o passo.
  for (let t = 1.2, passo = 0.62; t < GOLPE - 0.2; t += passo, passo = Math.max(0.115, passo * 0.86)) PULSO[p.pulso](m, t, 0.3 + 0.6 * (t / GOLPE) ** 2, p);
  O.subida(m, GOLPE - 1.7, 1.6, 0.5);
  // O golpe, com o rugido: todos juntos, com o semitom que não resolve.
  O.taiko(m, GOLPE, 1.5, { grave: 40, dura: 2.2 }); O.taiko(m, GOLPE + 0.03, 0.9, { grave: 62, pan: 0.5 }); O.timpano(m, GOLPE, p.raiz, 1);
  O.prato(m, GOLPE, 0.5); O.gongo(m, GOLPE, 0.6, p.raiz - 5, 2.6);
  for (const [n, pan] of [[0, -0.5], [7, 0.5], [12, -0.2], [15, 0.3]]) O.metal(m, GOLPE, p.raiz + n, 1.5, 0.75, { brilho: 3000, pan, sobe: 0.012 });
  for (const n of [24, 25, 31]) O.cordas(m, GOLPE, p.raiz + n, 1.7, 0.4, { sobe: 0.01, treme: 15, desce: 0.9 });
  O.coro(m, GOLPE, p.raiz + 12, 2, 0.8, { vogal: 'a', sobe: 0.03 }); O.coro(m, GOLPE, p.raiz + 24, 2, 0.5, { vogal: 'a', sobe: 0.03 });
  VOZ[p.voz](m, GOLPE + 0.95, grau(p, 0), 1, 0.7);
  PULSO[p.pulso](m, GOLPE + 0.95, 0.8, p);
  return m.misturar({ eco: 0.82, aperto: 1.8, forca: (t) => (t < GOLPE - 0.01 ? 0.42 + 0.23 * (t / GOLPE) ** 1.5 : 1) }); // a ameaça fica por baixo: o golpe precisa sobrar
}

// As feras em campo: ré menor, 150 por minuto, 32 compassos em laço. `cheia` soma metais, coro e os tambores grandes.
const BPM = 150;
const BATE = 60 / BPM;
const ACORDES = [38, 38, 34, 36, 38, 38, 41, 33, 34, 36, 38, 38, 34, 36, 33, 33]; // Dm Dm Bb C Dm Dm F A | Bb C Dm Dm Bb C A A
const MENOR = { 38: [0, 3, 7], 34: [0, 4, 7], 36: [0, 4, 7], 41: [0, 4, 7], 33: [0, 4, 7] };
// Melodia de 8 compassos, em colcheias: [começo, nota, duração].
const CANTO = [[0, 62, 3], [3, 65, 1], [4, 69, 4], [8, 67, 3], [11, 65, 1], [12, 64, 4], [16, 65, 2], [18, 62, 2], [20, 58, 4], [24, 60, 3], [27, 62, 1], [28, 64, 4], [32, 69, 3], [35, 70, 1], [36, 69, 2], [38, 65, 2], [40, 74, 6], [46, 72, 2], [48, 72, 3], [51, 70, 1], [52, 69, 4], [56, 73, 4], [60, 69, 4]];
const RESPOSTA = [[0, 70, 4], [4, 74, 4], [8, 72, 3], [11, 70, 1], [12, 67, 4], [16, 69, 6], [22, 67, 1], [23, 65, 1], [24, 62, 8], [32, 70, 2], [34, 72, 2], [36, 74, 4], [40, 76, 3], [43, 74, 1], [44, 72, 4], [48, 73, 8], [56, 76, 4], [60, 73, 4]];

export function feras(cheia) {
  const comp = 4 * BATE;
  const m = new O.Mesa(32 * comp, { volta: true, semente: 5 });
  for (let c = 0; c < 32; c++) {
    const t = c * comp;
    const r = ACORDES[c % 16];
    const tr = MENOR[r];
    const parte = Math.floor(c / 8); // 0 ameaça, 1 canto, 2 resposta, 3 tudo
    // Cordas em semicolcheias, com o acento fora do lugar: 3+3+3+3+4.
    for (let i = 0; i < 16; i++) { const forte = [0, 3, 6, 9, 12].includes(i); O.espicato(m, t + (i * BATE) / 4, r + 24 + (forte ? tr[(i / 3) % 3 | 0] : i % 2 ? 0 : 12), forte ? 0.5 : 0.24, forte ? -0.35 : 0.3); }
    for (const i of [0, 3, 6, 8, 11, 14]) O.cordas(m, t + (i * BATE) / 4, r, 0.24, 0.75, { sobe: 0.008, desce: 0.1, abre: 900, vozes: 3, pan: 0 });
    O.fundo(m, t, r - 12 < 24 ? r : r - 12, comp, 0.4);
    O.taiko(m, t, cheia ? 1 : 0.6); O.taiko(m, t + 1.5 * BATE, cheia ? 0.7 : 0.35, { grave: 60, pan: -0.3 }); O.taiko(m, t + 2.5 * BATE, cheia ? 0.8 : 0.4, { grave: 56, pan: 0.3 });
    if (!cheia) continue;
    for (const i of [1, 3]) O.caixa(m, t + i * BATE, 0.55);
    for (let i = 0; i < 16; i++) if ([2, 5, 7, 10, 13, 15].includes(i)) O.taiko(m, t + (i * BATE) / 4, 0.28, { grave: 92, dura: 0.3, pan: i % 2 ? 0.6 : -0.6 });
    if (c % 8 === 0) { O.prato(m, t, 0.45); O.gongo(m, t, 0.35, 38, 4); }
    if (c % 8 === 7) for (let i = 0; i < 12; i++) O.taiko(m, t + BATE + (i * BATE) / 4, 0.3 + 0.05 * i, { grave: 70 - 2 * i, dura: 0.5, pan: (i % 3) - 1 });
    // Metais graves no contratempo; o coro segura o acorde.
    for (const i of parte === 0 ? [0, 6] : [0, 3, 6, 12]) { O.metal(m, t + (i * BATE) / 4, r, 0.3, 0.6, { brilho: 1800, pan: -0.25, sobe: 0.015 }); O.metal(m, t + (i * BATE) / 4, r + 7, 0.3, 0.45, { brilho: 1800, pan: 0.25, sobe: 0.015 }); }
    if (parte !== 1) for (const n of tr) O.coro(m, t, r + 12 + n, comp, 0.3, { vogal: parte === 3 ? 'a' : 'o', sobe: 0.08 });
  }
  const cantar = (canto, de, vozes) => { for (const [i, n, d] of canto) for (const v of vozes) v(de * comp + (i * BATE) / 2, n, (d * BATE) / 2); };
  if (cheia) {
    const trompas = (t, n, d) => O.metal(m, t, n, d, 0.8, { brilho: 2300 });
    const violinos = (t, n, d) => O.cordas(m, t, n + 12, d + 0.05, 0.5, { abre: 3600, sobe: 0.04 });
    cantar(CANTO, 8, [trompas]);
    cantar(RESPOSTA, 16, [trompas, violinos]);
    cantar(CANTO, 24, [trompas, violinos, (t, n, d) => O.metal(m, t, n + 12, d, 0.4, { brilho: 3400, pan: 0.5 })]);
  } else {
    cantar(CANTO, 8, [(t, n, d) => O.flauta(m, t, n + 12, d + 0.1, 0.4)]);
    cantar(RESPOSTA, 16, [(t, n, d) => O.cordas(m, t, n, d + 0.1, 0.45, { abre: 1700 })]);
  }
  return m.misturar({ eco: 0.7, aperto: cheia ? 1.7 : 1.3, pico: cheia ? 0.84 : 0.7 });
}

export const FERAS = Object.keys(TOQUES);
const PECAS = { ...Object.fromEntries(FERAS.map((s) => [`entrada-${s}`, () => toque(s)])), 'feras-base': () => feras(false), 'feras-cheia': () => feras(true) };
if (process.argv[1] === import.meta.filename) {
  mkdirSync(FORA, { recursive: true });
  const so = process.argv[2];
  for (const [nome, faz] of Object.entries(PECAS)) {
    if (so && !nome.includes(so)) continue;
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libvorbis', '-q:a', '5', path.join(FORA, `${nome}.ogg`)], { input: O.wav(faz()), maxBuffer: 1 << 28 });
    console.log(nome);
  }
}
