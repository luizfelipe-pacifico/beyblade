// Trilhas originais (D-239): o toque de entrada de cada fera (o vídeo tem 7 s e é mudo até o rugido, aos 4,8 s) e a música das
// feras em campo, em duas intensidades que andam juntas. `npm run audio:trilhas [-- <nome>]`; precisa do ffmpeg.
// Partituras próprias: nenhuma melodia do anime. A saída fica em pesquisa-bakuten/trilhas/, e o sync-art copia para o jogo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as O from './lib/orquestra.js';
import * as R from './lib/rock.js';
import { renderWav } from './lib/synth.js';
import { sonsDasFeras } from './lib/vozes-das-feras.js';

const FORA = path.join(import.meta.dirname, '..', 'pesquisa-bakuten', 'trilhas');
const BATE_METAL = path.join(import.meta.dirname, '..', 'pesquisa-bakuten', 'sons-batalha', 'sons');
export const CHOQUES = 4; // variações de cada pancada (D-250)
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
  // A guitarra abafada entra por baixo e aperta junto (D-250).
  const grave = p.raiz > 40 ? p.raiz - 12 : p.raiz;
  for (let t = 2.4, passo = 0.3; t < GOLPE - 0.2; t += passo, passo = Math.max(0.1, passo * 0.93)) { R.parede(m, t, grave, 0.16, 0.12 + 0.3 * ((t - 2.4) / 2.4), { abafa: true }); R.bumbo(m, t, 0.3 * (t / GOLPE)); }
  R.parede(m, GOLPE, grave, 1.9, 0.6); R.bumbo(m, GOLPE, 1.1); R.ataque(m, GOLPE, 0.9); R.baixo(m, GOLPE, grave, 1.8, 0.8);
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

// Rock pesado (D-250). `base` e `cheia` têm o mesmo compasso e o mesmo riff: dá para passar de uma para a outra no meio.
const RIFF = [0, 3, 6, 9, 12, 14]; // semicolcheias que a guitarra solta; as outras são abafadas
export function feras(cheia) {
  const comp = 4 * BATE;
  const s16 = BATE / 4;
  const m = new O.Mesa(32 * comp, { volta: true, semente: 5 });
  for (let c = 0; c < 32; c++) {
    const t = c * comp;
    const r = ACORDES[c % 16];
    const tr = MENOR[r];
    const parte = Math.floor(c / 8); // 0 ameaça, 1 canto, 2 resposta, 3 tudo
    const aberto = parte === 2; // no refrão os acordes soam inteiros
    if (aberto) for (const [i, d] of [[0, 6], [6, 6], [12, 4]]) R.parede(m, t + i * s16, r, d * s16 * 0.98, cheia ? 0.7 : 0.5);
    else for (let i = 0; i < 16; i++) { const solta = RIFF.includes(i); if (!solta && i % 2 && !cheia) continue; R.parede(m, t + i * s16, r, solta ? 2.4 * s16 : s16, (solta ? 0.64 : 0.46) * (cheia ? 1 : 0.8), { abafa: !solta }); }
    for (let i = 0; i < 16; i += 2) R.baixo(m, t + i * s16, r - (r > 38 ? 12 : 0), 2 * s16 * 0.95, 0.6);
    // Bateria: bumbo no riff, caixa no 2 e no 4.
    for (const i of cheia ? [0, 3, 6, 8, 10, 14] : [0, 6, 8]) R.bumbo(m, t + i * s16, i ? 0.85 : 1);
    if (cheia && parte === 3) for (const i of [1, 2, 5, 7, 9, 11, 13, 15]) R.bumbo(m, t + i * s16, 0.55); // bumbo duplo
    for (const i of [4, 12]) R.caixaRock(m, t + i * s16, cheia ? 0.8 : 0.55);
    for (let i = 0; i < 16; i += 2) R.chimbal(m, t + i * s16, i % 4 ? 0.3 : 0.5, aberto && i % 4 === 2);
    if (c % 8 === 0 || (cheia && c % 4 === 0)) R.ataque(m, t, 0.8);
    if (c % 8 === 7) for (let i = 8; i < 16; i++) R.tom(m, t + i * s16, 50 - (i - 8) * 1.6, 0.35 + 0.05 * (i - 8), (i - 12) / 6);
    // As feras continuam lá: tambor grande e coro por trás da banda.
    if (cheia) { O.taiko(m, t, 0.55); if (parte > 0) for (const n of tr) O.coro(m, t, r + 12 + n, comp, 0.2, { vogal: parte === 3 ? 'a' : 'o', sobe: 0.08 }); }
  }
  const cantar = (canto, de, vozes) => { for (const [i, n, d] of canto) for (const v of vozes) v(de * comp + (i * BATE) / 2, n, (d * BATE) / 2); };
  const guia = (vol, pan, sobe = 0) => (t, n, d) => R.solo(m, t, n + sobe, d + 0.03, vol, { pan });
  if (cheia) {
    cantar(CANTO, 8, [guia(0.62, 0.1)]);
    cantar(RESPOSTA, 16, [guia(0.55, -0.35), guia(0.42, 0.35, 12)]);
    cantar(CANTO, 24, [guia(0.55, -0.35), guia(0.42, 0.35, 12), (t, n, d) => O.metal(m, t, n, d, 0.3, { brilho: 2600 })]);
  } else cantar(CANTO, 24, [guia(0.4, 0.1)]);
  return m.misturar({ eco: 0.72, aperto: cheia ? 1.7 : 1.4, pico: cheia ? 0.86 : 0.76, grave: 1.05, brilho: 1.7, corta: 28 });
}

