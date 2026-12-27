// IA da CPU (D-051). Pura e determinística: lê o estado da partida e devolve um InputFrame por tick,
// como um jogador com controle. Tem o próprio sorteio com semente (não mexe no da partida).
// Raciocínio: a cada "olhada" (o tempo de reação do nível) avalia a situação e escolhe uma intenção;
// entre olhadas, segue o plano. Cada decisão fica em `log` com o motivo, para o relatório CPU × CPU.
import { tecnicaDe } from './tecnicas-fera.js';
import { ARENA_RADIUS, DT, ESTRATEGIA, FERA, PHYSICS, POCKETS } from './constants.js';
import { frescor } from './estrategia.js';
import { golpesDe, impedimento } from './golpes.js';
import { cpuLaunchTilt } from './launch.js';

const R = ARENA_RADIUS;
// Alcances em fração da arena, para a CPU enxergar igual em qualquer tamanho (D-135).
const ALCANCE = { esquiva: 0.27 * R, fera: 0.49 * R, ameaca: 0.58 * R, investida: 0.73 * R, desiste: 0.93 * R, pune: 0.95 * R, pisa: 0.5 * R };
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

const VAZIO = { attack: false, defend: false, jump: false, dodge: false };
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
  function usarTecnica(state, eu, ele, t) {
    const mira = (x, y, k = 1) => { const m = norm(x, y); return { x: m.x * k, y: m.y * k }; };
    if (eu.voo) {
      const { voo } = eu;
      const [x, y] = [ele.x + ele.vx * 0.22 - voo.x, ele.y + ele.vy * 0.22 - voo.y];
      const longe = Math.hypot(x, y);
      const cai = voo.t > 0.9 + 0.9 * (1 - n.precisao) && longe < 40 + 130 * n.mira;
      return frame({ acelera: true, attack: cai }, longe > 12 ? mira(x + (rnd() - 0.5) * 160 * n.mira, y + (rnd() - 0.5) * 160 * n.mira, Math.min(1, longe / 90)) : undefined);
    }
    const G = eu.poder && tecnicaDe(state, eu);
    if (!G || nivelNum < 2 || eu.exposta > 0 || eu.cansada || eu.spin < 0.2 || !['parado', 'circulo'].includes(G.gesto)) return null;
    const dist = Math.hypot(ele.x - eu.x, ele.y - eu.y);
    if (t > gestoAte && !eu.poder.espera && dist > 0.25 * R && dist < 0.9 * R && rnd() < 0.02 * n.ousadia) gestoAte = t + G.carga + 0.9;
    if (eu.poder.furacao) gestoAte = t + 0.1;
    if (t > gestoAte || (eu.poder.espera && !eu.poder.furacao)) return null;
    decidir(t, 'tecnica-da-fera', 'segurar o acelerador e fazer o gesto da fera');
    return frame({ acelera: true }, G.gesto === 'circulo' ? mira(-eu.vy * eu.dir, eu.vx * eu.dir) : undefined);
  }

  let toque = false;
  let jaSoltou = false; // a fera desta rodada já saiu: a barra que voltar vai para as técnicas
  function pensar(state) {
    const eu = state.beys[slot];
    const ele = state.beys[1 - slot];
    const t = state.tick * DT;

    // Lançamento (D-135, D-138): marca o ângulo do tipo e confirma depois de um instante, como quem pensa.
    if (state.phase === 'launch') {
      if (state.countdown !== null || state.launch[slot].pronto) return frame();
      const move = { x: cpuLaunchTilt(eu.tipo) ? 1 : -1, y: 0 };
      return state.phaseTicks < CPU_ESCOLHE ? frame({}, move) : frame({ attack: true }, move, { attack: true });
    }
    if (state.phase !== 'battle' || eu.state !== 'active') return frame();

    // Disputa de força (D-154): percebe depois de um instante e toca no ritmo do nível.
    if (state.disputa) {
      const ritmo = 2.6 + 0.95 * nivelNum;
      toque = state.disputa.t > 1.1 - 0.17 * nivelNum && rnd() < 2 * ritmo * DT ? !toque : toque;
      return frame({ attack: toque });
    }
    observar(state, ele);
    if (eu.monta) return frame({}, { x: eu.dir, y: 0 }); // em cima: fica
    if (ele.monta && !plano.length && rnd() < 0.09 * n.leitura) { decidir(t, 'livrar-se', 'a outra está em cima'); plano = [frame({ dodge: true }, { x: 1, y: 0 }), frame()]; }
    if (ele.voo && ele.voo.fase !== 'cai' && ele.voo.t > 0.6 && rnd() < 0.5 + 0.5 * n.leitura) return frame({}, norm(eu.x - ele.voo.x - eu.x * 0.3, eu.y - ele.voo.y - eu.y * 0.3)); // foge da marca
    if (ele.voo?.fase === 'cai' && ele.voo.t < 0.04 && eu.dodgeCd <= 0 && rnd() < 0.55 * n.leitura) plano = [frame({ dodge: true }, { x: 1, y: 0 }), frame()];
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
      if (rnd() < n.defesa * (0.35 + 0.65 * n.leitura) && !eu.cansada && eu.exposta <= 0) {
        // Contra o pisão, só a esquiva; contra a rápida, só o aparo; contra a cheia, o que estiver menos manjado.
        const aparo = tipo === 'pisao' || eu.shieldBroken ? 0 : frescor(eu, 'aparo') * (eu.tipo === 'defense' ? 1.2 : 1);
        const esquiva = tipo === 'rapida' ? 0 : frescor(eu, 'esquiva') * (0.7 + 0.6 * rnd());
        const erro = (rnd() - 0.5) * 0.5 * (1 - n.leitura);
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
        plano = [frame({ dodge: true }, norm(-dy, dx)), frame()];
      }
      if (plano.length) return plano.shift();
    }

    if (t >= proximaOlhada) {
      proximaOlhada = t + n.reacao * (0.7 + 0.6 * rnd());

      // O outro se abriu: punir com a rápida, a única que chega a tempo.
      if (ele.exposta > 0.2 && ele.state === 'active' && dist < ALCANCE.pune && eu.dashCd <= 0 && eu.folego > ESTRATEGIA.custo.rapida && rnd() < 0.4 + 0.6 * n.leitura) {
        decidir(t, 'punir', `oponente exposto por ${ele.exposta.toFixed(1)} s`);
        return investida(4);
      }
      // Golpe por comando (D-143), com a barra que sobra depois da fera (ou no aperto): o que serve para esta distância.
      if (!respirando && eu.exposta <= 0 && ele.state === 'active' && (jaSoltou || eu.spin < 0.3) && rnd() < 0.35 * n.leitura) {
        const i = golpesDe(state, eu).findIndex((g) => g.papel !== 'principal' && impedimento(eu, g) === null && SERVE[g.forma]?.({ dist, eu, ameaca }));
        if (i >= 0) {
          decidir(t, 'golpe', `${golpesDe(state, eu)[i].nome}: ${Math.round(dist)} mm do oponente`);
          return { ...frame({}, ate), golpe: i };
        }
      }
      // Fôlego no fim: atacar cansado só abre a própria guarda.
      if (eu.folego < 0.22) respirando = true;
      else if (eu.folego > 0.55) respirando = false;
      // Ler o que o outro está fazendo agora e o que ele costuma fazer.
      if (!respirando && eu.exposta <= 0 && ele.state === 'active' && rnd() < n.leitura) {
        if (ele.guard && dist < ALCANCE.pisa && eu.jumpCd <= 0) {
          decidir(t, 'pisar', 'oponente de guarda: cair em cima');
          plano = [frame({ jump: true }, ate), frame({}, ate)];
          return plano.shift();
        }
        if (ele.attackCharge > ESTRATEGIA.interrompe && dist < ALCANCE.investida && eu.dashCd <= 0) {
          decidir(t, 'interromper', 'oponente carregando: rápida antes de ele soltar');
          return investida(4);
        }
        if (dist < ALCANCE.pisa && eu.jumpCd <= 0 && costuma('guarda') > 0.3 && rnd() < 0.3 * frescor(eu, 'pisao')) {
          decidir(t, 'pisar', 'oponente vive de guarda');
          plano = [frame({ jump: true }, ate), frame({}, ate)];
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
      if (fera ? !eu.superUsed && fera.t < FERA.seconds - 1 : eu.special >= 1) {
        const bom = eu.tipo === 'attack' ? dist < ALCANCE.fera : eu.tipo === 'stamina' ? eu.spin < 0.55 : eu.tipo === 'defense' ? ameaca || eu.spin < 0.5 : dist < ALCANCE.ameaca;
        if (bom || rnd() < 0.05 || (fera && fera.t < 2)) {
          if (fera) decidir(t, 'super', 'fera fora: hora do ataque especial');
          else decidir(t, 'fera', eu.tipo === 'attack' ? 'barra cheia e o oponente perto' : 'barra cheia no momento do tipo');
          plano = [frame({ jump: true, dodge: true }), frame({ jump: true, dodge: true }), frame()];
          return plano.shift();
        }
      }
      // Engine Gear: uma vez por rodada, quando o giro começa a cair ou para fechar uma luta.
      if (eu.engineGear && eu.egCd <= 0 && (eu.spin < 0.6 || (ele.spin < 0.35 && rnd() < n.ousadia))) {
        decidir(t, 'engine-gear', eu.spin < 0.6 ? 'giro abaixo de 60%' : 'oponente fraco, acelerar para fechar');
        plano = [frame({ attack: true, defend: true }), frame({ attack: true, defend: true }), frame()];
        return plano.shift();
      }
      // Defesa: alguém vem com investida carregada e o escudo aguenta.
      if (ameaca && eu.shield > 0.3 && !eu.shieldBroken && rnd() < n.defesa) {
        decidir(t, 'defender', `investida do oponente a ${Math.round(dist)} mm, escudo em ${Math.round(eu.shield * 100)}%`);
      } else if (ameaca && (eu.shieldBroken || eu.shield <= 0.3) && eu.dodgeCd <= 0 && rnd() < n.defesa) {
        decidir(t, 'esquivar', 'investida chegando e escudo quebrado');
        plano = [frame({ dodge: true }, norm(-dy, dx)), frame()];
        return plano.shift();
      } else if (respirando) {
        decidir(t, 'respirar', `fôlego em ${Math.round(eu.folego * 100)}%`);
      } else if (eu.tipo === 'stamina' && dist < ALCANCE.esquiva && eu.dodgeCd <= 0 && ele.dashCd <= 0 && rnd() < 0.12 * n.defesa) {
        decidir(t, 'esquivar', 'resistência foge do contato');
        plano = [frame({ dodge: true }, norm(-dy, dx)), frame()];
        return plano.shift();
      } else if (eu.tipo === 'attack' && eu.embalo.valor < 1 && (intencao === 'embalar' ? t < embalaAte : t > embalaAte + 5 && rnd() < 0.35 * n.ousadia)) {
        // No máximo 5 s seguidos: correr em volta o tempo todo entrega a luta (D-142).
        if (intencao !== 'embalar') embalaAte = t + 5;
        // Voltas para acumular velocidade (D-138); com o embalo cheio, mergulha.
        decidir(t, 'embalar', 'correr em volta para ganhar velocidade');
      } else if (eu.embalo.valor >= 1 && ele.state === 'active') {
        if (intencao !== 'mergulhar') soltarNoEstalo = rnd() < n.precisao;
        decidir(t, 'mergulhar', 'embalo cheio: atacar antes que as voltas joguem para fora');
      } else if (eu.dashCd <= 0 && (eu.tipo === 'attack' || eu.tipo === 'balance' || rnd() < 0.3 * n.ousadia) && dist < ALCANCE.investida && ele.state === 'active') {
        // Investida: carrega; solta no estalo se a precisão do nível deixar, e de preferência para fora.
        // Sorteia uma vez por carga: sorteando a cada olhada, quem olha mais (nível alto) desistia mais do estalo.
        if (intencao !== 'carregar') {
          soltarNoEstalo = rnd() < n.precisao && paraFora > (frescor(eu, 'cheia') > 0.7 ? -0.3 : 0.5); // manjada, a carga inteira só entrega o golpe
          cargaSemEstalo = 0.55 + 0.4 * rnd();
        }
        decidir(t, 'carregar', soltarNoEstalo ? 'oponente perto e entre mim e a borda: mirar o crítico' : 'oponente perto: investida');
      } else if (intencao === 'defender' && !ameaca) {
        decidir(t, 'orbitar', 'ameaça passou');
      } else if (intencao !== 'carregar') {
        decidir(t, eu.tipo === 'attack' ? 'rondar' : 'segurar-centro', eu.tipo === 'attack' ? 'correr por fora esperando a chance' : 'ficar no fundo da tigela');
      }
    }

    // Acelera (D-149) para chegar na pancada, com giro para gastar; os níveis de baixo quase não usam.
    const acelerar = nivelNum > 1 && eu.spin > 0.3 && !eu.cansada && dist > 0.2 * R;

    // Execução da intenção atual.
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
      const solta = soltarNoEstalo ? cheia && eu.perfectWindow > 0 && eu.perfectWindow < 0.06 : eu.attackCharge >= cargaSemEstalo;
      // Desiste se o oponente foi para longe antes de a carga encher.
      if (!cheia && dist > ALCANCE.desiste && eu.embalo.valor < 0.9) {
        decidir(t, 'orbitar', 'oponente fugiu antes da carga');
        return frame();
      }
      if (solta) {
        decidir(t, 'investir', soltarNoEstalo ? 'soltou no estalo' : 'carga cheia');
        intencao = 'orbitar';
        const erro = (rnd() - 0.5) * 2 * n.mira;
        const a = Math.atan2(dy, dx) + erro;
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
      const adiante = Math.min(0.35, dist / (Math.hypot(eu.vx, eu.vy) || 1));
      const a = Math.atan2(dy + ele.vy * adiante, dx + ele.vx * adiante) + (rnd() - 0.5) * n.mira;
      const m = { x: Math.cos(a), y: Math.sin(a) };
      if (eu.embalo.valor < 1) decidir(t, 'orbitar', 'embalo gasto na pancada');
      const solta = eu.attackCharge >= 1 && dist < ALCANCE.ameaca && (!soltarNoEstalo || eu.perfectWindow > 0);
      return frame({ attack: eu.dashCd <= 0 && !solta, acelera: acelerar }, m);
    }
    if (intencao === 'embalar') {
      const r = Math.hypot(eu.x, eu.y) || 1;
      const v = Math.hypot(eu.vx, eu.vy) || 1;
      const sentido = Math.sign(eu.x * eu.vy - eu.y * eu.vx) || eu.dir;
      const radial = r < 0.55 * R ? 0.4 : r > 0.75 * R ? -0.6 : 0;
      return frame({ attack: eu.embalo.valor > 0.6 && eu.dashCd <= 0 }, { x: (-eu.y / r) * sentido * 0.7 + (eu.x / r) * radial + (eu.vx / v) * 0.1, y: (eu.x / r) * sentido * 0.7 + (eu.y / r) * radial + (eu.vy / v) * 0.1 });
    }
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

  return { slot, nivel, pensar, log, get intencao() { return intencao; } };
}

export const NIVEL_PADRAO = 3;
export const _internos = { PHYSICS };
