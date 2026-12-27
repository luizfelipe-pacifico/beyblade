'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FERAS_3D, pastasDasFeras } from '@/content/feras-3d';
import { GESTOS, PalcoGestos } from '@/render/palco-gestos';
import { Abas3D } from '../abas-3d';

const LADOS = { '3/4': -40, Frente: 0, Lado: -90, Costas: 150 };

// Movimento das feras (D-203): um gesto tocando, ou a folha com todos, quadro a quadro.
// ?fera=…&gesto=folha|ruge|…&linhas=anda,ruge&az=-90 abre direto no que se quer conferir.
export function Palco() {
  const tela = useRef(null);
  const [pastas, setPastas] = useState(null);
  const [e, setE] = useState(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const fera = Object.hasOwn(FERAS_3D, p.get('fera') ?? '') ? p.get('fera') : 'driger';
    const linhas = p.get('linhas')?.split(',').filter((g) => Object.hasOwn(GESTOS, g));
    setE({ fera, gesto: Object.hasOwn(GESTOS, p.get('gesto') ?? '') ? p.get('gesto') : 'folha', linhas: linhas?.length ? linhas : null, az: Number(p.get('az') ?? -40), colunas: Number(p.get('colunas')) || 8 });
    const indice = (pasta) => fetch(`/3d/${pasta}/index.json`).then((r) => (r.ok ? r.json() : null)).then((d) => d?.[pasta]).catch(() => null);
    Promise.all([indice('feras'), indice('feras-local')]).then(([a, b]) => setPastas(pastasDasFeras(a, b)));
  }, []);

  useEffect(() => {
    if (!pastas?.[e.fera]) return undefined;
    let vivo = true;
    const palco = new PalcoGestos(tela.current, e.fera, FERAS_3D[e.fera].aura);
    palco.carregar(`/3d/${pastas[e.fera]}/${e.fera}.glb`).then(() => {
      if (!vivo) return;
      if (e.gesto === 'folha') palco.folha(e.linhas ?? Object.keys(GESTOS), e.colunas, e.az);
      else palco.tocar(e.gesto, e.az);
    });
    return () => { vivo = false; palco.dispose(); };
  }, [pastas, e]);

  const mudar = (novo) => setE((x) => ({ ...x, ...novo }));
  if (!e) return null;
  return (
    <main className="grid h-dvh grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-tinta text-papel">
      <header className="flex flex-wrap items-center gap-2 bg-tinta-2 p-2">
        <h1 className="cartela mr-3 text-xl uppercase">Movimento das feras</h1>
        {Object.entries(FERAS_3D).map(([id, f]) => <Opcao key={id} ativa={id === e.fera} disabled={!pastas?.[id]} onClick={() => mudar({ fera: id })}>{f.nome}</Opcao>)}
        <span aria-hidden="true" className="mx-1">|</span>
        <Opcao ativa={e.gesto === 'folha'} onClick={() => mudar({ gesto: 'folha' })}>Folha</Opcao>
        {Object.entries(GESTOS).map(([id, g]) => <Opcao key={id} ativa={id === e.gesto} onClick={() => mudar({ gesto: id })}>{g.nome}</Opcao>)}
        <span aria-hidden="true" className="mx-1">|</span>
        {Object.entries(LADOS).map(([nome, az]) => <Opcao key={nome} ativa={az === e.az} onClick={() => mudar({ az })}>{nome}</Opcao>)}
        <Abas3D ativa="feras-movimento" />
      </header>
      <canvas ref={tela} key={`${e.fera}-${e.gesto}-${e.az}-${e.colunas}`} className="h-full min-h-0 w-full" role="img" aria-label={`${FERAS_3D[e.fera].nome}: ${GESTOS[e.gesto]?.nome ?? 'todos os gestos, quadro a quadro'}`} />
    </main>
  );
}

function Opcao({ ativa, ...props }) {
  return <Button size="sm" variant={ativa ? 'default' : 'secondary'} aria-pressed={ativa} {...props} />;
}
