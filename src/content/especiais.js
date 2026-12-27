// Fera bit e ataque especial (D-136): qual fera cada bey traz, o vídeo de cada fera e o roteiro dele.
// São 11 vídeos, um por fera; o nome do golpe vem da bey e é escrito pelo jogo.
import { FERAS_3D } from './feras-3d.js';

const SEM_PREFIXO = { 'master-dragoon': 'dragoon' };

// 'gaia-dragoon-g' é da Gaia Dragoon, não da Dragoon: vale o nome mais longo que abre o slug.
export function feraDaBey(id) {
  const slug = String(id ?? '').split('@')[0];
  if (Object.hasOwn(SEM_PREFIXO, slug)) return SEM_PREFIXO[slug];
  return Object.keys(FERAS_3D).filter((f) => slug === f || slug.startsWith(`${f}-`)).sort((a, b) => b.length - a.length)[0] ?? null;
}

// O catálogo guarda observações entre parênteses; na tela vai só o nome usado no anime.
export const nomeDoGolpe = (especial) => String(especial ?? '').replace(/\s*\([^)]*\)/g, '').trim() || 'Ataque especial';

export const videoDaFera = (fera) => `/video/especiais/${fera}.mp4`;

// Roteiro, em segundos: o lugar aparece, a fera vem andando de longe, os passos de perto, ela para, puxa o ar e ruge.
export const ROTEIRO = { lugar: 0, passos: 1.5, chega: 2.7, para: 4.1, folego: 4.35, ruge: 4.85, golpe: 5.65, clarao: 6.55, fim: 6.95 };
export const QUADROS_POR_SEGUNDO = 30;
const PASSADA = 1.15; // m/s da caminhada

const rampa = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const suave = (x) => x * x * (3 - 2 * x);

export function planoDoVideo(t) {
  const R = ROTEIRO;
  return t < R.passos ? 'lugar' : t < R.chega ? 'passos' : t < R.folego ? 'chega' : 'rosto';
}

// Estado da fera em cada instante: quanto falta andar (m), passo (0 a 1), fase da passada, fôlego e rugido (0 a 1).
export function atuacao(t) {
  const R = ROTEIRO;
  const freia = R.para - 0.7;
  const tempo = Math.min(t, freia) + (t > freia ? (() => { const u = Math.min(t - freia, 0.7); return u - (u * u) / 1.4; })() : 0);
  const total = freia + 0.35;
  return {
    falta: (total - tempo) * PASSADA,
    andou: tempo * PASSADA,
    passo: 1 - suave(rampa(t, freia, R.para)),
    folego: suave(rampa(t, R.folego, R.ruge)) * (1 - rampa(t, R.ruge, R.ruge + 0.12)),
    rugido: suave(rampa(t, R.ruge, R.ruge + 0.16)) * (1 - 0.6 * suave(rampa(t, R.golpe, R.golpe + 0.2))),
    golpe: rampa(t, R.golpe, R.fim) * 0.36, // o golpe acerta a lente junto com o clarão (0,34 é o ponto da pancada)
    clarao: suave(rampa(t, R.clarao, R.fim)),
  };
}

// Com que golpe cada uma pula em cima da câmera no fim: tigre e leão no bote, lobo e Zeus de pata (no bote o corpo deles cobria o rosto), as aves no rasante.
export const GOLPE_DO_VIDEO = {
  driger: 'bote', galeon: 'bote', wolborg: 'patada', zeus: 'patada', dragoon: 'soco', 'gaia-dragoon': 'soco', draciel: 'soco',
  dranzer: 'rasante', 'black-dranzer': 'rasante', falborg: 'rasante', griffolyon: 'patada',
};

