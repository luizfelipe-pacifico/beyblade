// Aperta cada comando dentro da batalha de verdade (a janela `w` de um iframe) e confere o efeito na partida.
// Teclado: eventos de tecla. DualShock 4: dois controles simulados na Gamepad API. Não testa o aparelho físico
// (folga do analógico, vibração, Bluetooth).
import { KEYBOARD } from '@/input/frame';

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const DIR = { cima: ['up', 1, -1], baixo: ['down', 1, 1], esq: ['left', 0, -1], dir: ['right', 0, 1] };
const ACAO = { x: ['attack', 0], o: ['defend', 1], l1: ['jump', 4], r1: ['dodge', 5], options: ['pause', 9] };
const DUPLA = 'p1=tyson-granger&p2=kai-hiwatari&arena=arena-champions';

export const TIPOS = {
  teclado: { nome: 'Teclado, dois jogadores', query: DUPLA, aparelhos: ['auto', 'auto'], pads: 0, com: ['tecla0', 'tecla1'] },
  dualshock: { nome: 'Dois DualShock 4', query: DUPLA, aparelhos: ['auto', 'auto'], pads: 2, com: ['pad0', 'pad1'] },
  misto: { nome: 'P1 no teclado, P2 no único controle', query: DUPLA, aparelhos: ['teclado', 'auto'], pads: 1, com: ['tecla0', 'pad0'] },
  cpu: { nome: 'Contra a CPU, pelas setas', query: `${DUPLA}&cpu=2&modo=treino`, aparelhos: ['auto', 'auto'], pads: 0, com: ['tecla1', null] },
};

const novoPad = (index) => ({ index, id: 'DualShock 4 simulado', mapping: 'standard', connected: true, axes: [0.06, -0.05, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) });

