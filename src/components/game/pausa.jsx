'use client';

import { useState } from 'react';
import { Configuracoes } from './configuracoes';
import { FaixaTitulo } from './faixa-titulo';
import { ListaGolpes } from './lista-golpes';
import { MenuLista } from './menu-lista';
import { ControlHint } from './pad-glyph';

const TITULOS = { menu: 'Pausa', golpes: 'Lista de golpes', ajustes: 'Configurações', sair: 'Sair da luta?' };

// Pausa (D-144): Continuar primeiro e já em foco, sair por último e com confirmação. O painel fica de lado para a luta
// continuar à vista. ○ volta um nível; Options retoma a luta de qualquer lugar.
export function Pausa({ personagens, teclado, sairRotulo, fixo, onFixar, onContinuar, onReiniciar, onSair, onAparelhos }) {
  const [tela, setTela] = useState('menu');
  const [onde, setOnde] = useState(0);
  const ir = (t, i) => { setOnde(i); setTela(t); };
  const menu = () => setTela('menu');
  return (
    <div id="pausa" className="absolute inset-0 z-20 bg-tinta/55" role="dialog" aria-modal="true" aria-labelledby="pausa-titulo">
      <div key={tela === 'golpes' ? 'largo' : 'lado'} className="menu-painel" data-largo={tela === 'golpes'}>
        <FaixaTitulo id="pausa-titulo" sobre="Tempo técnico">{TITULOS[tela]}</FaixaTitulo>
        {tela === 'menu' ? (
          <MenuLista
            key="menu"
            rotulo="Pausa"
            inicial={onde}
            onVoltar={onContinuar}
            itens={[
              { id: 'continuar', rotulo: 'Continuar', dica: 'Volta para a luta', onEscolher: onContinuar },
              { id: 'golpes', rotulo: 'Lista de golpes', dica: 'Nome, comando e efeito de cada golpe das duas beys, com os combos', onEscolher: () => ir('golpes', 1) },
              { id: 'ajustes', rotulo: 'Configurações', dica: 'Som, câmera, vídeo do especial, aparelhos e vibração', onEscolher: () => ir('ajustes', 2) },
              { id: 'reiniciar', rotulo: 'Reiniciar a partida', dica: 'Começa de novo, com as mesmas beys e a mesma arena', onEscolher: onReiniciar },
              { id: 'sair', rotulo: sairRotulo, dica: 'A partida atual não conta', perigo: true, onEscolher: () => ir('sair', 4) },
            ].filter((x) => x.onEscolher)}
          />
        ) : null}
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
