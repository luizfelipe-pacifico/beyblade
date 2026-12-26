import { pontosDoTriangulo } from '@/game/triangulo';
import './moldura.css';

const CANTOS = [['ataque', 'A', 60, 14], ['stamina', 'R', 106, 94], ['defesa', 'D', 14, 94]];

// Triângulo de ataque, defesa e resistência (D-146), como na oficina do GameCube: a forma mostra para onde a bey puxa.
export function TrianguloTipos({ atributos, cor }) {
  return (
    <svg viewBox="0 0 120 108" className="triangulo" aria-hidden="true">
      <path d="M60 14L106 94H14z" fill="var(--tinta-3)" stroke="var(--texto-3)" strokeWidth="2" />
      {atributos ? <polygon points={pontosDoTriangulo(atributos).map((p) => p.join(',')).join(' ')} fill={cor} stroke="var(--papel)" strokeWidth="2" /> : null}
      {CANTOS.map(([chave, letra, x, y]) => (
        <g key={chave} className={`tri-${chave}`}>
          <circle cx={x} cy={y} r="12" />
          <text x={x} y={y + 5.5} textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--tinta)">{letra}</text>
        </g>
      ))}
    </svg>
  );
}
