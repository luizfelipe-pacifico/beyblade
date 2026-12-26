'use client';

import { useEffect, useRef, useState } from 'react';
import { cardBlader, cardFera, feraArte, retrato } from '@/content/roster';
import { acenderFogo } from '@/render/fogo';
import { nomeDoGolpe, ROTEIRO, videoDaFera } from '@/content/especiais';
import { ROUND_SECONDS, ROUNDS_TO_WIN } from '@/sim/constants';
import { ControlHint } from './pad-glyph';

// Painel da batalha no estilo do app Beyblade Burst (D-135): retratos nos cantos de cima com duas barras, relógio no
// meio com as rodadas, e a fera bit nos cantos de baixo.
export function PainelDaBatalha({ personagens, hud, modo, etapa, aparelhos, sozinho }) {
  const lancando = hud?.lancamento;
  return (
    <div className="hud" aria-label="Painel da batalha">
      {personagens.map((p, i) => <Jogador key={i} i={i} p={p} b={hud?.beys[i]} />)}
      <div className="hud-relogio">
        <span className="hud-tempo cartela tabular-nums" role="timer" aria-label="Tempo da rodada">{modo === 'treino' ? 'Livre' : (hud?.restante ?? ROUND_SECONDS)}</span>
        {modo === 'treino' ? null : (
          <span className="hud-rodadas" role="img" aria-label={`Rodadas vencidas: ${hud?.wins[0] ?? 0} a ${hud?.wins[1] ?? 0}`}>
            {[0, 1].map((i) => <span key={i} className="flex gap-1.5">{Array.from({ length: ROUNDS_TO_WIN }, (_, k) => <i key={k} data-cheia={(hud?.wins[i] ?? 0) > (i ? k : ROUNDS_TO_WIN - 1 - k)} data-p={i + 1} />)}</span>)}
          </span>
        )}
        {modo === 'arcade' ? <span className="text-sm font-extrabold">Luta {etapa + 1}</span> : null}
      </div>
      {personagens.map((p, i) => <Fera key={i} i={i} p={p} b={hud?.beys[i]} humano={i === 0 || !sozinho} aparelho={aparelhos?.[i]} />)}
      {lancando?.etapa === 'escolha' ? <Escolha l={lancando} personagens={personagens} sozinho={sozinho} /> : null}
      {hud?.phase === 'battle' ? <Comandos aparelho={sozinho ? aparelhos?.[0] : null} /> : null}
    </div>
  );
}

