import { cn } from 'cn';
import { TrianguloTipos } from './triangulo-tipos';
import { ROTULO_TIPO } from './bey-carousel';
import { IconeTipo } from './tipo-bey';
import { mecanismoDe } from '@/content/mecanismos';

const BARRAS = [['ataque', 'Ataque'], ['defesa', 'Defesa'], ['stamina', 'Resistência'], ['velocidade', 'Velocidade']];

// Placa ao pé do personagem (D-133): nome, bey, tipo e os atributos que ajudam a escolher.
export function FichaBlader({ blader, bey, cor, direita }) {
  const mecanismo = mecanismoDe(bey?.id);
  return (
    <div className={cn('sel-placa z-10 grid gap-2 px-4 py-3', direita && 'text-right')} style={{ '--luz': cor }} data-direita={direita}>
      <div className={cn('flex items-center justify-between gap-2', direita && 'flex-row-reverse')}>
      <div className="grid min-w-0 gap-2">
      <p key={blader?.slug ?? 'aleatorio'} className="sel-pop cartela text-[clamp(1.5rem,2.6vw,2.25rem)] uppercase leading-none">{blader?.nome ?? 'Aleatório'}</p>
      <p className="text-base font-extrabold leading-tight">
        {blader ? (bey ? <>{bey.nome} <span className="whitespace-nowrap text-texto-2">· <span className="inline-block align-[-3px]" aria-hidden="true"><IconeTipo tipo={bey.tipo} /></span> {ROTULO_TIPO[bey.tipo] ?? bey.tipo}</span></> : 'Bey sorteada') : 'O sorteio escolhe o blader'}
      </p>
      </div>
      <TrianguloTipos atributos={bey?.atributos} cor={cor} />
      </div>
      <dl className="grid gap-1">
        {BARRAS.map(([chave, nome]) => {
          const valor = bey?.atributos?.[chave];
          return (
            <div key={chave} className={cn('grid grid-cols-[5.6rem_1fr] items-center gap-2', direita && 'grid-cols-[1fr_5.6rem]')}>
              <dt className={cn('text-sm font-semibold text-texto-2', direita && 'order-2')}>{nome}</dt>
              <dd className="sel-barra h-2.5" aria-label={valor == null ? 'sorteado' : `${valor} de 10`}>
                <span className="block h-full w-full" style={{ transform: `scaleX(${(valor ?? 0) / 10})`, transformOrigin: direita ? 'right' : 'left', background: cor }} />
              </dd>
            </div>
          );
        })}
      </dl>
      {mecanismo ? <p className="sel-mecanismo"><b>{mecanismo.nome}</b> {mecanismo.jogo}</p> : null}
    </div>
  );
}
