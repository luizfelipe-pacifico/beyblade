'use client';

import { useEffect, useRef, useState } from 'react';
import { feraDaBey } from '@/content/especiais';
import { arsenalDaFera } from '@/content/arsenal';
import { FURACOES_DA_DRAGOON, TECNICA_DA_FERA } from '@/content/poderes';
import { combosDaBey, golpesDaBey } from '@/content/golpes';
import { useSelectInput } from '@/hooks/use-select-input';
import { uiSounds } from '@/audio/ui-sounds';
import { Kbd } from '@/components/ui/kbd';
import { Locutor } from './locutor';
import { PadGlyph } from './pad-glyph';
import './menu.css';

const TECLAS = [
  { tecnica: 'Espaço', attack: 'F', jump: 'R', defend: 'G', dodge: 'T', acelera: 'V' },
  { tecnica: 'J', attack: 'K', jump: 'I', defend: 'L', dodge: 'O', acelera: 'U' },
];
const BOTOES = { tecnica: 'l2', attack: 'r2', jump: 'l1', defend: 'r1' };

// Desenho de um comando: "segure L2", as direções e o botão que encerra. `feitos` acende os passos já dados.
export function Sequencia({ golpe, jogador = 0, teclado, feitos = 0, semSegurar = false, size = 26 }) {
  const t = TECLAS[jogador];
  const botao = (b) => (teclado ? <Kbd className="h-7 min-w-7 whitespace-nowrap px-2 text-sm">{t[b]}</Kbd> : <PadGlyph name={BOTOES[b]} size={size} />);
  const passos = golpe.volta ? ['volta'] : golpe.seq;
  return (
    <span className="sequencia">
      {semSegurar ? null : <span>{botao('tecnica')}<span className="segura">segure</span></span>}
      {passos.map((d, i) => <span key={i} data-feito={golpe.volta ? feitos >= 4 : i < feitos}><PadGlyph name={d} size={size} /></span>)}
      <span>{botao(golpe.botao)}</span>
    </span>
  );
}

const COMUNS = {
  investida: { nome: 'Investida', pad: ['cross'], teclas: ['attack'] },
  pisao: { nome: 'Pisão', pad: ['l1'], teclas: ['jump'] },
  fera: { nome: 'Fera bit', pad: ['l1', 'r1'], teclas: ['jump', 'dodge'] },
};
function Comum({ id, jogador, teclado }) {
  const c = COMUNS[id];
  return <span className="sequencia">{teclado ? c.teclas.map((k) => <Kbd key={k} className="h-7 min-w-7 px-2 text-sm">{TECLAS[jogador][k]}</Kbd>) : c.pad.map((k) => <PadGlyph key={k} name={k} size={26} />)}</span>;
}

const BASICOS = [
  { nome: 'Ataque rápido', pad: ['cross'], t: ['attack'], faz: 'Um toque. Interrompe quem está carregando, mas é aparado pela defesa na hora certa' },
  { nome: 'Ataque carregado', pad: ['cross'], t: ['attack'], segure: true, faz: 'Segure e solte. Bate mais forte e quebra o escudo. Soltar no brilho dá crítico' },
  { nome: 'Defesa', pad: ['circle'], t: ['defend'], segure: true, faz: 'Segure para bloquear. Levantar na hora do choque apara e abre a guarda do oponente' },
  { nome: 'Pulo e pisão', pad: ['l1'], t: ['jump'], faz: 'Salta. Na direção do oponente vira pisão, que vence a defesa' },
  { nome: 'Acelerar', pad: ['r2'], t: ['acelera'], segure: true, faz: 'A bey ganha velocidade em pouco tempo e bate mais forte, mas gasta de 2 a 3 vezes mais giro. Quem é lido acelerando leva um contra-ataque pior' },
  { nome: 'Montar', pad: ['l1'], t: ['jump'], faz: 'Pule em cima e segure o direcional: a bey fica sobre a outra. Quem gira mais tira giro. Quem está embaixo sai com pulo, esquiva ou ataque' },
  { nome: 'Esquiva', pad: ['r1'], t: ['dodge'], faz: 'Atravessa o golpe sem levar dano. No tempo certo, quem errou fica exposto' },
  { nome: 'Fera bit e golpe do anime', pad: ['l1', 'r1'], t: ['jump', 'dodge'], faz: 'Barra cheia: chama a fera. Com ela em campo, solta o golpe principal, mais fraco do que pelo comando' },
  { nome: 'Engine Gear', pad: ['cross', 'circle'], t: ['attack', 'defend'], faz: 'Só nas beys com Engine Gear: recupera giro' },
];
const PAPEL = { principal: 'Uma vez por fera, com ela em campo. Sem ela, gasta a barra cheia e sai mais fraco', segundo: 'Gasta 60% da barra da fera', tecnica: 'Gasta 35% da barra da fera' };

