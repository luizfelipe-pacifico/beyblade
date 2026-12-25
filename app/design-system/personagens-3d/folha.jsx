'use client';

import { useEffect, useRef, useState } from 'react';
import { FOLHAS } from '@/content/personagens-3d';

// Folha de conferência (D-084): todas as fotos de FOLHAS lado a lado, com o render do jogo. Serve para
// comparar um personagem com a ficha, com o de referência ou com ele mesmo antes da mudança.
// No console: `await folha([['pronto', 0, 325, 'corpo'], …], colunas)` monta uma folha avulsa.
export function Folha({ url, slug, nome }) {
  const raiz = useRef(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    let motor = null;
    let vivo = true;
    const caixa = raiz.current;
    (async () => {
      const { Personagem3D } = await import('@/render/personagem-3d');
      if (!vivo) return;
      const tela = document.createElement('canvas');
      tela.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden';
      caixa.parentElement.append(tela);
      motor = new Personagem3D(tela, {});
      if (!(await motor.carregar(url)) || !vivo) return;
      const montar = (fotos, colunas) => {
        const linhas = Math.ceil(fotos.length / colunas);
        const [w, h] = [Math.floor(caixa.clientWidth / colunas), Math.floor(caixa.clientHeight / linhas)];
        Object.assign(tela.style, { width: `${w}px`, height: `${h}px` });
        caixa.style.gridTemplateColumns = `repeat(${colunas}, ${w}px)`;
        caixa.replaceChildren(...fotos.map((foto) => {
          const origem = motor.fotografar(foto);
          const copia = document.createElement('canvas');
          [copia.width, copia.height] = [origem.width, origem.height];
          Object.assign(copia.style, { width: `${w}px`, height: `${h}px` });
          copia.title = foto.slice(0, 3).join(' ');
          copia.getContext('2d').drawImage(origem, 0, 0);
          return copia;
        }));
      };
      window.folha = montar;
      montar(FOLHAS[nome].fotos, FOLHAS[nome].colunas);
    })().catch((e) => vivo && setErro(e.message));
    return () => {
      vivo = false;
      motor?.canvas.remove();
      motor?.destruir();
      delete window.folha;
    };
  }, [url, nome]);

  return (
    <div className="absolute inset-0">
      <div ref={raiz} role="img" aria-label={`Folha ${FOLHAS[nome].nome} de ${slug}`} className="grid h-full w-full content-start" />
      {erro ? <p className="absolute inset-0 grid place-items-center">Não foi possível montar a folha: {erro}</p> : null}
    </div>
  );
}