export async function rodar(w, tipo, avisar) {
  const { pads: quantos, com } = TIPOS[tipo];
  const pads = Array.from({ length: quantos }, (_, i) => novoPad(i));
  Object.defineProperty(w.navigator, 'getGamepads', { configurable: true, value: () => [pads[0] ?? null, pads[1] ?? null, null, null] });
  for (let i = 0; i < 200 && !(w.__cena?.pronta && w.__batalha); i++) await espera(200);
  await espera(1500); // os primeiros quadros depois da carga são lentos e engoliriam um toque de 150 ms
  const s = () => w.__batalha;

  const aparelho = (qual) => {
    const n = Number(qual.at(-1));
    if (qual.startsWith('pad')) {
      return (bs, desce) => bs.forEach((b) => {
        if (DIR[b]) pads[n].axes[DIR[b][1]] = desce ? DIR[b][2] : 0;
        else pads[n].buttons[ACAO[b][1]] = { pressed: desce, value: Number(desce) };
      });
    }
    return (bs, desce) => bs.forEach((b) => {
      const code = DIR[b] ? KEYBOARD[n][DIR[b][0]] : KEYBOARD[n][ACAO[b][0]][0];
      w.dispatchEvent(new w.KeyboardEvent(desce ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }));
    });
  };
  const toque = async (ap, bs, ms = 150) => { ap(bs, true); await espera(ms); ap(bs, false); await espera(150); };
  const passo = async (nome, faz) => {
    avisar({ nome });
    await espera(350);
    let r;
    try { r = await faz(); } catch (e) { r = [false, String(e)]; }
    const [ok, nota = ''] = Array.isArray(r) ? r : [r];
    avisar({ nome, ok: Boolean(ok), nota });
    await espera(550);
  };
  const video = () => Boolean(w.document.querySelector('.especial-video'));
  // As duas longe uma da outra, sem nada em andamento.
  const zerar = () => {
    s().phaseTicks = 0;
    s().beys.forEach((b, i) => Object.assign(b, { x: i ? 260 : -260, y: 0, vx: 0, vy: 0, spin: 0.95, air: 0, jumpCd: 0, dodgeCd: 0, dashCd: 0, egCd: 0, attackCharge: 0, shield: 1, shieldBroken: false, special: 0, superUsed: false, effects: [], state: 'active' }));
  };
  const parada = async () => { const t = s().tick; await espera(400); return s().tick === t; };

  async function escolher(q, i, ap) {
    await passo(`${q}: → marca Inclinado`, async () => { await toque(ap, ['dir']); return s().launch[i].tilt === 1; });
    await passo(`${q}: ← marca Reto`, async () => { await toque(ap, ['esq']); return s().launch[i].tilt === 0; });
    await passo(`${q}: ✕ confirma`, async () => { await toque(ap, ['x']); return s().launch[i].pronto; });
  }

  async function lutar(q, i, ap) {
    const b = () => s().beys[i];
    // Compara lados opostos, para descontar a órbita da própria bey. A direção é a da tela, não a da arena.
    const andar = async (lado) => {
      zerar();
      const az = w.__cena.cam.azimute;
      ap([lado], true);
      await espera(550);
      const p = { x: b().x - (i ? 260 : -260), y: b().y };
      ap([lado], false);
      return { frente: p.x * Math.sin(az) - p.y * Math.cos(az), lado: p.x * Math.cos(az) + p.y * Math.sin(az) };
    };
    await passo(`${q}: mover para cima e para baixo`, async () => { const [a, c] = [await andar('cima'), await andar('baixo')]; return [a.frente - c.frente > 25, `${Math.round(a.frente)} e ${Math.round(c.frente)} mm`]; });
    await passo(`${q}: mover para a direita e a esquerda`, async () => { const [a, c] = [await andar('dir'), await andar('esq')]; return [a.lado - c.lado > 25, `${Math.round(a.lado)} e ${Math.round(c.lado)} mm`]; });
    await passo(`${q}: segurar ✕ carrega, soltar investe`, async () => { zerar(); ap(['x'], true); await espera(700); const c = b().attackCharge; ap(['x'], false); await espera(120); return [c > 0.2 && b().dashCd > 0, `carga ${c.toFixed(2)}`]; });
    await passo(`${q}: ○ levanta e solta o escudo`, async () => { zerar(); ap(['o'], true); await espera(900); const g = b().guard; ap(['o'], false); await espera(150); return g && !b().guard; });
    await passo(`${q}: L1 pula`, async () => { zerar(); await toque(ap, ['l1']); return b().jumpCd > 0; });
    await passo(`${q}: R1 esquiva`, async () => { zerar(); await toque(ap, ['r1']); return b().dodgeCd > 0; });
    if (b().engineGear) await passo(`${q}: ✕ + ○ usa o Engine Gear`, async () => { zerar(); b().spin = 0.4; await toque(ap, ['x', 'o']); return b().egCd > 0; });
    await passo(`${q}: L1 + R1 sem barra cheia não faz nada`, async () => { zerar(); await toque(ap, ['l1', 'r1']); return !b().effects.length && !(b().jumpCd > 0) && !(b().dodgeCd > 0); });
    await passo(`${q}: L1 + R1 solta a fera em espírito`, async () => { zerar(); b().special = 1; await toque(ap, ['l1', 'r1']); const f = b().effects.some((e) => e.fx === 'fera'); await espera(1200); return f; });
    await passo(`${q}: L1 + R1 de novo passa o vídeo e a luta espera`, async () => { await toque(ap, ['l1', 'r1']); await espera(600); return video() && (await parada()); });
    await passo(`${q}: ✕ pula o vídeo e o golpe sai`, async () => { await toque(ap, ['x']); await espera(250); return !video() && !(await parada()); });
    await passo(`${q}: Options pausa`, async () => { await toque(ap, ['options']); return parada(); });
    await passo(`${q}: na pausa, ↓ e ✕ trocam o aparelho sem mouse`, async () => {
      const texto = () => w.document.activeElement?.textContent ?? '';
      for (let k = 0; k < 6 && !/Joga com/.test(texto()); k++) await toque(ap, ['baixo']);
      const antes = texto();
      await toque(ap, ['x']);
      const depois = texto();
      for (let k = 0; k < 2; k++) await toque(ap, ['x']); // volta para o que estava
      return [antes !== depois && texto() === antes, `${antes.slice(0, 24)} → ${depois.slice(0, 24)}`];
    });
    await passo(`${q}: Options continua`, async () => { await toque(ap, ['options']); return !(await parada()); });
  }

  const jogadores = com.map((c, i) => c && { q: `P${i + 1}`, i, ap: aparelho(c) }).filter(Boolean);
  for (const j of jogadores) await escolher(j.q, j.i, j.ap);
  await passo('3, 2, 1, Let it rip corre sozinho, no giro máximo', async () => { for (let k = 0; k < 80 && s().phase !== 'battle'; k++) await espera(100); return s().phase === 'battle' && s().beys.every((b) => b.spin > 0.9); });
  for (const j of jogadores) await lutar(j.q, j.i, j.ap);
  if (quantos) await passo('tirar o controle no meio da luta pausa', async () => { zerar(); pads.length = 0; w.dispatchEvent(new w.Event('gamepaddisconnected')); await espera(250); return parada(); });
}
