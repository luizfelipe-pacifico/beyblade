// Fogo em volta do círculo da fera (D-137): partículas que nascem no aro e sobem, somando a luz.
// Desenha em 220 × 260 com o centro do círculo em (110, 178). Devolve a função que apaga.
const RAIO = 66;
const N = 110;

export function acenderFogo(tela) {
  const c = tela?.getContext('2d');
  if (!c) return () => {};
  const ponto = document.createElement('canvas');
  ponto.width = ponto.height = 64;
  const p = ponto.getContext('2d');
  const g = p.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,150,40,.55)');
  g.addColorStop(0.45, 'rgba(255,72,8,.28)');
  g.addColorStop(1, 'rgba(190,10,0,0)');
  p.fillStyle = g;
  p.fillRect(0, 0, 64, 64);
  const nasce = (f, vida) => {
    const a = Math.random() * Math.PI * 2;
    Object.assign(f, { x: 110 + Math.cos(a) * RAIO, y: 178 + Math.sin(a) * RAIO, lado: Math.cos(a), v: 45 + Math.random() * 75, vida, dura: 0.45 + Math.random() * 0.6, tam: 15 + Math.random() * 17, f: Math.random() * 6 });
    return f;
  };
  const fogo = Array.from({ length: N }, () => nasce({}, Math.random()));
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let antes = performance.now();
  let quadro = 0;
  const pintar = (agora) => {
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, 220, 260);
    c.globalCompositeOperation = 'lighter';
    for (const f of fogo) {
      f.vida += dt / f.dura;
      if (f.vida >= 1) nasce(f, 0);
      f.y -= f.v * dt;
      f.x += (Math.sin(agora / 130 + f.f) * 16 - f.lado * 20) * dt;
      const k = f.tam * (1 - f.vida * 0.75);
      c.globalAlpha = Math.min(1, f.vida * 6) * (1 - f.vida) * 1.0;
      c.drawImage(ponto, f.x - k, f.y - k * 1.5, k * 2, k * 3);
    }
    if (!parado) quadro = requestAnimationFrame(pintar);
  };
  quadro = requestAnimationFrame(pintar);
  return () => cancelAnimationFrame(quadro);
}
