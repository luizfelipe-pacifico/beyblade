import Link from 'next/link';

const ABAS = { 'personagens-3d': 'Personagens', 'beys-3d': 'Beys', 'feras-3d': 'Feras bit', 'feras-movimento': 'Movimento das feras', 'feras-video': 'Vídeos das feras', 'arenas-3d': 'Arenas' };

// As prévias de modelos 3D, uma aba para cada.
export function Abas3D({ ativa }) {
  return (
    <nav aria-label="Modelos 3D" className="flex flex-wrap gap-x-1 border-b border-papel/15 text-sm font-semibold">
      {Object.entries(ABAS).map(([rota, nome]) => (
        <Link key={rota} href={`/design-system/${rota}`} aria-current={rota === ativa ? 'page' : undefined}
          className="-mb-px border-b-2 border-transparent px-2 py-2 text-texto-2 hover:text-papel aria-[current=page]:border-chamada aria-[current=page]:text-papel">{nome}</Link>
      ))}
    </nav>
  );
}
