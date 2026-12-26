// Lançamento automático (D-135, docs/jogo/LAUNCH.md). Puro e em ticks de 60 Hz.
// Cada jogador escolhe só Reto ou Inclinado e confirma; a contagem 3-2-1 corre sozinha e as duas beys saem
// com o giro máximo. Quem decide a rodada é a batalha.

export const LAUNCH = {
  chooseTicks: 600, // tempo para escolher; depois vale o que estiver marcado
  countTicks: 180, // 3, 2, 1
  tiltDegrees: 18, // do lançador inclinado, bico para baixo (15 a 20 por pedido do usuário)
  spin: 1, // o máximo, igual para todos
};

const LIMIAR = 0.5; // do analógico, para um toque leve não trocar a escolha

export const createLaunch = ({ pronto = false } = {}) => ({ tilt: 0, pronto });

// Um tick da escolha de um jogador: esquerda ou cima = reto, direita ou baixo = inclinado, ✕ confirma e ○ desfaz.
export function stepChoice(l, input) {
  if (l.pronto) {
    if (!input?.pressed?.defend) return [];
    l.pronto = false;
    return [{ type: 'launchUndo' }];
  }
  const events = [];
  const { x = 0, y = 0 } = input?.move ?? {};
  const eixo = Math.abs(x) >= Math.abs(y) ? x : y;
  if (Math.abs(eixo) >= LIMIAR) {
    const tilt = eixo > 0 ? 1 : 0;
    if (tilt !== l.tilt) events.push({ type: 'launchAngle', tilt });
    l.tilt = tilt;
  }
  if (input?.pressed?.attack) {
    l.pronto = true;
    events.push({ type: 'launchReady', tilt: l.tilt });
  }
  return events;
}

// Ângulo que a CPU escolhe pelo tipo: a de ataque abre em círculos para acumular embalo; a de equilíbrio mergulha
// (D-138). Defesa e resistência saem retas, porque a ponta delas já as leva para o fundo.
export const cpuLaunchTilt = (tipo) => (tipo === 'balance' ? 1 : 0);
