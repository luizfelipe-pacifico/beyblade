'use client';

import { useCallback, useEffect, useState } from 'react';
import { cn } from 'cn';
import { useSelectInput } from '@/hooks/use-select-input';
import { uiSounds } from '@/audio/ui-sounds';
import { APARELHOS, gravarAparelhos, lerAparelhos, proximoAparelho } from '@/input/devices';
import { ControlHint } from './pad-glyph';
import './select.css';

export const MODOS = [
  { id: 'versus', nome: '1 vs 1', descricao: 'Dois jogadores lado a lado, com dois controles ou no mesmo teclado.' },
  { id: 'cpu', nome: '1 vs CPU', descricao: 'Você escolhe seu personagem e o adversário da CPU.' },
  { id: 'arcade', nome: 'Arcade', descricao: 'Sete lutas seguidas contra a CPU, ficando mais difícil, até o chefe final.' },
  { id: 'treino', nome: 'Treino', descricao: 'Arena livre contra um adversário parado, para testar lançamento e golpes.' },
];

// Escolha do modo de jogo (D-005), navegável pelo controle e pelo teclado.
export function ModeSelect({ onPick, onBack }) {
  const [cursor, setCursor] = useState(0); // os modos e, depois deles, o aparelho do P1 e do P2
  const [aparelhos, setAparelhos] = useState(['auto', 'auto']);
  useEffect(() => setAparelhos(lerAparelhos()), []);
  const trocarAparelho = useCallback((i) => {
    uiSounds.confirm();
    setAparelhos((a) => {
      const novo = a.map((v, k) => (k === i ? proximoAparelho(v) : v));
      gravarAparelhos(novo);
      return novo;
    });
  }, []);
  const agir = useCallback(
    (jogador, acao) => {
      if (jogador !== 0) return;
      const [de, quantos] = cursor < MODOS.length ? [0, MODOS.length] : [MODOS.length, 2];
      if (acao === 'left' || acao === 'right') {
        uiSounds.move();
        setCursor(de + ((cursor - de + (acao === 'left' ? -1 : 1) + quantos) % quantos));
      } else if (acao === 'up' || acao === 'down') {
        uiSounds.move();
        setCursor(de ? 0 : MODOS.length);
      } else if (acao === 'confirm') {
        if (de) return trocarAparelho(cursor - de);
        uiSounds.lockIn();
        onPick(MODOS[cursor].id);
      } else if (acao === 'back') {
        uiSounds.back();
        onBack();
      }
    },
    [cursor, onPick, onBack, trocarAparelho],
  );
  useSelectInput(agir);

  return (
    <section aria-label="Modos de jogo" className="sel-palco grid h-dvh content-center gap-10 px-[var(--gutter)]">
      <h2 className="cartela text-center text-5xl uppercase">Escolha o modo</h2>
      <ul className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-6 md:grid-cols-4" role="listbox" aria-label="Modos">
        {MODOS.map((m, i) => {
          const foco = i === cursor;
          return (
            <li key={m.id} role="option" aria-selected={foco}>
              <button
                type="button"
                className={cn('sel-card grid h-full w-full gap-3 p-6 text-left', foco && 'sel-cursor outline outline-4 outline-chamada text-chamada')}
                data-foco={foco}
                onMouseEnter={() => setCursor(i)}
                onClick={() => {
                  uiSounds.lockIn();
                  onPick(m.id);
                }}
              >
                <span className="cartela text-4xl uppercase text-papel">{m.nome}</span>
                <span className="text-base font-semibold text-texto-2">{m.descricao}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mx-auto grid w-full max-w-3xl gap-3" role="group" aria-label="Com o que cada um joga">
        <div className="grid grid-cols-2 gap-6">
          {aparelhos.map((a, i) => {
            const foco = cursor === MODOS.length + i;
            return (
              <button
                key={i}
                type="button"
                className={cn('sel-card flex items-center gap-4 px-5 py-4 text-left', foco && 'sel-cursor outline outline-4 outline-chamada')}
                onMouseEnter={() => setCursor(MODOS.length + i)}
                onClick={() => trocarAparelho(i)}
              >
                <span className={cn('px-2 py-0.5 text-base font-extrabold text-tinta', i === 0 ? 'bg-p1' : 'bg-p2')}>P{i + 1}</span>
                <span className="text-xl font-extrabold text-papel">{APARELHOS[a].nome}</span>
              </button>
            );
          })}
        </div>
        <p className="min-h-6 text-center text-base font-semibold text-texto-2">{cursor >= MODOS.length ? APARELHOS[aparelhos[cursor - MODOS.length]].dica : 'Para trocar entre teclado e DualShock 4, desça até aqui.'}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-texto-2">
        <ControlHint pad="cross" tecla="F / Enter">
          Confirmar
        </ControlHint>
        <ControlHint pad="circle" tecla="G / Backspace">
          Voltar
        </ControlHint>
      </div>
    </section>
  );
}
