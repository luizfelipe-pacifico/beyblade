'use client';

import { CEU } from '@/sim/duelo';
import { ControlHint } from './pad-glyph';

const ESCOLHAS = [
  { id: 'ataque', nome: 'Ataque', vence: 'pega a esquiva', pad: 'cross', teclas: ['F', 'K'] },
  { id: 'defesa', nome: 'Defesa', vence: 'segura o ataque', pad: 'circle', teclas: ['G', 'L'] },
  { id: 'esquiva', nome: 'Esquiva', vence: 'contorna a defesa', pad: 'r1', teclas: ['T', 'O'] },
];
const NOME = Object.fromEntries(ESCOLHAS.map((e) => [e.id, e.nome]));

// Duas marcas que acendem: o zero em número parecia a letra O (O-69).
const Pontos = ({ n }) => <span className="duelo-pontos" role="img" aria-label={`${n} de 2`}>{[0, 1].map((k) => <i key={k} data-cheia={n > k} />)}</span>;

// Duelo das feras (D-204): o que cada botão vence, quanto falta para escolher e, na hora da pancada, o que cada um fez.
export function DueloPainel({ d, personagens, sozinho, aparelhos }) {
  if (!d) return null;
  if (d.etapa === 'ceu') { // só quem caiu tem o que fazer: um aperto no mergulho (D-255)
    const perde = 1 - d.vence;
    if (d.t >= CEU.bate + 0.5) return null;
    const agora = d.t >= CEU.abre && d.t <= CEU.fecha;
    return (
      <section className="duelo duelo-ceu" data-agora={agora && d.defendeu === null} data-p={perde + 1} aria-label="Queda da fera">
        <p role="status">
          <b>{personagens[perde].nome}</b>
          {d.defendeu === true ? 'Defendeu a queda!' : d.defendeu === false ? 'Cedo demais' : (
            <><ControlHint pad={aparelhos?.[perde] === 'controle' || !sozinho ? 'circle' : null} tecla={ESCOLHAS[1].teclas[perde]}>{agora ? 'Defenda agora!' : 'Defenda no mergulho'}</ControlHint></>
          )}
        </p>
      </section>
    );
  }
  const mostra = d.etapa === 'mostra' && d.fez;
  return (
    <section className="duelo" data-tudo={Boolean(d.tudo)} aria-label="Duelo das feras">
      <p className="duelo-placar cartela">
        <span data-p="1">{personagens[0].nome}<Pontos n={d.placar[0]} /></span>
        <b>{d.tudo ? 'Tudo ou nada!' : 'Duelo das feras'}</b>
        <span data-p="2"><Pontos n={d.placar[1]} />{personagens[1].nome}</span>
      </p>
      {mostra ? (
        <p className="duelo-fez" role="status">
          {[0, 1].map((i) => <span key={i} data-p={i + 1} data-ganhou={d.ponto === i}>{NOME[d.fez[i]]}{d.igual && d.ponto === i ? <small>mais força</small> : null}</span>)}
          {d.ponto === null ? <em>Empate!</em> : null}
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
