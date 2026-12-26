import { cn } from 'cn';
import './moldura.css';

const LETREIRO = 'BEYBLADE ARENA ●●●● GO SHOOT! ●●●● ';

// Cabeçalho das telas (D-146): placa branca com o nome e o letreiro correndo embaixo, como nos menus do GameCube.
export function FaixaTitulo({ children, sobre = 'Torneio Beyblade Arena', as: Tag = 'h2', id, className }) {
  return (
    <header className={cn('titulo-faixa', className)}>
      <p className="titulo-sobre">{sobre}</p>
      <Tag id={id} className="titulo-placa cartela uppercase">{children}</Tag>
      <p className="titulo-letreiro" aria-hidden="true"><span>{LETREIRO.repeat(8)}</span></p>
    </header>
  );
}
