// O poder da fera em campo (D-148): enquanto ela está fora, o elemento dela age na arena a cada tick. Determinístico.
// O que o oponente sofre fica em `b.sofre` (multiplicadores lidos por mods() e moveBey) e é refeito a cada tick.
import { feraDaBey } from '../content/especiais.js';
import { PODERES } from '../content/poderes.js';
import { passoDaTecnica } from './tecnicas-fera.js';
import { ARENA_RADIUS as R, DT, TILT } from './constants.js';
import { nextRandom } from './rng.js';

// Um acerto limpo tira 0,0085 de giro; um poder inteiro, bem usado, vale uns poucos deles. O resto é posição e tempo.
export const PODER = {
  vento: { quantos: 2, raio: 120, orbita: 0.55, gira: 0.95, puxa: 2600, roda: 4200, dreno: 0.01, arremesso: 620, dano: 0.03, cada: 2 },
  fogo: { cada: 52, dura: 2.4, raio: 44, queima: 1.1, dreno: 0.0042, folego: 0.1, teto: 40 },
  'fogo-negro': { raio: 330, dreno: 0.0013, volta: 0.5, barra: 0.035, espera: 0.8 },
  raio: { espera: 0.7, volta: 0.32, dano: 0.009, empurra: 420 },
  agua: { raio: 620, puxa: 1500, roda: 420, breca: 0.7, centro: 9, ancora: 2.4, speed: 0.72, dmgOut: 0.88, dmgIn: 1.12, knockIn: 1.1, dreno: 0.0003, contra: 1.17 },
  terra: { cada: 3.2, vel: 950, empurra: 580, balanca: 0.3, dano: 0.006, faixa: 45 },
  gelo: { desliza: 1.15, folego: 0.02, mu: 0.4, vira: 0.45, dreno: 0.0016 },
  nevasca: { cada: 1.7, vel: 900, raio: 34, vive: 1.5, dano: 0.0115, empurra: 240, balanca: 0.14 },
  'raio-negro': { dano: 0.02, espera: 0.9, empurra: 720, balanca: 0.26, trava: 0.3 },
  laminas: { cada: 2.3, quantas: 5, aviso: 0.6, entre: 0.09, abre: 150, raio: 74, dano: 0.017, empurra: 200, exposta: 0.25 },
  trevas: { raio: 520, puxa: 800, folego: 0.04, dreno: 0.001, dmgOut: 0.9 },
};

const doChao = (b) => b.state === 'active' && b.air <= 0 && b.alto <= 0;
const inclina = (b, k) => {
  const [x, y] = [b.tx + (b.vx || 1) / (Math.hypot(b.vx, b.vy) || 1) * k, b.ty + b.vy / (Math.hypot(b.vx, b.vy) || 1) * k];
  const m = Math.hypot(x, y);
  const c = m > TILT.max ? TILT.max / m : 1;
  [b.tx, b.ty] = [x * c, y * c];
};
// O escudo segura metade; a esquiva (invulnerável) escapa de tudo.
const segura = (o) => (o.invuln > 0 ? 0 : o.guard ? 0.5 : 1);
const bate = (state, b, o, x = o.x, y = o.y) => state.events.push({ type: 'poderAcerta', slot: b.slot, alvo: o.slot, x, y });

