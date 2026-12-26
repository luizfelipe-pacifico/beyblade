'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { pararMusica, tocarMusica } from '@/audio/music';
import { ESPERA, seguraMais } from '@/game/carregamento';
import { aquecer, prepararJogo } from '@/game/preparar';
import { TelaCarregando } from './carregando';
import { IntroVideo } from './intro-video';

const SELECAO_KEY = 'bb:selecao';

// Última dupla escolhida (lida pela seleção para reabrir com ela). sessionStorage pode falhar (modo privado).
export function lembrarSelecao(query) {
  try {
    sessionStorage.setItem(SELECAO_KEY, query);
  } catch {}
}

// A abertura do anime toca uma vez por sessão, ao abrir o jogo pela tela inicial (D-038).
const INTRO_KEY = 'beyblade:intro-vista';
function introJaVista() {
  try {
    return sessionStorage.getItem(INTRO_KEY) === '1';
  } catch {
    return true;
  }
}

// Casca do jogo: tela cheia, sem barra de abas de site (D-044). Cada tela tem a própria navegação de
// jogo (✕ avança, ○ volta, Options pausa); aqui ficam só a abertura e a música de cada tela.
export function GameShell({ children }) {
  const path = usePathname();
  // undefined até montar (sessionStorage só existe no cliente); true enquanto a abertura toca.
  const [intro, setIntro] = useState(undefined);
  // Abrindo o jogo pela tela inicial (D-150): a primeira pintura já é a tela de carregamento, vinda do servidor.
  const [abrindo, setAbrindo] = useState(path === '/' ? { valor: 0, etapa: 'Abrindo a arena' } : null);
  useEffect(() => {
    setIntro(path === '/' && !introJaVista());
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
  const fimDaIntro = () => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {}
    setIntro(false);
  };
  // Trilha de cada tela; na batalha a própria tela troca para a faixa da rodada decisiva. Durante a
  // abertura em vídeo, o som é o do vídeo.
  useEffect(() => {
    if (abrindo || intro !== false) return pararMusica();
    // Playlist de cada tela (D-055); a tela inicial abre com a música da abertura.
    const contexto = { '/': 'inicio', '/personagens': 'selecao', '/batalha': 'batalha' }[path] ?? 'menus';
    tocarMusica(contexto);
  }, [path, intro, Boolean(abrindo)]);

  return (
    <div className="relative h-dvh overflow-hidden bg-tinta">
      {/* A tela inicial só monta depois da abertura, para o botão que pula não confirmar a tela também. */}
      <main className="relative h-full">{path === '/' && (abrindo || intro !== false) ? null : children}</main>
      {abrindo ? <TelaCarregando titulo="Carregando o jogo" etapa={abrindo.etapa} progresso={abrindo.valor} /> : null}
      {intro && !abrindo ? <IntroVideo onFim={fimDaIntro} /> : null}
    </div>
  );
}
