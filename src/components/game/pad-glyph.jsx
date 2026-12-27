import { cn } from 'cn';
import { Kbd } from '@/components/ui/kbd';

// Glifos do DualShock 4 desenhados em SVG (nada de caracteres Unicode no lugar de ícone).
// Cores das formas seguem o controle: triângulo verde, bola vermelha, xis azul, quadrado rosa.
const FACE = {
  cross: { cor: '#8fb4ff', nome: 'botão xis' },
  circle: { cor: '#ff7a7a', nome: 'botão bola' },
  square: { cor: '#ff9ad5', nome: 'botão quadrado' },
  triangle: { cor: '#5fe0b4', nome: 'botão triângulo' },
};
const SETA = { cima: 0, dir: 90, baixo: 180, esq: 270 };
const NOME_DA_SETA = { cima: 'para cima', dir: 'para a direita', baixo: 'para baixo', esq: 'para a esquerda' };
const PILL = { l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', options: 'OPTIONS', share: 'SHARE' };

export function PadGlyph({ name, size = 28, className }) {
  if (FACE[name]) {
    const { cor, nome } = FACE[name];
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} role="img" aria-label={nome} className={cn('shrink-0', className)}>
        <circle cx="16" cy="16" r="15" fill="#0d1226" stroke="#3a4470" strokeWidth="1.5" />
        <g fill="none" stroke={cor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          {name === 'cross' && <path d="M10.5 10.5 21.5 21.5M21.5 10.5 10.5 21.5" />}
          {name === 'circle' && <circle cx="16" cy="16" r="6.5" />}
          {name === 'square' && <rect x="10.5" y="10.5" width="11" height="11" />}
          {name === 'triangle' && <path d="M16 9.5 23 21.5H9Z" />}
        </g>
      </svg>
    );
  }
  if (SETA[name] !== undefined) {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} role="img" aria-label={`direção ${NOME_DA_SETA[name]}`} className={cn('shrink-0', className)}>
        <path d="M16 4 27 16h-6.5v12h-9V16H5Z" fill="currentColor" transform={`rotate(${SETA[name]} 16 16)`} />
      </svg>
    );
  }
  if (name === 'volta') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} role="img" aria-label="volta inteira" className={cn('shrink-0', className)}>
        <path d="M26 12A11 11 0 1 0 27 18" fill="none" stroke="currentColor" strokeWidth="4" />
        <path d="M29 4v11H18Z" fill="currentColor" />
      </svg>
    );
  }
  const label = PILL[name] ?? name.toUpperCase();
  const w = label.length > 2 ? 64 : 36;
  return (
    <svg viewBox={`0 0 ${w} 24`} width={(size * w) / 32} height={(size * 24) / 32} role="img" aria-label={`botão ${label}`} className={cn('shrink-0', className)}>
      <rect x="0.75" y="0.75" width={w - 1.5} height="22.5" rx="6" fill="#0d1226" stroke="#3a4470" strokeWidth="1.5" />
      <text x={w / 2} y="16.5" textAnchor="middle" fill="#ffffff" fontSize={label.length > 2 ? 10 : 12} fontWeight="800" fontFamily="var(--font-ui)">
        {label}
      </text>
    </svg>
  );
}

// Dica de comando: o glifo do controle e/ou a tecla, mais o que acontece. Sempre os dois juntos
// quando o jogador pode estar em qualquer um dos dispositivos (D-015); na luta, só o que está em uso (D-265).
// `pad` pode ser uma lista: botões apertados juntos.
export function ControlHint({ pad, tecla, children, className }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-base font-semibold', className)}>
      {[pad].flat().filter(Boolean).map((nome, k) => <span key={nome} className="inline-flex items-center gap-1">{k && !(nome in SETA) ? '+' : null}<PadGlyph name={nome} size={26} /></span>)}
      {tecla ? <Kbd className="h-7 min-w-7 whitespace-nowrap px-2 text-sm">{tecla}</Kbd> : null}
      <span>{children}</span>
    </span>
  );
}
