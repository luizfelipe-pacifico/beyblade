'use client';

import { useEffect, useRef, useState } from 'react';
import { cenario } from '@/content/cenarios';
import { ENTRADA } from '@/game/entrada-3d';
import { WALK_IN } from '@/game/walk-in';
import { Arena3D } from '@/render/arena-3d';
import { seguraMais } from '@/game/carregamento';
import { CarregandoCena } from './carregando';
import { Retrato } from './walk-in';

const ESPERA = 15_000; // ms: depois disso, a entrada 2D assume
const PULAR = [0, 1, 9]; // botões do controle: ✕, ○ e OPTIONS

// Entrada na arena em 3D (D-134): cada blader chega pelo seu lado, para na marca e encaixa a bey; depois o VS e a batalha.
// Qualquer botão ou tecla pula, menos o que já vinha apertado da tela anterior.
export default function Entrada3D({ personagens, modelos, ps1, arena, onDone, onFalha }) {
  const canvas = useRef(null);
  const [corte, setCorte] = useState(0);
  const [pronta, setPronta] = useState(false);
  const lugar = cenario(arena)?.nome ?? '';
  const slugs = personagens.map((p) => p.slug).join(',');

  useEffect(() => {
    let vivo = true;
    let raf = 0;
    let cena = null;
    let andando = false;
    const inicio = performance.now();
    const fim = () => { if (vivo) { vivo = false; onDone(); } };
    const falha = (erro) => { if (!vivo) return; console.warn('[3D] entrada 2D no lugar da 3D', erro); vivo = false; onFalha(); };
    const limite = setTimeout(() => falha(new Error('demorou para carregar')), ESPERA);
    try {
      cena = new Arena3D(canvas.current, {
        bladers: slugs.split(','), modelos, beys: false,
        movimentoReduzido: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      });
      cena.controles.enabled = false;
      cena.aoAbrir = () => cena.vista('lugar');
      cena.carregar(arena).then(() => new Promise((r) => { setTimeout(r, seguraMais(performance.now() - inicio)); })).then(() => {
        if (!vivo) return;
        clearTimeout(limite);
        if (cena.bladers.length < 2) return falha(new Error('faltou um personagem'));
        cena.entrar({ aoAndar: (t) => {
          setCorte(Math.min(1, Math.max(0, ((t - ENTRADA.vs) * 60) / WALK_IN.corte)));
          if (t >= ENTRADA.fim) fim();
        } });
        andando = true;
        setPronta(true);
      }, falha);
    } catch (erro) { falha(erro); }

    let antes = null;
    const olhar = () => {
      const agora = [...(navigator.getGamepads?.() ?? [])].some((g) => g && PULAR.some((b) => g.buttons[b]?.pressed));
      if (andando && agora && antes === false) return fim();
      antes = agora;
      if (vivo) raf = requestAnimationFrame(olhar);
    };
    olhar();
    const tecla = (e) => { if (andando && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) fim(); };
    window.addEventListener('keydown', tecla);
    return () => {
      vivo = false;
      clearTimeout(limite);
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', tecla);
      cena?.dispose();
    };
  }, [slugs, arena, modelos, onDone, onFalha]);

  return (
    <section aria-label="Entrada na arena" className="sel-palco relative h-dvh overflow-hidden">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full transition-opacity duration-300" style={{ opacity: pronta ? 1 : 0 }} role="img" aria-label={`${personagens.map((p) => p.nome).join(' e ')} chegam a: ${lugar}`} />
      <CarregandoCena ativo={!pronta} titulo={lugar || 'Entrando na arena'} arquivos={3} />
      {corte > 0 ? (
        <>
          {personagens.map((p, i) => <Retrato key={i} p={p} i={i} corte={corte} ps1={ps1} />)}
          <span className="vs-clarao bottom-[5%]" aria-hidden="true" />
          <p className="vs sel-vs pointer-events-none absolute bottom-[5%] left-1/2 z-20 -translate-x-1/2 text-[clamp(4rem,10vw,8rem)]" aria-label="contra">VS</p>
        </>
      ) : null}
    </section>
  );
}
