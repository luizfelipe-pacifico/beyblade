// Expressões do rosto dos personagens 3D: números puros, sem three. Quem move os ossos é src/render/expressao.js.
// `abre`: graus da mandíbula, no máximo 9 (D-113). `canto`: [para fora, para cima] e `sobrancelha`: [sobe, graus; positivo é de bravo],
// em meias larguras do rosto. `torto`: o canto esquerdo sobe isso a mais (sorriso de lado). `palpebra`: 0 aberta, 1 fechada. `fala`: a boca abre e fecha como quem conversa.
export const EXPRESSOES = {
  neutro: { nome: 'Neutro', abre: 0, canto: [0.03, 0.02], torto: 0.06, sobrancelha: [0.04, -2], palpebra: 0.04 },
  serio: { nome: 'Sério', abre: 0, canto: [0, 0], sobrancelha: [-0.02, 3], palpebra: 0.08 }, // rosto de descanso de quem não sorri (`rosto.repouso` na ficha)
  determinado: { nome: 'Determinado', abre: 0, canto: [0.02, 0.01], torto: 0.06, sobrancelha: [-0.03, 7], palpebra: 0.12 },
  esforco: { nome: 'Esforço', abre: 4, canto: [0.05, -0.03], sobrancelha: [-0.04, 10], palpebra: 0.22 },
  sorriso: { nome: 'Sorriso', abre: 5, canto: [0.06, 0.08], torto: 0.05, sobrancelha: [0.05, -3], palpebra: 0.1 },
  alegria: { nome: 'Alegria', abre: 7, canto: [0.07, 0.09], torto: 0.03, sobrancelha: [0.1, -4], palpebra: 0.18 },
  fala: { nome: 'Fala', abre: 5, canto: [0, 0.01], sobrancelha: [0.02, 0], palpebra: 0, fala: true },
  grito: { nome: 'Grito', abre: 9, canto: [-0.02, -0.02], sobrancelha: [-0.03, 11], palpebra: 0.05 },
  bravo: { nome: 'Bravo e cansado', abre: 5, canto: [0.05, -0.07], sobrancelha: [-0.03, 13], palpebra: 0.26, ofega: true },
};

const suave = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

// Abertura da boca (0 a 1) de quem fala: sílabas de tamanhos diferentes e pausas entre as frases.
export function silabas(t) {
  const frase = suave((Math.sin(t * 1.7) + 0.75) * 2.5);
  return frase * Math.abs(Math.sin(t * 9.3) * 0.65 + Math.sin(t * 5.7 + 1) * 0.35);
}

// Pisca a cada poucos segundos, nunca no mesmo compasso.
export function piscada(t) {
  const fase = (t + 0.7 * Math.sin(t * 0.37)) % 3.6;
  return fase < 0.16 ? Math.sin((fase / 0.16) * Math.PI) : 0;
}

// Olhadas rápidas para um lado: [para onde, -1 a 1], quase sempre 0.
export function olhada(t) {
  const fase = (t + 1.1 * Math.sin(t * 0.29)) % 5.3;
  return fase < 0.7 ? Math.sign(Math.sin(t * 1.3)) * suave(fase / 0.08) * suave((0.7 - fase) / 0.08) : 0;
}

// Os números de um instante. `parada`: sem tempo (fotos e movimento reduzido).
export function rostoEm(nome, t = 0, parada = false) {
  const e = EXPRESSOES[nome] ?? EXPRESSOES.neutro;
  let { abre, palpebra } = e;
  const { torto = 0 } = e;
  if (!parada) {
    if (e.fala) abre *= 0.15 + 1.6 * silabas(t);
    if (e.ofega) abre *= 1 + 0.6 * Math.sin(t * 5);
    palpebra = Math.max(palpebra, piscada(t));
  }
  return [abre, ...e.canto, ...e.sobrancelha, palpebra, torto, parada ? 0 : olhada(t)];
}
