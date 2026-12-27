'use client';

import { useEffect, useRef, useState } from 'react';
import { cardBlader, cardFera, feraArte, retrato } from '@/content/roster';
import { acenderFogo } from '@/render/fogo';
import { nomeDoGolpe, videoDaFera } from '@/content/especiais';
import { GIRO_MAXIMO, ROUND_SECONDS, ROUNDS_TO_WIN } from '@/sim/constants';
import { TELAS_DA_PONTA } from '@/render/ponta-3d';
import { troca3d } from '@/content/pontas-3d';
import { golpesDaBey } from '@/content/golpes';
import { mecanismoDe, opcoesDe } from '@/content/mecanismos';
import { useAjustes } from '@/hooks/use-ajustes';
import { arsenalDaFera } from '@/content/arsenal';
import { comoSoltar } from '@/content/poderes';
import { passosFeitos } from '@/sim/comandos';
import { Girando } from './carregando';
import { Licao } from './aula';
import { DueloPainel } from './duelo-painel';
import { Sequencia } from './lista-golpes';
import { dicaDe } from '@/input/devices';
import { ControlHint } from './pad-glyph';
import { IconeGiro, IconeTipo, NOME_DO_TIPO } from './tipo-bey';

// Painel da batalha no estilo do app Beyblade Burst (D-135): retratos nos cantos de cima com duas barras, relógio no
// meio com as rodadas, e a fera bit nos cantos de baixo.
export function PainelDaBatalha({ personagens, hud, modo, etapa, aparelhos, sozinho, fixo, combo, treino, aula }) {
  const alvo = hud?.alvo ?? ROUNDS_TO_WIN;
  const { dicas } = useAjustes();
  const lancando = hud?.lancamento;
  return (
    <div className="hud" aria-label="Painel da batalha">
      {personagens.map((p, i) => <Jogador key={i} i={i} p={p} lancando={Boolean(lancando)} b={hud?.beys[i]} teclas={i === 0 || !sozinho ? (aparelhos?.[i] === 'controle' ? '✕ + ○' : TECLAS_DA_ENGRENAGEM[i]) : null} />)}
      <div className="hud-relogio">
        <span className="hud-tempo cartela tabular-nums" data-livre={modo === 'treino'} data-longo={modo !== 'treino' && (hud?.restante ?? ROUND_SECONDS) > 99} role="timer" aria-label="Tempo da rodada">{modo === 'treino' ? 'Livre' : (hud?.restante ?? ROUND_SECONDS)}</span>
        {modo === 'treino' ? null : (
          <span className="hud-rodadas" role="img" aria-label={`Placar: ${hud?.wins[0] ?? 0} a ${hud?.wins[1] ?? 0}, até ${alvo}`}>
            {[0, 1].map((i) => <span key={i} className="flex gap-1.5">{Array.from({ length: alvo }, (_, k) => <i key={k} data-cheia={(hud?.wins[i] ?? 0) > (i ? k : alvo - 1 - k)} data-p={i + 1} />)}</span>)}
          </span>
        )}
        {modo === 'arcade' ? <span className="text-sm font-extrabold">Luta {etapa + 1}</span> : null}
      </div>
      {personagens.map((p, i) => <Fera key={i} i={i} p={p} b={hud?.beys[i]} semFera={hud?.feras === false} humano={i === 0 || !sozinho} aparelho={aparelhos?.[i]} />)}
      {lancando?.etapa === 'escolha' ? <Escolha l={lancando} personagens={personagens} sozinho={sozinho} aparelhos={aparelhos} /> : null}
      {hud?.phase === 'battle' ? personagens.map((p, i) => (i && sozinho ? null : <Folha key={i} i={i} p={p} b={hud.beys[i]} teclado={aparelhos?.[i] !== 'controle'} fixo={fixo?.slot === i ? fixo.nome : null} />)) : null}
      <DueloPainel d={hud?.duelo} personagens={personagens} sozinho={sozinho} aparelhos={aparelhos} />
      {treino ? <DadosDoTreino {...treino} aberta={hud?.beys[1].aberta ?? 0} d={hud?.treinando} /> : null}
      {combo ? <p key={combo.id} className="combo" data-p={combo.slot + 1} role="status">{combo.n}<small>golpes no combo</small></p> : null}
      {hud?.phase === 'battle' && aula ? <Licao aula={aula} aparelhos={aparelhos} /> : null}
      {hud?.phase === 'battle' && dicas && !aula ? <Comandos aparelhos={aparelhos} sozinho={sozinho} /> : null}
    </div>
  );
}

