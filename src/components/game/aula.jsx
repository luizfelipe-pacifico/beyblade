'use client';

import { LICOES } from '@/game/aula';
import { dicaDe } from '@/input/devices';
import { FaixaTitulo } from './faixa-titulo';
import { MenuLista } from './menu-lista';
import { ControlHint } from './pad-glyph';

// A lição de agora (D-267), no lugar das dicas de comando: uma jogada por vez, com o botão do aparelho em uso.
export function Licao({ aula, aparelhos }) {
  const licao = LICOES[aula.i];
  if (!licao) return null;
  const { pad, tecla } = dicaDe(aparelhos, true, licao.pad, [licao.tecla]);
  return (
    <div key={licao.id} className="licao" role="status">
      <div>
        <p className="licao-passo">Lição {aula.i + 1} de {LICOES.length}</p>
        <h2 className="cartela">{licao.titulo}</h2>
      </div>
      <p>{licao.texto}</p>
      <ControlHint pad={pad} tecla={tecla}>{licao.acao === 'Analógico esquerdo' && tecla ? 'Andar' : licao.acao}</ControlHint>
      <span className="licao-barra" aria-hidden="true"><i style={{ scale: `${Math.min(1, aula.feito / licao.meta)} 1` }} /></span>
    </div>
  );
}

export function AulaFim({ onLutar, onTreinar, onSair }) {
  return (
    <div className="absolute inset-0 z-20 bg-tinta/55" role="dialog" aria-modal="true" aria-labelledby="aula-fim">
      <div className="menu-painel">
        <FaixaTitulo id="aula-fim" sobre="Aula completa">Pronto para lutar</FaixaTitulo>
        <MenuLista
          rotulo="Depois da aula"
          onVoltar={onSair}
          itens={[
            { id: 'cpu', rotulo: 'Lutar contra a CPU', dica: 'Comece no nível mais fácil. A defesa e a esquiva decidem.', onEscolher: onLutar },
            { id: 'treino', rotulo: 'Continuar treinando', dica: 'O boneco fica com você. Pause para escolher o que ele faz.', onEscolher: onTreinar },
            { id: 'menu', rotulo: 'Voltar ao menu', dica: 'A aula continua lá, para quando quiser repetir.', onEscolher: onSair },
          ]}
        />
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <ControlHint pad="cross" tecla="F / Enter">Escolher</ControlHint>
          <ControlHint pad="circle" tecla="G / Backspace">Voltar ao menu</ControlHint>
        </div>
      </div>
    </div>
  );
}
