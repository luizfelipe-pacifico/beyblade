import { cn } from 'cn';
import { ROTULO_TIPO } from './bey-carousel';

const BARRAS = [['ataque', 'Ataque'], ['defesa', 'Defesa'], ['stamina', 'Resistência'], ['velocidade', 'Velocidade']];

// Placa ao pé do personagem (D-133): nome, bey, tipo e os atributos que ajudam a escolher.
export function FichaBlader({ blader, bey, cor, direita }) {
  return (
    <div className={cn('sel-placa z-10 grid gap-2 px-4 py-3', direita && 'text-right')} style={{ '--luz': cor }} data-direita={direita}>
      <p key={blader?.slug ?? 'aleatorio'} className="sel-pop cartela text-4xl uppercase leading-none">{blader?.nome ?? 'Aleatório'}</p>
      <p className="text-base font-extrabold leading-tight">
        {blader ? (bey ? <>{bey.nome} <span className="text-texto-2">· {ROTULO_TIPO[bey.tipo] ?? bey.tipo}</span></> : 'Bey sorteada') : 'O sorteio escolhe o blader'}
      </p>
      <dl className="grid gap-1">
        {BARRAS.map(([chave, nome]) => {
          const valor = bey?.atributos?.[chave];
          return (
            <div key={chave} className={cn('grid grid-cols-[6.5rem_1fr] items-center gap-2', direita && 'grid-cols-[1fr_6.5rem]')}>
              <dt className={cn('text-sm font-semibold text-texto-2', direita && 'order-2')}>{nome}</dt>
              <dd className="sel-barra h-2.5" aria-label={valor == null ? 'sorteado' : `${valor} de 10`}>
                <span className="block h-full w-full" style={{ transform: `scaleX(${(valor ?? 0) / 10})`, transformOrigin: direita ? 'right' : 'left', background: cor }} />
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
