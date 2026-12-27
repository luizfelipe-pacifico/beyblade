// IA da CPU (D-051). Pura e determinística: lê o estado da partida e devolve um InputFrame por tick,
// como um jogador com controle. Tem o próprio sorteio com semente (não mexe no da partida).
// Raciocínio: a cada "olhada" (o tempo de reação do nível) avalia a situação e escolhe uma intenção;
// entre olhadas, segue o plano. Cada decisão fica em `log` com o motivo, para o relatório CPU × CPU.
import { CEU, contra } from './duelo.js';
import { prontaParaSuprema, SUPREMA } from './suprema.js';
import { AMBIENTE } from './ambiente.js';
import { seguraNoChao } from './firmeza.js';
import { arsenalDe, impedeArsenal } from './arsenal.js';
import { tecnicaDe } from './tecnicas-fera.js';
import { ARENA_RADIUS, DT, ESTRATEGIA, FERA, PHYSICS, POCKETS } from './constants.js';
import { indefesa } from './castigo.js';
import { PAREDAO } from './extras.js';
import { frescor } from './estrategia.js';
import { habito as costuma, situacao } from './habitos.js';
import { ZONA } from './zona.js';
import { CALMARIA } from './virada.js';
import { golpesDe, impedimento } from './golpes.js';
import { cpuLaunchTilt } from './launch.js';
import { cpuInclina, cpuOpcao, molaNaHora, podeSoltarPonta } from './mecanismos.js';

const R = ARENA_RADIUS;
const TICKS_DA_CHEIA = Math.ceil(ESTRATEGIA.cargaCheia * 60) + 1; // a carga enche em 1 s
// Alcances em fração da arena, para a CPU enxergar igual em qualquer tamanho (D-135).
const ALCANCE = { esquiva: 0.27 * R, fera: 0.49 * R, ameaca: 0.58 * R, investida: 0.73 * R, desiste: 0.93 * R, pune: 0.95 * R, pisa: 0.5 * R, certeiro: 0.34 * R };
const SILENCIO = { espera: 1.5, dura: 2.4, bote: 0.32 }; // s sem lance forte; s de busca; distância do bote, em raios da arena
const FORTES = new Set(['leitura', 'critical', 'arsenalAcerta', 'stomp', 'upper', 'smash', 'punicao', 'derrubou', 'disputaComeca', 'zonaTomada']);
// Quando cada forma de golpe vale a pena.
const perto = (d) => ({ dist }) => dist < d * R;
const SERVE = {
  investida: perto(0.8), garras: perto(0.45), mergulho: perto(0.6), tornado: perto(0.4), projetil: perto(0.8), aura: perto(0.5),
  onda: perto(0.35), campo: perto(0.45), muralha: ({ ameaca, dist }) => ameaca || dist < 0.25 * R, centro: ({ eu }) => Math.hypot(eu.x, eu.y) < 0.4 * R,
  respiro: ({ eu, dist }) => eu.spin < 0.6 && dist > 0.45 * R,
};
const CPU_ESCOLHE = 50; // ticks até a CPU confirmar o ângulo

// Nível 1 (fácil) a 5 (difícil). reacao: segundos entre olhadas; precisao: chance de soltar ✕ no estalo
// (e não depois); mira: erro do direcional em radianos; ousadia: vontade de arriscar investidas; leitura: chance de
// perceber o que o outro faz e responder com o que vence aquilo (D-142).
export const NIVEIS = {
  1: { reacao: 0.45, precisao: 0.15, mira: 0.6, ousadia: 0.35, defesa: 0.3, leitura: 0.08 },
  2: { reacao: 0.35, precisao: 0.3, mira: 0.45, ousadia: 0.5, defesa: 0.45, leitura: 0.22 },
  3: { reacao: 0.25, precisao: 0.5, mira: 0.3, ousadia: 0.6, defesa: 0.6, leitura: 0.42 },
  4: { reacao: 0.18, precisao: 0.7, mira: 0.18, ousadia: 0.7, defesa: 0.75, leitura: 0.62 },
  5: { reacao: 0.12, precisao: 0.88, mira: 0.08, ousadia: 0.8, defesa: 0.9, leitura: 0.82 },
};

