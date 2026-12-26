'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ARENAS_3D, VISTAS_ARENA } from '@/content/arenas-3d';
import { Arena3D } from '@/render/arena-3d';
import { Abas3D } from '../abas-3d';

// Prévia das arenas em 3D, com duas beys reais para dar a escala.
export function Visualizador() {
  const tela = useRef(null);
  const cena = useRef(null);
  const [arena, setArena] = useState('prototipo');
  const [vista, setVista] = useState('geral');
  const [beys, setBeys] = useState(true);
  const [triangulos, setTriangulos] = useState(null);
  const [erro, setErro] = useState(null);
  const inicial = useRef({ vista, beys });

  // ?vista=… abre direto no quadro que se quer conferir.
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('vista');
    if (Object.hasOwn(VISTAS_ARENA, v ?? '')) setVista(v);
  }, []);

  useEffect(() => {
    inicial.current = { vista, beys };
    cena.current?.mostrarBeys(beys);
  }, [vista, beys]);

  useEffect(() => {
    setErro(null);
    const a = new Arena3D(tela.current);
    a.carregar(arena).then(() => {
      if (a.fim) return;
      cena.current = a;
      a.vista(inicial.current.vista);
      a.mostrarBeys(inicial.current.beys);
      setTriangulos(a.triangulos);
    }).catch(() => setErro('O modelo não carregou. Rode npm run art:arenas3d.'));
    return () => { cena.current = null; a.dispose(); };
  }, [arena]);

  return (
    <main className="grid h-dvh grid-cols-[18rem_1fr] bg-tinta text-papel">
      <aside className="flex flex-col gap-5 overflow-y-auto bg-tinta-2 p-5">
        <Abas3D ativa="arenas-3d" />
        <h1 className="cartela text-2xl uppercase">Arenas 3D</h1>
        <Grupo titulo="Arena">
          {Object.entries(ARENAS_3D).map(([id, a]) => <Opcao key={id} ativa={id === arena} onClick={() => setArena(id)}>{a.nome}</Opcao>)}
          {erro ? <p role="alert" className="text-sm text-texto-2">{erro}</p> : null}
        </Grupo>
        <Grupo titulo="Vista (arraste para girar)">
          {Object.entries(VISTAS_ARENA).map(([id, v]) => <Opcao key={id} ativa={vista === id} onClick={() => { setVista(id); cena.current?.vista(id); }}>{v.nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Escala">
          <Opcao ativa={beys} onClick={() => setBeys(!beys)}>Beys</Opcao>
        </Grupo>
        {triangulos ? <p className="mt-auto text-sm text-texto-2">{triangulos.toLocaleString('pt-BR')} triângulos</p> : null}
      </aside>
      <section className="relative overflow-hidden" style={{ background: 'radial-gradient(circle at 50% 38%, #8b93a1, #3d434f 62%, #1d2028 100%)' }}>
        <canvas ref={tela} key={arena} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" role="img" aria-label={`Arena ${ARENAS_3D[arena].nome} em 3D`} />
      </section>
    </main>
  );
}

function Grupo({ titulo, children }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-texto-2">{titulo}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Opcao({ ativa, ...props }) {
  return <Button size="sm" variant={ativa ? 'default' : 'secondary'} aria-pressed={ativa} {...props} />;
}