// Lista de golpes, como nos jogos de luta (D-143): L1/R1 (← →) trocam a bey, ↑ ↓ mostram o que cada um faz.
export function ListaGolpes({ personagens, teclado, inicial = 0, fixo, onFixar, onVoltar, onStart }) {
  const [j, setJ] = useState(inicial);
  const [cursor, setCursor] = useState(0);
  const p = personagens[j];
  const golpes = golpesDaBey(p.beySlug, p.tipo);
  const tecnica = TECNICA_DA_FERA[feraDaBey(p.beySlug)];
  const linhas = [
    ...golpes.map((g) => ({ grupo: 'Golpes especiais', nome: g.nome, faz: g.faz, nota: PAPEL[g.papel], golpe: g })),
    ...combosDaBey(golpes).map((c) => ({ grupo: 'Combos', nome: c.nome, faz: c.faz, nota: 'Cada golpe encaixado sai mais forte e cansa menos', combo: c })),
    ...(tecnica ? [{ grupo: 'Com a fera em campo', nome: tecnica.nome, faz: `${tecnica.como}. ${tecnica.faz}`, pad: ['r2'], t: ['acelera'], segure: true, nota: 'O acelerador muda com a fera: cada uma tem o seu gesto' }] : []),
    ...(feraDaBey(p.beySlug) === 'dragoon' ? Object.values(FURACOES_DA_DRAGOON).map((f) => ({ grupo: 'Com a fera em campo', nome: f.nome, faz: `${f.como}. ${f.faz}`, pad: ['r2'], t: ['acelera'], segure: true, nota: 'Só a Dragoon' })) : []),
    ...arsenalDaFera(feraDaBey(p.beySlug)).map((g) => ({ grupo: 'Poderes do elemento', nome: g.nome, faz: `${g.faz}. Para escapar: ${g.foge.charAt(0).toLowerCase()}${g.foge.slice(1)}`, nota: 'Sai com ou sem a fera; com ela, é maior e mais forte. Gasta 12% da barra da fera, ou 3 s dela em campo. No oponente aberto, tira mais', golpe: g, poder: true })),
    ...BASICOS.map((b) => ({ grupo: 'Comandos básicos', ...b })),
  ];
  const refs = useRef([]);
  useEffect(() => { refs.current[cursor]?.focus(); }, [cursor, j]);
  const fixar = (l) => {
    if (!l.golpe || l.poder || !onFixar) return;
    uiSounds.confirm();
    onFixar(fixo?.slot === j && fixo.nome === l.nome ? null : { slot: j, nome: l.nome });
  };
  useSelectInput((_, acao) => {
    if (acao === 'up' || acao === 'down') { uiSounds.move(); setCursor((c) => (c + (acao === 'down' ? 1 : -1) + linhas.length) % linhas.length); }
    else if (acao === 'left' || acao === 'right') { uiSounds.move(); setJ((x) => (x + 1) % personagens.length); setCursor(0); }
    else if (acao === 'confirm') fixar(linhas[cursor]);
    else if (acao === 'back') { uiSounds.back(); onVoltar(); }
    else if (acao === 'start') { uiSounds.back(); (onStart ?? onVoltar)(); }
  });
  const usaTeclado = teclado[j];
  const atual = linhas[cursor];
  return (
    <div className="grid content-start gap-4">
      <div className="flex gap-2" role="tablist" aria-label="Bey">
        {personagens.map((x, i) => <button key={i} type="button" tabIndex={-1} role="tab" aria-selected={i === j} className="golpes-aba" onClick={() => { setJ(i); setCursor(0); }}>P{i + 1} {x.bey}</button>)}
      </div>
      <div className="golpes">
        {linhas.map((l, i) => (
          <div key={`${l.grupo}-${l.nome}`}>
            {l.grupo !== linhas[i - 1]?.grupo ? <p className="menu-grupo">{l.grupo}</p> : null}
            <button ref={(el) => { refs.current[i] = el; }} type="button" className="golpes-linha" data-foco={i === cursor} onMouseEnter={() => setCursor(i)} onClick={() => fixar(l)}>
              <span className="golpes-nome">{l.nome}<small>{l.faz}</small></span>
              {l.golpe ? <Sequencia golpe={l.golpe} jogador={j} teclado={usaTeclado} /> : null}
              {l.combo ? (
                <span className="sequencia">
                  {l.combo.passos.map((x, k) => <span key={k}>{k ? <b className="px-1 text-texto-2">+</b> : null}{typeof x === 'string' ? <Comum id={x} jogador={j} teclado={usaTeclado} /> : <Sequencia golpe={x} jogador={j} teclado={usaTeclado} />}</span>)}
                </span>
              ) : null}
              {l.pad ? (
                <span className="sequencia">
                  {usaTeclado ? l.t.map((k) => <Kbd key={k} className="h-7 min-w-7 px-2 text-sm">{TECLAS[j][k]}</Kbd>) : l.pad.map((k) => <PadGlyph key={k} name={k} size={26} />)}
                  {l.segure ? <span className="segura">segure</span> : null}
                </span>
              ) : null}
            </button>
          </div>
        ))}
      </div>
      <Locutor>{atual.nota ?? ''}{atual.golpe && onFixar ? (fixo?.slot === j && fixo.nome === atual.nome ? '. Está fixado na luta: confirme para tirar' : '. Confirme para deixar o comando à vista na luta') : ''}</Locutor>
    </div>
  );
}
