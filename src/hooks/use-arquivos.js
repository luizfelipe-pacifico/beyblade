'use client';

import { useEffect, useState } from 'react';

// JSON gerado fora do git (public/rom, public/ps1): opcional; sem ele o jogo segue com a arte própria.
function useJson(url, semArquivo = null) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let vivo = true;
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => vivo && setData(d ?? semArquivo));
    return () => {
      vivo = false;
    };
  }, [url, semArquivo]);
  return data;
}

// Dados da ROM do GBA (public/rom/gba.json, D-007).
export const useRomData = () => useJson('/rom/gba.json');
// Retratos e feras bit do PS1 (public/ps1/ps1.json, D-040).
export const usePs1Data = () => useJson('/ps1/ps1.json');
// Sem os cards, uma lista vazia: `null` quer dizer que ainda está carregando.
const SEM_CARDS = {};
// Cards dos bladers (3:4) e das arenas (4:3), fora do git (D-133): os slugs que têm card, por tipo.
export const useCards = () => useJson('/cards/index.json', SEM_CARDS);
