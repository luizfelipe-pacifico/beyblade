'use client';

import { useEffect, useState } from 'react';
import { aoTrocarMusica } from '@/audio/music';
import './vinil.css';

const MOSTRA = 6500; // ms

// O disco: a imagem da música no centro. Sem a capa (tirada do vídeo do usuário), entra o desenho nosso.
export function Disco({ musica, girando = true, className = '' }) {
  return (
    <span className={`disco ${className}`} data-girando={girando} aria-hidden="true">
      <span className="disco-gira">
        <img key={musica.slug} src={musica.imagem} alt="" ref={(el) => { if (el?.complete && !el.naturalWidth) el.src = musica.reserva; }} onError={(e) => { if (!e.currentTarget.src.endsWith(musica.reserva)) e.currentTarget.src = musica.reserva; }} />
      </span>
      <span className="disco-luz" />
    </span>
  );
}

// Aviso discreto no canto: a música que acabou de começar (D-246).
export function Vinil() {
  const [musica, setMusica] = useState(null);
  useEffect(() => {
    let t = 0;
    const parar = aoTrocarMusica((m) => { clearTimeout(t); setMusica(m); t = setTimeout(() => setMusica(null), MOSTRA); });
    return () => { clearTimeout(t); parar(); };
  }, []);
  if (!musica) return null;
  return (
    <div key={musica.slug} className="vinil" role="status">
      <Disco musica={musica} />
      <p><small>Tocando agora</small><b>{musica.nome}</b><small>{musica.temporada}</small></p>
    </div>
  );
}
