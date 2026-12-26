'use client';

import { useEffect, useRef, useState } from 'react';
import { CENAS_DAS_FERAS, ROTEIRO } from '@/content/especiais';
import { FERAS_3D, pastasDasFeras } from '@/content/feras-3d';
import { CenaFera } from '@/render/cena-fera';
import { Abas3D } from '../abas-3d';

const indice = (pasta) => fetch(`/3d/${pasta}/index.json`).then((r) => (r.ok ? r.json() : null)).then((d) => d?.[pasta]).catch(() => null);

// Cena de onde saem os vídeos do ataque especial (D-136). ?fera=…&gravar=1 deixa o quadro na mão do script.
export function Palco() {
  const tela = useRef(null);
  const [fera, setFera] = useState(null);
  const [estado, setEstado] = useState('Carregando a cena.');

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('fera');
    setFera(Object.hasOwn(FERAS_3D, p ?? '') ? p : 'dragoon');
  }, []);

  useEffect(() => {
    if (!fera) return undefined;
    const gravar = new URLSearchParams(window.location.search).has('gravar');
    let vivo = true;
    let raf = 0;
    const cena = new CenaFera(tela.current, fera);
    Promise.all([indice('feras'), indice('feras-local')]).then(([a, b]) => cena.carregar(`/3d/${pastasDasFeras(a, b)[fera] ?? 'feras'}/${fera}.glb`)).then(() => {
      if (!vivo) return;
      setEstado('');
      if (gravar) {
        window.quadroDoVideo = (t) => { cena.quadro(t); return tela.current.toDataURL('image/jpeg', 0.95); };
        return;
      }
      const inicio = performance.now();
      const passo = (agora) => { cena.quadro(((agora - inicio) / 1000) % ROTEIRO.fim); raf = requestAnimationFrame(passo); };
      raf = requestAnimationFrame(passo);
    }).catch(() => vivo && setEstado('Esta fera ainda não tem modelo 3D neste computador. Rode npm run art:feras3d.'));
    return () => { vivo = false; cancelAnimationFrame(raf); delete window.quadroDoVideo; cena.dispose(); };
  }, [fera]);

  return (
    <main className="grid h-dvh grid-cols-[18rem_1fr] bg-tinta text-papel">
      <aside className="grid content-start gap-5 overflow-y-auto p-5">
        <Abas3D ativa="feras-video" />
        <h1 className="cartela text-3xl uppercase">Vídeos das feras</h1>
        <div className="flex flex-wrap gap-2">
          {Object.entries(FERAS_3D).map(([id, f]) => (
            <button key={id} type="button" aria-pressed={id === fera} onClick={() => { setEstado('Carregando a cena.'); setFera(id); }} className="rounded bg-tinta-3 px-3 py-1.5 text-sm font-bold aria-pressed:bg-chamada aria-pressed:text-tinta">
              {f.nome}
            </button>
          ))}
        </div>
        {fera ? <p className="text-sm text-texto-2">{CENAS_DAS_FERAS[fera].nome}</p> : null}
        <p role="status" className="text-sm font-semibold">{estado}</p>
      </aside>
      <div className="grid place-items-center bg-black">
        <canvas key={fera} ref={tela} className="aspect-video w-full" role="img" aria-label="Cena do ataque especial" />
      </div>
    </main>
  );
}
