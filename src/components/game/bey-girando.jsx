import './carregando.css';

// Beyblade em flat design, inclinada para a frente e girando em laço (D-150). São discos chapados empilhados em 3D por
// CSS: só transform anima, então ela segue girando mesmo com o jogo ocupado montando a cena.
const LAMINA = 'M66 46C80 12 128 0 170 26c-10 12-15 26-13 44z';
const Laminas = ({ cor }) => [0, 120, 240].map((g) => <path key={g} transform={`rotate(${g} 100 100)`} d={LAMINA} fill={cor} />);
const Disco = ({ r, cor }) => <circle cx="100" cy="100" r={r} fill={cor} />;

const CAMADAS = [
  ...[[-4.1, 4], [-3.9, 7], [-3.7, 10], [-3.5, 14], [-3.3, 18], [-3.1, 23], [-2.9, 28], [-2.7, 33], [-2.5, 38], [-2.3, 43]].map(([z, r]) => [z, <Disco key="p" r={r} cor="var(--tinta-3)" />]),
  ...[-2.05, -1.9].map((z) => [z, <Disco key="b" r={50} cor="#a8182a" />]),
  [-1.75, <Disco key="b" r={50} cor="var(--p1)" />],
  ...[-1.45, -1.3, -1.15].map((z) => [z, <circle key="d" cx="100" cy="100" r="69" fill="#5d678c" stroke="#5d678c" strokeWidth="10" strokeDasharray="24 12.1" />]),
  [-1, <circle key="d" cx="100" cy="100" r="69" fill="var(--texto-2)" stroke="var(--texto-2)" strokeWidth="10" strokeDasharray="24 12.1" />],
  ...[-0.7, -0.62, -0.54, -0.46, -0.38, -0.3, -0.22, -0.15].map((z) => [z, <g key="l"><Laminas cor="#c3a300" /><Disco r={64} cor="#c3a300" /></g>]),
  [-0.1, <g key="l"><Laminas cor="var(--chamada)" /><Disco r={64} cor="var(--chamada)" />
    {[0, 120, 240].map((g) => <path key={g} transform={`rotate(${g} 100 100)`} d="M92 34c22-10 44-10 60-2-6 8-9 14-9 22-15-9-33-13-51-10z" fill="var(--p1)" />)}
  </g>],
  ...[0.05, 0.2].map((z) => [z, <Disco key="c" r={40} cor="#8f97b5" />]),
  [0.35, <g key="c"><Disco r={40} cor="var(--papel)" /><path d="M100 70l26 15v30l-26 15-26-15V85z" fill="var(--tinta)" /><path d="M100 80l5.900 13.900 15 1.300-11.400 9.800 3.500 14.700-13-7.900-13 7.900 3.500-14.700-11.400-9.800 15-1.300z" fill="var(--chamada)" /></g>],
];

export function BeyGirando({ className = '' }) {
  return (
    <div className={`bg-cena ${className}`} aria-hidden="true">
      <div className="bg-chao"><i /><i /><i /></div>
      <div className="bg-sombra" />
      <div className="bg-eixo">
        <div className="bg-giro">
          {CAMADAS.map(([z, desenho], i) => <svg key={i} viewBox="0 0 200 200" style={{ transform: `translateZ(${z}em)` }}>{desenho}</svg>)}
        </div>
        <svg viewBox="0 0 200 200" className="bg-vento">
          <path d="M100 -4a104 104 0 0 1 90 52M100 204a104 104 0 0 1-90-52M4 60A104 104 0 0 1 40 15" fill="none" stroke="var(--papel)" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
