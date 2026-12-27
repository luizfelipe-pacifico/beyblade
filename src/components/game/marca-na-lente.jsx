// O golpe principal chega até quem assiste (D-228): a garra do Driger rasga a lente, o corte da Falborg a divide e o gelo da
// Wolborg cobre as bordas. Uma vez por golpe, atrás do painel, e some sozinha.
export const MARCAS = { driger: 'garra', falborg: 'corte', wolborg: 'geada' };

const RASGOS = [[300, -20, 60, 470], [470, -40, 190, 560], [640, -20, 330, 580], [800, 60, 500, 540]];
// Lâmina de luz: fina nas pontas e larga no meio.
const lamina = ([x1, y1, x2, y2], g) => {
  const [mx, my, d] = [(x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(x2 - x1, y2 - y1)];
  const [nx, ny] = [(-(y2 - y1) / d) * g, ((x2 - x1) / d) * g];
  return `M${x1} ${y1}Q${mx + nx - 40} ${my + ny} ${x2} ${y2}Q${mx - nx - 40} ${my - ny} ${x1} ${y1}Z`;
};
// Lasca que sai do rasgo, em zigue-zague; o mesmo desenho sempre.
const lasca = ([x1, y1, x2, y2], i) => {
  const k = 0.25 + 0.18 * (i % 4);
  const [x, y, l] = [x1 + (x2 - x1) * k - 80 * k * (1 - k), y1 + (y2 - y1) * k, i % 2 ? 1 : -1];
  return `M${x} ${y}l${l * 34} ${-14}l${l * 20} ${22}l${l * 42} ${-8}l${l * 16} ${20}`;
};
const cristal = (i) => { // ponta de gelo que entra pela borda
  const a = (i / 46) * Math.PI * 2 + 0.05 * ((i * 5) % 3);
  const t = 120 + 130 * ((i * 7) % 5) / 4;
  const [cx, cy] = [500 + Math.cos(a) * 620, 281 + Math.sin(a) * 390];
  const [px, py] = [-Math.sin(a), Math.cos(a)];
  return `M${cx + px * 78} ${cy + py * 78}L${cx - Math.cos(a + 0.12) * t * 1.35} ${cy - Math.sin(a + 0.12) * t}L${cx - px * 78} ${cy - py * 78}Z`;
};

// `aoSumir`: quem a pôs tira. Guardada, ela tocava de novo quando o vídeo do golpe seguinte acabava (O-123).
export function MarcaNaLente({ tipo, aoSumir }) {
  const riscos = tipo === 'garra' ? RASGOS : [[1040, 90, -40, 430]];
  return (
    <svg className="marca-lente" data-tipo={tipo} viewBox="0 0 1000 562" preserveAspectRatio="none" aria-hidden="true" onAnimationEnd={(e) => { if (e.target === e.currentTarget) aoSumir(); }}>
      {tipo === 'geada'
        ? Array.from({ length: 46 }, (_, i) => <path key={i} className="marca-gelo" d={cristal(i)} style={{ '--i': i % 5 }} />)
        : riscos.map((r, i) => (
            <g key={i} style={{ '--i': i }}>
              <path className="marca-luz" d={lamina(r, tipo === 'garra' ? 17 : 11)} />
              <path className="marca-fio" d={lamina(r, tipo === 'garra' ? 6 : 4)} />
              {[0, 1, 2].map((k) => <path key={k} className="marca-lasca" d={lasca(r, i + k)} />)}
            </g>
          ))}
    </svg>
  );
}