const AGE = {
  // Furacões que dão a volta na arena em sentidos opostos. A própria Dragoon pega carona no vento.
  vento(state, b, o, p, G) {
    p.coisas ??= Array.from({ length: G.quantos }, (_, i) => ({ a: Math.PI * i + b.slot, lado: i % 2 ? -1 : 1, x: 0, y: 0, largou: 0 }));
    p.coisas.forEach((f, i) => {
      f.a += f.lado * G.gira * DT;
      const r = R * (G.orbita + 0.25 * Math.sin(p.t * 0.7 + i * 2));
      f.x = Math.cos(f.a) * r;
      f.y = Math.sin(f.a) * r;
      f.largou = Math.max(0, f.largou - DT);
      const [dx, dy] = [f.x - o.x, f.y - o.y];
      const d = Math.hypot(dx, dy) || 1;
      if (!doChao(o) || d > G.raio || f.largou) { f.preso = 0; return; }
      const k = segura(o) * DT;
      o.vx += ((dx / d) * G.puxa - (dy / d) * f.lado * G.roda) * k;
      o.vy += ((dy / d) * G.puxa + (dx / d) * f.lado * G.roda) * k;
      o.spin -= G.dreno * k;
      f.preso = (f.preso ?? 0) + DT;
      if (f.preso < 0.55) return;
      Object.assign(f, { preso: 0, largou: G.cada }); // cospe para fora
      const s = segura(o);
      o.vx += -Math.sin(f.a) * f.lado * G.arremesso * s;
      o.vy += Math.cos(f.a) * f.lado * G.arremesso * s;
      o.spin -= G.dano * s;
      inclina(o, 0.2 * s);
      bate(state, b, o);
    });
  },
  // Fogo no caminho da bey, e a queimadura continua um pouco depois de sair dele.
  fogo(state, b, o, p, G) {
    p.coisas = (p.coisas ?? []).filter((c) => (c.t -= DT) > 0);
    const fim = p.coisas.at(-1); // uma chama a cada tanto de caminho: o rastro é contínuo em qualquer velocidade
    if (doChao(b) && (!fim || Math.hypot(b.x - fim.x, b.y - fim.y) >= G.cada)) {
      p.coisas.push({ x: b.x, y: b.y, t: G.dura, s: fim ? fim.s + Math.hypot(b.x - fim.x, b.y - fim.y) : 0 }); // s: caminho andado
      if (p.coisas.length > G.teto) p.coisas.shift();
    }
    p.arde = Math.max(0, (p.arde ?? 0) - DT);
    if (doChao(o) && segura(o) && p.coisas.some((c) => Math.hypot(c.x - o.x, c.y - o.y) < G.raio + o.r * 0.5)) {
      if (!p.arde) bate(state, b, o);
      p.arde = G.queima;
    }
    if (!p.arde) return;
    o.spin -= G.dreno * segura(o) * DT;
    o.folego = Math.max(0, o.folego - G.folego * DT);
  },
  // De perto suga o giro; cada choque rouba a barra, como ela capturava as feras no anime.
  'fogo-negro'(state, b, o, p, G) {
    const d = Math.hypot(o.x - b.x, o.y - b.y);
    p.falta = Math.max(0, (p.falta ?? 0) - DT);
    p.perto = d < G.raio && o.state === 'active' ? 1 - d / G.raio : 0;
    if (!p.perto || !segura(o)) return;
    const suga = G.dreno * (0.5 + p.perto) * segura(o) * DT;
    o.spin -= suga;
    b.spin = Math.min(1, b.spin + suga * G.volta);
    if (!state.chocou || p.falta) return;
    p.falta = G.espera;
    const leva = Math.min(o.special, G.barra * segura(o));
    o.special -= leva;
    b.special = Math.min(1, b.special + leva);
    bate(state, b, o);
  },
  // O tigre elétrico repete a pancada um instante depois, vindo do lado da Driger.
  raio(state, b, o, p, G) {
    p.falta = Math.max(0, (p.falta ?? 0) - DT);
    if (p.eco) {
      p.eco.t -= DT;
      if (p.eco.t > 0) return;
      p.eco = null;
      if (o.state !== 'active' || !segura(o)) return;
      const s = segura(o);
      const d = Math.hypot(o.x - b.x, o.y - b.y) || 1;
      o.spin -= G.dano * s;
      o.vx += ((o.x - b.x) / d) * G.empurra * s;
      o.vy += ((o.y - b.y) / d) * G.empurra * s;
      bate(state, b, o);
    } else if (state.chocou && !p.falta && o.state === 'active') {
      p.falta = G.espera;
      p.eco = { x: b.x, y: b.y, t: G.volta };
      state.events.push({ type: 'poderSolta', slot: b.slot, x: b.x, y: b.y });
    }
  },
  // O redemoinho fica no meio, com a Draciel dentro: puxa os dois, mas só o outro freia, enfraquece e apanha mais.
  agua(state, b, o, p, G) {
    // Como bey de defesa, ela mora no meio: a água segura a pressa da fera e a traz de volta.
    if (doChao(b)) for (const [v, x] of [['vx', 'x'], ['vy', 'y']]) b[v] = b[v] * (1 - G.ancora * DT) - b[x] * G.centro * DT;
    const d = Math.hypot(o.x, o.y) || 1;
    p.preso = doChao(o) && d < G.raio;
    if (!p.preso) return;
    const s = segura(o);
    const f = s * (0.45 + 0.55 * (1 - d / G.raio)) * DT;
    if (d > b.r + o.r) { o.vx -= (o.x / d) * G.puxa * f; o.vy -= (o.y / d) * G.puxa * f; }
    o.vx -= (o.y / d) * b.dir * G.roda * f;
    o.vy += (o.x / d) * b.dir * G.roda * f;
    o.vx *= 1 - G.breca * f;
    o.vy *= 1 - G.breca * f;
    o.spin -= G.dreno * s * DT;
    if (s) o.sofre = { speed: G.speed, dmgOut: G.dmgOut, dmgIn: G.dmgIn, knockIn: G.knockIn, contra: G.contra };
  },
  // Uma onda no chão que sai da bey: quem está no ar não sente.
  terra(state, b, o, p, G) {
    p.falta = (p.falta ?? 0.6) - DT;
    if (!p.onda && p.falta <= 0 && doChao(b)) {
      p.onda = { x: b.x, y: b.y, r: 0, pegou: false };
      p.falta = G.cada;
      state.events.push({ type: 'poderSolta', slot: b.slot, x: b.x, y: b.y });
    }
    if (!p.onda) return;
    if (p.onda.G) return; // é a do salto (tecnicas-fera.js)
    p.onda.r += G.vel * DT;
    const [dx, dy] = [o.x - p.onda.x, o.y - p.onda.y];
    const d = Math.hypot(dx, dy) || 1;
    if (!p.onda.pegou && doChao(o) && Math.abs(d - p.onda.r) < G.faixa && segura(o)) {
      p.onda.pegou = true;
      const s = segura(o) * Math.max(0.35, 1 - p.onda.r / (2 * R));
      o.vx += (dx / d) * G.empurra * s;
      o.vy += (dy / d) * G.empurra * s;
      o.spin -= G.dano * s;
      inclina(o, G.balanca * s);
      bate(state, b, o);
    }
    if (p.onda.r > 2 * R) p.onda = null;
  },
  gelo(state, b, o, p, G) {
    b.sofre = { speed: G.desliza }; // em casa: ela patina, o outro derrapa
    if (!doChao(o)) return;
    o.folego = Math.max(0, o.folego - G.folego * segura(o) * DT); // a névoa glacial pesa no fôlego
    o.spin -= G.dreno * segura(o) * DT;
    o.sofre = { mu: G.mu, vira: G.vira };
  },
  // Lâminas de vento que saem da bey na direção do oponente. São retas: andar de lado escapa.
  nevasca(state, b, o, p, G) {
    p.coisas = (p.coisas ?? []).filter((c) => (c.t -= DT) > 0);
    p.falta = (p.falta ?? 0.4) - DT;
    if (p.falta <= 0 && b.state === 'active') {
      p.falta = G.cada;
      const a = Math.atan2(o.y - b.y, o.x - b.x) + (nextRandom(state) - 0.5) * 0.3;
      p.coisas.push({ x: b.x, y: b.y, vx: Math.cos(a) * G.vel, vy: Math.sin(a) * G.vel, t: G.vive });
      state.events.push({ type: 'poderSolta', slot: b.slot, x: b.x, y: b.y });
    }
    for (const c of p.coisas) {
      c.x += c.vx * DT;
      c.y += c.vy * DT;
      if (!doChao(o) || !segura(o) || Math.hypot(c.x - o.x, c.y - o.y) > G.raio + o.r) continue;
      const s = segura(o);
      o.spin -= G.dano * s;
      o.vx += (c.vx / G.vel) * G.empurra * s;
      o.vy += (c.vy / G.vel) * G.empurra * s;
      inclina(o, G.balanca * s);
      bate(state, b, o);
      c.t = 0;
    }
  },
  // Casca elétrica: só age no choque, joga para longe e deixa tonto.
  'raio-negro'(state, b, o, p, G) {
    p.falta = Math.max(0, (p.falta ?? 0) - DT);
    if (p.falta || !state.chocou || o.state !== 'active' || !segura(o)) return;
    p.falta = G.espera;
    const s = segura(o);
    const d = Math.hypot(o.x - b.x, o.y - b.y) || 1;
    o.spin -= G.dano * s;
    o.vx += ((o.x - b.x) / d) * G.empurra * s;
    o.vy += ((o.y - b.y) / d) * G.empurra * s;
    inclina(o, G.balanca * s);
    if (!o.guard) o.exposta = Math.max(o.exposta, G.trava);
    bate(state, b, o);
  },
  // Penas que caem em volta de onde o oponente está, uma depois da outra, com a marca no chão antes.
  laminas(state, b, o, p, G) {
    p.coisas ??= [];
    p.falta = (p.falta ?? 0.4) - DT;
    if (p.falta <= 0 && o.state === 'active') {
      p.falta = G.cada;
      for (let i = 0; i < G.quantas; i++) {
        const a = nextRandom(state) * Math.PI * 2;
        const d = i ? G.abre * (0.35 + 0.65 * nextRandom(state)) : 0; // a primeira mira nele
        p.coisas.push({ x: o.x + o.vx * 0.25 + Math.cos(a) * d, y: o.y + o.vy * 0.25 + Math.sin(a) * d, t: G.aviso + i * G.entre });
      }
    }
    for (const c of p.coisas) {
      c.t -= DT;
      if (c.t > 0) continue;
      state.events.push({ type: 'poderSolta', slot: b.slot, x: c.x, y: c.y });
      const [dx, dy] = [o.x - c.x, o.y - c.y];
      const d = Math.hypot(dx, dy) || 1;
      if (d > G.raio || o.state !== 'active' || !segura(o)) continue;
      const s = segura(o);
      o.spin -= G.dano * s;
      o.vx += (dx / d) * G.empurra * s;
      o.vy += (dy / d) * G.empurra * s;
      if (!o.guard) o.exposta = Math.max(o.exposta, G.exposta);
      bate(state, b, o);
    }
    p.coisas = p.coisas.filter((c) => c.t > 0);
  },
  // Um vórtice que anda com a Zeus: de perto puxa; a escuridão pesa na arena toda. Não mexe na barra do outro: isso o deixava
  // sem a fera, e a Zeus vencia 66% (D-216).
  trevas(state, b, o, p, G) {
    if (o.state !== 'active') return;
    const s = segura(o) * DT;
    o.folego = Math.max(0, o.folego - G.folego * s);
    o.spin -= G.dreno * s;
    if (s) o.sofre = { dmgOut: G.dmgOut };
    const [dx, dy] = [b.x - o.x, b.y - o.y];
    const d = Math.hypot(dx, dy) || 1;
    if (!doChao(o) || d > G.raio || d < b.r + o.r) return;
    o.vx += (dx / d) * G.puxa * s;
    o.vy += (dy / d) * G.puxa * s;
  },
};

