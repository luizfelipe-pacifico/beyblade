'use client';

import { ControlHint } from './pad-glyph';

const ESCOLHAS = [
  { id: 'ataque', nome: 'Ataque', vence: 'pega a esquiva', pad: 'cross', teclas: ['F', 'K'] },
  { id: 'defesa', nome: 'Defesa', vence: 'segura o ataque', pad: 'circle', teclas: ['G', 'L'] },
  { id: 'esquiva', nome: 'Esquiva', vence: 'contorna a defesa', pad: 'r1', teclas: ['T', 'O'] },
];
const NOME = Object.fromEntries(ESCOLHAS.map((e) => [e.id, e.nome]));

// Duelo das feras (D-204): o que cada botão vence, quanto falta para escolher e, na hora da pancada, o que cada um fez.
export function DueloPainel({ d, personagens, sozinho, aparelhos }) {
  if (!d) return null;
  const mostra = d.etapa === 'mostra' && d.fez;
  return (
    <section className="duelo" aria-label="Duelo das feras">
      <p className="duelo-placar cartela">
        <span data-p="1">{personagens[0].nome} {d.placar[0]}</span>
        <b>Duelo das feras</b>
        <span data-p="2">{d.placar[1]} {personagens[1].nome}</span>
      </p>
      {mostra ? (
        <p className="duelo-fez" role="status">
          {[0, 1].map((i) => <span key={i} data-p={i + 1} data-ganhou={d.ponto === i}>{NOME[d.fez[i]]}</span>)}
        </p>
      ) : (
        <>
          <ul>
            {ESCOLHAS.map((e) => (
              <li key={e.id}>
                <ControlHint pad={aparelhos?.[0] === 'controle' || !sozinho ? e.pad : null} tecla={sozinho ? e.teclas[0] : e.teclas.join(' / ')}>{e.nome}</ControlHint>
                <small>{e.vence}</small>
              </li>
            ))}
          </ul>
          <span className="duelo-tempo" style={{ '--v': d.resta }} />
          <p className="duelo-prontos">{[0, 1].map((i) => <span key={i} data-p={i + 1} data-pronto={d.prontos[i]}>{d.prontos[i] ? 'Escolheu' : 'Escolha!'}</span>)}</p>
        </>
      )}
    </section>
  );
}