// Cenário de cada vídeo: o elemento da fera no anime. Cores em sRGB.
// ceu: [alto, meio, horizonte]; chao: [baixo, alto]; objetos: { tipo, cor, n, alto }; no ar: 'brasa', 'neve', 'chuva', 'folha' ou 'po'.
export const CENAS_DAS_FERAS = {
  dragoon: { nome: 'Olho da tempestade', ceu: ['#0b1a3f', '#2a5c9c', '#a9d8f2'], nuvem: '#dcefff', chao: ['#2d4258', '#7e97a8'], relevo: 5, objetos: { tipo: 'rocha', cor: '#5d7488', n: 60, alto: 2.4 }, ar: 'chuva', raio: '#bfeaff', tornado: true, sol: '#d8ecff' },
  dranzer: { nome: 'Cratera do vulcão', ceu: ['#1c0508', '#7a1a0c', '#ff8a2a'], nuvem: '#5a1a12', chao: ['#1d1110', '#4a2a22'], relevo: 7, objetos: { tipo: 'rocha', cor: '#2f1c19', n: 80, alto: 2.8 }, ar: 'brasa', lava: '#ff5a10', sol: '#ffb36b' },
  'black-dranzer': { nome: 'Abismo das chamas negras', ceu: ['#05020c', '#2a0d4d', '#8b2fe0'], nuvem: '#1a0b30', chao: ['#0f0a17', '#2c2140'], relevo: 7, objetos: { tipo: 'cristal', cor: '#3a1d63', n: 50, alto: 3 }, ar: 'brasa', lava: '#a43dff', sol: '#c79bff' },
  driger: { nome: 'Floresta de bambu', ceu: ['#0d2a22', '#3f8a5a', '#d8f0a8'], nuvem: '#a8d8a0', chao: ['#24402a', '#5d8248'], relevo: 3.5, objetos: { tipo: 'bambu', cor: '#5f9a3e', n: 260, alto: 7 }, ar: 'folha', raio: '#d6ff9a', sol: '#fff0b8' },
  draciel: { nome: 'Rochedos no mar', ceu: ['#0c1033', '#3a4a9a', '#c0b0f0'], nuvem: '#8f8fd8', chao: ['#2b2d44', '#5c5f7e'], relevo: 5, objetos: { tipo: 'rocha', cor: '#454862', n: 60, alto: 3.4 }, ar: 'chuva', agua: '#2f4fae', sol: '#e6dcff' },
  'gaia-dragoon': { nome: 'Cânion de pedra', ceu: ['#2a4f8a', '#c98a4a', '#ffe0a0'], nuvem: '#ffd8a0', chao: ['#7a4a26', '#c98a4e'], relevo: 6, objetos: { tipo: 'pilar', cor: '#b06f3a', n: 46, alto: 8 }, ar: 'po', sol: '#fff0c8' },
  wolborg: { nome: 'Tundra gelada', ceu: ['#0b1f3a', '#3f7fa8', '#d8f6ff'], nuvem: '#c8ecff', chao: ['#8fb6cc', '#eef8ff'], relevo: 5, objetos: { tipo: 'cristal', cor: '#9fe4ff', n: 70, alto: 3.2 }, ar: 'neve', aurora: '#4affc4', sol: '#eaf8ff' },
  falborg: { nome: 'Pico nevado', ceu: ['#103a7a', '#5fa4dc', '#f4fbff'], nuvem: '#ffffff', chao: ['#7f97ad', '#f6fbff'], relevo: 9, objetos: { tipo: 'rocha', cor: '#8aa0b4', n: 70, alto: 3.2 }, ar: 'neve', sol: '#fff6e0' },
  galeon: { nome: 'Ruínas sob o trovão', ceu: ['#07060f', '#33205a', '#8a6ac8'], nuvem: '#3c2f5e', chao: ['#1f1c2b', '#4b4560'], relevo: 4, objetos: { tipo: 'coluna', cor: '#6c667f', n: 44, alto: 5 }, ar: 'chuva', raio: '#d3a8ff', sol: '#cdb8ff' },
  griffolyon: { nome: 'Pátio do castelo', ceu: ['#141a3a', '#5a4a8a', '#f0c0a0'], nuvem: '#c8a8c8', chao: ['#4a4652', '#8a8490'], relevo: 3, objetos: { tipo: 'coluna', cor: '#9a94a0', n: 56, alto: 7 }, ar: 'folha', sol: '#ffd8b0' },
  zeus: { nome: 'Trono da escuridão', ceu: ['#020208', '#101a52', '#4a5cff'], nuvem: '#141a3c', chao: ['#0c0d18', '#2a2c44'], relevo: 6, objetos: { tipo: 'pilar', cor: '#23253c', n: 44, alto: 9 }, ar: 'brasa', raio: '#8fa0ff', lava: '#3a4cff', sol: '#aab4ff' },
};
