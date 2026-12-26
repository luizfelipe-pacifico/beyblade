'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { APARENCIAS_FERA, FERAS_3D, pastasDasFeras, VISTAS_FERA } from '@/content/feras-3d';
import { Fera3D } from '@/render/fera-3d';
import { Abas3D } from '../abas-3d';

// Prévia das feras bit em 3D: sólida ou como espírito, parada ou respirando, de todos os lados.
export function Visualizador() {
  const tela = useRef(null);
  const cena = useRef(null);
  const [prontas, setProntas] = useState({}); // fera → pasta
  const [fera, setFera] = useState(null);
  const [erro, setErro] = useState(null);
  const [triangulos, setTriangulos] = useState(null);
  const [vista, setVista] = useState('tresquartos');
  const [estado, setEstado] = useState({ aparencia: 'solida', animar: true, girar: false });
  const atual = useRef({ estado, vista });

  // ?fera=…&aparencia=espirito&vista=… abre direto no quadro que se quer conferir.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (Object.hasOwn(APARENCIAS_FERA, p.get('aparencia') ?? '')) setEstado((e) => ({ ...e, aparencia: p.get('aparencia') }));
    if (Object.hasOwn(VISTAS_FERA, p.get('vista') ?? '')) setVista(p.get('vista'));
    const indice = (pasta) => fetch(`/3d/${pasta}/index.json`).then((r) => (r.ok ? r.json() : null)).then((d) => d?.[pasta]).catch(() => null);
    Promise.all([indice('feras'), indice('feras-local')]).then(([publicas, locais]) => {
      const pastas = pastasDasFeras(publicas, locais);
      setProntas(pastas);
      if (Object.keys(pastas).length) setFera(Object.hasOwn(pastas, p.get('fera') ?? '') ? p.get('fera') : Object.keys(pastas)[0]);
      else setErro('Nenhuma fera gerada. Rode npm run art:feras3d.');
    });
  }, []);

  useEffect(() => {
    atual.current = { estado, vista };
    cena.current?.mudar(estado);
  }, [estado, vista]);

  useEffect(() => {
    if (!fera) return undefined;
    setErro(null);
    setTriangulos(null);
    const f = new Fera3D(tela.current, FERAS_3D[fera].aura);
    f.mudar(atual.current.estado);
    f.carregar(`/3d/${prontas[fera]}/${fera}.glb`).then(() => {
      if (f.fim) return;
      cena.current = f;
      f.mudar(atual.current.estado);
      f.vista(atual.current.vista, true);
      setTriangulos(f.triangulos);
    }).catch(() => setErro('O modelo não carregou.'));
    return () => { cena.current = null; f.dispose(); };
  }, [fera, prontas]);

  const mudar = (novo) => setEstado((e) => ({ ...e, ...novo }));
  const espirito = estado.aparencia === 'espirito';

  return (
    <main className="grid h-dvh grid-cols-[18rem_1fr] bg-tinta text-papel">
      <aside className="flex flex-col gap-5 overflow-y-auto bg-tinta-2 p-5">
        <Abas3D ativa="feras-3d" />
        <h1 className="cartela text-2xl uppercase">Feras bit 3D</h1>
        <Grupo titulo={`Fera (${Object.keys(prontas).length} de ${Object.keys(FERAS_3D).length})`}>
          {Object.entries(FERAS_3D).map(([id, f]) => <Opcao key={id} ativa={id === fera} disabled={!Object.hasOwn(prontas, id)} onClick={() => setFera(id)}>{f.nome}</Opcao>)}
          {erro ? <p role="alert" className="text-sm text-texto-2">{erro}</p> : null}
        </Grupo>
        <Grupo titulo="Aparência">
          {Object.entries(APARENCIAS_FERA).map(([id, nome]) => <Opcao key={id} ativa={estado.aparencia === id} onClick={() => mudar({ aparencia: id })}>{nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Vista (arraste para girar)">
          {Object.entries(VISTAS_FERA).map(([id, v]) => <Opcao key={id} ativa={vista === id} onClick={() => { setVista(id); cena.current?.vista(id); }}>{v.nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Movimento">
          <Opcao ativa={estado.animar} onClick={() => mudar({ animar: !estado.animar })}>Respirar</Opcao>
          <Opcao ativa={estado.girar} onClick={() => mudar({ girar: !estado.girar })}>Girar</Opcao>
        </Grupo>
        {triangulos ? <p className="mt-auto text-sm text-texto-2">{triangulos.toLocaleString('pt-BR')} triângulos</p> : null}
      </aside>
      <section
        className="relative overflow-hidden"
        style={{ background: espirito ? 'radial-gradient(circle at 50% 45%, #26365c, #0a0e1a 75%)' : 'radial-gradient(circle at 50% 38%, #8b93a1, #3d434f 62%, #1d2028 100%)' }}
      >
        <canvas ref={tela} key={fera} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" role="img" aria-label={`${FERAS_3D[fera]?.nome ?? 'Fera bit'} em 3D, ${APARENCIAS_FERA[estado.aparencia]}`} />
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
