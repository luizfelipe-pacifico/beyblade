// Câmera da batalha 3D no estilo do app Beyblade Burst (D-135). Pura: recebe onde estão as beys, em metros
// (x para a direita, z para perto), e devolve onde a câmera fica e para onde olha.
// Contra a CPU ela persegue o P1, olhando para o adversário; com dois jogadores fica do mesmo lado e enquadra os dois.
export const CAMERA = {
  fov: 40,
  perseguir: { altura: 19, perto: 0.52, longe: 3.6, giro: 2.6, foco: 0.42 },
  dividida: { altura: 33, perto: 0.64, longe: 3.8 },
  semGirar: 0.16, // m: com as beys mais perto que isso, a câmera não troca de lado
  folga: 0.74, // parte da tela, do centro para o lado, que as beys podem ocupar
  frente: 0.34, // m entre a lente e a bey mais próxima
  fera: 1.35, // m: com uma fera em campo, a câmera não chega mais perto que isso (vezes o tamanho dela)
  frenteFera: 1.1, // m: a mesma folga da lente, com a fera (0,63 m de altura) em cima da bey
  sobeFera: 11, // graus a mais: por cima da parede do prato, que senão cobre a bey
  longeFera: 0.35, // m a mais no limite de distância
  suave: 7, // por segundo
  desce: 6, // graus a menos quando a bey dispara, para sentir a velocidade
  abre: 9, // por segundo, quando uma bey está saindo do quadro
};

const RAD = Math.PI / 180;
const curta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const limite = (v, a, b) => Math.min(b, Math.max(a, v));

// azimute: para onde a câmera olha no plano, em radianos; 0 = para o fundo (−z), que é o "para cima" do 2D.
export function criarCamera({ perseguir = false } = {}) {
  return { perseguir, azimute: perseguir ? Math.PI / 2 : 0, x: 0, z: 0, d: 1.6, altura: perseguir ? 32 : 40, pronta: false };
}

export const frenteDe = (azimute) => ({ x: Math.sin(azimute), z: -Math.cos(azimute) });

// p1 e p2: { x, z }. `perto` (0 a 1) aproxima no golpe forte. `ja` corta para o lugar, sem suavizar.
export function moverCamera(c, p1, p2, dt, { perto = 0, aspecto = 16 / 9, fera = 0, ja = false, baixa = 0, calma = 0 } = {}) {
  const m = c.perseguir ? CAMERA.perseguir : CAMERA.dividida;
  const [dx, dz] = [p2.x - p1.x, p2.z - p1.z];
  const sep = Math.hypot(dx, dz);
  if (c.perseguir && sep > CAMERA.semGirar) {
    const falta = curta(Math.atan2(dx, -dz) - c.azimute);
    const teto = m.giro * dt * (1 - 0.85 * calma); // com a fera de corpo inteiro na arena, quase não gira (O-65)
    c.azimute = curta(c.azimute + (ja ? falta : limite(falta * 7 * dt, -teto, teto)));
  }
  const k = ja || !c.pronta ? 1 : 1 - Math.exp(-CAMERA.suave * dt);
  const f = c.perseguir ? m.foco : 0.5;
  c.x += (p1.x + dx * f - c.x) * k;
  c.z += (p1.z + dz * f - c.z) * k;
  const olha = frenteDe(c.azimute);
  // Distância em que as duas cabem no quadro, medida do centro que a câmera olha agora.
  const largura = Math.tan((CAMERA.fov * RAD) / 2) * aspecto * CAMERA.folga;
  const plano = Math.cos(c.altura * RAD); // inclinada, a câmera está mais perto no plano
  let d = m.perto * (1 - 0.3 * perto);
  if (fera) d = Math.max(d, CAMERA.fera * fera);
  const frente = CAMERA.frente + (CAMERA.frenteFera - CAMERA.frente) * Math.min(1, fera);
  for (const p of [p1, p2]) {
    const [x, z] = [p.x - c.x, p.z - c.z];
    const fundo = x * olha.x + z * olha.z;
    d = Math.max(d, (Math.abs(x * -olha.z + z * olha.x) / largura - fundo) / plano, (frente - fundo) / plano);
  }
  d = Math.min(d, m.longe * Math.max(1, 1.6 / aspecto) + CAMERA.longeFera * Math.min(1, fera));
  c.d += (d - c.d) * (k === 1 ? 1 : 1 - Math.exp(-(d > c.d ? CAMERA.abre : CAMERA.suave * 0.5) * dt));
  c.altura += (m.altura + CAMERA.sobeFera * Math.min(1, fera) - CAMERA.desce * baixa - c.altura) * k;
  c.pronta = true;
  const [cos, sen] = [Math.cos(c.altura * RAD), Math.sin(c.altura * RAD)];
  return { de: { x: c.x - olha.x * cos * c.d, y: sen * c.d, z: c.z - olha.z * cos * c.d }, para: { x: c.x, z: c.z } };
}