const pct = (v) => `${(v * 100).toFixed(1).replace('.', ',')}%`;
// O que o treino mede (D-164): quanto giro cada golpe tira, a soma da sequência e por quanto tempo o boneco fica aberto.
function DadosDoTreino({ boneco, gravando, mostrar, d, aberta }) {
  return (
    <div className="treino-dados" data-gravando={gravando !== null}>
      {gravando === null
        ? <p><small>Boneco</small><b>{boneco}</b></p>
        : <p role="status"><small>Gravando o boneco</small><b className="tabular-nums">{gravando} s</b><small>Você move a bey da direita. Pause para parar</small></p>}
      {mostrar && d && gravando === null ? (
        <dl>
          <div><dt>Último golpe</dt><dd>{pct(d.ultimo)}</dd></div>
          <div><dt>Na sequência</dt><dd>{pct(d.soma)}</dd></div>
          <div><dt>Maior golpe</dt><dd>{pct(d.maior)}</dd></div>
          <div data-aberta={aberta > 0}><dt>Guarda aberta</dt><dd>{aberta.toFixed(1).replace('.', ',')} s</dd></div>
        </dl>
      ) : null}
    </div>
  );
}

const MOTIVOS = { fera: 'Chame a fera antes', usado: 'Já usado nesta fera', barra: 'Falta barra da fera', exposta: 'Sem guarda', ocupada: 'Em golpe', espera: 'Esperando' };

// Com L2 segurado, os golpes da bey aparecem e a sequência acende conforme é feita (D-143). O golpe fixado na lista de
// golpes fica à vista o tempo todo.
function Folha({ i, p, b, teclado, fixo }) {
  const golpes = golpesDaBey(p.beySlug, p.tipo);
  const linhas = golpes.map((g, k) => ({ g, motivo: b.motivos?.[k] })).filter(({ g }) => b.tecnica || g.nome === fixo);
  if (!linhas.length) return null;
  const poderes = b.tecnica && b.arsenal ? arsenalDaFera(p.feraSlug) : [];
  return (
    <div className="folha" data-p={i + 1}>
      {linhas.map(({ g, motivo }) => (
        <div key={g.nome} className="folha-linha" data-pode={!motivo} data-fixo={g.nome === fixo}>
          <span>{g.nome}{motivo ? <small>{motivo === 'barra' && b.fera > 0 ? 'Espere a barra encher' : MOTIVOS[motivo]}</small> : null}</span>
          <Sequencia golpe={g} jogador={i} teclado={teclado} feitos={b.tecnica ? passosFeitos(b.fila, g) : 0} semSegurar={b.tecnica} size={24} />
        </div>
      ))}
      {poderes.length ? (
        <div className="folha-poderes" data-pode={!b.arsenal.motivo}>
          <p>Poderes: maiores com a fera<small className="tabular-nums">{b.arsenal.espera ? `em ${b.arsenal.espera} s` : b.arsenal.motivo ? MOTIVOS[b.arsenal.motivo] : 'gasta 12% da barra, ou 3 s da fera'}</small></p>
          {poderes.map((g) => <div key={g.nome}><Sequencia golpe={g} jogador={i} teclado={teclado} feitos={passosFeitos(b.fila, g)} semSegurar size={18} /><span>{g.nome}</span></div>)}
        </div>
      ) : null}
    </div>
  );
}

// O tipo, o lado para onde a bey gira e o quanto ela está no padrão do tipo (D-189, D-190).
const ESTILO = { attack: 'corra em volta', balance: 'corra ou tome o centro', defense: 'segure o centro', stamina: 'tome o centro' };
function Estilo({ b }) {
  const n = Math.round(b.padrao * 3);
  return (
    <p className="hud-estilo" data-tipo={b.tipo}>
      <b><IconeTipo tipo={b.tipo} />{NOME_DO_TIPO[b.tipo] ?? NOME_DO_TIPO.balance}</b>
      <span><IconeGiro dir={b.dir} />{b.dir > 0 ? 'direita' : 'esquerda'}</span>
      <span>{n ? `Domínio ${n} de 3` : ESTILO[b.tipo] ?? ESTILO.balance}</span>
    </p>
  );
}

