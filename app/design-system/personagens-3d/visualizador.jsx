'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Personagem3D, useModelos3d } from '@/components/game/personagem-3d';
import { CLIPES, ENQUADRAMENTOS, FOLHAS, modelo3d } from '@/content/personagens-3d';
import { EXPRESSOES } from '@/content/expressoes';
import { Abas3D } from '../abas-3d';
import { Folha } from './folha';

const NOMES = { parado: 'Parado', andando: 'Andando', preparo: 'Encaixar a bey', pronto: 'Contagem, reto', pronto_inclinado: 'Contagem, inclinado', lancar: 'Lançar reto', lancar_inclinado: 'Lançar inclinado', assistindo: 'Assistindo', comemorando: 'Comemorando', festejando: 'Festejando', mostrar: 'Mostrar a bey', mostrando: 'Mostrando a bey', derrota: 'Derrota', derrotado: 'Derrotado' };
const ETAPAS = [['corpo', 'Corpo'], ['rosto', 'Rosto'], ['roupa', 'Roupa']];
const VENTOS = [['Sem vento', 0], ['Brisa', 9], ['Ventania', 26]];
const VISTAS = [['Frente', 0], ['3/4', 325], ['Lado esquerdo', 270], ['Lado direito', 90], ['Costas', 180]];

// Prévia ao vivo dos modelos 3D, com o mesmo render do jogo: para validar a aparência a cada mudança.
export function Visualizador({ selos = {} }) {
  const modelos = useModelos3d();
  const slugs = [...(modelos?.keys() ?? [])];
  const [escolhido, setEscolhido] = useState(null);
  const [folha, setFolha] = useState(null);
  const [soCorpo, setSoCorpo] = useState(false);
  const [clipe, setClipe] = useState('parado');
  const [graus, setGraus] = useState(0);
  const [girando, setGirando] = useState(false);
  const [quadro, setQuadro] = useState('corpo');
  const [expressao, setExpressao] = useState(null);
  const [vento, setVento] = useState(0);
  const [surrado, setSurrado] = useState(null);
  const slug = slugs.includes(escolhido) ? escolhido : slugs[0];

  // ?slug=…&folha=… abre direto na folha: é o endereço que a esteira usa (docs/projeto/PROCESSOS.md).
  // &etapa=corpo mostra o modelo sem roupa (D-115).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get('slug')) setEscolhido(p.get('slug'));
    if (Object.hasOwn(FOLHAS, p.get('folha') ?? '')) setFolha(p.get('folha'));
    setSoCorpo(p.get('etapa') === 'corpo');
  }, []);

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
        <Abas3D ativa="personagens-3d" />
        <h1 className="cartela text-2xl uppercase">Personagens 3D</h1>
        <Grupo titulo="Personagem">
          {slugs.map((s) => <Opcao key={s} ativa={s === slug} onClick={() => setEscolhido(s)}>{s}{ETAPAS.every(([e]) => selos[s]?.includes(e)) ? ' ✔' : ''}</Opcao>)}
          {modelos && !slugs.length ? <p className="text-sm text-texto-2">Nenhum modelo gerado. Rode npm run art:personagens3d.</p> : null}
        </Grupo>
        {slug ? (
          <Grupo titulo="Selos de pronto">
            {ETAPAS.map(([e, nome]) => <Selo key={e} dado={selos[slug]?.includes(e)}>{nome}</Selo>)}
          </Grupo>
        ) : null}
        <Grupo titulo="Folha de conferência">
          <Opcao ativa={!folha} onClick={() => setFolha(null)}>Ao vivo</Opcao>
          {Object.entries(FOLHAS).map(([id, f]) => <Opcao key={id} ativa={folha === id} onClick={() => setFolha(id)}>{f.nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Animação">
          {Object.keys(CLIPES).map((c) => <Opcao key={c} ativa={c === clipe} onClick={() => tocar(c)}>{NOMES[c] ?? c}</Opcao>)}
        </Grupo>
        <Grupo titulo="Expressão">
          <Opcao ativa={!expressao} onClick={() => setExpressao(null)}>Do clipe</Opcao>
          {Object.entries(EXPRESSOES).map(([id, e]) => <Opcao key={id} ativa={expressao === id} onClick={() => setExpressao(id)}>{e.nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Vento">
          {VENTOS.map(([nome, v]) => <Opcao key={nome} ativa={vento === v} onClick={() => setVento(v)}>{nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Roupa">
          {[['Do clipe', null], ['Limpa', 0], ['Surrada', 1]].map(([nome, v]) => <Opcao key={nome} ativa={surrado === v} onClick={() => setSurrado(v)}>{nome}</Opcao>)}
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
        {slug && folha ? <Folha key={`${slug}-${folha}-${soCorpo}`} url={soCorpo ? modelo3d(slug, 'corpos') : modelos.get(slug)} slug={slug} nome={folha} /> : null}
        {slug && !folha ? (
          <Personagem3D
            key={slug}
            slug={slug}
            clipe={clipe}
            virada={(graus * Math.PI) / 180}
            enquadramento={quadro}
            expressao={expressao}
            vento={vento}
            surrado={surrado}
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

// Etapa aprovada pelo usuário não se remodela mais (D-124).
function Selo({ dado, children }) {
  return (
    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${dado ? 'border-transparent bg-[var(--ok,#3f9d5f)] text-white' : 'border-current text-texto-2'}`}>
      {dado ? `✔ ${children} pronto` : `${children} em aberto`}
    </span>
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
