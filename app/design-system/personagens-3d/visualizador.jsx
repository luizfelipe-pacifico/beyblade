'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Personagem3D, useModelos3d } from '@/components/game/personagem-3d';
import { CLIPES, ENQUADRAMENTOS } from '@/content/personagens-3d';

const NOMES = { parado: 'Parado', andando: 'Andando', preparo: 'Encaixar a bey', pronto: 'Contagem, reto', pronto_inclinado: 'Contagem, inclinado', lancar: 'Lançar reto', lancar_inclinado: 'Lançar inclinado', assistindo: 'Assistindo', comemorando: 'Comemorando', festejando: 'Festejando' };
const VISTAS = [['Frente', 0], ['3/4', 325], ['Lado esquerdo', 270], ['Lado direito', 90], ['Costas', 180]];

// Prévia ao vivo dos modelos 3D, com o mesmo render do jogo: para validar a aparência a cada mudança.
export function Visualizador() {
  const modelos = useModelos3d();
  const slugs = [...(modelos ?? [])];
  const [escolhido, setEscolhido] = useState(null);
  const [clipe, setClipe] = useState('parado');
  const [graus, setGraus] = useState(0);
  const [girando, setGirando] = useState(false);
  const [quadro, setQuadro] = useState('corpo');
  const slug = escolhido ?? slugs[0];

  useEffect(() => {
    if (!girando) return undefined;
    const id = setInterval(() => setGraus((g) => (g + 1) % 360), 33);
    return () => clearInterval(id);
  }, [girando]);

  // Clicar de novo num clipe que não repete (o lançamento) toca outra vez.
  const tocar = (c) => {
    if (c === clipe && CLIPES[c].laco === false) {
      setClipe('parado');
      setTimeout(() => setClipe(c), 60);
    } else setClipe(c);
  };

  // Cada peça abre na vista em que aparece melhor; depois dá para virar à vontade.
  const enquadrar = (id) => {
    setQuadro(id);
    if (!girando && ENQUADRAMENTOS[id].vista != null) setGraus(ENQUADRAMENTOS[id].vista);
  };

  return (
    <main className="grid h-dvh grid-cols-[18rem_1fr] bg-tinta text-papel">
      <aside className="flex flex-col gap-5 overflow-y-auto bg-tinta-2 p-5">
        <h1 className="cartela text-2xl uppercase">Personagens 3D</h1>
        <Grupo titulo="Personagem">
          {slugs.map((s) => <Opcao key={s} ativa={s === slug} onClick={() => setEscolhido(s)}>{s}</Opcao>)}
          {modelos && !slugs.length ? <p className="text-sm text-texto-2">Nenhum modelo gerado. Rode npm run art:personagens3d.</p> : null}
        </Grupo>
        <Grupo titulo="Animação">
          {Object.keys(CLIPES).map((c) => <Opcao key={c} ativa={c === clipe} onClick={() => tocar(c)}>{NOMES[c] ?? c}</Opcao>)}
        </Grupo>
        <Grupo titulo="Vista">
          {VISTAS.map(([nome, g]) => <Opcao key={nome} ativa={!girando && graus === g} onClick={() => { setGirando(false); setGraus(g); }}>{nome}</Opcao>)}
          <Opcao ativa={girando} onClick={() => setGirando((v) => !v)}>Girar</Opcao>
        </Grupo>
        <Grupo titulo="Enquadramento">
          {Object.entries(ENQUADRAMENTOS).map(([id, q]) => <Opcao key={id} ativa={quadro === id} onClick={() => enquadrar(id)}>{q.nome}</Opcao>)}
        </Grupo>
      </aside>
      <section className="relative overflow-hidden bg-[color-mix(in_oklch,var(--papel),var(--tinta)_32%)]">
        {slug ? (
          <Personagem3D
            key={slug}
            slug={slug}
            clipe={clipe}
            virada={(graus * Math.PI) / 180}
            enquadramento={quadro}
            luz="var(--p1)"
            label={`${slug}, ${NOMES[clipe]}`}
            className="absolute inset-0 h-full w-full"
            style={{ position: 'absolute' }}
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