const TECLAS_DA_ENGRENAGEM = ['F + G', 'K + L'];
// A bey vista de baixo, desenhada pela batalha (D-264). No 2D ninguém desenha aqui, e o quadro não aparece.
function LupaDaPonta({ i }) {
  const tela = useRef(null);
  useEffect(() => {
    const el = tela.current;
    TELAS_DA_PONTA[i] = el;
    return () => { if (TELAS_DA_PONTA[i] === el) TELAS_DA_PONTA[i] = null; };
  }, [i]);
  return <span className="lupa-ponta" data-p={i + 1}><canvas ref={tela} width="400" height="260" role="img" aria-label="Ponta da bey, vista de baixo" /></span>;
}

function Jogador({ i, p, b, teclas, lancando }) {
  const giro = b?.spin ?? 1;
  return (
    <div className="hud-jogador" data-p={i + 1} data-exposta={b?.exposta || undefined} data-virada={b?.virada > 0 || undefined}>
      <span className="hud-retrato"><Imagem src={cardBlader(p.slug)} reserva={retrato(p.slug)} /></span>
      <div className="hud-dados">
        <p className="hud-nome"><b>{p.nome}</b><span>{p.bey}</span><em className="hud-giro tabular-nums" aria-hidden="true"><small>Giro</small>{Math.round(Math.max(0, Math.min(1, giro)) * GIRO_MAXIMO)}</em></p>
        <Barra nome="Giro" valor={giro} tipo={giro < 0.3 ? 'perigo' : 'giro'} />
        <Barra nome={b?.escudoQuebrado ? 'Defesa quebrada, recarregando' : 'Defesa'} valor={b?.escudo ?? 1} tipo={b?.escudoQuebrado ? 'quebrada' : 'defesa'} />
        <Barra nome={b?.cansada ? 'Sem fôlego: recue e respire' : 'Fôlego'} valor={b?.folego ?? 1} tipo={b?.cansada ? 'cansada' : 'folego'} />
        <Barra nome={(b?.embalo ?? 0) > 1 ? 'Embalo passou do ponto: mergulhe' : 'Embalo'} valor={b?.embalo ?? 0} tipo={(b?.embalo ?? 0) > 1 ? 'excesso' : 'embalo'} />
        {b ? <Estilo b={b} /> : null}
        {b?.ambiente ? <p className="hud-ambiente"><i style={{ transform: `scaleX(${b.ambiente.resta})` }} /><b>Arena de {p.nome}</b><span>{b.ambiente.nome}</span></p> : null}
        {b?.mecanismo ? <p className="hud-extra" data-forte={b.mecanismo.forte || undefined}>{b.mecanismo.texto}{b.mecanismo.solta && teclas ? ` ou ${teclas}` : ''}</p> : null}
        {['clutch', 'giro'].includes(mecanismoDe(p.beySlug)?.tipo) && troca3d(p.beySlug) && !lancando ? <LupaDaPonta i={i} /> : null}
        {b?.engineGear ? <p className="hud-extra tabular-nums">Engine Gear {b.egCd > 0 ? `em ${Math.ceil(b.egCd)} s` : teclas ? `pronto: ${teclas}` : 'pronto'}</p> : null}
      </div>
    </div>
  );
}

// O mesmo card da seleção e a foto da fera 3D (D-137). Existem só no PC do usuário: sem eles, vale a arte do projeto.
function Imagem({ src, reserva }) {
  const [falhou, setFalhou] = useState(false);
  return <img key={src} src={falhou ? reserva : src} alt="" data-card={!falhou} onError={() => setFalhou(true)} />;
}

function Barra({ nome, valor, tipo }) {
  const v = Math.min(1, Math.max(0, valor));
  return (
    <span className="hud-barra" data-tipo={tipo} role="meter" aria-label={nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}>
      <i style={{ transform: `scaleX(${v})` }} />
    </span>
  );
}

