// Sequência de comandos (D-143), como nos jogos de luta: com o modo técnica segurado, as direções entram numa fila
// curta e o botão procura, no fim dela, a sequência de um golpe. Puro: só números e ticks.
export const COMANDO = {
  entra: 0.6, // quanto o analógico precisa ir para valer uma direção
  sai: 0.35, // abaixo disso voltou ao meio: a mesma direção pode valer de novo
  cone: 0.86, // seno do ângulo: na diagonal não vale nem uma nem outra, então dá para rolar o analógico
  passo: 26, // ticks entre um passo e o outro (0,43 s): folgado, o golpe é para sair
  guarda: 8,
};

export const comandoNovo = () => ({ fila: [], atual: null, ativo: false, presos: [] });

export function direcaoDoGesto(g) {
  const m = Math.hypot(g?.x ?? 0, g?.y ?? 0);
  if (m < COMANDO.entra) return m < COMANDO.sai ? 'meio' : null;
  if (Math.abs(g.x) / m >= COMANDO.cone) return g.x > 0 ? 'dir' : 'esq';
  if (Math.abs(g.y) / m >= COMANDO.cone) return g.y > 0 ? 'baixo' : 'cima';
  return null;
}

export function lerGesto(c, gesto, tick) {
  if (c.fila.length && tick - c.fila.at(-1).t > COMANDO.passo) c.fila = [];
  const d = direcaoDoGesto(gesto);
  if (d === null || d === c.atual) return;
  c.atual = d;
  if (d === 'meio') return;
  c.fila.push({ d, t: tick });
  if (c.fila.length > COMANDO.guarda) c.fila.shift();
}

const RODA = ['cima', 'dir', 'baixo', 'esq'];
// Uma volta inteira vale começando de qualquer lado e para os dois sentidos.
function fezVolta(ds) {
  const u = ds.slice(-4).map((d) => RODA.indexOf(d));
  if (u.length < 4) return false;
  return [1, 3].some((s) => u.every((v, i) => i === 0 || v === (u[i - 1] + s) % 4));
}

// Quantos passos da sequência já estão feitos, para o painel acender (na volta, vale o que já girou).
export function passosFeitos(ds, golpe) {
  if (golpe.volta) {
    for (let k = Math.min(4, ds.length); k > 0; k--) {
      const u = ds.slice(-k).map((d) => RODA.indexOf(d));
      if ([1, 3].some((s) => u.every((v, i) => i === 0 || v === (u[i - 1] + s) % 4))) return k;
    }
    return 0;
  }
  for (let k = Math.min(golpe.seq.length, ds.length); k > 0; k--) if (golpe.seq.slice(0, k).every((d, i) => ds[ds.length - k + i] === d)) return k;
  return 0;
}

// O golpe mais longo que combina com o fim da fila: a meia-lua não pode virar o quarto de lua de outro golpe.
export function acharGolpe(c, golpes, botao) {
  const ds = c.fila.map((x) => x.d);
  let melhor = -1;
  golpes.forEach((g, i) => {
    if (g.botao !== botao) return;
    const ok = g.volta ? fezVolta(ds) : g.seq.length <= ds.length && g.seq.every((d, k) => ds[ds.length - g.seq.length + k] === d);
    if (ok && (melhor < 0 || g.seq.length > golpes[melhor].seq.length)) melhor = i;
  });
  return melhor;
}
