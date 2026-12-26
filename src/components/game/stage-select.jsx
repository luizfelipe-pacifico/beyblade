'use client';

import { useEffect, useRef } from 'react';
import { cn } from 'cn';
import { desenharEstadio } from '@/render/estadio-preview';
import { cenario } from '@/content/cenarios';
import { cardArena } from '@/content/roster';
import { Arte } from './carregando';
import { FaixaTitulo } from './faixa-titulo';
import { RANDOM_STAGE, STAGE_COLS } from '@/game/select-state';

// "Foto do lugar" (D-050): o estádio de verdade, chão do cenário e prato, com o mesmo desenho da batalha,
// feito uma vez num canvas pequeno (e de novo se o card mudar de tamanho). Aleatória é um "?".
export function ArenaSwatch({ slug, className }) {
  const canvas = useRef(null);
  useEffect(() => {
    if (slug === RANDOM_STAGE || !canvas.current) return undefined;
    const redesenhar = desenharEstadio(canvas.current, slug);
    const obs = new ResizeObserver(() => redesenhar());
    obs.observe(canvas.current);
    return () => obs.disconnect();
  }, [slug]);
  if (slug === RANDOM_STAGE) {
    return <span className={cn('cartela grid place-items-center rounded-full bg-tinta text-5xl text-chamada', className)}>?</span>;
  }
  return <canvas ref={canvas} aria-hidden="true" className={cn('block rounded-md', className)} />;
}

// Paisagem 4:3 do lugar (D-133); sem a ilustração, o desenho do estádio sobre o fundo escuro.
function Paisagem({ slug, cards, className }) {
  if (cards?.includes(slug)) return <Arte src={cardArena(slug)} alt="" className={cn('h-full w-full object-cover', className)} />;
  return (
    <span className={cn('relative block h-full w-full overflow-hidden bg-tinta-3', className)}>
      {/* Fora do fluxo: o canvas muda de tamanho sozinho e, no fluxo, esticaria o quadro em laço. */}
      <span className="absolute inset-y-0 left-1/2 aspect-square -translate-x-1/2">
        <ArenaSwatch slug={slug} className="absolute inset-0 h-full w-full" />
      </span>
    </span>
  );
}

// Escolha da arena (D-023, D-039, D-133): a paisagem do lugar em destaque e, embaixo, as miniaturas dos cenários do
// anime, dos estádios do jogo de GBA e da Aleatória (a batalha sorteia).
export function StageSelect({ stages, cursor, cards, onPick }) {
  const atual = stages[cursor];
  const info = atual === RANDOM_STAGE ? null : cenario(atual);
  return (
    <div className="grid justify-items-center gap-4">
      <FaixaTitulo as="h1" sobre="Estádio" className="titulo-centro">Escolha a arena</FaixaTitulo>
      <figure className="sel-lugar relative overflow-hidden" aria-live="polite">
        <Paisagem key={atual} slug={atual} cards={cards} className="sel-lugar-arte" />
        <figcaption className="sel-lugar-legenda absolute inset-x-0 bottom-0 px-5 pb-3 pt-12">
          <p className="cartela text-3xl uppercase leading-tight">{info?.nome ?? 'Aleatória'}</p>
          <p className="text-base font-semibold">
            {info ? [info.origem, info.regra].filter(Boolean).join(' · ') : 'A batalha sorteia um cenário do anime.'}
          </p>
        </figcaption>
      </figure>
      <ul className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${STAGE_COLS}, minmax(0, 1fr))` }} role="listbox" aria-label="Arenas">
        {stages.map((slug, i) => (
          <li key={slug} role="option" aria-selected={i === cursor} aria-label={slug === RANDOM_STAGE ? 'Aleatória' : cenario(slug)?.nome ?? slug}>
            <button type="button" tabIndex={-1} onClick={() => onPick?.(i)} className="sel-mini block aspect-[4/3] w-full overflow-hidden" data-foco={i === cursor}>
              <Paisagem slug={slug} cards={cards} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