// Botão redondo da fera: enche até ela poder sair; com ela fora, vira o ataque especial.
function Fera({ i, p, b, humano, aparelho, semFera }) {
  const fora = b?.fera > 0;
  const suprema = fora && Boolean(b.laco || b.suprema); // o laço abre o modo supremo (D-205)
  const pronto = b?.laco || (fora ? !b.superUsado : (b?.special ?? 0) >= 1);
  const v = b?.suprema ? b.suprema : fora ? b.fera / b.feraTotal : (b?.special ?? 0);
  const tecnica = humano && fora && !b.suprema && !b.soltouTecnica ? comoSoltar(p.feraSlug, aparelho === 'controle' ? 'R2' : i ? 'U' : 'V') : null; // some depois da primeira vez na rodada (O-23)
  const texto = b?.suprema ? 'Modo supremo!' : b?.laco ? 'Supremo pronto' : fora ? (b.superUsado ? 'Fera em campo' : nomeDoGolpe(p.especial)) : pronto ? 'Fera bit pronta' : semFera ? 'Só técnicas' : 'Fera bit';
  return (
    <div className="hud-fera" data-p={i + 1} data-pronto={pronto} data-fora={fora} data-suprema={suprema}>
      <span className="hud-anel" style={{ '--v': v }}>
        {fora ? <Chamas /> : null}
        {p.feraSlug ? <Imagem src={cardFera(p.feraSlug)} reserva={feraArte(p.feraSlug, 'emblema')} /> : null}
        {fora ? <span className="hud-ponteiro" /> : null}
      </span>
      <span className="hud-fera-texto">
        {tecnica ? <span className="hud-tecnica"><b>{tecnica.nome}</b>{tecnica.como}</span> : null}
        <b>{texto}</b>
        {humano && pronto ? <ControlHint pad={aparelho === 'controle' ? ['l1', 'r1'] : null} tecla={aparelho === 'controle' ? null : i ? 'I + O' : 'R + T'} /> : null}
      </span>
    </div>
  );
}

// Com a fera em campo, o círculo pega fogo e o ponteiro dá uma volta só: quando chega ao topo, ela volta para o bit.
function Chamas() {
  const tela = useRef(null);
  useEffect(() => acenderFogo(tela.current), []);
  return <canvas ref={tela} className="hud-chamas" width="220" height="260" aria-hidden="true" />;
}

const OPCOES = [
  { nome: 'Reto', dica: 'Relâmpago: corre em círculos por fora', giro: 0 },
  { nome: 'Inclinado', dica: 'Impetuoso: mergulha pelo centro, em pétalas', giro: 18 },
];

