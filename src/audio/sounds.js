'use client';

import { efeitos } from '@/game/ajustes';
import { ligarNaMesa } from './mesa';

// Sons da batalha (sintetizados, D-008), copiados para public/audio/ pelo scripts/sync-art.js.
// Cada som tem um pequeno pool de <audio> para poder tocar por cima de si mesmo nos choques seguidos.
const POOL = 3;

export function createSounds(names) {
  const bank = Object.fromEntries(
    Object.entries(names).map(([id, url]) => [id, [url].flat().flatMap((u) => Array.from({ length: Array.isArray(url) ? 2 : POOL }, () => ligarNaMesa(Object.assign(new Audio(u), { preload: 'auto' }), 'efeito')))]),
  );
  const next = {};
  return {
    play(id, volume = 1) {
      const pool = bank[id];
      if (!pool) return;
      // Com variações, a próxima é sorteada sem repetir a que acabou de soar: a mesma pancada em série parece máquina.
      let i = ((next[id] ?? -1) + 1) % pool.length;
      if (pool.length > POOL) do { i = Math.floor(Math.random() * pool.length); } while (i >> 1 === (next[id] ?? -1) >> 1);
      next[id] = i;
      const audio = pool[i];
      audio.volume = Math.max(0, Math.min(1, volume * efeitos()));
      audio.currentTime = 0;
      // Sem gesto do usuário o navegador pode recusar; no Electron o autoplay é liberado.
      audio.play().catch(() => {});
    },
    stopAll() {
      for (const pool of Object.values(bank)) for (const a of pool) a.pause();
    },
  };
}

export const BATALHA = {
  contagem: '/audio/batalha/contagem.wav',
  // Metal contra metal, quatro variações de cada (D-250, scripts/lib/rock.js).
  choqueLeve: [1, 2, 3, 4].map((i) => `/audio/batalha/choque-leve-${i}.wav`),
  choqueForte: [1, 2, 3, 4].map((i) => `/audio/batalha/choque-forte-${i}.wav`),
  coracao: '/audio/batalha/coracao.wav',
};

// As feras de corpo inteiro (D-255): o soco, a queda e a voz de cada uma. Só no duelo e no modo supremo.
export const CORPO_A_CORPO = {
  soco: [1, 2, 3].map((i) => `/audio/batalha/fera-soco-${i}.wav`),
  queda: '/audio/batalha/fera-queda.wav',
  mergulho: '/audio/batalha/fera-mergulho.wav',
};
export const vozDaFera = (slug, i) => Object.fromEntries(['esforco', 'dor'].map((v) => [`${v}${i}`, [1, 2].map((n) => `/audio/batalha/${slug}-${v}-${n}.wav`)]));