function sorteio(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Onde a outra vai estar quando eu chegar: quem corre em volta faz curva, e mirar em linha reta mandava a CPU na parede.
export function encontro(eu, ele, rapidez = Math.max(700, Math.hypot(eu.vx, eu.vy))) {
  const r = Math.hypot(ele.x, ele.y);
  const w = r > 0.25 * R ? (ele.x * ele.vy - ele.y * ele.vx) / (r * r) : 0;
  const sai = r > 0.25 * R ? (ele.x * ele.vx + ele.y * ele.vy) / r : 0;
  let p = { x: ele.x, y: ele.y };
  for (let i = 0; i < 3; i++) {
    const t = Math.min(0.9, Math.hypot(p.x - eu.x, p.y - eu.y) / rapidez);
    if (!w && !sai) { p = { x: ele.x + ele.vx * t, y: ele.y + ele.vy * t }; continue; }
    const novo = Math.min(0.93 * R, Math.max(0.1 * R, r + sai * Math.min(t, 0.3)));
    const a = Math.atan2(ele.y, ele.x) + w * t;
    p = { x: Math.cos(a) * novo, y: Math.sin(a) * novo };
  }
  return p;
}

const VAZIO = { attack: false, defend: false, jump: false, dodge: false };
const HABITO = { attack: { ataque: 3, defesa: 1.4, esquiva: 1.6 }, defense: { ataque: 1.4, defesa: 3, esquiva: 1.6 }, stamina: { ataque: 1.5, defesa: 1.5, esquiva: 3 }, balance: { ataque: 2, defesa: 2, esquiva: 2 } };
export function escolherNoDuelo(eu, ele, n, rnd, mornas = 0) {
  if (mornas && rnd() < 0.35 + 0.2 * mornas) return 'ataque'; // ninguém atacou na troca passada: alguém tem de ir (O-116)
  const sorteia = (pesos) => { let x = rnd() * Object.values(pesos).reduce((a, b) => a + b, 0); for (const [k, v] of Object.entries(pesos)) if ((x -= v) <= 0) return k; return 'ataque'; };
  if (rnd() < n.leitura) {
    const visto = Object.fromEntries(Object.entries(HABITO[ele.tipo]).map(([k, v]) => [k, v + 3 * (ele.duelou?.[k] ?? 0)]));
    // Quem lê aposta no que o outro mais faz; de vez em quando varia. Só sorteando, saber o hábito quase não valia (O-108). E dá para blefar.
    return contra(rnd() < 0.7 ? Object.keys(visto).reduce((a, k) => (visto[k] > visto[a] ? k : a)) : sorteia(visto));
  }
  return sorteia(HABITO[eu.tipo]);
}

// Perto da borda, a esquiva não aponta para fora: a CPU saiu sozinha da arena (O-51). No meio, ela escolhe como quiser.
export function praDentro(eu, d) {
  const r = Math.hypot(eu.x, eu.y);
  if (r < 0.62 * R) return d;
  const [nx, ny] = [eu.x / r, eu.y / r];
  const fora = d.x * nx + d.y * ny;
  return fora < -0.2 ? d : norm(d.x - nx * (fora + 0.5), d.y - ny * (fora + 0.5));
}
const frame = (held = {}, move = { x: 0, y: 0 }, pressed = {}) => ({ move, held: { ...VAZIO, ...held }, pressed });
const norm = (x, y) => {
  const m = Math.hypot(x, y) || 1;
  return { x: x / m, y: y / m };
};

// ajuste: troca números do nível, para os testes e o `npm run estrategia` (ex.: { leitura: 0 } joga sem se adaptar).
export function createCpu({ slot, nivel = 3, seed = 1, ajuste = {} }) {
  const nivelNum = Math.min(5, Math.max(1, Math.round(nivel)));
  const n = { ...NIVEIS[nivelNum], ...ajuste };
  const rnd = sorteio(seed * 7919 + slot);
  const log = [];
  let proximaOlhada = 0;
  let intencao = 'orbitar';
  let plano = [];
  let cheiaDesde = null;
  let esperaSuprema = 0; // olhadas com o supremo pronto: o laço não fica guardado para sempre (O-67)
  let soltarNoEstalo = false;
  let cargaSemEstalo = 0.8;

  // O que o outro costuma fazer; o hábito antigo pesa menos (meia-vida de ~20 s).
  const habito = { rapida: 0, cheia: 0, guarda: 0, esquiva: 0, pisao: 0 };
  let boteVisto = null;
  let resposta = null; // { tipo, quando } para a investida que está vindo
  let respirando = false;
  let embalaAte = -9;
  function observar(state, ele) {
    for (const k of Object.keys(habito)) habito[k] *= 0.9994;
    for (const e of state.events) {
      if (e.slot !== ele.slot) continue;
      if (e.type === 'attack') habito[e.charge >= ESTRATEGIA.cargaCheia ? 'cheia' : 'rapida']++;
      else if (e.type === 'dodge') habito.esquiva++;
      else if (e.type === 'jump' && e.pisao) habito.pisao++;
    }
    if (ele.guard) habito.guarda += DT;
  }
  const costuma = (k) => habito[k] / (1 + habito.rapida + habito.cheia + habito.guarda + habito.esquiva + habito.pisao);

  const decidir = (t, nova, motivo) => {
    if (nova !== intencao) log.push({ t: Math.round(t * 100) / 100, intencao: nova, motivo });
    intencao = nova;
  };

  // O que a fera faz com o acelerador (D-156): devolve o comando do gesto, ou null para seguir a luta normal.
  let gestoAte = -9;
  let giganteAte = -9;
  function usarTecnica(state, eu, ele, t) {
    const mira = (x, y, k = 1) => { const m = norm(x, y); return { x: m.x * k, y: m.y * k }; };
    if (eu.poder?.furacao?.gigante) { // segura enquanto vale a pena: gasta giro e fôlego (D-176)
      const vale = !seguraNoChao(ele) && eu.folego > 0.2 && eu.spin > 0.25 && (eu.poder.furacao.preso || Math.hypot(ele.x - eu.x, ele.y - eu.y) < 0.95 * R);
      decidir(t, 'furacao-gigante', 'manter o furacão com o acelerador');
      return frame({ acelera: Boolean(vale) });
    }
    if (eu.voo?.invertido) { // no céu: fica sobre o alvo e mergulha quando ele cai tonto (D-174)
      const { voo } = eu;
      const [x, y] = [ele.x - voo.x, ele.y - voo.y];
      const d = Math.hypot(x, y);
      const cai = voo.fase === 'mira' && !ele.levada && ele.alto < 60 && (d < 120 + 60 * n.mira || voo.t > 1.2);
      return frame({ acelera: true, attack: cai && Math.floor(t * 30) % 2 === 0 }, voo.pegou || d > 12 ? mira(x, y, Math.min(1, d / 90)) : undefined);
    }
    if (eu.voo) {
      const { voo } = eu;
      const [x, y] = [ele.x + ele.vx * 0.22 - voo.x, ele.y + ele.vy * 0.22 - voo.y];
      const longe = Math.hypot(x, y);
      const cai = voo.t > 0.9 + 0.9 * (1 - n.precisao) && longe < 40 + 130 * n.mira;
      return frame({ acelera: true, attack: cai }, longe > 12 ? mira(x + (rnd() - 0.5) * 160 * n.mira, y + (rnd() - 0.5) * 160 * n.mira, Math.min(1, longe / 90)) : undefined);
    }
    const G = eu.poder && tecnicaDe(state, eu);
    // Furacão invertido: corre para a mureta com o acelerador e pula nela.
    if (G?.gesto === 'circulo' && nivelNum > 1 && !eu.cansada && eu.folego > 0.4 && !eu.poder.esperaCeu && !eu.poder.furacao && !seguraNoChao(ele) && // quem está firme no chão não sobe: seria giro jogado fora (D-195)
        t > giganteAte) {
      if (t > muretaAte && eu.spin > 0.4 && rnd() < 0.01 * n.ousadia) muretaAte = t + 3;
      if (t < muretaAte) {
        decidir(t, 'furacao-invertido', 'pular na mureta com o acelerador para subir ao céu');
        const r = Math.hypot(eu.x, eu.y) || 1;
        // Mira entre os bolsos: por eles se sai da arena.
        return frame({ acelera: true, jump: eu.turbo > 0.45 && r > 0.72 * R && eu.jumpCd <= 0 && eu.air <= 0 }, r > 40 ? mira(eu.x, eu.y) : mira(1, 0));
      }
    }
    // A Dragoon vai ao centro e segura o furacão gigante, se o outro está longe para interromper (D-168).
    if (G?.gesto === 'circulo' && nivelNum > 1 && !eu.cansada && eu.folego > 0.5 && !eu.poder.espera && !eu.poder.furacao && !seguraNoChao(ele)) {
      if (t > giganteAte && Math.hypot(ele.x - eu.x, ele.y - eu.y) > 0.3 * R && eu.spin > 0.4 && rnd() < 0.012 * n.ousadia) giganteAte = t + 8;
      if (t < giganteAte) {
        if (state.chocou) giganteAte = t;
        decidir(t, 'furacao-gigante', 'segurar o acelerador parada no centro');
        const longe = Math.hypot(eu.x, eu.y);
        return longe > 0.17 * R && !eu.poder.gigante ? frame({}, mira(-eu.x - eu.vx * 0.2, -eu.y - eu.vy * 0.2)) : frame({ acelera: true });
      }
    }
    if (!G || nivelNum < 2 || eu.exposta > 0 || eu.cansada || eu.spin < 0.2) return null;
    const dist = Math.hypot(ele.x - eu.x, ele.y - eu.y);
    if (G.gesto === 'embalada' || G.gesto === 'salto') {
      // Arranca de longe com o acelerador e chega cheio no choque; a do salto pula ao chegar perto.
      if (t > gestoAte && !eu.poder.espera && dist > 0.3 * R && ele.state === 'active' && rnd() < 0.14 * n.ousadia) gestoAte = t + 2.6;
      if (t > gestoAte || eu.poder.espera) return null;
      decidir(t, 'tecnica-da-fera', G.gesto === 'salto' ? 'acelerar e cair de um pulo' : 'chegar no choque com o acelerador cheio');
      const alvo = encontro(eu, ele);
      const m = mira(alvo.x - eu.x, alvo.y - eu.y);
      return frame({ acelera: true, jump: G.gesto === 'salto' && eu.turbo > 0.75 && dist < 0.5 * R && eu.jumpCd <= 0 && eu.air <= 0 }, m);
    }
    if (t > gestoAte && !eu.poder.espera && dist > 0.25 * R && dist < 0.9 * R && rnd() < 0.1 * n.ousadia) gestoAte = t + G.carga + 0.9;
    if (eu.poder.furacao) gestoAte = t + 0.1;
    if (t > gestoAte || (eu.poder.espera && !eu.poder.furacao)) return null;
    decidir(t, 'tecnica-da-fera', 'segurar o acelerador e fazer o gesto da fera');
    return frame({ acelera: true }, G.gesto === 'circulo' ? mira(-eu.vy * eu.dir, eu.vx * eu.dir) : undefined);
  }

  // Troca de movimento (D-159): a CPU não roda sempre igual. A cada poucos segundos escolhe como andar, guarda o que cada
  // jeito rendeu (giro que o outro perdeu menos o dela) e repete o que dá certo, tanto mais quanto melhor ela lê.
  const JEITOS = { attack: ['voltas', 'voltas', 'flor', 'cacar'], balance: ['voltas', 'flor', 'cacar', 'centro'], defense: ['centro', 'centro', 'cacar'], stamina: ['centro', 'centro', 'centro', 'voltas'] };
  const rendeu = {};
  let jeito = null;
  let jeitoAte = 0;
  let placar = 0;
  const CASA = { attack: 'voltas', balance: 'voltas', defense: 'centro', stamina: 'centro' };
  function escolherJeito(eu, ele, t) {
    const saldo = eu.spin - ele.spin;
    if (jeito) rendeu[jeito] = 0.6 * (rendeu[jeito] ?? 0) + (saldo - placar);
    placar = saldo;
    const opcoes = (JEITOS[eu.tipo] ?? JEITOS.balance).filter((j) => j !== 'cacar' || (nivelNum > 1 && eu.spin > 0.35 && !eu.cansada));
    const melhor = [...opcoes].sort((a, b) => (rendeu[b] ?? 0.004) - (rendeu[a] ?? 0.004))[0];
    const fraca = eu.spin < 0.55 && eu.spin < ele.spin && eu.recuperou < 0.1; // atrás: corre em volta para recuperar giro (D-172)
    const parado = t - ultimoChoque > 5; // ninguém se toca faz tempo: vai atrás
    const foge = (parado || (ele.roda > 1 && ele.spin < 0.7)) && opcoes.includes('cacar'); // e não deixa a outra recuperar
    jeito = eu.padrao.nivel < 0.67 && rnd() < 0.5 ? CASA[eu.tipo] ?? 'voltas' : fraca && rnd() < n.leitura ? 'voltas' : foge && rnd() < n.leitura ? 'cacar' : rnd() < n.leitura ? melhor : opcoes[Math.floor(rnd() * opcoes.length)];
    jeitoAte = t + (jeito === 'cacar' ? 3 : 3.5 + 3 * rnd());
    decidir(t, `andar-${jeito}`, rendeu[jeito] === undefined ? 'mudar de movimento' : `rendeu ${(100 * rendeu[jeito]).toFixed(1)}% de giro`);
    intencao = 'andar';
  }
  // A zona de choque (D-209): com o círculo no chão, ele é o alvo. Quem mora no centro toma o lugar; quem corre entra batendo
  // quando a outra está lá. Quem lê pouco ignora mais.
  // O silêncio (O-94): sem lance forte há um tempo, quem tem mais fôlego vai buscar, em vez de as duas passearem.
  let ultimoForte = 0;
  let buscaAte = 0;
  let buscaCheia = false; // chega já carregando e solta no estalo: quem tem precisão
  let cargaLonge = 0;
  let zonaVista = 0;
  let querZona = false;
  function irParaZona(eu, ele, Z) {
    if (zonaVista !== Z.n) { zonaVista = Z.n; querZona = rnd() < 0.55 + 0.45 * n.leitura; }
    if (Z.ringue > 0 && eu.exposta <= 0) { // presas juntas: ninguém passeia, é bater ou aparar (O-93)
      const p = encontro(eu, ele);
      const m = norm(p.x - eu.x, p.y - eu.y);
      if (eu.folego <= ESTRATEGIA.custo.rapida) return frame({}, { x: -m.y * eu.dir, y: m.x * eu.dir });
      const armando = Z.ringue > ZONA.ringue - ZONA.arma; // carrega enquanto a pancada ainda não vale, e sai junto com o muro armado
      return frame({ attack: eu.dashCd <= 0 && (armando || eu.attackCharge < 0.3) }, armando ? { x: -m.y * eu.dir, y: m.x * eu.dir } : m);
    }
    if (!querZona || eu.cansada || eu.exposta > 0) return null;
    const d = Math.hypot(Z.x - eu.x, Z.y - eu.y);
    const falta = Z.acesa ? 0 : ZONA.avisa - Z.t;
    if (Z.acesa && Math.hypot(Z.x - ele.x, Z.y - ele.y) < Z.r * 1.2) {
      const p = encontro(eu, ele);
      return frame({ attack: eu.dashCd <= 0 && eu.attackCharge < 0.3 && eu.folego > ESTRATEGIA.custo.rapida }, norm(p.x - eu.x, p.y - eu.y));
    }
    if (d > Z.r * 0.6 && falta < d / 500 + 0.4) return frame({}, norm(Z.x - eu.x - eu.vx * 0.15, Z.y - eu.y - eu.vy * 0.15)); // chega na hora de acender
    if (d > Z.r * 0.6) return null;
    return frame({}, norm(-(Z.y - eu.y) * eu.dir, (Z.x - eu.x) * eu.dir)); // dentro, ronda por ela: parada seria alvo
  }
  function andar(eu, ele, dist, acelerar, Z = null) {
    const vai = Z && irParaZona(eu, ele, Z);
    if (vai) return vai;
    const r = Math.hypot(eu.x, eu.y) || 1;
    const v = Math.hypot(eu.vx, eu.vy) || 1;
    if (jeito === 'cacar') {
      // Persegue quem corre e tenta chegar pelas costas (D-151); encostando, investe.
      const vo = Math.hypot(ele.vx, ele.vy) || 1;
      const p = encontro(eu, ele);
      const atras = { x: p.x - (ele.vx / vo) * 40, y: p.y - (ele.vy / vo) * 40 };
      return frame({ acelera: acelerar && r < 0.75 * R, attack: dist < 0.3 * R && eu.dashCd <= 0 && eu.attackCharge < 0.3 && frescor(eu, 'rapida') > 0.6 }, norm(atras.x - eu.x, atras.y - eu.y));
    }
    if (jeito === 'flor') return frame({}, r > 0.3 * R ? norm(-eu.x, -eu.y) : norm(eu.vx, eu.vy)); // corta o meio de ponta a ponta
    if (jeito === 'centro' && eu.solta > 0.8) return frame({}, { x: (-eu.y / r) * eu.dir * 0.5, y: (eu.x / r) * eu.dir * 0.5 }); // jogada para fora: vai com a volta antes de descer (D-192)
    if (jeito === 'centro') return r > 0.14 * R ? frame({}, norm(-eu.x - eu.vx * 0.12, -eu.y - eu.vy * 0.12)) : frame();
    const perigo = r > 0.6 * R ? -0.7 : r < 0.42 * R ? 0.5 : 0;
    const sentido = eu.dir; // sempre no sentido em que gira (D-189)
    return frame({}, { x: (-eu.y / r) * sentido * 0.6 + (eu.x / r) * perigo + (eu.vx / v) * 0.1, y: (eu.x / r) * sentido * 0.6 + (eu.y / r) * perigo + (eu.vy / v) * 0.1 });
  }

  let toque = false;
  let garra = 1;
  let jogada = null; // a escolha desta troca do duelo
  let sai = null; // como foge do golpe da fera de corpo inteiro
  let usados = [];
  let poupa = rnd() < 0.85;
  let ultimoPoder = 0;
  // Poder custa a barra da fera (D-186): só na brecha ou no aperto. Quem está poupando só gasta se for perder.
  const querPoder = (eu, ele, t) => {
    const brecha = ele.exposta > 0.3 || ele.bambo > 0.3;
    const aperto = eu.spin < ele.spin - 0.15 || eu.spin < 0.25;
    const faz = t - ultimoPoder; // reduzir não é sumir (D-193): depois de um tempo sem poder, qualquer chance serve
    if (faz < 6) return brecha ? 0.4 : 0;
    if (!eu.poder && eu.special > 0.3 && !(aperto && eu.special < 0.75)) return 0; // perto da fera: guarda para ela
    if (eu.poder) return brecha ? 0.8 : aperto ? 0.5 : 0.2;
    if (poupa && faz < 30) return aperto && eu.special < 0.7 ? 0.35 : brecha ? 0.25 : 0;
    return brecha ? 0.8 : aperto ? 0.45 : faz > 15 ? 0.3 : 0.08;
  };
  let golpeAte = 0;
  let muretaAte = -9;
  let ultimoChoque = 0;
  let ambVisto = null;
  let foge = false;
  let jaSoltou = false; // a fera desta rodada já saiu: a barra que voltar vai para as técnicas
  function pensar(state) {
    const eu = state.beys[slot];
    const ele = state.beys[1 - slot];
    const t = state.tick * DT;

    // Lançamento (D-135, D-138): marca o ângulo do tipo e confirma depois de um instante, como quem pensa.
    if (state.phase === 'launch') {
      if (state.countdown !== null || state.launch[slot].pronto) return frame();
      const l = state.launch[slot];
      const quer = cpuOpcao(eu, ele, nivelNum); // a ponta que responde à outra bey (D-254)
      if (l.opcoes > 1 && l.opcao !== quer) return frame({}, { x: 0, y: state.phaseTicks % 12 < 4 ? 1 : 0 });
      const move = { x: cpuInclina(eu, ele, nivelNum) ?? cpuLaunchTilt(eu.tipo) ? 1 : -1, y: 0 };
      return state.phaseTicks < CPU_ESCOLHE ? frame({}, move) : frame({ attack: true }, move, { attack: true });
    }
    if (state.phase !== 'battle' || eu.state !== 'active') return frame();

    // Disputa de força (D-154): percebe depois de um instante e toca no ritmo do nível.
    if (state.disputa) {
      if (state.disputa.t <= 2 * DT) garra = 0.75 + 0.5 * rnd(); // cada disputa sai de um jeito: entre iguais, quase sempre empatava
      const ritmo = (2.6 + 0.95 * nivelNum) * garra;
      toque = state.disputa.t > 1.1 - 0.17 * nivelNum && rnd() < 2 * ritmo * DT ? !toque : toque;
      return frame({ attack: toque });
    }
    // Duelo das feras (D-204): lê o que o outro costuma escolher e responde; sem leitura, segue o próprio jeito.
    if (state.duelo) {
      const d = state.duelo;
      if (d.etapa === 'ceu') { // o mergulho (D-255): sorteia uma vez se acerta o tempo; quem é novo aperta cedo ou nem aperta
        if (d.vence === slot || d.t < CEU.bate - 1) { jogada = null; return frame(); }
        jogada ??= { em: CEU.abre + (rnd() < 0.12 + 0.13 * nivelNum ? 0.1 + 0.25 * rnd() : -0.3) };
        return frame({ defend: d.t >= jogada.em && d.t < jogada.em + 0.1 });
      }
      if (d.etapa !== 'escolhe') { jogada = null; return frame(); }
      jogada ??= { em: 0.12 + rnd() * 0.5 / (1 + 0.4 * nivelNum), faz: escolherNoDuelo(eu, ele, n, rnd, d.mornas) };
      if (d.t < jogada.em) return frame();
      return frame({ [{ ataque: 'attack', defesa: 'defend', esquiva: 'dodge' }[jogada.faz]]: true });
    }
    observar(state, ele);
    if (state.chocou) ultimoChoque = t;
    if (state.phaseTicks < 2) ultimoChoque = ultimoForte = t;
    if (state.events.some((e) => (e.type === 'hit' ? e.impact > PHYSICS.strongImpact * 0.8 : FORTES.has(e.type)))) ultimoForte = t;
    if (eu.monta) return frame({}, { x: eu.dir, y: 0 }); // em cima: fica
    if (ele.monta && !plano.length && rnd() < 0.09 * n.leitura) { decidir(t, 'livrar-se', 'a outra está em cima'); plano = [frame({ dodge: true }, praDentro(eu, { x: 1, y: 0 })), frame()]; }
    if (ele.voo && ele.voo.fase !== 'cai' && ele.voo.t > 0.6 && rnd() < 0.5 + 0.5 * n.leitura) return frame({}, norm(eu.x - ele.voo.x - eu.x * 0.3, eu.y - ele.voo.y - eu.y * 0.3)); // foge da marca
    if (ele.voo?.fase === 'cai' && ele.voo.t < 0.04 && eu.dodgeCd <= 0 && rnd() < 0.55 * n.leitura) plano = [frame({ dodge: true }, praDentro(eu, { x: 1, y: 0 })), frame()];
    if (state.phaseTicks < 2) jaSoltou = false;
    if (eu.effects.some((e) => e.fx === 'fera')) jaSoltou = true;

    // Plano em andamento (apertos de mais de um tick: combos, toque de pulo e esquiva).
    if (plano.length) return plano.shift();
    const daFera = usarTecnica(state, eu, ele, t);
    if (daFera) return daFera;

    const dx = ele.x - eu.x;
    const dy = ele.y - eu.y;
    const dist = Math.hypot(dx, dy);
    const ameaca = ele.state === 'active' && (ele.attackCharge > 0.6 || ele.critReady > 0) && dist < ALCANCE.ameaca;
    // O alvo está entre mim e a borda? Então uma investida agora empurra para fora (crítico possível).
    const rAlvo = Math.hypot(ele.x, ele.y) || 1;
    const paraFora = (dx * ele.x + dy * ele.y) / ((dist || 1) * rAlvo);

    const ate = norm(dx, dy);
    const investida = (ticksDeCarga) => {
      plano = [...Array.from({ length: ticksDeCarga }, () => frame({ attack: true })), frame()];
      return plano.shift();
    };

    // Uma investida no ar: decide uma vez como responder e espera a hora certa.
    if (ele.bote && ele.bote !== boteVisto) {
      boteVisto = ele.bote;
      resposta = null;
      const { tipo } = ele.bote;
      const sabia = ele.previsto?.seguiu ? n.leitura : 0; // fez o de sempre: já era esperado (D-260)
      const meu = costuma(state, slot, situacao(state, eu)); // e o que ela mesma sempre faz, o outro também já viu
      const varia = (jogada) => (meu === jogada ? 1 - 0.4 * n.leitura : 1);
      if (rnd() < n.defesa * (0.35 + 0.65 * n.leitura) + 0.2 * sabia && !eu.cansada && eu.exposta <= 0) {
        // Contra o pisão, só a esquiva; contra a rápida, só o aparo; contra a cheia, o que estiver menos manjado.
        const aparo = tipo === 'pisao' || eu.shieldBroken ? 0 : varia('aparo') * frescor(eu, 'aparo') * (eu.tipo === 'defense' ? 1.2 : 1);
        const esquiva = tipo === 'rapida' ? 0 : varia('esquiva') * frescor(eu, 'esquiva') * (0.7 + 0.6 * rnd());
        const erro = (rnd() - 0.5) * 0.5 * (1 - n.leitura) * (1 - 0.5 * sabia);
        if (aparo || esquiva) resposta = aparo >= esquiva ? { tipo: 'aparar', quando: 0.12 + erro } : { tipo: 'esquivar', quando: 0.14 + erro };
      }
    }
    if (!ele.bote) resposta = null;
    if (resposta) {
      const chegando = -((ele.vx - eu.vx) * ate.x + (ele.vy - eu.vy) * ate.y);
      const falta = ele.bote.tipo === 'pisao' ? ele.air : chegando > 100 ? Math.max(0, dist - eu.r - ele.r) / chegando : 9;
      if (falta > resposta.quando) return frame();
      const { tipo } = resposta;
      resposta = null;
      if (tipo === 'aparar') {
        decidir(t, 'aparar', 'investida chegando: guarda na hora do choque');
        plano = [...Array.from({ length: 16 }, () => frame({ defend: true })), frame()];
      } else if (eu.dodgeCd <= 0) {
        decidir(t, 'esquivar', 'deixar a investida passar no vazio');
        plano = [frame({ dodge: true }, praDentro(eu, norm(-dy, dx))), frame()];
      }
      if (plano.length) return plano.shift();
    }

    // A fera do outro está solta na arena (D-205): sai da marca, ou pula na hora; quem não lê, toma.
    const sup = state.suprema && state.suprema.slot !== slot ? state.suprema : null;
    if (sup && (sup.etapa === 'arma' || sup.etapa === 'bate')) {
      sai ??= rnd() < n.leitura ? (rnd() < 0.6 ? 'corre' : 'pula') : 'nada';
      const [ax, ay] = [eu.x - sup.alvo.x, eu.y - sup.alvo.y];
      if (sai !== 'nada') {
        decidir(t, 'fugir-da-fera', 'a marca do golpe está no chão');
        if (sai === 'pula' && sup.etapa === 'arma' && sup.e > SUPREMA.arma - 0.12 && eu.jumpCd <= 0) return frame({ jump: true });
        const d = Math.hypot(ax, ay) || 1;
        return frame({}, norm(ax / d - (eu.x / R) * 0.5, ay / d - (eu.y / R) * 0.5));
      }
    } else sai = null;
    if (state.suprema?.slot === slot && state.suprema.etapa === 'caca' && state.suprema.espera <= 0 && Math.hypot(ele.x - state.suprema.x, ele.y - state.suprema.y) < SUPREMA.bote && rnd() < n.leitura * 0.25) return frame({ attack: true });

    // A arena é da fera do outro (D-198): quem lê bem corre em volta, a favor do vento, e responde ao tremor na hora.
    const amb = state.ambiente && state.ambiente.slot !== slot ? state.ambiente : null;
    if (amb && amb !== ambVisto) { ambVisto = amb; foge = rnd() < n.leitura; }
    if (amb && foge && ele.exposta < 0.2 && !ele.bote) {
      const G = AMBIENTE[amb.id];
      decidir(t, 'fugir-do-ambiente', G.sai);
      if (G.pulso?.sobe && amb.pulso < 0.12 && eu.jumpCd <= 0 && eu.air <= 0) return frame({ jump: true });
      const r = Math.hypot(eu.x, eu.y) || 1;
      const s = G.roda ? ele.dir : eu.dir;
      const radial = r < 0.5 * R ? 0.5 : r > 0.68 * R ? -0.6 : 0;
      return frame({}, norm((-eu.y / r) * s + (eu.x / r) * radial, (eu.x / r) * s + (eu.y / r) * radial));
    }
    if (intencao === 'fugir-do-ambiente') intencao = 'andar';

    if (t >= proximaOlhada) {
      proximaOlhada = t + n.reacao * (0.7 + 0.6 * rnd());

      // O outro se abriu: punir com a rápida, a única que chega a tempo.
      // Repetida, ela sai manjada (O-82): com tempo de sobra, cai em cima ou segura até a cheia; tudo gasto, quase sempre guarda.
      if (ele.exposta > 0.2 && ele.state === 'active' && dist < ALCANCE.pune && eu.dashCd <= 0 && eu.folego > ESTRATEGIA.custo.rapida && rnd() < 0.4 + 0.6 * n.leitura) {
        const [usa, vale] = [
          ['rapida', frescor(eu, 'rapida')],
          ['pisao', ele.exposta > 0.45 && dist < ALCANCE.pisa && eu.jumpCd <= 0 && eu.folego > ESTRATEGIA.custo.pulo ? 0.95 * frescor(eu, 'pisao') : 0],
          ['cheia', ele.exposta > 0.8 && eu.folego > ESTRATEGIA.custo.cheia ? 0.9 * frescor(eu, 'cheia') : 0],
        ].sort((x, y) => y[1] - x[1])[0];
        if (dist > ALCANCE.certeiro && usa !== 'cheia' && ele.exposta > 0.35 && vale > 0.7) { // de longe quatro em cinco erravam: primeiro encosta
          buscaAte = t + Math.min(1.2, ele.exposta + 0.3);
          buscaCheia = false;
          if (intencao !== 'buscar') decidir(t, 'buscar', `oponente exposto a ${Math.round(dist)} mm: chegar perto antes`);
        } else if (vale > 0.7 || rnd() < 0.12) {
          decidir(t, 'punir', `oponente exposto por ${ele.exposta.toFixed(1)} s: ${usa}`);
          if (usa !== 'pisao') return investida(usa === 'cheia' ? TICKS_DA_CHEIA : 4);
          plano = [frame({ jump: true }, ate), ...Array.from({ length: 16 }, () => frame({}, ate))];
          return plano.shift();
        }
      }
      // Poderes do elemento (D-177, D-182): o que serve para a distância e o momento, sem repetir os últimos.
      if ((!eu.poder || eu.poder.t > 0.8) && t > 3 && nivelNum > 1 && ele.state === 'active' && !eu.cansada && impedeArsenal(eu) === null && rnd() < querPoder(eu, ele, t) * n.ousadia) {
        const serve = { perto: dist < 0.42 * R, longe: dist > 0.3 * R, todos: true, defesa: ameaca || eu.spin < ele.spin - 0.08, fraca: eu.spin < 0.4 };
        const opcoes = arsenalDe(state, eu).filter((x) => serve[x.serve] && !usados.includes(x.i));
        const x = opcoes[Math.floor(rnd() * opcoes.length)];
        if (x) {
          usados = [...usados, x.i].slice(-5);
          ultimoPoder = t;
          if (!eu.poder) poupa = rnd() < 0.85; // decide de novo: juntar a barra para a fera ou gastar em poderes
          decidir(t, 'arsenal', `${x.nome}: ${x.faz}`);
          return { ...frame({}, ate), arsenal: x.i };
        }
      }
      // Golpe por comando (D-143), com a barra que sobra depois da fera (ou no aperto): o que serve para esta distância.
      if (!respirando && eu.exposta <= 0 && ele.state === 'active' && (t > golpeAte || (indefesa(state, ele) && t > golpeAte - 4)) && (eu.poder || eu.spin < 0.2) && // sem a fera, gastar a barra aqui só a atrasa (D-186)
         rnd() < (indefesa(state, ele) ? 1.3 : 0.25) * n.leitura) { // espera a abertura: é nela que o golpe prende inteiro (D-261)
        const i = golpesDe(state, eu).findIndex((g) => g.papel !== 'principal' && impedimento(eu, g) === null && SERVE[g.forma]?.({ dist, eu, ameaca }));
        if (i >= 0) {
          golpeAte = t + 7; // o mesmo golpe sem parar cansa quem vê e fica manjado (O-28)
          decidir(t, 'golpe', `${golpesDe(state, eu)[i].nome}: ${Math.round(dist)} mm do oponente`);
          return { ...frame({}, ate), golpe: i };
        }
      }
      // Fôlego no fim: atacar cansado só abre a própria guarda. No silêncio, com a outra também cansada, basta metade.
      const calado = t - ultimoForte > SILENCIO.espera && !ameaca;
      if (eu.folego < 0.22) respirando = true;
      else if (eu.folego > (calado && ele.folego < 0.6 ? 0.36 : 0.55)) respirando = false;
      const minhaVez = eu.folego > ele.folego + 0.02 || (Math.abs(eu.folego - ele.folego) <= 0.02 && slot === Math.floor(t / 3) % 2);
      if (calado && minhaVez && !respirando && eu.exposta <= 0 && ele.state === 'active' && !eu.guard && eu.attackCharge <= 0 && intencao !== 'buscar' && rnd() < 0.4 + 0.6 * n.ousadia) {
        buscaCheia = n.leitura >= 0.4 && eu.folego > ESTRATEGIA.custo.cheia + 0.1 && frescor(eu, 'cheia') > ESTRATEGIA.avisaManjado && rnd() < n.precisao;
        buscaAte = t + SILENCIO.dura + (buscaCheia ? 0.6 : 0);
        decidir(t, 'buscar', `${(t - ultimoForte).toFixed(0)} s sem pancada: ir atrás`);
      }
      // Ler o que o outro está fazendo agora e o que ele costuma fazer.
      if (!respirando && eu.exposta <= 0 && ele.state === 'active' && rnd() < n.leitura) {
        if (ele.guard && dist < ALCANCE.pisa && eu.jumpCd <= 0) {
          decidir(t, 'pisar', 'oponente de guarda: cair em cima');
          plano = [frame({ jump: true }, ate), ...Array.from({ length: 16 }, () => frame({}, ate))]; // segura o rumo até cair: é o que monta (D-151)
          return plano.shift();
        }
        if (ele.attackCharge > ESTRATEGIA.interrompe && dist < ALCANCE.investida && eu.dashCd <= 0 && rnd() < frescor(eu, 'rapida') ** 2) {
          decidir(t, 'interromper', 'oponente carregando: rápida antes de ele soltar');
          return investida(4);
        }
        if (dist < ALCANCE.pisa && eu.jumpCd <= 0 && costuma('guarda') > 0.3 && rnd() < 0.3 * frescor(eu, 'pisao')) {
          decidir(t, 'pisar', 'oponente vive de guarda');
          plano = [frame({ jump: true }, ate), ...Array.from({ length: 16 }, () => frame({}, ate))]; // segura o rumo até cair: é o que monta (D-151)
          return plano.shift();
        }
        // Quem esquiva, apara ou interrompe muito sofre com a rápida; e ela também serve quando a cheia está manjada.
        const cheia = frescor(eu, 'cheia') * (1 - costuma('esquiva') - 0.5 * costuma('rapida'));
        const rapida = 0.75 * frescor(eu, 'rapida');
        if (rapida > cheia && eu.attackCharge < 0.2 && dist < ALCANCE.investida && eu.dashCd <= 0 && rnd() < 0.35 * n.ousadia) {
          decidir(t, 'beliscar', 'cheia manjada ou fácil de ler: rápida');
          return investida(6);
        }
      }

      // Fera bit: barra cheia, no melhor momento do tipo; com ela fora, o ataque especial na primeira chance.
      const fera = eu.effects.find((e) => e.fx === 'fera');
      if (prontaParaSuprema(state, eu) ? dist < 900 || rnd() < 0.05 || (esperaSuprema += 1) > 12 : state.suprema ? false : fera ? !eu.superUsed && fera.t < FERA.seconds - 8 : eu.special >= 1) {
        const bom = eu.tipo === 'attack' ? dist < ALCANCE.fera : eu.tipo === 'stamina' ? eu.spin < 0.55 : eu.tipo === 'defense' ? ameaca || eu.spin < 0.5 : dist < ALCANCE.ameaca;
        cheiaDesde ??= t;
        if (bom || rnd() < 0.06 || (!fera && t - cheiaDesde > 8) || // guardar para sempre é perder a fera (O-105)
           prontaParaSuprema(state, eu) || (fera && fera.t < 2) || state.silencio > CALMARIA.de) { // ninguém solta nada há muito tempo: não guarda mais (O-135)
          cheiaDesde = null;
          if (fera) decidir(t, 'super', 'fera fora: hora do ataque especial');
          else decidir(t, 'fera', eu.tipo === 'attack' ? 'barra cheia e o oponente perto' : 'barra cheia no momento do tipo');
          plano = [frame({ jump: true, dodge: true }), frame({ jump: true, dodge: true }), frame()];
          return plano.shift();
        }
      }
      // Engine Gear (D-191): com a outra na cola, reverte e bate de frente nela; sem isso, só no aperto.
      const vo = Math.hypot(ele.vx, ele.vy);
      const naCola = ele.state === 'active' && dist < 0.4 * R && vo > 250 && (ele.vx * dx + ele.vy * dy) / (vo * dist) < -0.6 && (eu.vx * dx + eu.vy * dy) < 0;
      if (eu.engineGear && eu.egCd <= 0 && t > 5 && ((naCola && rnd() < 0.7 * n.leitura) || eu.spin < 0.3 || (molaNaHora(eu) && eu.spin < 0.65 && ele.state === 'active' && dist < 0.6 * R && rnd() < 0.25 * n.leitura))) {
        decidir(t, 'engine-gear', naCola ? 'ele vem na minha cola: reverter e bater' : eu.spin < 0.3 ? 'giro abaixo de 30%' : 'a trava da mola abriu: agora ela rende mais');
        plano = [frame({ attack: true, defend: true }), frame({ attack: true, defend: true }), frame()];
        return plano.shift();
      }
      // Dranzer V2 (D-254): antecipa a ponta de ataque quando o outro está quase parando e uma pressão decide.
      if (podeSoltarPonta(eu) && ele.spin < 0.35 && eu.spin > ele.spin && rnd() < 0.2 * n.leitura) {
        decidir(t, 'ponta', 'ele está quase parando: recolher a ponta e atacar');
        plano = [frame({ attack: true, defend: true }), frame({ attack: true, defend: true }), frame()];
        return plano.shift();
      }
      // Defesa: alguém vem com investida carregada e o escudo aguenta.
      if (ameaca && eu.shield > 0.3 && !eu.shieldBroken && rnd() < n.defesa) {
        decidir(t, 'defender', `investida do oponente a ${Math.round(dist)} mm, escudo em ${Math.round(eu.shield * 100)}%`);
      } else if (ameaca && (eu.shieldBroken || eu.shield <= 0.3) && eu.dodgeCd <= 0 && rnd() < n.defesa) {
        decidir(t, 'esquivar', 'investida chegando e escudo quebrado');
        plano = [frame({ dodge: true }, praDentro(eu, norm(-dy, dx))), frame()];
        return plano.shift();
      } else if (respirando) {
        decidir(t, 'respirar', `fôlego em ${Math.round(eu.folego * 100)}%`);
      } else if (intencao === 'buscar') { // já decidiu: vai até o fim
      } else if (eu.tipo === 'stamina' && dist < ALCANCE.esquiva && eu.dodgeCd <= 0 && ele.dashCd <= 0 && rnd() < 0.12 * n.defesa) {
        decidir(t, 'esquivar', 'resistência foge do contato');
        plano = [frame({ dodge: true }, praDentro(eu, norm(-dy, dx))), frame()];
        return plano.shift();
      } else if (eu.tipo === 'attack' && eu.embalo.valor < 1 && (intencao === 'embalar' ? t < embalaAte : t > embalaAte + 5 && rnd() < 0.35 * n.ousadia)) {
        // No máximo 5 s seguidos: correr em volta o tempo todo entrega a luta (D-142).
        if (intencao !== 'embalar') embalaAte = t + 5;
        // Voltas para acumular velocidade (D-138); com o embalo cheio, mergulha.
        decidir(t, 'embalar', 'correr em volta para ganhar velocidade');
      } else if (eu.embalo.valor >= 1 && ele.state === 'active') {
        if (intencao !== 'mergulhar') soltarNoEstalo = rnd() < n.precisao;
        decidir(t, 'mergulhar', 'embalo cheio: atacar antes que as voltas joguem para fora');
      } else if (eu.dashCd <= 0 && (eu.tipo === 'attack' || eu.tipo === 'balance' || rnd() < 0.3 * n.ousadia) && dist < ALCANCE.investida && ele.state === 'active' && rnd() < frescor(eu, 'cheia') ** 1.5) { // manjada, segura a mão (O-37)
        // Investida: carrega; solta no estalo se a precisão do nível deixar, e de preferência para fora.
        // Sorteia uma vez por carga: sorteando a cada olhada, quem olha mais (nível alto) desistia mais do estalo.
        if (intencao !== 'carregar') {
          cargaLonge = 0;
          soltarNoEstalo = rnd() < n.precisao && paraFora > (frescor(eu, 'cheia') > 0.7 ? -0.3 : 0.5) - 0.6 * n.leitura; // manjada, a carga inteira só entrega o golpe
          cargaSemEstalo = 0.55 + 0.4 * rnd();
        }
        decidir(t, 'carregar', soltarNoEstalo ? 'oponente perto e entre mim e a borda: mirar o crítico' : 'oponente perto: investida');
      } else if (intencao === 'defender' && !ameaca) {
        decidir(t, 'orbitar', 'ameaça passou');
      } else if (intencao !== 'carregar' && (intencao !== 'andar' || (t > jeitoAte && !(jeito === 'voltas' && eu.embalo.volta > 3.2)))) escolherJeito(eu, ele, t);
    }

    // Acelera (D-149) para chegar na pancada, com giro para gastar; os níveis de baixo quase não usam.
    const acelerar = nivelNum > 1 && eu.spin > 0.3 && !eu.cansada && dist > 0.2 * R;

    // Execução da intenção atual.
    if (intencao === 'buscar') {
      if (t > buscaAte || t - ultimoForte < 0.3 || eu.exposta > 0 || eu.cansada) intencao = 'andar';
      else {
        const p = encontro(eu, ele);
        const m = norm(p.x - eu.x, p.y - eu.y);
        if (buscaCheia && eu.dashCd <= 0) {
          const estalo = eu.attackCharge >= 1 && (eu.perfectWindow <= 0.06 || dist < ALCANCE.certeiro);
          if (estalo) buscaCheia = false;
          return frame({ acelera: acelerar, attack: !estalo }, m);
        }
        return frame({ acelera: acelerar, attack: dist < SILENCIO.bote * R && eu.dashCd <= 0 && eu.attackCharge < 0.2 }, m);
      }
    }
    if (intencao === 'defender') {
      // Não deixa o escudo quebrar: abaixa antes (quebrado, ele demora a voltar).
      if (eu.shield < 0.35 || eu.shieldBroken) {
        decidir(t, 'orbitar', `escudo em ${Math.round(eu.shield * 100)}%: poupar`);
        return frame();
      }
      return frame({ defend: true }, norm(-eu.x, -eu.y));
    }
    if (intencao === 'carregar') {
      const cheia = eu.attackCharge >= 1;
      // Sem mirar o crítico, solta antes de encher (como quem não espera o estalo); mirando, no estalo.
      const solta = soltarNoEstalo ? cheia && eu.perfectWindow > 0 && eu.perfectWindow < 0.06 : eu.attackCharge >= cargaSemEstalo && (dist < ALCANCE.certeiro * 1.3 || (cargaLonge += DT) > 1.2); // carregada, ainda chega mais perto
      // Desiste se o oponente foi para longe antes de a carga encher.
      if (!cheia && dist > ALCANCE.desiste && eu.embalo.valor < 0.9) {
        decidir(t, 'orbitar', 'oponente fugiu antes da carga');
        return frame();
      }
      if (solta) {
        decidir(t, 'investir', soltarNoEstalo ? 'soltou no estalo' : 'carga cheia');
        intencao = 'orbitar';
        const erro = (rnd() - 0.5) * 2 * n.mira;
        const alvo = encontro(eu, ele, 1.1 * PHYSICS.maxSpeed);
        const a = Math.atan2(alvo.y - eu.y, alvo.x - eu.x) + erro;
        return frame({}, { x: Math.cos(a) * 0.3, y: Math.sin(a) * 0.3 });
      }
      // Enquanto carrega, se posiciona por dentro do oponente (para o empurrão sair para fora).
      const atras = norm(eu.x - ele.x * 0.6, eu.y - ele.y * 0.6);
      return frame({ attack: true }, { x: -atras.x * 0.4, y: -atras.y * 0.4 });
    }
    // Errou o mergulho e sobe reto para a borda: puxa de volta, senão sai pela parede.
    const raio = Math.hypot(eu.x, eu.y) || 1;
    const subindo = (eu.x * eu.vx + eu.y * eu.vy) / raio;
    if ((intencao === 'mergulhar' || intencao === 'embalar') && raio > 0.35 * R && subindo > 0.55 * PHYSICS.maxSpeed && (dx * eu.x + dy * eu.y) / raio < 0.2 * R) {
      return frame({ attack: eu.attackCharge > 0 && eu.attackCharge < 1 }, norm(-eu.x, -eu.y));
    }
    if (intencao === 'mergulhar') {
      // Desce com tudo no oponente, mirando onde ele vai estar; solta a carga já perto dele.
      const alvo = encontro(eu, ele);
      const a = Math.atan2(alvo.y - eu.y, alvo.x - eu.x) + (rnd() - 0.5) * n.mira;
      const m = { x: Math.cos(a), y: Math.sin(a) };
      if (eu.embalo.valor < 1) decidir(t, 'orbitar', 'embalo gasto na pancada');
      const solta = eu.attackCharge >= 1 && dist < ALCANCE.ameaca && (soltarNoEstalo ? eu.perfectWindow > 0 : eu.perfectWindow <= 0); // quem não mira o estalo solta depois dele
      return frame({ attack: eu.dashCd <= 0 && !solta, acelera: acelerar }, m);
    }
    if (state.zona && ['embalar', 'orbitar', 'rondar', 'respirar', 'investir'].includes(intencao)) {
      const vai = irParaZona(eu, ele, state.zona);
      if (vai) return vai;
    }
    if (intencao === 'embalar') {
      const r = Math.hypot(eu.x, eu.y) || 1;
      const v = Math.hypot(eu.vx, eu.vy) || 1;
      const sentido = eu.dir;
      const radial = r < 0.55 * R ? 0.4 : r > 0.75 * R ? -0.6 : 0;
      return frame({ attack: eu.embalo.valor > 0.6 && eu.dashCd <= 0 }, { x: (-eu.y / r) * sentido * 0.7 + (eu.x / r) * radial + (eu.vx / v) * 0.1, y: (eu.x / r) * sentido * 0.7 + (eu.y / r) * radial + (eu.vy / v) * 0.1 });
    }
    if (intencao === 'andar') return andar(eu, ele, dist, acelerar, state.zona);
    if (intencao === 'respirar' && CASA[eu.tipo] === 'centro' && !(eu.solta > 0.8)) return frame({}, norm(-eu.x - eu.vx * 0.12, -eu.y - eu.vy * 0.12)); // respira no centro, onde tem vantagem (D-190)
    if (intencao === 'respirar' && eu.tipo === 'attack') { jeito = 'voltas'; return andar(eu, ele, dist, false); } // a de ataque recua correndo, nunca parada (D-192)
    if (intencao === 'respirar' && dist < ALCANCE.esquiva) return frame({}, { x: -ate.x * 0.7, y: -ate.y * 0.7 });
    if (intencao === 'rondar') {
      // Ataque: sobe a rampa e corre em volta, perto da borda, longe dos bolsos.
      const r = Math.hypot(eu.x, eu.y) || 1;
      const ang = Math.atan2(eu.y, eu.x);
      const perigo = POCKETS.some((p) => Math.abs(Math.atan2(Math.sin(ang - p), Math.cos(ang - p))) < 0.4) && r > 0.6 * R;
      const tang = norm(-eu.y * eu.dir, eu.x * eu.dir);
      const radial = r < 0.4 * R ? 0.5 : perigo || r > 0.62 * R ? -0.7 : 0;
      return frame({}, { x: tang.x * 0.5 + (eu.x / r) * radial, y: tang.y * 0.5 + (eu.y / r) * radial });
    }
    // Defesa, resistência e equilíbrio: volta para o fundo, onde a tigela segura a bey.
    const r = Math.hypot(eu.x, eu.y);
    if (r > 0.25 * R) {
      const c = norm(-eu.x, -eu.y);
      return frame({}, { x: c.x * 0.6, y: c.y * 0.6 });
    }
    return frame();
  }

  const visto = { golpe: null, guarda: false }; // o golpe do outro que está vindo (D-253)
  // Golpe gasto não sai de novo (O-89): com a rápida manjada, segura até a cheia; com as duas, guarda para depois.
  function agir(state) {
    const f = pensar(state);
    const [eu, ele] = [state.beys[slot], state.beys[1 - slot]];
    // Golpe que prende vem vindo (D-253): quem lê levanta a guarda antes de ele pegar, e a guarda impede o castigo.
    if (ele.golpe !== visto.golpe) Object.assign(visto, { golpe: ele.golpe, guarda: Boolean(ele.golpe?.castigo) && n.leitura > 0 && rnd() < 1.2 * n.leitura });
    if (visto.guarda && !eu.castigo && f?.held && state.phase === 'battle' && !state.duelo && !state.disputa && !state.suprema && eu.shield > 0.3 && ele.golpe.t > n.reacao && ele.golpe.t < n.reacao + 1.4) return frame({ defend: true });
    // Indo forte para o paredão (D-262): quem lê volta dele em cima do outro.
    if (state.extras?.paredao && n.leitura >= 0.4 && f?.held && !f.held.defend && !(eu.paredaoEspera > 0) && Math.hypot(eu.x, eu.y) > 0.78 * R && eu.x * eu.vx + eu.y * eu.vy > PAREDAO.forte * PHYSICS.maxSpeed * Math.hypot(eu.x, eu.y)) return { ...f, move: norm(ele.x - eu.x, ele.y - eu.y) };
    // Presa no golpe do outro (D-253): quem lê bem demora menos para puxar o direcional para longe.
    if (eu.castigo?.prende && f?.held) return eu.castigo.t > 0.9 - 0.8 * n.leitura ? frame({}, norm(eu.x - ele.x, eu.y - ele.y)) : frame();
    if (n.leitura < 0.4 || state.phase !== 'battle' || state.duelo || state.disputa || state.suprema || !f?.held || ele.exposta > 0.2) return f;
    const velha = (tipo) => frescor(eu, tipo) <= ESTRATEGIA.avisaManjado;
    if (f.held.attack && eu.attackCharge <= 0 && velha('rapida') && velha('cheia')) return { ...f, held: { ...f.held, attack: false } };
    if (!f.held.attack && eu.attackCharge > 0 && eu.attackCharge < ESTRATEGIA.cargaCheia && velha('rapida') && !velha('cheia')) return { ...f, held: { ...f.held, attack: true } };
    return f;
  }

  return { slot, nivel, pensar: agir, log, get intencao() { return intencao; }, get jeito() { return jeito; } };
}

export const NIVEL_PADRAO = 3;
export const _internos = { PHYSICS };
