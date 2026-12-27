// O boneco do treino (D-164): faz uma coisa só, sempre igual, para quem treina repetir a resposta. Puro, como a CPU:
// lê o estado e devolve um InputFrame por tick.
import { createCpu } from './ai.js';
import { ARENA_RADIUS, DT, ESTRATEGIA } from './constants.js';

export const BONECO = {
  parado: { nome: 'Fica parado', dica: 'Para aprender os golpes e os combos' },
  anda: { nome: 'Anda em volta', dica: 'Para acertar um alvo que se mexe' },
  defende: { nome: 'Defende', dica: 'Fica de guarda. Pise em cima para quebrar' },
  apara: { nome: 'Apara', dica: 'Levanta a guarda na hora do choque. Engane com o pisão ou a carregada' },
  esquiva: { nome: 'Esquiva', dica: 'Foge da investida na hora certa. A rápida pega antes' },
  pula: { nome: 'Pula', dica: 'Salta sem parar. Acerte quando ela cair' },
  rapida: { nome: 'Ataque rápido', dica: 'Investe com um toque. Treine o aparo' },
  cheia: { nome: 'Ataque carregado', dica: 'Carrega e solta. Esquive ou interrompa com a rápida' },
  pisao: { nome: 'Pisão', dica: 'Cai em cima de você. Só a esquiva resolve' },
  gravacao: { nome: 'Repete a gravação', dica: 'Refaz o que você gravou, em repetição' },
  cpu: { nome: 'Luta de verdade', dica: 'Joga como a CPU, no nível escolhido' },
};
export const MAX_GRAVACAO = 600; // ticks: 10 s
const PAUSA = 60; // ticks entre uma repetição e outra
const NEUTRO = { move: { x: 0, y: 0 }, held: {}, pressed: {} };
const f = (held = {}, move = { x: 0, y: 0 }) => ({ move, held, pressed: {} });
const norm = (x, y) => { const m = Math.hypot(x, y) || 1; return { x: x / m, y: y / m }; };

export function criarBoneco({ slot = 1, modo = 'parado', nivel = 3, seed = 1, gravacao = [] } = {}) {
  const cpu = modo === 'cpu' ? createCpu({ slot, nivel, seed }) : null;
  let plano = [];
  let espera = 90; // ticks: quem treina se ajeita antes do primeiro golpe
  let visto = null;
  let k = 0;

  function pensar(state) {
    const eu = state.beys[slot];
    const ele = state.beys[1 - slot];
    if (cpu) return cpu.pensar(state);
    if (state.phase !== 'battle' || eu.state !== 'active') { k = 0; return NEUTRO; }
    if (modo === 'gravacao') {
      if (!gravacao.length) return NEUTRO;
      const i = k++ % (gravacao.length + PAUSA);
      return gravacao[i] ?? NEUTRO;
    }
    if (plano.length) return plano.shift();
    const dx = ele.x - eu.x;
    const dy = ele.y - eu.y;
    const dist = Math.hypot(dx, dy);
    const ate = norm(dx, dy);
    const volta = f({}, norm(-eu.y - eu.x * 0.4, eu.x - eu.y * 0.4));
    espera--;
    switch (modo) {
      case 'anda': return volta;
      case 'defende': return f({ defend: true });
      case 'pula':
        if (espera > 0) return NEUTRO;
        espera = 70;
        return f({ jump: true });
      case 'apara':
      case 'esquiva': {
        if (!ele.bote) { visto = null; return NEUTRO; }
        if (visto === ele.bote) return NEUTRO;
        const chega = -((ele.vx - eu.vx) * ate.x + (ele.vy - eu.vy) * ate.y);
        const falta = ele.bote.tipo === 'pisao' ? ele.air : chega > 100 ? Math.max(0, dist - eu.r - ele.r) / chega : 9;
        if (falta > (modo === 'apara' ? 0.09 : 0.13)) return NEUTRO; // a janela do aparo encolhe quando ele se repete
        visto = ele.bote;
        if (modo === 'esquiva') return f({ dodge: true }, norm(-dy, dx));
        plano = Array.from({ length: 16 }, () => f({ defend: true }));
        return plano.shift();
      }
      case 'rapida':
      case 'cheia':
      case 'pisao': {
        if (espera > 0) return NEUTRO;
        const alcance = ({ pisao: 0.45, rapida: 0.85 }[modo] ?? 0.7) * ARENA_RADIUS;
        if (dist > alcance) return f({}, ate);
        espera = 130;
        if (modo === 'pisao') { plano = [f({}, ate)]; return f({ jump: true }, ate); }
        const segura = modo === 'rapida' ? 4 : Math.ceil((ESTRATEGIA.cargaCheia + 0.12) / DT);
        plano = [...Array.from({ length: segura - 1 }, () => f({ attack: true })), NEUTRO];
        return f({ attack: true });
      }
      default: return NEUTRO;
    }
  }
  return { pensar };
}

// Só o que a simulação lê, para a gravação não guardar referência a nada da tela.
export const quadroDaGravacao = (x) => structuredClone({ move: x.move, held: x.held, pressed: x.pressed, gesto: x.gesto });
