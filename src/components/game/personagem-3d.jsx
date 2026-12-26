'use client';

import { useEffect, useRef, useState } from 'react';
import { indice3d, modelo3d, PASTAS_3D, slugsComModelo } from '@/content/personagens-3d';

// Quais personagens têm modelo (public/3d/<pasta>/index.json, do `npm run art:3d`): Map slug → arquivo; busca uma vez só.
let indice = null;
function buscarIndice() {
  indice ??= Promise.all(PASTAS_3D.map((pasta) => fetch(indice3d(pasta))
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .then((lista) => [...slugsComModelo(lista, pasta)].map((slug) => [slug, modelo3d(slug, pasta)]))))
    .then((pastas) => new Map(pastas.flat()));
  return indice;
}

export function useModelos3d() {
  const [slugs, setSlugs] = useState(null);
  useEffect(() => {
    let vivo = true;
    buscarIndice().then((s) => vivo && setSlugs(s));
    return () => { vivo = false; };
  }, []);
  return slugs;
}

// A cor do jogador vem como variável CSS (var(--p1)); o three só entende a cor resolvida.
function resolverCor(cor) {
  const m = /^var\((--[\w-]+)\)$/.exec(cor ?? '');
  if (!m) return cor;
  return getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || undefined;
}

// Personagem 3D (D-059). Sem modelo, sem WebGL ou enquanto carrega, mostra `fallback` (retrato ou sprite).
// `clipe` e `virada` mudam a qualquer momento; `fase` (0–1) prende o clipe num ponto, como na caminhada.
// `enquadramento` (ENQUADRAMENTOS) leva a câmera do corpo inteiro para uma peça de perto.
export function Personagem3D({ slug, clipe = 'parado', fase = null, virada = 0, enquadramento = 'corpo', expressao = null, vento = 0, surrado = null, luz, className, style, fallback = null, espera = null, label }) {
  const canvas = useRef(null);
  const motor = useRef(null);
  const estado = useRef(null);
  const modelos = useModelos3d();
  const [pronto, setPronto] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const tem = modelos?.has(slug) ?? false;

  estado.current = { clipe, fase, virada, enquadramento, expressao, vento, surrado };

  useEffect(() => {
    if (!tem || !canvas.current) return undefined;
    let raf = 0;
    let ultimo = 0;
    let cancelado = false;
    let instancia = null;
    setPronto(false);
    (async () => {
      try {
        const { Personagem3D: Motor } = await import('@/render/personagem-3d');
        if (cancelado) return;
        const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
        instancia = new Motor(canvas.current, { luz: resolverCor(luz), movimentoReduzido: reduzido });
        motor.current = instancia;
        // Em desenvolvimento, para os scripts de verificação (como window.__batalha, D-036).
        if (process.env.NODE_ENV === 'development') (window.__personagens3d ??= new Set()).add(instancia);
        if (!(await instancia.carregar(modelos.get(slug))) || cancelado) return;
        setPronto(true);
        const loop = (agora) => {
          const dt = ultimo ? Math.min(0.1, (agora - ultimo) / 1000) : 0;
          ultimo = agora;
          const e = estado.current;
          instancia.tocar(e.clipe);
          instancia.setFase(e.fase);
          instancia.setVirada(e.virada);
          instancia.setEnquadramento(e.enquadramento);
          instancia.setExtras(e);
          if (!document.hidden) instancia.desenhar(dt);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch (erro) {
        console.warn('[3D] sem modelo, usando a arte 2D', erro);
        if (!cancelado) setFalhou(true);
      }
    })();
    return () => {
      cancelado = true;
      cancelAnimationFrame(raf);
      instancia?.destruir();
      window.__personagens3d?.delete(instancia);
      motor.current = null;
    };
  }, [slug, tem]);

  useEffect(() => {
    const cor = resolverCor(luz);
    if (cor) motor.current?.setLuz(cor);
  }, [luz]);

  if (!tem || falhou) return fallback;
  return (
    <>
      {pronto ? null : fallback}
      {pronto ? null : espera}
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className={className}
        style={{ filter: 'none', ...style, visibility: pronto ? 'visible' : 'hidden', position: pronto ? style?.position : 'absolute' }}
      />
    </>
  );
}
