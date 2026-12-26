'use client';

import { FaixaTitulo } from '@/components/game/faixa-titulo';
import { MenuLista } from '@/components/game/menu-lista';

// Carregamento que falhou também tem tela (D-150): diz o que houve e o que fazer, pelo controle ou teclado.
export default function Erro({ reset }) {
  return (
    <section className="grid h-dvh content-center justify-items-center bg-tinta" role="alert">
      <div className="grid w-[min(36rem,92vw)] gap-6">
        <FaixaTitulo sobre="Algo não carregou">Tentar de novo?</FaixaTitulo>
        <MenuLista
          rotulo="Falha ao carregar"
          itens={[
            { id: 'tentar', rotulo: 'Tentar de novo', dica: 'Carrega esta tela outra vez', onEscolher: reset },
            { id: 'menu', rotulo: 'Voltar ao menu', dica: 'A luta que estava aberta não conta', onEscolher: () => window.location.assign('/') },
          ]}
        />
      </div>
    </section>
  );
}
