'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { feraArte } from '@/content/roster';
import { uiSounds } from '@/audio/ui-sounds';
import { Configuracoes } from './configuracoes';
import { Emblema } from './emblema';
import { FaixaTitulo } from './faixa-titulo';
import { FeraField } from './fera-field';
import { MenuLista } from './menu-lista';
import { TitleCard } from './title-card';
import { ControlHint } from './pad-glyph';

const VISTO = 'beyblade:titulo-visto';
const jaViu = () => { try { return sessionStorage.getItem(VISTO) === '1'; } catch { return false; } };

// Tela de título e menu principal (D-144): qualquer botão entra, e os modos estão a um passo.
export function StartScreen() {
  const [tela, setTela] = useState('titulo');
  const [onde, setOnde] = useState(0);
  useEffect(() => { if (jaViu()) setTela('menu'); }, []);
  const abrir = () => {
    try { sessionStorage.setItem(VISTO, '1'); } catch {}
    uiSounds.lockIn();
    setTela('menu');
  };
  return (
    <FeraField fera="dragoon" movendo className="varredura h-dvh">
      <Emblema className="titulo-emblema" />
      <img src={feraArte('dragoon')} alt="" className="pointer-events-none absolute -right-16 bottom-0 h-[92%] max-h-[820px] w-auto" />
      {tela === 'titulo' ? <Titulo onAbrir={abrir} /> : <TitleCard nome="Beyblade Arena" size="md" as="h1" align="right" className="absolute right-8 top-6" />}
      {tela === 'titulo' ? null : (
        <div key={tela} className="menu-painel">
          <span className="menu-fundo"><Emblema className="menu-emblema" /></span>
          <FaixaTitulo>{tela === 'menu' ? 'Menu' : 'Configurações'}</FaixaTitulo>
          {tela === 'menu' ? <Menu inicial={onde} onAjustes={(i) => { setOnde(i); setTela('ajustes'); }} onVoltar={() => setTela('titulo')} /> : <Configuracoes onVoltar={() => setTela('menu')} />}
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <ControlHint pad="cross" tecla="F / Enter">Escolher</ControlHint>
            <ControlHint pad="circle" tecla="G / Backspace">Voltar</ControlHint>
          </div>
        </div>
      )}
    </FeraField>
  );
}

function Titulo({ onAbrir }) {
  // Qualquer tecla, clique ou botão do controle. O que já vinha apertado da abertura não conta.
  useEffect(() => {
    const apertado = () => [...(navigator.getGamepads?.() ?? [])].some((p) => p?.buttons.some((b) => b.pressed));
    let antes = apertado();
    let raf = requestAnimationFrame(function ver() {
      const agora = apertado();
      if (agora && !antes) return onAbrir();
      antes = agora;
      raf = requestAnimationFrame(ver);
    });
    const tecla = (e) => { if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d+$/.test(e.key)) { e.preventDefault(); onAbrir(); } };
    window.addEventListener('keydown', tecla);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', tecla); };
  }, []);
  return (
    <button type="button" className="absolute inset-0 grid content-center px-8 text-left md:px-16" onClick={onAbrir}>
      <span className="grid max-w-3xl gap-10">
        <TitleCard nome="Beyblade Arena" sub="A batalha de Bakuten Shoot, para dois jogadores lado a lado" size="xl" as="h1" />
        <span className="titulo-pisca cartela text-4xl uppercase">Aperte qualquer botão</span>
      </span>
    </button>
  );
}

function Menu({ inicial, onAjustes, onVoltar }) {
  const router = useRouter();
  const [electron, setElectron] = useState(false);
  useEffect(() => setElectron(navigator.userAgent.includes('Electron')), []);
  const jogar = (modo) => () => router.push(`/personagens?modo=${modo}`);
  const itens = [
    { id: 'versus', rotulo: '1 vs 1', dica: 'Dois jogadores lado a lado, com dois controles ou no mesmo teclado.', onEscolher: jogar('versus') },
    { id: 'cpu', rotulo: '1 vs CPU', dica: 'Você escolhe seu personagem e o adversário da CPU.', onEscolher: jogar('cpu') },
    { id: 'arcade', rotulo: 'Arcade', dica: 'Sete lutas seguidas contra a CPU, cada vez mais difíceis, até o chefe final.', onEscolher: jogar('arcade') },
    { id: 'treino', rotulo: 'Treino', dica: 'Um boneco que faz o que você mandar, com medidas de cada golpe. Pause para escolher.', onEscolher: jogar('treino') },
    { id: 'ajustes', rotulo: 'Configurações', dica: 'Som, câmera, aparelhos e vibração.', onEscolher: () => onAjustes(4) },
    electron ? { id: 'sair', rotulo: 'Sair do jogo', dica: 'Fecha a janela.', perigo: true, onEscolher: () => window.close() } : null,
  ].filter(Boolean);
  return <MenuLista rotulo="Menu principal" itens={itens} inicial={inicial} onVoltar={onVoltar} />;
}
