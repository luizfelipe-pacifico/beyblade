// The stage behind the title, the menu and the rules (D-165): a 3D stadium with the bit beast and its blader.
// Meters from the bottom of the dish, like the views of src/content/arenas-3d.js.
export const PALCO = {
  arena: 'arena-champions',
  fera: { slug: 'dragoon', altura: 2.55, lugar: [0.55, -0.7], virada: -0.42 },
  blader: { slug: 'tyson-granger', lugar: [-1.25, 0.85], virada: 0.25, luz: 0.32 },
};

// `telao`: what the big screen says, when it is not the name of the game (the title already says it).
// `desvio`: how much of the width the scene goes to the right, to leave the panel its place.
export const TELAS_PALCO = {
  titulo: { de: [-0.6, 0.8, 5.6], para: [0, 1.5, -0.4], fov: 44, desvio: 0.22, telao: ['GO', 'SHOOT!'] },
  menu: { de: [-1.3, 1.05, 5.05], para: [-0.1, 1.42, -0.4], fov: 45, desvio: 0.2 },
  regras: { de: [0.35, 1.5, 4.9], para: [-0.15, 1.35, -0.4], fov: 44, desvio: 0.2 },
};
export const telaDoPalco = (nome) => TELAS_PALCO[nome] ?? TELAS_PALCO.menu;

// The roar when the player comes in: a deep breath, the roar, and back to rest. Seconds → 0 to 1.
export const RUGIDO = { folego: 0.55, fim: 2.2 };
const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export function rugidoEm(t) {
  if (t < 0 || t >= RUGIDO.fim) return { folego: 0, rugido: 0 };
  const solta = suave((t - RUGIDO.folego) / 0.18);
  return { folego: suave(t / RUGIDO.folego) * (1 - solta), rugido: solta * suave((RUGIDO.fim - t) / 0.7) };
}

// The end of the match (D-165): first who lost, dirty and on one knee, then who won, and only then the panel of the result opens
// and the winner goes to its right. Seconds since the end; the shots are measured in heights of the blader.
export const FIM = { perdedor: 2.1, painel: 4.6, abre: 0.7, desvio: 0.2, fov: 44, luz: 0.3 };
export const PLANOS_DO_FIM = {
  perdedor: { longe: 0.75, acima: 0.55, lado: 1.05, mira: 0.38 },
  vencedor: { longe: 1.6, acima: 0.42, lado: 0.42, mira: 0.58 },
};
export const planoDoFim = (t, movimentoReduzido = false) => (t < FIM.perdedor && !movimentoReduzido ? 'perdedor' : 'vencedor');
export function cameraDoFim({ x, y, z }, altura, plano = 'vencedor') {
  const { longe, acima, lado, mira } = PLANOS_DO_FIM[plano];
  // Who lost is on one knee: from over the dish its rim hides them, so that shot comes from the side.
  const frente = Math.sign(-x) || 1; // from the dish, looking out, with the place behind the blader
  return { de: [x + frente * altura * longe, y + altura * acima, z + altura * lado], para: [x, y + altura * mira, z] };
}
