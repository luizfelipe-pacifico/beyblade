'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { roster } from '@/content/roster';
import { createLadder } from '@/game/arcade';
import { saveLadder } from '@/game/arcade-storage';
import { lerRegras, MODOS_COM_REGRAS, PADRAO, regrasNaQuery } from '@/game/regras';
import { CharacterSelect } from './character-select';
import { lembrarSelecao } from './game-shell';
import { RegrasDaPartida } from './regras-partida';

// Liga a seleção ao modo (D-005): versus/cpu/treino vão direto para a batalha; o Arcade monta a escada de
// oponentes com o personagem e a bey escolhidos e segue para a tela da escada.
// Contra a CPU e entre duas pessoas, as regras vêm antes (D-162); semRegras pula para a grade, na volta de uma luta.
export function PersonagensScreen({ modo, semRegras = false }) {
  const router = useRouter();
  const temRegras = MODOS_COM_REGRAS.includes(modo);
  // null: ainda na tela de regras. 'guardadas': ler do navegador antes de abrir a grade.
  const [regras, setRegras] = useState(temRegras ? (semRegras ? 'guardadas' : null) : PADRAO);
  useEffect(() => { if (regras === 'guardadas') setRegras(lerRegras(modo)); }, [regras, modo]);
  const pronto = useCallback(
    (query) => {
      if (modo === 'arcade') {
        const q = new URLSearchParams(query);
        const ladder = createLadder({ player: q.get('p1'), characters: roster.map((c) => c.slug) });
        saveLadder({ ...ladder, playerBey: q.get('b1') });
        router.push('/arcade');
        return;
      }
      const completa = new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), ...(temRegras ? regrasNaQuery(lerRegras(modo), modo) : null) }).toString();
      lembrarSelecao(completa);
      router.push(`/batalha?${completa}`);
    },
    [modo, router, temRegras],
  );
  const aoMenu = useCallback(() => router.push('/'), [router]);
  const sair = useCallback(() => (temRegras ? setRegras(null) : router.push('/')), [router, temRegras]);
  if (regras === null) return <RegrasDaPartida modo={modo} onPronto={setRegras} onSair={aoMenu} />;
  if (regras === 'guardadas') return null;
  return <CharacterSelect key={modo} mode={modo} trio={temRegras && regras.beys === '3'} onBattle={pronto} onExit={sair} />;
}
