'use client';

import { cn } from 'cn';
import { beyImage, beyName } from '@/game/bey-options';
import { RANDOM_BEY } from '@/game/select-state';
import { roster } from '@/content/roster';
import { IconeTipo } from './tipo-bey';

// Arte da bey: foto do modelo 3D (D-133), sprite da ROM ampliado em pixel art ou a arte vetorial da pesquisa.
export function BeyTop({ id, generated, romData, cards, size = 112, girando = true, className }) {
  const img = beyImage(id, generated, romData, cards);
  if (img.kind === 'random') {
    return (
      <span
        role="img"
        aria-label="Aleatória"
        className={cn('cartela grid place-items-center text-chamada', className)}
        style={{ width: size, height: size, fontSize: size * 0.5 }}
      >
        ?
      </span>
    );
  }
  if (img.kind === 'foto') return <img src={img.src} alt={beyName(id, generated, romData)} width={size} height={size} className={className} style={{ width: size, height: size }} />;
  if (img.kind === 'sprite') {
    return (
      <div
        role="img"
        aria-label={beyName(id, generated, romData)}
        className={cn('sel-bey-sprite rounded-full', className)}
        data-parado={!girando}
        style={{ width: size, height: size, backgroundImage: `url(${img.src})`, '--quadros': img.frames }}
      />
    );
  }
  return (
    <img
      src={img.src}
      alt={beyName(id, generated, romData)}
      width={size}
      height={size}
      className={cn('sel-bey-svg', className)}
      data-girando={girando}
      style={{ width: size, height: size }}
    />
  );
}

// Carrossel das beys do personagem escolhido (D-023): a do centro gira e mostra o nome embaixo;
// as vizinhas aparecem menores e apagadas para dizer que dá para passar para os lados.
export function BeyCarousel({ ids, cursor, generated, romData, cards, jogador, pronto, className, dono, trio }) {
  const n = ids.length;
  const vizinhas = n > 1 ? [-1, 1] : [];
  const atual = ids[cursor];
  const tipo = generated?.[atual]?.tipo;
  const de = generated?.[atual]?.dono;
  const emprestada = dono && de && de !== dono ? roster.find((c) => c.slug === de)?.nome : null;
  const reais = ids.filter((id) => id !== RANDOM_BEY).length;
  return (
    <div className={cn('grid justify-items-center gap-1.5', className)} aria-live="polite">
      <div className="relative flex items-center justify-center gap-1.5">
        {vizinhas.length ? <Seta lado="esquerda" /> : null}
        {vizinhas.length ? (
          <BeyTop id={ids[(cursor - 1 + n) % n]} generated={generated} romData={romData} cards={cards} size={40} girando={false} className="shrink-0 opacity-40" />
        ) : null}
        <div
          key={atual}
          // Quadro 1:1 na cor do jogador, com a foto da bey dentro.
          className={cn('sel-pop sel-bey-quadro grid shrink-0 place-items-center border-4', jogador === 0 ? 'border-p1' : 'border-p2')}
        >
          <BeyTop id={atual} generated={generated} romData={romData} cards={cards} size={132} girando={!pronto} />
        </div>
        {vizinhas.length ? (
          <BeyTop id={ids[(cursor + 1) % n]} generated={generated} romData={romData} cards={cards} size={40} girando={false} className="shrink-0 opacity-40" />
        ) : null}
        {vizinhas.length ? <Seta lado="direita" /> : null}
      </div>
      <p key={atual} className="sel-pop cartela text-center text-xl uppercase leading-tight">{beyName(atual, generated, romData)}</p>
      <p className="text-sm font-semibold text-texto-2">
        {trio ? 'Três beys prontas' : emprestada ? `Emprestada de ${emprestada}` : atual === RANDOM_BEY ? `Sorteia uma das ${reais}` : n > 1 ? `${cursor + 1} de ${reais}` : 'Única bey'}
        {tipo ? <> · <span className="inline-block align-[-3px]" aria-hidden="true"><IconeTipo tipo={tipo} /></span> {ROTULO_TIPO[tipo] ?? tipo}</> : null}
      </p>
    </div>
  );
}

export const ROTULO_TIPO = { attack: 'Ataque', defense: 'Defesa', stamina: 'Resistência', endurance: 'Resistência', balance: 'Equilíbrio', combination: 'Equilíbrio' };

function Seta({ lado }) {
  return (
    <svg viewBox="0 0 16 24" width="16" height="24" aria-hidden="true" className="shrink-0 text-chamada">
      <path d={lado === 'esquerda' ? 'M12 3 4 12l8 9' : 'M4 3l8 9-8 9'} fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
