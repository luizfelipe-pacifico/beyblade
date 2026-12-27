'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ligarNaMesa } from '@/audio/mesa';
import { uiSounds } from '@/audio/ui-sounds';
import { ajustes, aoMudarAjustes } from '@/game/ajustes';
import { lugarNoCarrossel, passo, TROCA_HISTORIA } from '@/game/biblioteca';
import { MUSICAS } from '@/content/musicas';
import { useSelectInput } from '@/hooks/use-select-input';
import { FaixaTitulo } from './faixa-titulo';
import { ControlHint } from './pad-glyph';
import { Disco } from './vinil';
import './biblioteca.css';

// Biblioteca (D-249): as músicas do anime em vídeo, com a história de cada uma ao lado.
export function BibliotecaScreen() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [falta, setFalta] = useState(false);
  const video = useRef(null);
  const continuar = useRef(false); // trocar de música com uma tocando já toca a próxima
  const musica = MUSICAS[i];

  const ir = useCallback((novo) => { uiSounds.move(); continuar.current = !video.current?.paused; setFalta(false); setI(novo); }, []);
  const alternar = useCallback(() => {
    const v = video.current;
    if (!v || falta) return;
    if (v.paused) v.play().catch(() => setTocando(false)); else v.pause();
  }, [falta]);
  const voltar = useCallback(() => { uiSounds.back(); router.push('/'); }, [router]);

  useSelectInput((_, acao) => {
    if (acao === 'left' || acao === 'right') ir(passo(i, acao === 'right' ? 1 : -1, MUSICAS.length));
    else if (acao === 'confirm') alternar();
    else if (acao === 'back' || acao === 'start') voltar();
  });

  useEffect(() => {
    const v = video.current;
    const volume = () => { v.volume = ajustes().musica / 10; };
    volume();
    ligarNaMesa(v);
    if (v.error) setFalta(true); // falhou antes de a tela estar pronta: o evento já passou
    if (continuar.current) v.play().catch(() => {});
    return aoMudarAjustes(volume);
  }, [i]);

  return (
    <section className="biblioteca" aria-label="Biblioteca de músicas">
      <FaixaTitulo as="h1">Biblioteca</FaixaTitulo>
      <div className="biblioteca-palco">
        <div className="biblioteca-tela">
          <video
            key={musica.slug}
            ref={video}
            src={musica.video}
            poster={musica.imagem.replace('.webp', '-poster.webp')}
            preload="metadata"
            playsInline
            onPlay={() => setTocando(true)}
            onPause={() => setTocando(false)}
            onEnded={() => { continuar.current = true; setI(passo(i, 1, MUSICAS.length)); }}
            onError={() => { setFalta(true); setTocando(false); }}
            onClick={alternar}
          />
          {falta ? <p className="biblioteca-falta">O vídeo desta música não está neste computador. Ele entra com: npm run musicas -- pasta-das-musicas</p> : null}
          {!tocando && !falta ? <button type="button" className="biblioteca-tocar" onClick={alternar} aria-label={`Tocar ${musica.nome}`}><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z" /></svg></button> : null}
        </div>
        <aside className="biblioteca-lado">
          <div className="biblioteca-nome" aria-live="polite">
            <Disco musica={musica} girando={tocando} />
            <div>
              <h2>{musica.nome}</h2>
              <p>{musica.original ? `Original: ${musica.original}` : 'Original não identificada'}</p>
              <p>{musica.temporada}</p>
            </div>
          </div>
          <Historia key={musica.slug} textos={musica.historia} />
        </aside>
      </div>
      <ul className="biblioteca-carrossel" aria-label="Músicas">
        {MUSICAS.map((m, k) => {
          const { distancia, visivel } = lugarNoCarrossel(k, i, MUSICAS.length);
          return (
            <li key={m.slug} style={{ '--d': distancia, '--longe': Math.abs(distancia) }} data-foco={k === i} hidden={!visivel}>
              <button type="button" tabIndex={k === i ? 0 : -1} aria-current={k === i} onClick={() => (k === i ? alternar() : ir(k))}>
                <img src={m.imagem} alt="" loading="lazy" onError={(e) => { if (!e.currentTarget.src.endsWith(m.reserva)) e.currentTarget.src = m.reserva; }} />
                <span>{m.nome}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
        <ControlHint pad="esq" tecla="A / D">Trocar música</ControlHint>
        <ControlHint pad="cross" tecla="F / Enter">{tocando ? 'Pausar' : 'Tocar'}</ControlHint>
        <ControlHint pad="circle" tecla="G / Backspace">Voltar</ControlHint>
      </div>
    </section>
  );
}

// Um texto por vez; com mais de um, trocam sozinhos.
function Historia({ textos }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (textos.length < 2) return undefined;
    const t = setInterval(() => setN((k) => (k + 1) % textos.length), TROCA_HISTORIA);
    return () => clearInterval(t);
  }, [textos, n]);
  return (
    <div className="biblioteca-historia">
      <article key={n}>
        <h3>{textos[n].titulo}</h3>
        <p>{textos[n].texto}</p>
      </article>
      {textos.length > 1 ? <div className="biblioteca-pontos">{textos.map((t, k) => <button key={t.titulo} type="button" aria-label={t.titulo} aria-current={k === n} onClick={() => setN(k)} />)}</div> : null}
    </div>
  );
}