function Jogador({ i, p, b }) {
  const giro = b?.spin ?? 1;
  return (
    <div className="hud-jogador" data-p={i + 1}>
      <span className="hud-retrato"><Imagem src={cardBlader(p.slug)} reserva={retrato(p.slug)} /></span>
      <div className="hud-dados">
        <p className="hud-nome"><b>{p.nome}</b><span>{p.bey}</span></p>
        <Barra nome="Giro" valor={giro} tipo={giro < 0.3 ? 'perigo' : 'giro'} />
        <Barra nome={b?.escudoQuebrado ? 'Defesa quebrada, recarregando' : 'Defesa'} valor={b?.escudo ?? 1} tipo={b?.escudoQuebrado ? 'quebrada' : 'defesa'} />
        <Barra nome={(b?.embalo ?? 0) > 1 ? 'Embalo passou do ponto: mergulhe' : 'Embalo'} valor={b?.embalo ?? 0} tipo={(b?.embalo ?? 0) > 1 ? 'excesso' : 'embalo'} />
        {b?.engineGear ? <p className="hud-extra tabular-nums">Engine Gear {b.egCd > 0 ? `em ${Math.ceil(b.egCd)} s` : 'pronto'}</p> : null}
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
function Fera({ i, p, b, humano, aparelho }) {
  const fora = b?.fera > 0;
  const pronto = fora ? !b.superUsado : (b?.special ?? 0) >= 1;
  const v = fora ? b.fera / b.feraTotal : (b?.special ?? 0);
  const texto = fora ? (b.superUsado ? 'Fera em campo' : nomeDoGolpe(p.especial)) : pronto ? 'Fera bit pronta' : 'Fera bit';
  return (
    <div className="hud-fera" data-p={i + 1} data-pronto={pronto} data-fora={fora}>
      <span className="hud-anel" style={{ '--v': v }}>
        {fora ? <Chamas /> : null}
        {p.feraSlug ? <Imagem src={cardFera(p.feraSlug)} reserva={feraArte(p.feraSlug, 'emblema')} /> : null}
        {fora ? <span className="hud-ponteiro" /> : null}
      </span>
      <span className="hud-fera-texto">
        <b>{texto}</b>
        {humano && pronto ? <ControlHint pad={null} tecla={aparelho === 'controle' ? 'L1 + R1' : i ? 'I + O' : 'R + T'} /> : null}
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

// Antes da contagem só há uma escolha: o ângulo. A força é sempre a máxima.
function Escolha({ l, personagens, sozinho }) {
  return (
    <div className="hud-escolha">
      <p className="cartela text-3xl uppercase">Como vai lançar?</p>
      <div className="flex justify-center gap-10">
        {personagens.map((p, i) => {
          const { tilt, pronto } = l.jogadores[i];
          if (sozinho && i === 1) return null;
          return (
            <div key={i} className="grid gap-2" data-pronto={pronto}>
              <div className="flex gap-3" role="radiogroup" aria-label={`Lançamento de ${p.nome}`}>
                {OPCOES.map((o, k) => (
                  <span key={o.nome} className="hud-opcao" role="radio" aria-checked={tilt === k} data-p={i + 1}>
                    <svg viewBox="0 0 64 44" aria-hidden="true"><g transform={`rotate(${o.giro} 32 36)`}><path d="M8 14h48l-6 7H14zM16 23h32l-4 6H20zM27 31h10l-5 9z" /></g><path className="chao" d="M6 42h52" /></svg>
                    <b>{o.nome}</b>
                    <small>{o.dica}</small>
                  </span>
                ))}
              </div>
              <p className="text-center text-base font-extrabold">{pronto ? `${p.nome} pronto` : sozinho ? '' : `P${i + 1}: ${p.nome}`}</p>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        <ControlHint tecla={sozinho ? 'A D ou setas' : 'A D / setas'}>Escolher</ControlHint>
        <ControlHint pad="cross" tecla="F / K">Lançar</ControlHint>
        <span className="tabular-nums text-base font-semibold text-texto-2">Lança sozinho em {l.restante} s</span>
      </div>
    </div>
  );
}

// Comandos sempre à vista (D-024), com as teclas ou os botões de quem está jogando.
function Comandos({ aparelho }) {
  const so = (pad, tecla) => (aparelho === 'controle' ? { pad } : aparelho === 'teclado' ? { tecla } : { pad, tecla });
  return (
    <div className="hud-comandos">
      <ControlHint {...so('cross', 'F / K')}>Ataque</ControlHint>
      <ControlHint {...so('circle', 'G / L')}>Defesa</ControlHint>
      <ControlHint {...so('l1', 'R / I')}>Pulo</ControlHint>
      <ControlHint {...so('r1', 'T / O')}>Esquiva</ControlHint>
      <ControlHint {...so('options', 'Esc / P')}>Pausa</ControlHint>
    </div>
  );
}

// Mini vídeo do ataque especial (D-136). `curto`: da segunda vez em diante na partida, só o rugido.
// Sem o vídeo neste computador (ou com movimento reduzido), a arte da fera entra por um instante.
export function VideoEspecial({ fera, curto, parado, volume = 0.9, onFim }) {
  const [semVideo, setSemVideo] = useState(parado || !fera);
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
          onLoadedMetadata={(e) => { if (curto) e.currentTarget.currentTime = ROTEIRO.folego; }}
          onEnded={() => fim.current()}
          onError={() => setSemVideo(true)}
        />
      )}
      <span className="especial-pular"><ControlHint pad="cross" tecla="F / K">Pular</ControlHint></span>
    </div>
  );
}

// Nome do golpe do anime, na volta para a batalha.
export function NomeDoGolpe({ golpe, de, slot }) {
  return (
    <div className="golpe" data-p={slot + 1} role="status">
      <p className="golpe-de">{de}</p>
      <p className="cartela golpe-nome uppercase">{golpe}!</p>
    </div>
  );
}

// Faixa de luz do fim da rodada: azul para quem venceu, vermelha para quem perdeu.
export function FaixaDaRodada({ titulo, sub, tom }) {
  return (
    <div className="faixa" data-tom={tom} role="status">
      <p className="cartela uppercase">{titulo}</p>
      {sub ? <p className="faixa-sub">{sub}</p> : null}
    </div>
  );
}
