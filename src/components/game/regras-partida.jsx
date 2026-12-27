'use client';

import { useEffect, useState } from 'react';
import { feraArte } from '@/content/roster';
import { girarRegra, guardarRegras, lerRegras, OPCOES, PADRAO } from '@/game/regras';
import { FaixaTitulo } from './faixa-titulo';
import { FeraField } from './fera-field';
import { Emblema } from './emblema';
import { MenuLista } from './menu-lista';
import { ControlHint } from './pad-glyph';

const ROTULOS = { nivel: 'Nível da CPU', vence: 'Vence com', beys: 'Beys por jogador', tempo: 'Tempo da rodada', feras: 'Feras bit', ajuda: 'Vantagem para' };

// Regras antes da luta (D-162). "Escolher os bladers" vem em foco e as regras ficam guardadas: quem quer só jogar
// aperta uma vez e segue.
export function RegrasDaPartida({ modo, onPronto, onSair }) {
  const [regras, setRegras] = useState(PADRAO);
  useEffect(() => setRegras(lerRegras(modo)), [modo]);
  const mudar = (novo) => { setRegras(novo); guardarRegras(modo, novo); };
  const campo = (id) => {
    const [, valor, dica] = OPCOES[id].find(([v]) => v === regras[id]);
    const nomes = modo === 'cpu' && id === 'ajuda' ? valor.replace('P1', 'Você').replace('P2', 'CPU') : valor;
    const texto = modo === 'cpu' && id === 'ajuda' ? dica.replace('do Jogador 1', 'da sua bey').replace('do Jogador 2', 'da CPU') : dica;
    return { id, grupo: id === 'ajuda' || id === 'nivel' ? 'Equilíbrio' : 'Partida', rotulo: ROTULOS[id], valor: nomes, dica: texto, onLado: (p) => mudar(girarRegra(regras, id, p)) };
  };
  const mudou = Object.keys(PADRAO).some((k) => regras[k] !== PADRAO[k] && !(k === 'nivel' && modo !== 'cpu'));
  const itens = [
    { id: 'ir', rotulo: 'Escolher os bladers', dica: 'Segue com as regras abaixo. Elas ficam guardadas para a próxima vez', onEscolher: () => onPronto(regras) },
    ...['vence', 'beys', 'tempo', 'feras'].map(campo),
    ...(modo === 'cpu' ? ['nivel', 'ajuda'] : ['ajuda']).map(campo),
    mudou ? { id: 'padrao', grupo: 'Equilíbrio', rotulo: 'Voltar ao padrão', dica: 'Melhor de 3, uma bey, 5 minutos, com feras e sem vantagem', onEscolher: () => mudar(PADRAO) } : null,
  ].filter(Boolean);
  return (
    <FeraField fera="dragoon" movendo className="varredura h-dvh">
      <Emblema className="titulo-emblema" />
      <img src={feraArte('dragoon')} alt="" className="pointer-events-none absolute -right-16 bottom-0 h-[92%] max-h-[820px] w-auto" />
      <div className="menu-painel menu-junto">
        <span className="menu-fundo"><Emblema className="menu-emblema" /></span>
        <FaixaTitulo as="h2" sobre={modo === 'cpu' ? '1 vs CPU' : '1 vs 1'}>Regras da partida</FaixaTitulo>
        <MenuLista rotulo="Regras da partida" itens={itens} onVoltar={onSair} onStart={() => onPronto(regras)} />
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <ControlHint tecla="A D / setas">Mudar</ControlHint>
          <ControlHint pad="cross" tecla="F / Enter">Escolher</ControlHint>
          <ControlHint pad="circle" tecla="G / Backspace">Voltar</ControlHint>
        </div>
      </div>
    </FeraField>
  );
}
