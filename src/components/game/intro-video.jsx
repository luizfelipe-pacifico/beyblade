'use client';

import { useEffect, useRef, useState } from 'react';
import { ligarNaMesa } from '@/audio/mesa';
import { pararMusica, tocarMusica } from '@/audio/music';
import { ajustes } from '@/game/ajustes';
import { criarOcioso } from '@/game/ociosidade';
import { musicaDe } from '@/content/musicas';
import { Girando } from './carregando';

const EVENTOS = ['keydown', 'pointerdown', 'pointermove', 'wheel'];
// Controle: botão apertado ou alavanca fora do centro.
const controleMexe = () => [...(navigator.getGamepads?.() ?? [])].some((p) => p?.buttons.some((b) => b.pressed) || p?.axes.slice(0, 4).some((a) => Math.abs(a) > 0.5));

// Tela inicial parada por um minuto: entra o vídeo da abertura, inteiro; qualquer botão volta para a tela (D-247). Devolve se o vídeo
// está na tela; quem chama desmonta o menu enquanto isso, para o botão que sai do vídeo não escolher nada.
export function useAberturaParada(ativo) {
  const [video, setVideo] = useState(false);
  const ocioso = useRef(null);
  useEffect(() => {
    if (!ativo) return undefined;
    ocioso.current = criarOcioso(Number(new URLSearchParams(window.location.search).get('parada')) || undefined); // ?parada=5: para conferir sem esperar
    let mexeu = false;
    let antes = performance.now();
    let saindo = false;
    let onde = null;
    const ouvir = (e) => {
      // O navegador manda pointermove sem o mouse andar quando a tela muda embaixo dele.
      if (e.type === 'pointermove') { const aqui = `${e.screenX},${e.screenY}`; const andou = onde && onde !== aqui; onde = aqui; if (!andou || ocioso.current.video) return; }
      if (ocioso.current.video) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; }
      mexeu = true;
    };
    for (const t of EVENTOS) window.addEventListener(t, ouvir, { capture: true, passive: false });
    const relogio = setInterval(() => {
      const agora = performance.now();
      const dt = Math.min(1, (agora - antes) / 1000); // aba em segundo plano não conta
      antes = agora;
      const pad = controleMexe();
      if (saindo) { if (!pad) { saindo = false; ocioso.current.acabou(); mexeu = false; setVideo(false); } return; } // espera soltar o botão
      const fez = ocioso.current.passar(document.hidden ? 0 : dt, mexeu || pad);
      mexeu = false;
      if (fez === 'abre') setVideo(true);
      if (fez === 'fecha') saindo = true;
    }, 50);
    return () => { clearInterval(relogio); for (const t of EVENTOS) window.removeEventListener(t, ouvir, { capture: true }); };
  }, [ativo]);
  return { video, fim: () => { ocioso.current?.acabou(); setVideo(false); } };
}

export function IntroVideo({ onFim }) {
  const ref = useRef(null);
  const [esperando, setEsperando] = useState(true);
  const fim = useRef(onFim);
  fim.current = onFim;
  useEffect(() => {
    const v = ref.current;
    v.volume = ajustes().musica / 10;
    ligarNaMesa(v);
    pararMusica();
    v.play().catch(() => fim.current());
    return () => tocarMusica('inicio');
  }, []);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black">
      <video ref={ref} src={musicaDe('abertura').video} className="h-full w-full object-contain" playsInline onPlaying={() => setEsperando(false)} onWaiting={() => setEsperando(true)} onEnded={() => fim.current()} onError={() => fim.current()} />
      {esperando ? <Girando className="absolute">Carregando a abertura</Girando> : null}
      <p className="absolute bottom-6 right-8 bg-tinta/80 px-4 py-2 font-bold text-papel">Aperte qualquer botão para voltar</p>
    </div>
  );
}
