'use client';

import { useEffect, useRef, useState } from 'react';
import { feraArte } from '@/content/roster';
import { PALCO } from '@/content/palco-menu';
import { Emblema } from './emblema';
import { FeraField } from './fera-field';

const ESPERA = 20_000; // ms: depois disso fica o desenho

// Fundo do título, do menu e das regras (D-165): a mesma cena 3D da batalha. Enquanto carrega, só a cor da fera e o anel; sem o
// modelo ou sem WebGL, entra o desenho antigo.
export function PalcoMenu({ tela, children }) {
  const canvas = useRef(null);
  const cena = useRef(null);
  const agora = useRef(tela); // a tela pode mudar enquanto a cena carrega
  agora.current = tela;
  const [estado, setEstado] = useState('carregando'); // carregando | pronto | desenho
  useEffect(() => {
    let vivo = true;
    const cair = (erro) => {
      if (!vivo) return;
      console.warn('[3D] menu com o desenho', erro);
      cena.current?.dispose();
      cena.current = null;
      setEstado('desenho');
    };
    const limite = setTimeout(() => cair(new Error('demorou para carregar')), ESPERA);
    import('@/render/cena-menu').then(async ({ CenaMenu }) => {
      if (!vivo) return;
      const c = new CenaMenu(canvas.current, { tela: agora.current, movimentoReduzido: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false });
      cena.current = c;
      if (process.env.NODE_ENV === 'development') window.__cena = c;
      await c.carregar();
      clearTimeout(limite);
      if (vivo && cena.current === c) setEstado('pronto');
    }).catch((e) => { clearTimeout(limite); cair(e); });
    return () => {
      vivo = false;
      clearTimeout(limite);
      cena.current?.dispose();
      cena.current = null;
    };
  }, []);
  const antes = useRef(tela);
  useEffect(() => {
    cena.current?.mostrarTela(tela);
    if (antes.current === 'titulo' && tela !== 'titulo') cena.current?.rugir();
    antes.current = tela;
  }, [tela]);
  return (
    <FeraField fera={PALCO.fera.slug} movendo={estado !== 'pronto'} className="varredura h-dvh">
      <Emblema className="titulo-emblema" />
      {estado === 'desenho'
        ? <img src={feraArte(PALCO.fera.slug)} alt="" className="pointer-events-none absolute -right-16 bottom-0 h-[92%] max-h-[820px] w-auto" />
        : <canvas ref={canvas} className="palco-cena" data-pronto={estado === 'pronto'} aria-hidden="true" />}
      {children}
    </FeraField>
  );
}