// Tela inicial e menus (D-247, D-250): rock instrumental, em laço. Ré menor, 116 por minuto, 24 compassos: a guitarra limpa sozinha, a
// banda entra com o tema, e o tema volta cheio, com a segunda guitarra.
const ESPERA_ACORDES = [38, 34, 41, 36, 38, 34, 33, 33];
const TEMA = [[0, 62, 2], [2, 65, 1], [3, 67, 1], [4, 69, 4], [8, 70, 3], [11, 69, 1], [12, 65, 4], [16, 69, 2], [18, 72, 2], [20, 77, 4], [24, 76, 3], [27, 74, 1], [28, 72, 4],
  [32, 74, 3], [35, 72, 1], [36, 69, 4], [40, 70, 2], [42, 69, 2], [44, 65, 4], [48, 64, 6], [54, 65, 2], [56, 64, 4], [60, 61, 3]];
export function telaInicial() {
  const bate = 60 / 116;
  const comp = 4 * bate;
  const m = new O.Mesa(24 * comp, { volta: true, semente: 23 });
  for (let c = 0; c < 24; c++) {
    const t = c * comp;
    const r = ESPERA_ACORDES[c % 8];
    const tr = MENOR[r];
    const parte = Math.floor(c / 8);
    for (let i = 0; i < 8; i++) O.dedilha(m, t + (i * bate) / 2, r + 24 + [0, tr[2], 12, 12 + tr[1], 12 + tr[2], 12 + tr[1], 12, tr[2]][i], (i % 4 ? 0.3 : 0.44) * (parte ? 0.6 : 1), { dura: 1.3, pan: i % 2 ? 0.35 : -0.35, brilho: 0.72 });
    R.baixo(m, t, r, comp * 0.97, parte ? 0 : 0.35);
    if (!parte) { R.bumbo(m, t, 0.5); if (c >= 4) { R.chimbal(m, t + 2 * bate, 0.3); R.bumbo(m, t + 2.5 * bate, 0.35); } if (c === 7) for (let i = 0; i < 8; i++) R.tom(m, t + 2 * bate + (i * bate) / 4, 50 - i * 1.6, 0.3 + 0.05 * i, (i - 4) / 6); continue; }
    for (const [i, d] of parte === 1 ? [[0, 3], [3, 3], [6, 2]] : [[0, 1.5], [1.5, 1.5], [3, 3], [6, 2]]) R.parede(m, t + (i * bate) / 2, r, (d * bate) / 2 * 0.97, 0.5 + 0.1 * (parte - 1));
    for (let i = 0; i < 8; i++) R.baixo(m, t + (i * bate) / 2, r, bate * 0.48, 0.5);
    for (const i of parte === 1 ? [0, 3, 4] : [0, 1.5, 3, 4, 5, 7]) R.bumbo(m, t + (i * bate) / 2, i ? 0.8 : 1);
    for (const i of [2, 6]) R.caixaRock(m, t + (i * bate) / 2, 0.62);
    for (let i = 0; i < 8; i++) R.chimbal(m, t + (i * bate) / 2, i % 2 ? 0.3 : 0.45, parte === 2 && i % 2 === 1);
    if (c % 4 === 0) R.ataque(m, t, 0.65);
  }
  const cantar = (de, voz) => { for (const [i, n, d] of TEMA) voz(de * comp + (i * bate) / 2, n, (d * bate) / 2); };
  cantar(8, (t, n, d) => R.solo(m, t, n, d + 0.03, 0.5, { pan: 0.05 }));
  cantar(16, (t, n, d) => R.solo(m, t, n, d + 0.03, 0.44, { pan: -0.35 }));
  cantar(16, (t, n, d) => R.solo(m, t, n + 12, d + 0.03, 0.32, { pan: 0.35 }));
  return m.misturar({ eco: 0.82, aperto: 1.4, pico: 0.74, grave: 1.05, brilho: 1.7, corta: 28 });
}

export const FERAS = Object.keys(TOQUES);
const PECAS = { ...Object.fromEntries(FERAS.map((s) => [`entrada-${s}`, () => toque(s)])), 'feras-base': () => feras(false), 'feras-cheia': () => feras(true), 'tela-inicial': telaInicial };
if (process.argv[1] === import.meta.filename) {
  mkdirSync(FORA, { recursive: true });
  const so = process.argv[2];
  // As pancadas ficam em WAV, curtas: começam na hora, sem decodificar.
  for (const [nome, forte] of [['choque-forte', true], ['choque-leve', false]]) {
    if (so && !nome.includes(so)) continue;
    for (let i = 1; i <= CHOQUES; i++) writeFileSync(path.join(BATE_METAL, `${nome}-${i}.wav`), O.wav(R.choque(i + (forte ? 0 : 20), forte)));
    console.log(nome);
  }
  for (const [nome, receita] of Object.entries(sonsDasFeras())) { // a luta corpo a corpo (D-255)
    if (!so || nome.includes(so) || so === 'vozes') writeFileSync(path.join(BATE_METAL, `${nome}.wav`), renderWav(receita));
  }
  for (const [nome, faz] of Object.entries(PECAS)) {
    if (so && !nome.includes(so)) continue;
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libvorbis', '-q:a', '5', path.join(FORA, `${nome}.ogg`)], { input: O.wav(faz()), maxBuffer: 1 << 28 });
    console.log(nome);
  }
}
