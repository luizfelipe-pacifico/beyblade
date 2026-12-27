// Aperta cada comando dentro da batalha de verdade (a janela `w` de um iframe) e confere o efeito na partida.
// Teclado: eventos de tecla. DualShock 4: dois controles simulados na Gamepad API. `aparelho`: um DualShock 4 criado
// no Linux, lido pelo navegador como o de verdade (só por `npm run testar:controles -- aparelho`).
import { golpesDaBey } from '@/content/golpes';
import { KEYBOARD } from '@/input/frame';

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const DIR = { cima: ['up', 1, -1], baixo: ['down', 1, 1], esq: ['left', 0, -1], dir: ['right', 0, 1] };
const ACAO = { x: ['attack', 0], o: ['defend', 1], l1: ['jump', 4], r1: ['dodge', 5], l2: ['tecnica', 6], options: ['pause', 9] };
const DUPLA = 'p1=tyson-granger&p2=kai-hiwatari&arena=arena-champions';

export const TIPOS = {
  teclado: { nome: 'Teclado, dois jogadores', query: DUPLA, aparelhos: ['auto', 'auto'], pads: 0, com: ['tecla0', 'tecla1'] },
  dualshock: { nome: 'Dois DualShock 4', query: DUPLA, aparelhos: ['auto', 'auto'], pads: 2, com: ['pad0', 'pad1'] },
  misto: { nome: 'P1 no teclado, P2 no único controle', query: DUPLA, aparelhos: ['teclado', 'auto'], pads: 1, com: ['tecla0', 'pad0'] },
  cpu: { nome: 'Contra a CPU, pelas setas', query: `${DUPLA}&cpu=2&modo=treino`, aparelhos: ['auto', 'auto'], pads: 0, com: ['tecla1', null] },
  aparelho: { nome: 'P2 no controle do sistema (só pelo terminal)', query: DUPLA, aparelhos: ['teclado', 'controle'], pads: 0, com: ['tecla0', 'real'] },
};

const novoPad = (index) => ({ index, id: 'DualShock 4 simulado', mapping: 'standard', connected: true, axes: [0.06, -0.05, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) });

