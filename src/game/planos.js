// Planos de câmera por acontecimento (D-142, docs/jogo/BATALHA_3D.md). Puro: diz qual plano entra, quando não entra e onde
// a lente fica a cada instante; quem filma é src/render/batalha-3d.js. Ângulos em radianos a partir da câmera do jogo,
// distâncias em metros. `alvo`: de quem o plano cuida ('quem' agiu, 'outro' levou, 'meio' entre os dois).
const mistura = (a, b, k) => a + (b - a) * k;

// peso: o mais pesado interrompe o mais leve. lento e congela, em ms, vão para o ritmo da luta.
export const PLANOS = {
  fera: { peso: 9, dura: 1.5, alvo: 'quem', gira: [0.75, 0.2], dist: [0.4, 0.5], alto: [0.05, 0.16], olha: [0.03, 0.09], rola: 0.06 },
  critico: { peso: 8, dura: 0.85, alvo: 'outro', gira: [0.7, 0.95], dist: [0.4, 0.4], alto: [0.1, 0.1], rola: 0.13, lento: 450, congela: 110 },
  punicao: { peso: 7, dura: 0.95, alvo: 'outro', gira: [0.5, 1.25], dist: [0.24, 0.46], alto: [0.05, 0.14], rola: 0.16, lento: 380, congela: 120 },
  embalo: { peso: 7, dura: 0.75, alvo: 'outro', gira: [0.7, 0.95], dist: [0.4, 0.4], alto: [0.1, 0.1], rola: 0.13, lento: 380 },
  pisao: { peso: 6, dura: 0.8, alvo: 'outro', gira: [0.1, 0.35], dist: [0.1, 0.27], alto: [0.42, 0.1], rola: -0.08, lento: 260, congela: 90 }, // desce com a pancada
  aparo: { peso: 6, dura: 0.8, alvo: 'meio', gira: [1.45, 1.15], dist: [0.27, 0.36], alto: [0.035, 0.07], rola: 0.1, lento: 320, congela: 130 }, // de lado e rente ao chão: vê-se o encontro
  esquiva: { peso: 5, dura: 0.8, alvo: 'outro', gira: [-0.35, 0.8], dist: [0.32, 0.27], alto: [0.08, 0.1], rola: -0.1, lento: 420 }, // acompanha quem passou no vazio
  feras: { peso: 6, dura: 0.95, alvo: 'meio', gira: [1.35, 1.6], dist: [1.72, 1.55], alto: [0.36, 0.3], olha: [0.44, 0.42], rola: 0.04, lento: 320, congela: 90 }, // as duas feras inteiras, de lado (O-53)
  levanta: { peso: 9, dura: 1.1, alvo: 'quem', gira: [0.35, 0.6], dist: [1.5, 1.25], alto: [0.3, 0.24], olha: [0.42, 0.55], rola: 0.05, lento: 400 }, // a fera ferida que se põe de pé na última chance (O-117)
  disputa: { peso: 4, dura: 0.7, alvo: 'meio', gira: [0.9, 1.7], dist: [0.28, 0.25], alto: [0.06, 0.09], rola: 0.05, lento: 200, congela: 90 }, // roda em volta das duas
  interrupcao: { peso: 3, dura: 0.55, alvo: 'outro', gira: [0.35, 0.45], dist: [0.34, 0.27], alto: [0.1, 0.09], rola: 0.07, congela: 70 },
  agonia: { peso: 5, dura: 1.3, alvo: 'quem', gira: [0.6, 1.0], dist: [0.3, 0.2], alto: [0.05, 0.035], rola: 0.05 }, // a que bambeia, cada vez mais perto
  reta: { peso: 2, dura: 1.4, alvo: 'meio', gira: [0.9, 0], dist: [0.8, 0.7], alto: [0.75, 0.35], rola: 0 }, // grua do alto no último minuto
};

// Entre um plano e outro o jogador precisa da câmera dele: os leves esperam mais.
export const FOLGA = { leve: 7, pesado: 3.2, pesadoDe: 6, comum: 1 };

export const criarDiretor = () => ({ desde: 99, atual: null });

// Pode entrar? Com dois jogadores a câmera é dos dois: só os planos pesados.
export function pedirPlano(d, tipo, { dividida = false } = {}) {
  const p = PLANOS[tipo];
  if (!p) return false;
  const passa = d.atual && d.desde < PLANOS[d.atual].dura;
  if (passa && PLANOS[d.atual].peso >= p.peso) return false;
  if (dividida && p.peso < FOLGA.pesadoDe && tipo !== 'reta') return false;
  const espera = p.peso >= 8 ? FOLGA.comum : p.peso >= FOLGA.pesadoDe ? FOLGA.pesado : FOLGA.leve;
  if (!passa && d.desde < espera) return false;
  Object.assign(d, { desde: 0, atual: tipo });
  return true;
}
export const passarDiretor = (d, dt) => { d.desde += dt; };

// O respiro (O-106): com as duas feras em campo, a câmera do jogo só via patas. De tempos em tempos ela recua, sem virar, até
// caberem as duas. Um golpe, um plano ou uma carga o encerram na hora certa: devagar.
export const RESPIRO = { cada: 9, dura: 2.8, entra: 0.5, sai: 0.6 };
export const criarRespiro = () => ({ espera: 0, t: 0, peso: 0 });
export function passarRespiro(r, juntas, livre, dt) {
  if (r.t > 0) r.t = juntas && livre && r.t < RESPIRO.dura ? r.t + dt : 0;
  else if (!juntas) r.espera = 0;
  else if ((r.espera += dt) >= RESPIRO.cada && livre) Object.assign(r, { t: dt, espera: 0 });
  const quer = r.t > 0 && r.t < RESPIRO.dura - RESPIRO.sai ? 1 : 0;
  r.peso += Math.sign(quer - r.peso) * Math.min(Math.abs(quer - r.peso), dt / (quer ? RESPIRO.entra : RESPIRO.sai));
  return r.peso * r.peso * (3 - 2 * r.peso);
}

// Onde a lente fica no instante t do plano. lado (1 ou -1) espelha, para o mesmo golpe não ser sempre a mesma imagem.
export function quadroDoPlano(tipo, t, lado = 1) {
  const p = PLANOS[tipo];
  const k = Math.min(1, Math.max(0, t / p.dura));
  const s = k * k * (3 - 2 * k);
  return { gira: lado * mistura(...p.gira, s), dist: mistura(...p.dist, s), alto: mistura(...p.alto, s), olha: p.olha ? mistura(...p.olha, s) : 0.012, rola: lado * p.rola };
}

// A lente da câmera do jogo muda com o que o jogador está fazendo (b: a bey dele). Nada aqui corta a imagem.
export function humorDaLente(b) {
  if (!b || b.state !== 'active') return { perto: 0, baixa: 0, fov: 0, treme: 0 };
  const carga = b.attackCharge > 0.15 ? b.attackCharge : 0;
  const embalo = Math.min(1, b.embalo?.valor ?? 0);
  const noAr = b.air > 0 ? 1 : 0;
  return {
    perto: 0.8 * carga + (b.guard ? 0.45 : 0) - 0.35 * noAr, // segurar ✕ fecha no alvo; a guarda encolhe; o pulo abre
    baixa: 0.9 * carga + 0.7 * embalo - 0.8 * noAr,
    fov: -5 * carga + 7 * embalo + 4 * noAr,
    treme: (b.exposta > 0 ? 0.35 : 0) + (carga >= 1 ? 0.12 : 0) + (b.cansada ? 0.1 : 0),
  };
}
