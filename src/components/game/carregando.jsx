'use client';

import { useEffect, useRef, useState } from 'react';
import { DICAS, ordemDasDicas, tempoDaDica } from '@/content/dicas';
import { criarProgresso, ESPERA, etapaDoArquivo } from '@/game/carregamento';
import { BeyGirando } from './bey-girando';
import './carregando.css';

// O que passa de uma tela de carregamento para a seguinte (troca de rota → cena): a dica em leitura e a hora.
const memoria = { dica: null, visto: 0 };

// Tela cheia (D-150): espera do jogo inteiro, de 1 s ou mais. O conteúdo só aparece depois de um instante, para uma
// espera curta não piscar. `progresso` de 0 a 1 mostra a barra; sem ele, só a bey girando.
export function TelaCarregando({ titulo = 'Carregando o jogo', etapa, progresso = null, tipos, saindo = false }) {
  const [continua] = useState(() => typeof performance !== 'undefined' && memoria.visto > 0 && performance.now() - memoria.visto < 600);
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const nasceu = performance.now();
    const t = setTimeout(() => setDemorou(true), ESPERA.demorou);
    return () => {
      clearTimeout(t);
      if (performance.now() - nasceu > ESPERA.atraso || continua) memoria.visto = performance.now();
    };
  }, [continua]);
  const pct = progresso === null ? null : Math.round(Math.min(1, Math.max(0, progresso)) * 100);
  return (
    <section className="tela-carga" data-continua={continua} data-saindo={saindo} aria-busy={!saindo} aria-label={titulo}>
      <div className="tela-carga-campo">
        <span className="linhas" aria-hidden="true" data-movendo="true" />
        <BeyGirando />
        <div className="tela-carga-pe">
          <p className="cartela tela-carga-titulo" role="status">{titulo}<Pontos /></p>
          {pct === null ? null : (
            <div className="tela-carga-barra" role="progressbar" aria-label={titulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <i style={{ transform: `scaleX(${pct / 100})` }} />
            </div>
          )}
          <p className="tela-carga-etapa">{demorou ? 'Está demorando mais que o normal, mas segue carregando' : etapa || ' '}{pct === null ? null : <b className="tabular-nums">{pct}%</b>}</p>
          <Dicas tipos={tipos} />
        </div>
      </div>
    </section>
  );
}

const Pontos = () => <span className="tela-carga-pontos" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>;

// Uma dica por vez, trocando no ritmo de leitura. Não usa aria-live: trocar sozinha interromperia o leitor de tela.
function Dicas({ tipos = [] }) {
  const [lista, setLista] = useState(null);
  const [i, setI] = useState(0);
  const chave = tipos.join();
  useEffect(() => {
    memoria.dica ??= Math.floor(Math.random() * DICAS.length);
    setLista(ordemDasDicas(memoria.dica, chave ? chave.split(',') : []));
    setI(0);
  }, [chave]);
  const atual = lista?.[i % lista.length];
  useEffect(() => {
    if (!atual) return undefined;
    const t = setTimeout(() => {
      memoria.dica = (memoria.dica + 1) % DICAS.length;
      setI((x) => x + 1);
    }, tempoDaDica(atual.texto));
    return () => clearTimeout(t);
  }, [atual]);
  // A próxima tela começa na dica seguinte à última que apareceu.
  return (
    <div className="tela-carga-dica">
      {atual ? <p key={atual.texto}><b>{atual.tema}</b>{atual.texto}</p> : null}
    </div>
  );
}

// Tela cheia por cima da cena que está carregando: conta os modelos que chegam e sai em esmaecer.
export function CarregandoCena({ ativo, titulo, arquivos, tipos }) {
  const [estado, setEstado] = useState({ valor: 0, etapa: null });
  const [montada, setMontada] = useState(ativo);
  useEffect(() => {
    if (!ativo) {
      const t = setTimeout(() => setMontada(false), 260);
      return () => clearTimeout(t);
    }
    setMontada(true);
    setEstado({ valor: 0, etapa: null });
    const p = criarProgresso(arquivos);
    let vivo = true;
    let soltar = () => {};
    import('three').then(({ DefaultLoadingManager: m }) => {
      if (!vivo) return;
      const antes = m.onProgress;
      const ver = (url, ...resto) => {
        antes?.(url, ...resto);
        if (/\.glb$/.test(url)) setEstado({ valor: p.pronto(url), etapa: etapaDoArquivo(url) });
      };
      m.onProgress = ver;
      soltar = () => { if (m.onProgress === ver) m.onProgress = antes; };
    });
    return () => { vivo = false; soltar(); };
  }, [ativo, arquivos]);
  if (!ativo && !montada) return null;
  return <TelaCarregando titulo={titulo} etapa={ativo ? estado.etapa : 'Pronto'} progresso={ativo ? estado.valor : 1} tipos={tipos} saindo={!ativo} />;
}

// Espera de uma parte só da tela: o bit chip girando e o que está vindo. Também espera um instante para aparecer.
export function Girando({ children, className = '' }) {
  return <span className={`girando ${className}`} role="status"><i aria-hidden="true" />{children}</span>;
}

// Imagem com esqueleto: a moldura já ocupa o lugar e pulsa de leve até a arte chegar, sem a tela pular.
export function Arte({ className = '', ...props }) {
  const [pronta, setPronta] = useState(false);
  const ref = useRef(null);
  // Do cache, a imagem pode terminar antes de o React ouvir o onLoad.
  useEffect(() => { if (ref.current?.complete) setPronta(true); }, [props.src]);
  return <img ref={ref} {...props} className={`arte ${className}`} data-pronta={pronta} onLoad={() => setPronta(true)} onError={(e) => { setPronta(true); props.onError?.(e); }} />;
}