export async function rodar(w, tipo, avisar) {
  const { pads: quantos, com } = TIPOS[tipo];
  const pads = Array.from({ length: quantos }, (_, i) => novoPad(i));
  if (tipo !== 'aparelho') Object.defineProperty(w.navigator, 'getGamepads', { configurable: true, value: () => [pads[0] ?? null, pads[1] ?? null, null, null] });
  for (let i = 0; i < 200 && !(w.__cena?.pronta && w.__batalha); i++) await espera(200);
  await espera(1500); // os primeiros quadros depois da carga são lentos e engoliriam um toque de 150 ms
  const s = () => w.__batalha;

  const aparelho = (qual) => {
    if (qual === 'real') return (bs, desce, direito) => console.log(`DS4 ${JSON.stringify({ bs, desce, direito: Boolean(direito) })}`); // quem aperta é scripts/testar-controles.cjs
    const n = Number(qual.at(-1));
    if (qual.startsWith('pad')) {
      // direito: a direção vai no segundo analógico
      return (bs, desce, direito) => bs.forEach((b) => {
        if (DIR[b]) pads[n].axes[DIR[b][1] + (direito ? 2 : 0)] = desce ? DIR[b][2] : 0;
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
    const tenta = async () => { let r; try { r = await faz(); } catch (e) { r = [false, String(e)]; } return Array.isArray(r) ? r : [r]; };
    let [ok, nota = ''] = await tenta();
    // A CPU joga de verdade e às vezes bate no meio do passo: uma segunda chance, dita no relatório.
    if (!ok && TIPOS[tipo].query.includes('cpu=')) { await espera(900); [ok, nota = ''] = await tenta(); nota = `${nota} (2ª tentativa)`.trim(); }
    avisar({ nome, ok: Boolean(ok), nota });
    await espera(550);
  };
  const video = () => Boolean(w.document.querySelector('.especial-video'));
  // As duas longe uma da outra, sem nada em andamento.
  const zerar = () => {
    s().phaseTicks = 0;
    // O que pode estar acontecendo na arena também para: zona, duelo, supremo, ambiente e disputa tomavam o comando do teste.
    Object.assign(s(), { zona: null, zonaEspera: 99, duelo: null, dueloEspera: 99, suprema: null, ambiente: null, fusao: null, disputa: null, disputaEspera: 99, fase: 0, faseEspera: 0 });
    s().beys.forEach((b, i) => Object.assign(b, { x: i ? 260 : -260, y: 0, vx: 0, vy: 0, spin: 0.95, air: 0, jumpCd: 0, dodgeCd: 0, dashCd: 0, egCd: 0, attackCharge: 0, shield: 1, shieldBroken: false, special: 0, superUsed: false, effects: [], state: 'active', folego: 1, cansada: false, exposta: 0, golpe: null, bote: null, voo: null, monta: null, alto: 0, bambo: 0, tropeco: 0, virada: 0, poder: null }));
  };
  // Num quadro lento a resposta demora; um toque perdido de verdade nunca chega.
  const esperarAte = async (cond, ms = 2000) => { for (let t = 0; t < ms; t += 50) { if (cond()) return true; await espera(50); } return false; };
  const parada = async () => { const t = s().tick; await espera(400); return s().tick === t; };

  async function escolher(q, i, ap) {
    await passo(`${q}: → marca Inclinado`, async () => { await toque(ap, ['dir']); return s().launch[i].tilt === 1; });
    await passo(`${q}: ← marca Reto`, async () => { await toque(ap, ['esq']); return s().launch[i].tilt === 0; });
    await passo(`${q}: ✕ confirma`, async () => { await toque(ap, ['x']); return esperarAte(() => s().launch[i].pronto); });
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
    await passo(`${q}: nada pula o vídeo, e no fim o golpe sai`, async () => { await toque(ap, ['x']); await toque(ap, ['options']); await espera(300); if (!video()) return [false, 'o botão tirou o vídeo']; if (!(await esperarAte(() => !video(), 12000))) return [false, 'o vídeo ficou']; const t = s().tick; return [await esperarAte(() => s().tick > t), 'a luta voltou']; });
    // Cada golpe da bey pelo comando: segura L2, faz as direções no analógico direito (ou nas teclas) e encerra (D-143).
    const FIM = { attack: 'x', jump: 'l1', defend: 'o' };
    for (const g of golpesDaBey(s().defs[i].id, b().tipo)) {
      await passo(`${q}: L2 + ${g.seq.join(' ')} + ${FIM[g.botao]} solta ${g.nome}`, async () => {
        zerar();
        Object.assign(b(), { special: 1, folego: 1, cansada: false, exposta: 0, golpe: null });
        if (g.papel === 'principal') b().effects.push({ t: 8, fx: 'fera' });
        ap(['l2'], true);
        await espera(120);
        const folha = w.document.querySelectorAll('.folha-linha').length;
        for (const d of g.seq) { ap([d], true, true); await espera(110); ap([d], false, true); await espera(60); }
        ap([FIM[g.botao]], true);
        await espera(120);
        const passaVideo = video();
        const saiu = b().golpe || passaVideo;
        ap([FIM[g.botao]], false);
        ap(['l2'], false);
        await espera(500);
        await esperarAte(() => !video(), 12000);
        await espera(900);
        return [Boolean(saiu) && folha > 0 && (g.papel === 'principal') === passaVideo, passaVideo ? 'com vídeo' : 'sem vídeo'];
      });
    }
    await passo(`${q}: Options pausa`, async () => { await toque(ap, ['options']); return parada(); });
    const foco = () => w.document.activeElement?.textContent ?? '';
    const ate = async (texto) => { for (let k = 0; k < 14 && !foco().includes(texto); k++) await toque(ap, ['baixo']); return foco().includes(texto); };
    await passo(`${q}: a pausa começa em Continuar e abre a lista de golpes`, async () => { const c = foco().includes('Continuar'); await ate('Lista de golpes'); await toque(ap, ['x']); return [c && w.document.querySelectorAll('.golpes-linha').length > 8, foco().slice(0, 30)]; });
    await passo(`${q}: ○ volta e as Configurações trocam o aparelho`, async () => {
      await toque(ap, ['o']);
      await ate('Configurações');
      await toque(ap, ['x']);
      await ate(`Jogador ${i + 1} joga com`);
      const antes = foco();
      await toque(ap, ['dir']);
      const depois = foco();
      await toque(ap, ['esq']);
      return [antes !== depois && foco() === antes, `${antes.slice(18)} → ${depois.slice(18)}`];
    });
    await passo(`${q}: Options continua`, async () => { await toque(ap, ['options']); return !(await parada()); });
  }

  if (tipo === 'aparelho') await passo('o navegador enxerga o DualShock 4, no mapa padrão', async () => {
    const lista = () => [...w.navigator.getGamepads()].filter(Boolean);
    for (let k = 0; k < 10 && !lista().length; k++) await toque(aparelho('real'), ['cima']);
    const vibra = await Promise.all(lista().map((p) => p.vibrationActuator?.playEffect('dual-rumble', { duration: 400, strongMagnitude: 1, weakMagnitude: 1 }).catch(String)));
    return [lista().length > 0 && lista().every((p) => p.mapping === 'standard'), lista().map((p, k) => `${p.index}: ${p.id}, repouso ${p.axes.slice(0, 4).map((a) => a.toFixed(2)).join(' ')}, vibração ${vibra[k] ?? 'não tem'}`).join('; ')];
  });

  const jogadores = com.map((c, i) => c && { q: `P${i + 1}`, i, ap: aparelho(c) }).filter(Boolean);
  for (const j of jogadores) await escolher(j.q, j.i, j.ap);
  await passo('3, 2, 1, Go Shoot corre sozinho, no giro máximo', async () => { for (let k = 0; k < 80 && s().phase !== 'battle'; k++) await espera(100); return s().phase === 'battle' && s().beys.every((b) => b.spin > 0.9); });
  for (const j of jogadores) await lutar(j.q, j.i, j.ap);
  if (quantos) await passo('tirar o controle no meio da luta pausa', async () => { zerar(); pads.length = 0; w.dispatchEvent(new w.Event('gamepaddisconnected')); await espera(250); return parada(); });
}
