// Triângulo de tipos da ficha (D-146): cada atributo (0 a 10) puxa a forma do centro para o seu canto.
const CENTRO = [60, 67];
const CANTOS = { ataque: [60, 14], stamina: [106, 94], defesa: [14, 94] };

export function pontosDoTriangulo(atributos) {
  return Object.entries(CANTOS).map(([chave, canto]) => {
    const v = Math.min(1, Math.max(0.08, (atributos[chave] ?? 0) / 10));
    return canto.map((c, k) => Math.round((CENTRO[k] + (c - CENTRO[k]) * v) * 10) / 10);
  });
}
