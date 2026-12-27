'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Abas3D } from '../abas-3d';
import { ACABAMENTOS_BEY, arteDoChip, INDICE_CHIPS, PECAS_BEY, VISTAS_BEY } from '@/content/beys-3d';
import BEYS from '@/content/beys.generated.json';
import { MECANISMOS } from '@/content/mecanismos';
import { troca3d } from '@/content/pontas-3d';
import { Bey3D } from '@/render/bey-3d';

const EFEITOS = { vento: 'Vento', faiscas: 'Faíscas', luzes: 'Luzes' };
const MODOS = { montada: 'Montada', explodida: 'Vista explodida' };

// Prévia das beys reais em 3D: cada peça sozinha, a bey montada e o giro com efeitos.
export function Visualizador() {
  const tela = useRef(null);
  const cena = useRef(null);
  const [slugs, setSlugs] = useState([]);
  const [slug, setSlug] = useState(null);
  const [pecas, setPecas] = useState([]);
  const [erro, setErro] = useState(null);
  const [vista, setVista] = useState('tresquartos');
  const [estado, setEstado] = useState({ modo: 'montada', acabamento: 'brinquedo', girando: false, efeitos: { vento: true, faiscas: true, luzes: true } });
  const inicial = useRef(estado);

  // ?modo=…&acabamento=…&girar=1&vista=… abre direto no quadro que se quer conferir.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const url = {};
    if (p.get('modo') in MODOS || p.get('modo') in PECAS_BEY) url.modo = p.get('modo');
    if (Object.hasOwn(ACABAMENTOS_BEY, p.get('acabamento') ?? '')) url.acabamento = p.get('acabamento');
    if (p.get('ponta')) url.ponta = Number(p.get('ponta')); // o modo da ponta (D-264)
    if (p.get('girar')) url.girando = true;
    if (p.get('chao') === '0') url.chao = false; // sem o chão, para a foto do card (D-133)
    if (Object.hasOwn(VISTAS_BEY, p.get('vista') ?? '')) setVista(p.get('vista'));
    setEstado((e) => ({ ...e, ...url }));
    fetch('/3d/beys/index.json').then((r) => r.json()).then(({ beys }) => {
      setSlugs(beys);
      setSlug(beys.includes(p.get('slug')) ? p.get('slug') : beys[0]);
    }).catch(() => setErro('Nenhuma bey gerada. Rode npm run art:beys3d.'));
  }, []);

  useEffect(() => { inicial.current = estado; cena.current?.mudar(estado); }, [estado]);
  useEffect(() => { cena.current?.vista(vista); }, [vista, estado.girando]);

  useEffect(() => {
    if (!slug) return undefined;
    const b = new Bey3D(tela.current);
    b.mudar(inicial.current);
    fetch(INDICE_CHIPS).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((indice) => {
      if (!b.fim) return b.carregar(`/3d/beys/${slug}.glb`, arteDoChip(indice, slug), BEYS[slug]?.rotacao === 'esquerda' ? 1 : -1, slug);
      return undefined;
    }).then(() => {
      if (b.fim) return;
      cena.current = b;
      setPecas(Object.keys(b.pecas));
      b.mudar(inicial.current);
      b.vista(new URLSearchParams(window.location.search).get('vista') ?? undefined, true);
    }).catch(() => setErro('O modelo não carregou.'));
    return () => { cena.current = null; b.dispose(); };
  }, [slug]);

  const mudar = (novo) => setEstado((e) => ({ ...e, ...novo }));
  const { modo, girando, efeitos } = estado;

  return (
    <main className="grid h-dvh grid-cols-[18rem_1fr] bg-tinta text-papel">
      <aside className="flex flex-col gap-5 overflow-y-auto bg-tinta-2 p-5">
        <Abas3D ativa="beys-3d" />
        <h1 className="cartela text-2xl uppercase">Beys 3D</h1>
        <Grupo titulo="Bey">
          {slugs.map((s) => <Opcao key={s} ativa={s === slug} onClick={() => { setSlug(s); mudar({ modo: 'montada', ponta: 0 }); }}>{(BEYS[s]?.nome ?? s).replace(' - emprestada', '')}</Opcao>)}
          {erro ? <p role="alert" className="text-sm text-texto-2">{erro}</p> : null}
        </Grupo>
        <Grupo titulo="Conjunto">
          {Object.entries(MODOS).map(([id, nome]) => <Opcao key={id} ativa={modo === id} onClick={() => mudar({ modo: id, girando: false })}>{nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Peça sozinha">
          {Object.entries(PECAS_BEY).filter(([id]) => pecas.includes(id)).map(([id, p]) => <Opcao key={id} ativa={modo === id} onClick={() => mudar({ modo: id, girando: false })}>{p.nome}</Opcao>)}
        </Grupo>
        {troca3d(slug) ? (
          <Grupo titulo="Ponta">
            {MECANISMOS[slug].modos.map((m, i) => <Opcao key={m.id} ativa={(estado.ponta ?? 0) === i} onClick={() => mudar({ ponta: i })}>{m.nome}</Opcao>)}
          </Grupo>
        ) : null}
        <Grupo titulo="Acabamento">
          {Object.entries(ACABAMENTOS_BEY).map(([id, a]) => <Opcao key={id} ativa={estado.acabamento === id} onClick={() => mudar({ acabamento: id })}>{a.nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Vista (arraste para girar)">
          {Object.entries(VISTAS_BEY).map(([id, v]) => <Opcao key={id} ativa={vista === id} onClick={() => { setVista(id); cena.current?.vista(id); }}>{v.nome}</Opcao>)}
        </Grupo>
        <Grupo titulo="Batalha">
          <Opcao ativa={girando} onClick={() => mudar({ modo: 'montada', girando: !girando })}>Girar</Opcao>
          {Object.entries(EFEITOS).map(([id, nome]) => (
            <Opcao key={id} ativa={girando && efeitos[id]} disabled={!girando} onClick={() => mudar({ efeitos: { ...efeitos, [id]: !efeitos[id] } })}>{nome}</Opcao>
          ))}
        </Grupo>
      </aside>
      <section
        className="relative overflow-hidden transition-colors duration-500"
        style={{ background: girando ? 'radial-gradient(circle at 50% 45%, #26365c, #0a0e1a 75%)' : 'radial-gradient(circle at 50% 40%, #aeb4bd, #666d7a 90%)' }}
      >
        <canvas ref={tela} key={slug} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" role="img" aria-label={`${slug ?? 'bey'} em 3D, ${MODOS[modo] ?? PECAS_BEY[modo]?.nome}`} />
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
