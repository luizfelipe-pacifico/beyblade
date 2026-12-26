'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ARENAS_3D, VISTAS_ARENA, vistasDa } from '@/content/arenas-3d';
import { ROUNDS_TO_WIN } from '@/sim/constants';
import { Arena3D } from '@/render/arena-3d';
import { Abas3D } from '../abas-3d';

const NOMES = Object.keys(ARENAS_3D);
const padrao = (arena) => vistasDa(arena)[0];

// Prévia das arenas e dos cenários em 3D: troca de lugar e câmera livre com mouse, touchpad ou teclado.
export function Visualizador() {
  const tela = useRef(null);
  const cena = useRef(null);
  const [arena, setArena] = useState(null);
  const [vista, setVista] = useState(null);
  const [mostra, setMostra] = useState({ beys: true, bladers: true });
  const [wins, setWins] = useState([0, 0]);
  const [arrasta, setArrasta] = useState('girar');
  const [triangulos, setTriangulos] = useState(null);
  const [erro, setErro] = useState(null);
  const congelar = useRef(null);
  const atual = useRef({});

  // ?arena=…&vista=…&placar=1-0&entrada=<segundos> abre direto no quadro que se quer conferir.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const e = Number.parseFloat(p.get('entrada') ?? '');
    if (e >= 0) congelar.current = Math.min(e, 20);
    const w = /^([0-2])-([0-2])$/.exec(p.get('placar') ?? '');
    if (w) setWins([Number(w[1]), Number(w[2])]);
    const a = Object.hasOwn(ARENAS_3D, p.get('arena') ?? '') ? p.get('arena') : NOMES[1];
    setArena(a);
    setVista(vistasDa(a).includes(p.get('vista')) ? p.get('vista') : padrao(a));
  }, []);

  useEffect(() => {
    atual.current = { vista, mostra, arrasta, wins };
    cena.current?.mostrar(mostra);
    cena.current?.arrastar(arrasta);
    cena.current?.placar({ wins });
  }, [vista, mostra, arrasta, wins]);

  useEffect(() => {
    if (!arena) return undefined;
    setErro(null);
    setTriangulos(null);
    const a = new Arena3D(tela.current, { movimentoReduzido: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false });
    const aplicar = () => {
      cena.current = a;
      a.mostrar(atual.current.mostra);
      a.arrastar(atual.current.arrasta);
      a.placar({ wins: atual.current.wins });
    };
    a.aoAbrir = () => { aplicar(); a.vista(atual.current.vista); setTriangulos(a.triangulos); };
    a.carregar(arena).then(() => { if (congelar.current != null && !a.fim) a.entrar({ congelar: congelar.current }); }).catch(() => { if (!a.fim) setErro('O modelo não carregou. Rode npm run art:arenas3d.'); });
    return () => { cena.current = null; a.dispose(); };
  }, [arena]);

  const trocar = (nova) => {
    if (nova === arena) return;
    setArena(nova);
    if (!vistasDa(nova).includes(vista)) setVista(padrao(nova));
  };
  const vizinha = (passo) => trocar(NOMES[(NOMES.indexOf(arena) + passo + NOMES.length) % NOMES.length]);
  const irPara = (id) => { setVista(id); cena.current?.vista(id); };

  if (!arena) return <main className="h-dvh bg-tinta" />;
  return (
    <main className="grid h-dvh grid-cols-[18rem_1fr] bg-tinta text-papel">
      <aside className="flex flex-col gap-5 overflow-y-auto bg-tinta-2 p-5">
        <Abas3D ativa="arenas-3d" />
        <h1 className="cartela text-2xl uppercase">Arenas 3D</h1>
        <Grupo titulo="Cenário">
          {NOMES.map((id) => <Opcao key={id} ativa={id === arena} onClick={() => trocar(id)}>{ARENAS_3D[id].nome}</Opcao>)}
          {erro ? <p role="alert" className="text-sm text-texto-2">{erro}</p> : null}
        </Grupo>
        <Grupo titulo="Vista">
          {vistasDa(arena).map((id) => <Opcao key={id} ativa={vista === id} onClick={() => irPara(id)}>{VISTAS_ARENA[id].nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Ao arrastar">
          <Opcao ativa={arrasta === 'girar'} onClick={() => setArrasta('girar')}>Girar</Opcao>
          <Opcao ativa={arrasta === 'mover'} onClick={() => setArrasta('mover')}>Mover</Opcao>
        </Grupo>
        <Grupo titulo="Mostrar">
          <Opcao ativa={mostra.beys} onClick={() => setMostra((m) => ({ ...m, beys: !m.beys }))}>Beys</Opcao>
          {arena !== 'prototipo' ? <Opcao ativa={mostra.bladers} onClick={() => setMostra((m) => ({ ...m, bladers: !m.bladers }))}>Bladers</Opcao> : null}
        </Grupo>
        {arena !== 'prototipo' ? (
          <Grupo titulo="Bladers">
            <Button size="sm" variant="secondary" onClick={() => cena.current?.entrar()}>Ver a entrada</Button>
          </Grupo>
        ) : null}
        {arena !== 'prototipo' ? (
          <Grupo titulo={`Placar: ${wins.join(' a ')}`}>
            {['Ponto do P1', 'Ponto do P2'].map((nome, i) => (
              <Button key={nome} size="sm" variant="secondary" disabled={wins.some((w) => w >= ROUNDS_TO_WIN)} onClick={() => setWins((w) => w.map((v, k) => v + (k === i)))}>{nome}</Button>
            ))}
            <Button size="sm" variant="secondary" onClick={() => setWins([0, 0])}>Zerar</Button>
          </Grupo>
        ) : null}
        <ul className="mt-auto space-y-1 text-sm text-texto-2">
          <li>Mouse: arraste para girar, botão direito para mover, roda para aproximar.</li>
          <li>Touchpad: arraste para girar, dois dedos para aproximar, Shift e arraste para mover.</li>
          <li>Teclado: clique na cena e use WASD ou as setas para andar.</li>
          {triangulos ? <li>{triangulos.toLocaleString('pt-BR')} triângulos</li> : null}
        </ul>
      </aside>
      <section className="relative overflow-hidden" style={{ background: 'radial-gradient(circle at 50% 38%, #8b93a1, #3d434f 62%, #1d2028 100%)' }}>
        <canvas ref={tela} key={arena} tabIndex={0} className="absolute inset-0 h-full w-full cursor-grab touch-none outline-none active:cursor-grabbing" role="img" aria-label={`${ARENAS_3D[arena].nome} em 3D`} />
        <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-3">
          <Button size="sm" variant="secondary" aria-label="Cenário anterior" onClick={() => vizinha(-1)}>←</Button>
          <p className="min-w-56 rounded bg-tinta-2/85 px-4 py-1.5 text-center font-semibold" aria-live="polite">{triangulos || erro ? ARENAS_3D[arena].nome : 'Carregando…'}</p>
          <Button size="sm" variant="secondary" aria-label="Próximo cenário" onClick={() => vizinha(1)}>→</Button>
        </div>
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