// Com a fera em campo a câmera continua no close das beys (D-181). Só o ataque especial principal, o mais difícil e que mais
// tira giro, abre a imagem para a fera inteira; poder, técnica e furacão acontecem no close.
export const PALCO = { abre: 5, fecha: 3.2 }; // por segundo
export const passarPalco = (abre, especial, dt) => abre + (Number(especial) - abre) * (1 - Math.exp(-(especial ? PALCO.abre : PALCO.fecha) * dt));

// "Para cima" no controle é para a frente da câmera. A simulação recebe a direção na arena e continua sem saber de câmera.
export function comandoNaArena(move, azimute) {
  if (!azimute) return move;
  const f = frenteDe(azimute);
  return { x: -f.z * move.x - f.x * move.y, y: f.x * move.x - f.z * move.y };
}

// How high the lens has to be over the dish, by its distance from the middle (1 = the edge): outside it goes over the tall rim of the
// shop, or the whole picture is the wall.
export const sobreABorda = (r) => { const k = Math.min(1, Math.max(0, (r - 0.75) / 0.3)); return 0.72 * k * k * (3 - 2 * k); };

// The direction closest to `az` from where a lens at `quer` meters sees the whole scene, with room on both sides (O-118): between the
// rocks of China the duel was filmed from inside one. `livre(a)` is how far the lens can go in that direction. Without a clear side,
// the one with the most room.
export function ladoComLugar(az, livre, quer) {
  let melhor = [-Infinity, az];
  for (let i = 0; i <= 24; i++) for (const s of i ? [1, -1] : [1]) {
    const a = az + (s * i * Math.PI) / 24;
    const lugar = Math.min(...[-0.26, -0.13, 0, 0.13, 0.26].map((d) => livre(a + d)));
    if (lugar >= quer) return a;
    if (lugar > melhor[0]) melhor = [lugar, a];
  }
  return melhor[1];
}

// Does a blader stand in the way of the shot? Too close, between the lens and what it looks at (O-92), or right behind the two
// beasts, where the head of one is read against the blader (O-72, O-80).
export function tapaALente(b, lente, alvo, { perto = 0.75, feras = false, largo = 0.5 } = {}) {
  const [ux, uz] = [b.x - lente.x, b.z - lente.z];
  if (Math.hypot(ux, uz) <= perto) return true;
  const [vx, vz] = [alvo.x - lente.x, alvo.z - lente.z];
  const longe = Math.hypot(vx, vz) || 1;
  const frente = (ux * vx + uz * vz) / longe;
  const lado = Math.abs(ux * vz - uz * vx) / longe;
  if (frente <= 0) return false;
  return frente < longe ? lado < largo : feras && lado / frente < (largo > 0.5 ? 0.3 : 0.14); // no duelo, quem fica atrás das feras confunde de quem é cada uma
}
