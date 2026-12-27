// Embalo (D-138): seguir o mesmo traçado acelera a bey, e a pancada seguinte sai mais forte. Dois traçados contam:
// voltas no mesmo sentido e na mesma faixa da arena, e pétalas de flor (mergulhar, passar pelo meio e subir de novo).
// Mais velocidade abre o círculo: quem passa do ponto e não mergulha é jogado para a borda e pode sair.
import { ARENA_RADIUS, EMBALO as E, PADRAO } from './constants.js';

const VOLTA = Math.PI * 2;

export const embaloNovo = () => ({ valor: 0, sentido: 0, volta: 0, raio: 0, ang: null, subiu: false, passou: Infinity, parado: 0, traco: null });

// Chamado a cada subpasso com a bey ativa. Devolve 'volta' ou 'petala' quando um traçado se completa.
export function seguirTracado(b, h, guiando) {
  const e = b.embalo;
  const r = Math.hypot(b.x, b.y) / ARENA_RADIUS;
  const ang = Math.atan2(b.y, b.x);
  const anda = Math.hypot(b.vx, b.vy) >= E.velMin && b.air <= 0;
  let fez = null;
  e.parado += h;

  // Voltas: o ângulo em torno do centro soma enquanto o sentido e a faixa se mantêm.
  if (anda && r >= E.raioMin && e.ang !== null) {
    const d = Math.atan2(Math.sin(ang - e.ang), Math.cos(ang - e.ang));
    const sentido = Math.sign(d);
    if (e.sentido !== sentido || Math.abs(r - e.raio) > E.faixa) Object.assign(e, { sentido, volta: 0, raio: r });
    e.volta += Math.abs(d) * (sentido === b.dir ? PADRAO.volta.favor : PADRAO.volta.contra); // a favor do giro, a volta rende (D-189)
    e.raio += (r - e.raio) * Math.min(1, 1.5 * h);
    if (e.volta >= VOLTA) { e.volta -= VOLTA; fez = 'volta'; }
  } else if (r < E.raioMin) e.volta = 0;
  e.ang = r >= E.raioMin ? ang : null;

  // Pétalas: sobe a rampa, mergulha pelo meio e sobe de novo, sem demorar entre uma passada e outra.
  e.passou += h;
  if (r >= E.petalaFora) e.subiu = true;
  if (r <= E.petalaMeio && e.subiu && anda) {
    if (e.passou <= E.petalaTempo) fez = 'petala';
    e.subiu = false;
    e.passou = 0;
  }

  if (fez) {
    // As pétalas passam pelo fundo e nunca têm excesso; só as voltas continuam abrindo até a borda.
    const teto = !guiando ? E.semComando : fez === 'petala' ? 1 : E.maximo;
    e.valor = Math.max(e.valor, Math.min(teto, e.valor + E.porTracado));
    e.traco = fez;
    e.parado = 0;
  } else if (e.parado > E.espera) e.valor = Math.max(0, e.valor - E.perde * h); // saiu do traçado: o embalo se perde
  return fez;
}

// A pancada gasta o embalo todo e devolve quanto o dano multiplica.
export const danoDoEmbalo = (b) => 1 + E.dano * Math.min(1, b.embalo.valor);
export const velocidadeDoEmbalo = (b) => 1 + E.velocidade * b.embalo.valor;
export const excesso = (b) => Math.max(0, b.embalo.valor - 1) / (E.maximo - 1);
export function gastarEmbalo(b) {
  const tinha = b.embalo.valor;
  b.embalo = embaloNovo();
  return tinha;
}
