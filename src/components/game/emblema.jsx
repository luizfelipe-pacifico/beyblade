import { useId } from 'react';
import { cn } from 'cn';
import './moldura.css';

// Anel do torneio (D-146): desenho nosso, no lugar que os jogos de Bakuten dão ao emblema da associação. Só decora.
export function Emblema({ className, parado = false }) {
  const id = useId();
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className={cn('emblema', className)} data-parado={parado}>
      <defs><path id={id} d="M200 200m-160 0a160 160 0 1 1 320 0a160 160 0 1 1 -320 0" /></defs>
      <g className="emblema-fora">
        <circle cx="200" cy="200" r="194" fill="none" stroke="currentColor" strokeWidth="7" />
        <text fill="currentColor" fontSize="26" fontWeight="800" textLength="985" lengthAdjust="spacing"><textPath href={`#${id}`}>BEYBLADE ARENA ◆ 3 · 2 · 1 · GO SHOOT! ◆ BEYBLADE ARENA ◆ 3 · 2 · 1 · GO SHOOT! ◆ </textPath></text>
      </g>
      <g className="emblema-dentro">
        <circle cx="200" cy="200" r="133" fill="none" stroke="currentColor" strokeWidth="24" strokeDasharray="124 15.3" />
        {[0, 120, 240].map((g) => <path key={g} transform={`rotate(${g} 200 200)`} fill="currentColor" d="M200 92c44 2 80 28 95 68l-46 8c-10-20-27-31-49-32z" />)}
        <path fill="none" stroke="currentColor" strokeWidth="11" d="M200 146l47 27v54l-47 27-47-27v-54z" />
        <circle cx="200" cy="200" r="17" fill="currentColor" />
      </g>
    </svg>
  );
}
