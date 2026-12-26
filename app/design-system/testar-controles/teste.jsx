'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { gravarAparelhos, lerAparelhos } from '@/input/devices';
import { rodar, TIPOS } from './roteiro';

// Página de conferência: a batalha roda ao lado e cada comando é apertado e conferido, com o resultado na lista.
export function Teste({ tipo }) {
  const quadro = useRef(null);
  const [atual, setAtual] = useState(null);
  const [feitos, setFeitos] = useState([]);
  const [fim, setFim] = useState(null);

  async function comecar(t) {
    const guardados = lerAparelhos();
    setAtual({ nome: 'Abrindo a batalha…' });
    setFeitos([]);
    setFim(null);
    gravarAparelhos(TIPOS[t].aparelhos);
    const lista = [];
    try {
      await new Promise((r) => { quadro.current.onload = r; quadro.current.src = `/batalha?${TIPOS[t].query}`; });
      await rodar(quadro.current.contentWindow, t, (p) => {
        setAtual(p);
        if (p.ok === undefined) return;
        lista.push(p);
        setFeitos([...lista]);
      });
    } catch (e) {
      lista.push({ nome: 'O roteiro parou', ok: false, nota: String(e) });
      setFeitos([...lista]);
    }
    gravarAparelhos(guardados);
    setAtual(null);
    setFim(lista);
    window.__teste = lista; // para `npm run testar:controles`
  }

  const iniciado = useRef(false);
  useEffect(() => {
    if (!tipo || !Object.hasOwn(TIPOS, tipo) || iniciado.current) return;
    iniciado.current = true;
    comecar(tipo);
  }, [tipo]);

  const certos = feitos.filter((f) => f.ok).length;
  return (
    <main className="grid h-dvh grid-cols-[1fr_24rem] bg-tinta text-papel">
      <div className="relative">
        <iframe ref={quadro} title="Batalha em teste" className="h-full w-full" allow="gamepad; autoplay" />
        {atual ? (
          <p className="pointer-events-none absolute left-1/2 top-28 -translate-x-1/2 bg-tinta px-5 py-2 text-xl font-extrabold" style={{ outline: `4px solid ${atual.ok === undefined ? 'var(--chamada)' : atual.ok ? '#2ee66b' : '#ff4040'}` }}>
            {atual.nome}
          </p>
        ) : null}
      </div>
      <aside className="grid content-start gap-4 overflow-y-auto bg-tinta-2 p-5">
        <h1 className="cartela text-3xl uppercase">Testar controles</h1>
        <p className="text-base text-texto-2">Tela só para desenvolvimento: esta barra não existe no jogo. <a href="/" className="font-extrabold text-chamada underline">Ir para o jogo</a></p>
        <div className="grid gap-2">
          {Object.entries(TIPOS).map(([id, t]) => (
            <Button key={id} variant="secondary" disabled={Boolean(atual)} onClick={() => comecar(id)}>{t.nome}</Button>
          ))}
        </div>
        <p className="text-lg font-extrabold" role="status">{fim ? `Fim: ${certos} de ${feitos.length} certos` : feitos.length ? `${certos} de ${feitos.length} certos` : 'Escolha o que testar.'}</p>
        <ol className="grid gap-1 text-base">
          {feitos.toReversed().map((f, i) => (
            <li key={feitos.length - i} className={f.ok ? '' : 'font-bold text-p1'}>{f.ok ? '✔' : '✖'} {f.nome}{f.nota ? <span className="text-texto-2"> ({f.nota})</span> : null}</li>
          ))}
        </ol>
      </aside>
    </main>
  );
}
