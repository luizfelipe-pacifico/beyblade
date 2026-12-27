'use client';

import { useEffect, useState } from 'react';
import { cardBey, cardBlader, retrato } from '@/content/roster';
import { FINISHES } from '@/sim/constants';
import { Girando } from './carregando';
import { Emblema } from './emblema';
import { FaixaTitulo } from './faixa-titulo';
import { MenuLista } from './menu-lista';
import { ControlHint } from './pad-glyph';
import './resultado.css';

// Quem ainda está martelando o botão da luta não escolhe sem querer.
const TRAVA_MS = 900;

// Fim da partida (D-165): o painel fica à esquerda, com uma linha por rodada, e quem venceu comemora na própria arena, à direita.
// `cena`: a batalha está em 3D e filma o blader; sem ela, entra o card.
export function Resultado({ personagens, fim, salvo, salvando, arcade, onArcade, onRevanche, onTrocar }) {
  const [ativo, setAtivo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAtivo(true), TRAVA_MS); return () => clearTimeout(t); }, []);
  const vencedor = personagens[fim.winner - 1];
  const itens = arcade
    ? [{ id: 'arcade', rotulo: 'Continuar', dica: 'Volta para a escada do arcade.', onEscolher: onArcade }]
    : [
        { id: 'revanche', rotulo: 'Revanche', dica: 'Mesma dupla, mesmas beys e mesma arena.', onEscolher: onRevanche },
        { id: 'trocar', rotulo: 'Trocar personagens', dica: 'Volta para a escolha dos bladers.', onEscolher: onTrocar },
      ];
  return (
    <section className="resultado" data-cena={fim.cena} aria-label="Resultado da partida">
      {fim.cena ? null : <Imagem className="resultado-card" src={cardBlader(vencedor.slug)} reserva={retrato(vencedor.slug)} />}
      <div className="menu-painel menu-junto">
        <span className="menu-fundo"><Emblema className="menu-emblema" /></span>
        <FaixaTitulo as="h1" sobre={`Jogador ${fim.winner} · ${vencedor.bey}`}>{vencedor.nome} vence!</FaixaTitulo>
        <div className="resultado-meio">
          <Placar personagens={personagens} fim={fim} />
          <ol className="resultado-rodadas" aria-label="Rodadas">
            {fim.rounds.map((r, i) => <Rodada key={i} n={i + 1} r={r} p={personagens[r.winner - 1]} />)}
          </ol>
          <MenuLista rotulo="O que fazer agora" itens={itens} ativo={ativo} onVoltar={arcade ? undefined : onTrocar} />
          {salvando ? <Girando>{salvo}</Girando> : salvo ? <p className="text-sm text-texto-2">{salvo}</p> : null}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <ControlHint pad="cross" tecla="F / Enter">Escolher</ControlHint>
          {arcade ? null : <ControlHint pad="circle" tecla="G / Backspace">Trocar personagens</ControlHint>}
        </div>
      </div>
    </section>
  );
}

function Placar({ personagens, fim }) {
  return (
    <p className="resultado-placar" aria-label={`${personagens[0].nome} ${fim.wins[0]}, ${personagens[1].nome} ${fim.wins[1]}`}>
      {personagens.map((p, i) => (
        <span key={i} data-p={i + 1} data-venceu={fim.winner === i + 1}>
          <Imagem src={cardBey(p.beySlug.split('@')[0])} reserva={p.sprite} />
          <span className="resultado-nome">{p.nome}</span>
          <b className="cartela tabular-nums">{fim.wins[i]}</b>
        </span>
      ))}
    </p>
  );
}

function Rodada({ n, r, p }) {
  return (
    <li data-p={r.winner || undefined}>
      <span className="text-texto-2 tabular-nums">Rodada {n}</span>
      {p ? <span className="arc-rosto"><Imagem src={cardBlader(p.slug)} reserva={retrato(p.slug)} /></span> : <span />}
      <b>{p ? p.nome : 'Empate'}</b>
      <span className="text-right">{p ? `${FINISHES[r.finish] ?? r.finish}${r.pontos > 1 ? ` · ${r.pontos} pontos` : ''}` : 'Ninguém pontua'}</span>
    </li>
  );
}

function Imagem({ src, reserva, className }) {
  const [falhou, setFalhou] = useState(false);
  return <img src={falhou ? reserva : src} alt="" className={className} onError={() => setFalhou(true)} />;
}
