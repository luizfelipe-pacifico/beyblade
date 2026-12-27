'use client';

import { useState } from 'react';
import { cn } from 'cn';
import { Configuracoes } from './configuracoes';
import { FaixaTitulo } from './faixa-titulo';
import { ListaGolpes } from './lista-golpes';
import { MenuLista } from './menu-lista';
import { BONECO } from '@/sim/boneco';
import { OPCOES } from '@/game/regras';
import { ControlHint } from './pad-glyph';

const TITULOS = { menu: 'Pausa', golpes: 'Lista de golpes', ajustes: 'Configurações', treino: 'Treino', sair: 'Sair da luta?' };

// Pausa (D-144): Continuar primeiro e já em foco, sair por último e com confirmação. O painel fica de lado para a luta
// continuar à vista. ○ volta um nível; Options retoma a luta de qualquer lugar.
export function Pausa({ personagens, teclado, sairRotulo, fixo, onFixar, onContinuar, onReiniciar, onSair, onAparelhos, treino }) {
  const [tela, setTela] = useState('menu');
  const [onde, setOnde] = useState('continuar');
  const ir = (t) => { setOnde(t); setTela(t); };
  const menu = () => setTela('menu');
  const itens = [
    { id: 'continuar', rotulo: 'Continuar', dica: 'Volta para a luta', onEscolher: onContinuar },
    treino ? { id: 'treino', rotulo: 'Treino', dica: 'O que o boneco faz, gravação, medidas e ajudas', onEscolher: () => ir('treino') } : {},
    { id: 'golpes', rotulo: 'Lista de golpes', dica: 'Nome, comando e efeito de cada golpe das duas beys, com os combos', onEscolher: () => ir('golpes') },
    { id: 'ajustes', rotulo: 'Configurações', dica: 'Som, câmera, vídeo do especial, aparelhos e vibração', onEscolher: () => ir('ajustes') },
    { id: 'reiniciar', rotulo: 'Reiniciar a partida', dica: 'Começa de novo, com as mesmas beys e a mesma arena', onEscolher: onReiniciar },
    { id: 'sair', rotulo: sairRotulo, dica: 'A partida atual não conta', perigo: true, onEscolher: () => ir('sair') },
  ].filter((x) => x.onEscolher);
  return (
    <div id="pausa" className="absolute inset-0 z-20 bg-tinta/55" role="dialog" aria-modal="true" aria-labelledby="pausa-titulo">
      <div key={tela === 'golpes' ? 'largo' : 'lado'} className={cn('menu-painel', tela === 'treino' && 'menu-junto')} data-largo={tela === 'golpes'}>
        <FaixaTitulo id="pausa-titulo" sobre="Tempo técnico">{TITULOS[tela]}</FaixaTitulo>
        {tela === 'menu' ? (
          <MenuLista
            key="menu"
            rotulo="Pausa"
            inicial={Math.max(0, itens.findIndex((x) => x.id === onde))}
            onVoltar={onContinuar}
            itens={itens}
          />
        ) : null}
        {tela === 'treino' ? <Treino {...treino} onContinuar={onContinuar} onVoltar={menu} /> : null}
        {tela === 'golpes' ? <ListaGolpes personagens={personagens} teclado={teclado} fixo={fixo} onFixar={onFixar} onVoltar={menu} onStart={onContinuar} /> : null}
        {tela === 'ajustes' ? <Configuracoes onVoltar={menu} onStart={onContinuar} onAparelhos={onAparelhos} /> : null}
        {tela === 'sair' ? (
          <MenuLista
            key="sair"
            rotulo="Sair da luta"
            onVoltar={menu}
            onStart={onContinuar}
            itens={[
              { id: 'nao', rotulo: 'Não, voltar', dica: 'A luta segue de onde parou', onEscolher: menu },
              { id: 'sim', rotulo: 'Sim, sair', dica: 'A partida atual não conta', perigo: true, onEscolher: onSair },
            ]}
          />
        ) : null}
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <ControlHint pad="cross" tecla="F / K">{tela === 'golpes' ? 'Fixar na luta' : 'Escolher'}</ControlHint>
          <ControlHint pad="circle" tecla="G / L">Voltar</ControlHint>
          <ControlHint pad="options" tecla="Esc / P">Continuar a luta</ControlHint>
        </div>
      </div>
    </div>
  );
}

// Opções do treino (D-164): valem na hora, e a luta segue de onde parou.
function Treino({ opcoes, onMudar, onGravar, onRecomecar, temGravacao, onContinuar, onVoltar }) {
  const modos = Object.keys(BONECO).filter((m) => m !== 'gravacao' || temGravacao);
  const passo = (lista, v, p) => lista[(lista.indexOf(v) + p + lista.length) % lista.length];
  const niveis = OPCOES.nivel.map(([v]) => Number(v));
  const chave = (id, rotulo, dica) => ({ id, grupo: 'Ajudas', rotulo, dica, valor: opcoes[id] ? 'Sim' : 'Não', onLado: () => onMudar({ [id]: !opcoes[id] }) });
  return (
    <MenuLista
      rotulo="Treino"
      onVoltar={onVoltar}
      onStart={onContinuar}
      itens={[
        { id: 'boneco', grupo: 'Boneco', rotulo: 'O boneco', valor: BONECO[opcoes.boneco].nome, dica: BONECO[opcoes.boneco].dica, onLado: (p) => onMudar({ boneco: passo(modos, opcoes.boneco, p) }) },
        opcoes.boneco === 'cpu' ? { id: 'nivel', grupo: 'Boneco', rotulo: 'Nível', valor: OPCOES.nivel[opcoes.nivel - 1][1], dica: OPCOES.nivel[opcoes.nivel - 1][2], onLado: (p) => onMudar({ nivel: passo(niveis, opcoes.nivel, p) }) } : null,
        { id: 'gravar', grupo: 'Boneco', rotulo: 'Gravar o boneco', dica: 'Você move a bey da direita por até 10 s. Depois ela repete tudo sozinha', onEscolher: onGravar },
        chave('giro', 'Giro sem fim', 'A sua bey não perde giro'),
        chave('barra', 'Barra da fera rápida', 'A barra da fera enche em 2 segundos'),
        chave('dados', 'Medidas na tela', 'Mostra quanto giro cada golpe tira e por quanto tempo o boneco fica aberto'),
        { id: 'recomecar', grupo: 'Rodada', rotulo: 'Voltar ao lançamento', dica: 'As duas beys voltam ao começo e as medidas zeram', onEscolher: onRecomecar },
        { id: 'continuar', grupo: 'Rodada', rotulo: 'Continuar treinando', dica: 'Volta para a arena', onEscolher: onContinuar },
      ].filter(Boolean)}
    />
  );
}