export const poderDe = (state, b) => PODERES[feraDaBey(state.defs[b.slot].id)] ?? null;
const comFera = (b) => b.state === 'active' && b.effects.some((e) => e.fx === 'fera');

// Um tick dos dois poderes, antes do movimento. `b.poder` guarda o que está na arena, para a tela desenhar.
export function passoDosPoderes(state, inputs = []) {
  for (const b of state.beys) { b.sofre = null; b.leme = 1; }
  state.beys.forEach((b, i) => {
    const def = comFera(b) ? poderDe(state, b) : null;
    if (!def) {
      if (b.poder?.furacao || b.voo?.invertido) state.beys[1 - i].levada = false;
      Object.assign(b, { poder: null, voo: null }); // sem a fera, cai
      return;
    }
    b.poder ??= { elemento: def.elemento, t: 0 };
    b.poder.t += DT;
    if (b.poder.t <= 0.6) return; // a fera primeiro aparece
    AGE[def.elemento](state, b, state.beys[1 - i], b.poder, PODER[def.elemento]);
    passoDaTecnica(state, b, state.beys[1 - i], b.poder, inputs[i]);
    if (def.elemento === 'vento') b.leme = 1 + 5 * b.turbo; // acelerando, a Dragoon fecha a curva até virar furacão
  });
}
