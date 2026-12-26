'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from 'cn';
import { useSelectInput } from '@/hooks/use-select-input';
import { uiSounds } from '@/audio/ui-sounds';
import { Locutor } from './locutor';
import './menu.css';

// Lista vertical de menu (D-144), igual em todas as telas: ↑ ↓ andam e dão a volta, ✕ escolhe, ○ volta, ← → mudam o
// valor. Item: { id, rotulo, dica, valor, nivel, onEscolher, onLado, perigo, grupo }.
export function MenuLista({ itens, rotulo, ativo = true, inicial = 0, onVoltar, onStart, className }) {
  const [cursor, setCursor] = useState(inicial);
  const botoes = useRef([]);
  const i = Math.min(cursor, itens.length - 1);
  useEffect(() => { if (ativo) botoes.current[i]?.focus({ preventScroll: false }); }, [i, ativo]);

  const escolher = useCallback((item) => {
    if (item.onLado) { uiSounds.move(); item.onLado(1); } else if (item.onEscolher) { uiSounds.confirm(); item.onEscolher(); }
  }, []);
  useSelectInput((_, acao) => {
    const item = itens[i];
    if (acao === 'up' || acao === 'down') { uiSounds.move(); setCursor((i + (acao === 'down' ? 1 : -1) + itens.length) % itens.length); }
    else if ((acao === 'left' || acao === 'right') && item.onLado) { uiSounds.move(); item.onLado(acao === 'right' ? 1 : -1); }
    else if (acao === 'confirm') escolher(item);
    else if (acao === 'back' && onVoltar) { uiSounds.back(); onVoltar(); }
    else if (acao === 'start' && (onStart ?? onVoltar)) { uiSounds.back(); (onStart ?? onVoltar)(); }
  }, ativo);

  return (
    <div className={cn('grid gap-4', className)}>
      <ul className="menu-lista" aria-label={rotulo}>
        {itens.map((item, k) => (
          <li key={item.id}>
            {item.grupo && item.grupo !== itens[k - 1]?.grupo ? <p className="menu-grupo">{item.grupo}</p> : null}
            <button
              ref={(el) => { botoes.current[k] = el; }}
              type="button"
              className="menu-item"
              data-foco={ativo && k === i}
              data-perigo={item.perigo}
              onMouseEnter={() => setCursor(k)}
              onClick={() => escolher(item)}
            >
              <span className="menu-rotulo"><i className="menu-chip" aria-hidden="true" />{item.rotulo}</span>
              {item.valor === undefined ? null : (
                <span className="menu-valor">
                  {item.nivel === undefined ? null : <span className="menu-nivel" aria-hidden="true">{Array.from({ length: 10 }, (_, n) => <i key={n} data-cheio={n < item.nivel} />)}</span>}
                  <b>{item.valor}</b>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <Locutor>{itens[i]?.dica ?? ''}</Locutor>
    </div>
  );
}
