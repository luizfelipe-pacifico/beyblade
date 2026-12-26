'use client';

import { useState } from 'react';
import { cardBlader, retrato } from '@/content/roster';
import { OLHOS } from '@/content/olhos';
import './moldura.css';

// Contagem do lançamento (D-146): os olhos dos dois em faixas inclinadas e o número no círculo, como no PS1 e no
// GameCube. No "Go Shoot!" as faixas saem na hora, para o puxão do lançador ficar à vista.
export function Contagem({ n, personagens }) {
  const ja = n === 0;
  return (
    <div className="contagem" data-ja={ja}>
      {personagens.map((p, i) => <Olhar key={i} p={p} i={i} />)}
      <p key={n} className="contagem-n cartela" role="status">{ja ? 'Go Shoot!' : <span>{n}</span>}</p>
    </div>
  );
}

// Sem o card neste computador, o retrato do projeto entra inteiro na faixa.
function Olhar({ p, i }) {
  const [semCard, setSemCard] = useState(false);
  const [x, y] = OLHOS[p.slug] ?? [42, 35];
  return (
    <div className="olhar" data-p={i + 1} aria-hidden="true">
      <div className="olhar-quadro">
        <img src={semCard ? retrato(p.slug) : cardBlader(p.slug)} alt="" data-card={!semCard} style={{ '--x': x / 100, '--y': y / 100 }} onError={() => setSemCard(true)} />
      </div>
    </div>
  );
}
