'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Personagem3D, useModelos3d } from '@/components/game/personagem-3d';
import { CLIPES } from '@/content/personagens-3d';

const NOMES = { parado: 'Parado', andando: 'Andando', preparo: 'Encaixar a bey', pronto: 'Na contagem', lancar: 'Puxar o cordão', assistindo: 'Assistindo', comemorando: 'Comemorando', festejando: 'Festejando' };
const VISTAS = [['Frente', 0], ['3/4', 35], ['Lado', 90], ['Costas', 180]];

// Prévia ao vivo dos modelos 3D, com o mesmo render do jogo: para validar a aparência a cada mudança.
export function Visualizador() {
  const modelos = useModelos3d();
  const slugs = [...(modelos ?? [])];
  const [escolhido, setEscolhido] = useState(null);
  const [clipe, setClipe] = useState('parado');
  const [graus, setGraus] = useState(0);
  const [girando, setGirando] = useState(false);
  const [zoom, setZoom] = useState(1);
  const slug = escolhido ?? slugs[0];

  useEffect(() => {
    if (!girando) return undefined;
    const id = setInterval(() => setGraus((g) => (g + 1) % 360), 33);
    return () => clearInterval(id);
  }, [girando]);

  return (
    <main className="grid h-dvh grid-cols-[18rem_1fr] bg-tinta text-papel">
      <aside className="flex flex-col gap-5 overflow-y-auto bg-tinta-2 p-5">
        <h1 className="cartela text-2xl uppercase">Personagens 3D</h1>
        <Grupo titulo="Personagem">
          {slugs.map((s) => <Opcao key={s} ativa={s === slug} onClick={() => setEscolhido(s)}>{s}</Opcao>)}
          {modelos && !slugs.length ? <p className="text-sm text-texto-2">Nenhum modelo gerado. Rode npm run art:personagens3d.</p> : null}
        </Grupo>
        <Grupo titulo="Animação">
          {Object.keys(CLIPES).map((c) => <Opcao key={c} ativa={c === clipe} onClick={() => setClipe(c)}>{NOMES[c] ?? c}</Opcao>)}
        </Grupo>
        <Grupo titulo="Vista">
          {VISTAS.map(([nome, g]) => <Opcao key={nome} ativa={!girando && graus === g} onClick={() => { setGirando(false); setGraus(g); }}>{nome}</Opcao>)}
          <Opcao ativa={girando} onClick={() => setGirando((v) => !v)}>Girar</Opcao>
        </Grupo>
        <Grupo titulo="Enquadramento">
          <Opcao ativa={zoom === 1} onClick={() => setZoom(1)}>Corpo</Opcao>
          <Opcao ativa={zoom > 1} onClick={() => setZoom(3)}>Rosto</Opcao>
        </Grupo>
      </aside>
      <section className="relative overflow-hidden bg-[color-mix(in_oklch,var(--papel),var(--tinta)_32%)]">
        {slug ? (
          <Personagem3D
            key={slug}
            slug={slug}
            clipe={clipe}
            virada={(graus * Math.PI) / 180}
            luz="var(--p1)"
            label={`${slug}, ${NOMES[clipe]}`}
            className="absolute inset-x-0 top-0 w-full"
            style={{ height: `${zoom * 100}%`, position: 'absolute', top: zoom > 1 ? '-15%' : 0 }}
          />
        ) : null}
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
