'use client';

import { IconeTipo, NOME_DO_TIPO } from './tipo-bey';
import { useCallback, useEffect, useRef, useState } from 'react';
import generated from '@/content/beys.generated.json';
import { automaticas, completa, desfazer, DIRECOES, escolhaDaCpu, escolher, livres, sortearFaltantes, TEMPO_DA_ESCOLHA } from '@/game/trio';
import { useCards, useRomData } from '@/hooks/use-arquivos';
import { useSelectInput } from '@/hooks/use-select-input';
import { uiSounds } from '@/audio/ui-sounds';
import { BeyTop } from './bey-carousel';
import { Emblema } from './emblema';
import { FaixaTitulo } from './faixa-titulo';
import { ControlHint, PadGlyph } from './pad-glyph';
import './select.css';
import './trio.css';

const SETAS = ['esq', 'cima', 'dir']; // na ordem de DIRECOES
const TECLAS = [['A', 'W', 'D'], ['←', '↑', '→']];

// Escolha da bey da rodada (D-163). As duas pessoas olham a mesma tela: cada direção é uma bey e nada mostra qual foi.
export function EscolhaDoTrio({ trio, equipes, bladers, wins, alvo, rodada, cpuNivel, onPronto }) {
  const [t, setT] = useState(() => automaticas(trio));
  const [falta, setFalta] = useState(TEMPO_DA_ESCOLHA);
  const cards = useCards();
  const romData = useRomData();
  const feito = useRef(false);
  const tipos = equipes.map((e) => e.map((id) => generated[id]?.tipo));

  useSelectInput(useCallback((jogador, acao) => {
    const slot = cpuNivel ? 0 : jogador;
    const i = DIRECOES[acao];
    setT((antes) => {
      const depois = i !== undefined ? escolher(antes, slot, i) : acao === 'back' ? desfazer(antes, slot) : antes;
      if (depois !== antes) (acao === 'back' ? uiSounds.back : uiSounds.confirm)();
      return depois;
    });
  }, [cpuNivel]));

  // A CPU pensa um instante; ela olha só o que o outro ainda tem, nunca a escolha dele.
  useEffect(() => {
    if (!cpuNivel) return undefined;
    const id = setTimeout(() => setT((a) => (a.escolha[1] === null ? escolher(a, 1, escolhaDaCpu(a, 1, { nivel: cpuNivel, tipos })) : a)), 900);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    const id = setInterval(() => setFalta((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { if (!falta) setT((a) => sortearFaltantes(a)); }, [falta]);
  const pronto = completa(t);
  useEffect(() => {
    if (!pronto || feito.current) return undefined;
    const id = setTimeout(() => { feito.current = true; uiSounds.lockIn(); onPronto(t); }, 700);
    return () => clearTimeout(id);
  }, [pronto]);

  return (
    <section className="sel-palco trio" aria-label="Escolha a bey da rodada">
      <Emblema className="sel-emblema" />
      <header className="trio-topo">
        <FaixaTitulo as="h2" sobre={`Rodada ${rodada}`} className="titulo-centro">Qual bey entra?</FaixaTitulo>
        <p className="cartela trio-placar" aria-label={`Placar: ${wins[0]} a ${wins[1]}, até ${alvo}`}><span className="text-p1">{wins[0]}</span> × <span className="text-p2">{wins[1]}</span></p>
      </header>
      <div className="trio-lados">
        {equipes.map((ids, slot) => {
          const cpu = slot === 1 && Boolean(cpuNivel);
          const escolheu = t.escolha[slot] !== null;
          const usaveis = livres(t, slot);
          return (
            <div key={slot} className="trio-lado" data-p={slot + 1} data-pronto={escolheu}>
              <p className="trio-nome"><b>{cpu ? 'CPU' : `P${slot + 1}`}</b> {bladers[slot].nome}</p>
              <ul>
                {ids.map((id, i) => {
                  const pode = usaveis.includes(i);
                  return (
                    <li key={id} data-pode={pode}>
                      <BeyTop id={id} generated={generated} romData={romData} cards={cards?.beys} size={128} girando={false} />
                      <b>{generated[id]?.nome}</b>
                      <small className="com-tipo">{pode ? <><IconeTipo tipo={generated[id]?.tipo} size={14} />{NOME_DO_TIPO[generated[id]?.tipo]}</> : 'Já lutou'}</small>
                      {cpu || !pode ? null : <span className="trio-tecla"><PadGlyph name={SETAS[i]} size={30} /> <kbd>{TECLAS[slot][i]}</kbd></span>}
                    </li>
                  );
                })}
              </ul>
              <p className="cartela trio-estado" role="status">{escolheu ? (usaveis.length === 1 ? 'Vai com a última' : 'Escolhida!') : cpu ? 'Pensando' : 'Aperte a direção da bey'}</p>
            </div>
          );
        })}
      </div>
      <footer className="trio-pe">
        <span className="tabular-nums">Sorteia em {falta} s</span>
        <ControlHint pad="circle" tecla={cpuNivel ? 'G' : 'G / L'}>Mudar de ideia</ControlHint>
      </footer>
    </section>
  );
}