// Antes da contagem: o ângulo e, na bey que troca na mão, a ponta (D-254). A força é sempre a máxima.
function Escolha({ l, personagens, sozinho, aparelhos }) {
  const dica = (pad, teclas) => dicaDe(aparelhos, sozinho, pad, teclas);
  return (
    <div className="hud-escolha">
      <p className="cartela text-3xl uppercase">Como vai lançar?</p>
      <div className="flex items-start justify-center gap-10">
        {personagens.map((p, i) => {
          const { tilt, pronto } = l.jogadores[i];
          if (sozinho && i === 1) return null;
          const pontas = opcoesDe(p.beySlug);
          const escolhida = pontas[l.jogadores[i].opcao];
          return (
            <div key={i} className="hud-lancador grid gap-2" data-pronto={pronto} data-sozinho={sozinho || undefined}>
              <div className="flex gap-3" role="radiogroup" aria-label={`Lançamento de ${p.nome}`}>
                {OPCOES.map((o, k) => (
                  <span key={o.nome} className="hud-opcao" role="radio" aria-checked={tilt === k} data-p={i + 1}>
                    <svg viewBox="0 0 64 44" aria-hidden="true"><g transform={`rotate(${o.giro} 32 36)`}><path d="M8 14h48l-6 7H14zM16 23h32l-4 6H20zM27 31h10l-5 9z" /></g><path className="chao" d="M6 42h52" /></svg>
                    <b>{o.nome}</b>
                    <small>{o.dica}</small>
                  </span>
                ))}
              </div>
              {escolhida ? (
                <div className="hud-pontas" role="radiogroup" aria-label={`${mecanismoDe(p.beySlug).nome} de ${p.bey}`} data-p={i + 1}>
                  <LupaDaPonta i={i} />
                  <div>{pontas.map((o) => <span key={o.id} role="radio" aria-checked={o === escolhida}>{o.nome}</span>)}</div>
                  <small>{escolhida.dica}</small>
                </div>
              ) : null}
              <p className="text-center text-base font-extrabold">{pronto ? `${p.nome} pronto` : sozinho ? '' : `P${i + 1}: ${p.nome}`}</p>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        <ControlHint {...dica(['esq', 'dir'], ['A D', '← →'])}>Escolher</ControlHint>
        {personagens.some((p, i) => !(sozinho && i === 1) && opcoesDe(p.beySlug).length) ? <ControlHint {...dica(['cima', 'baixo'], ['W S', '↑ ↓'])}>Trocar a ponta</ControlHint> : null}
        <ControlHint {...dica('cross', ['F', 'K'])}>Lançar</ControlHint>
        <span className="tabular-nums text-base font-semibold text-texto-2">Lança sozinho em {l.restante} s</span>
      </div>
    </div>
  );
}

// Comandos sempre à vista (D-024), só com os botões do aparelho em uso (D-265).
function Comandos({ aparelhos, sozinho }) {
  const { ajuda } = useAjustes();
  const dica = (pad, ...teclas) => dicaDe(aparelhos, sozinho, pad, teclas);
  return (
    <div className="hud-comandos">
      <ControlHint {...dica('cross', 'F', 'K')}>{ajuda ? 'Segure: ataca' : 'Ataque'}</ControlHint>
      <ControlHint {...dica('circle', 'G', 'L')}>Defesa</ControlHint>
      <ControlHint {...dica('l1', 'R', 'I')}>Pulo</ControlHint>
      <ControlHint {...dica('r1', 'T', 'O')}>Esquiva</ControlHint>
      <ControlHint {...dica('r2', 'V', 'U')}>Segure: acelera</ControlHint>
      <ControlHint {...dica('l2', 'Espaço', 'J')}>Segure: golpes</ControlHint>
      <ControlHint {...dica('options', 'Esc', 'P')}>Pausa</ControlHint>
    </div>
  );
}

// Mini vídeo do ataque especial (D-136). Passa inteiro, sempre: nenhum botão pula (D-147).
// Sem o vídeo neste computador (ou com movimento reduzido), a arte da fera entra por um instante.
export function VideoEspecial({ fera, parado, volume = 0.9, onFim }) {
  const [semVideo, setSemVideo] = useState(parado || !fera);
  const [esperando, setEsperando] = useState(true);
  const video = useRef(null);
  const fim = useRef(onFim);
  fim.current = onFim;
  useEffect(() => {
    if (!semVideo) return undefined;
    const t = setTimeout(() => fim.current(), 1300);
    return () => clearTimeout(t);
  }, [semVideo]);
  // O navegador só deixa tocar com som depois de um clique ou tecla de verdade; botão de controle não conta. Nesse caso
  // o vídeo passa mudo: antes ele ficava parado no primeiro quadro. Se ainda assim não andar, entra a arte.
  useEffect(() => {
    const v = video.current;
    if (semVideo || !v) return undefined;
    v.volume = volume;
    v.play().catch(() => { v.muted = true; return v.play(); }).catch(() => {});
    let antes = -1;
    let paradas = 0;
    const vigia = setInterval(() => {
      paradas = v.currentTime === antes ? paradas + 1 : 0;
      antes = v.currentTime;
      if (paradas >= 5 && !v.ended) setSemVideo(true);
    }, 500);
    return () => clearInterval(vigia);
  }, [semVideo, volume]);
  return (
    <div className="especial-video" role="img" aria-label="Ataque especial">
      {semVideo ? (
        fera ? <img src={feraArte(fera, 'ataque')} alt="" /> : null
      ) : (
        <video
          ref={video}
          src={videoDaFera(fera)}
          playsInline
          onPlaying={() => setEsperando(false)}
          onWaiting={() => setEsperando(true)}
          onEnded={() => fim.current()}
          onError={() => setSemVideo(true)}
        />
      )}
      {esperando && !semVideo ? <Girando className="absolute bottom-8">Acordando a fera bit</Girando> : null}
    </div>
  );
}

// Nome do golpe do anime, na volta para a batalha.
export function NomeDoGolpe({ golpe, de, slot, menor }) {
  return (
    <div className={menor ? 'golpe golpe-menor' : 'golpe'} data-p={slot === null ? 'os-dois' : slot + 1} role="status">
      <p className="golpe-de">{de}</p>
      <p className="cartela golpe-nome uppercase">{golpe}!</p>
    </div>
  );
}

// Faixa de luz do fim da rodada, com a cor do jogador que venceu.
// Aviso da jogada (D-142): embaixo do relógio, porque a pancada acontece no meio da tela.
export function AvisoDaJogada({ titulo, sub, tom }) {
  return (
    <div className="hud-aviso" data-tom={tom} role="status">
      <p className="cartela uppercase">{titulo}</p>
      {sub ? <p>{sub}</p> : null}
    </div>
  );
}

export function FaixaDaRodada({ titulo, sub, tom, vencedor }) {
  return (
    <div className="faixa" data-tom={tom} role="status">
      {vencedor ? <span className="faixa-rosto"><Imagem src={cardBlader(vencedor.slug)} reserva={retrato(vencedor.slug)} /></span> : null}
      <p className="cartela uppercase">{titulo}</p>
      {sub ? <p className="faixa-sub">{sub}</p> : null}
    </div>
  );
}
