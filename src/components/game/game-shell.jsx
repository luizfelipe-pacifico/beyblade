'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { pararMusica, tocarMusica } from '@/audio/music';
import { ESPERA, seguraMais } from '@/game/carregamento';
import { aquecer, prepararJogo } from '@/game/preparar';
import { TelaCarregando } from './carregando';

const SELECAO_KEY = 'bb:selecao';

// Última dupla escolhida (lida pela seleção para reabrir com ela). sessionStorage pode falhar (modo privado).
export function lembrarSelecao(query) {
  try {
    sessionStorage.setItem(SELECAO_KEY, query);
  } catch {}
}

// Casca do jogo: tela cheia, sem barra de abas de site (D-044). Cada tela tem a própria navegação de
// jogo (✕ avança, ○ volta, Options pausa); aqui ficam só o carregamento e a música de cada tela. O vídeo
// da abertura entra na tela inicial parada (D-247).
export function GameShell({ children }) {
  const path = usePathname();
  // Abrindo o jogo pela tela inicial (D-150): a primeira pintura já é a tela de carregamento, vinda do servidor.
  const [abrindo, setAbrindo] = useState(path === '/' ? { valor: 0, etapa: 'Abrindo a arena' } : null);
  useEffect(() => {
    if (path !== '/') return undefined;
    let vivo = true;
    const inicio = performance.now();
    prepararJogo((valor, etapa) => vivo && setAbrindo({ valor, etapa }))
      .then(() => new Promise((r) => { setTimeout(r, seguraMais(performance.now() - inicio)); }))
      .then(() => vivo && setAbrindo(null));
    return () => { vivo = false; };
  }, []);
  // Com o jogo aberto, a seleção já vai esquentando enquanto o menu está na tela.
  useEffect(() => {
    if (abrindo) return undefined;
    const t = setTimeout(() => aquecer(['/cards/index.json', '/rom/gba.json', '/ps1/ps1.json']), ESPERA.minimo);
    return () => clearTimeout(t);
  }, [abrindo]);
  // Na luta, as músicas do anime; na Biblioteca, a que a pessoa escolher; no resto, o instrumental (D-246).
  useEffect(() => {
    if (abrindo || path === '/biblioteca') return pararMusica();
    tocarMusica(path === '/batalha' ? 'batalha' : 'menus');
  }, [path, Boolean(abrindo)]);

  return (
    <div className="relative h-dvh overflow-hidden bg-tinta">
      <main className="relative h-full">{path === '/' && abrindo ? null : children}</main>
      {abrindo ? <TelaCarregando titulo="Carregando o jogo" etapa={abrindo.etapa} progresso={abrindo.valor} /> : null}
    </div>
  );
}
