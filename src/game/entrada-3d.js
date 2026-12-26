// The way of the bladers to the 3D stadium (D-134). Pure: src/render/arena-3d.js only draws what comes out of here.
// Distances in meters, times in seconds.
export const ENTRADA = {
  velocidade: 1.35,
  freio: 0.9, // last meters, where the pace drops to a stop
  percurso: 4.6, // how much of the path is walked: every scenario takes the same time
  atraso: 0.3, // the second blader starts a little later, so the two never move as a mirror
  preparo: 2.3, // length of the clip `preparo`
  vs: 1.1, // after arriving, when the portraits come in
  fim: 3.4, // after arriving, when the battle starts
  virada: [0.42, 0.8], // cuts of the camera, as a part of the walk
};

const comprimento = (pontos) => pontos.slice(1).reduce((s, p, i) => s + Math.hypot(...p.map((v, k) => v - pontos[i][k])), 0);

// Point at `falta` meters from the end of the path [[x, y, z], …].
export function pontoNoCaminho(pontos, falta) {
  let resto = Math.max(0, falta);
  for (let i = pontos.length - 1; i > 0; i--) {
    const [b, a] = [pontos[i], pontos[i - 1]];
    const d = Math.hypot(...b.map((v, k) => v - a[k]));
    if (resto <= d) return b.map((v, k) => v + (a[k] - v) * (d ? resto / d : 0));
    resto -= d;
  }
  return [...pontos[0]];
}

export const percursoDe = (pontos) => Math.min(ENTRADA.percurso, comprimento(pontos));

// Braking at a constant rate over `freio` meters takes twice the time of walking them.
export const chegadaDe = (percurso, i = 0) => i * ENTRADA.atraso + (percurso + Math.min(ENTRADA.freio, percurso)) / ENTRADA.velocidade;

// Blader `i` at the time `t`: how far they walked, if they are still walking and how long since they arrived.
export function andarAte(t, percurso, i = 0) {
  const { velocidade: v, atraso } = ENTRADA;
  const freio = Math.min(ENTRADA.freio, percurso);
  const s = Math.max(0, t - i * atraso);
  const livre = (percurso - freio) / v;
  const chegou = t - chegadaDe(percurso, i);
  if (chegou >= 0) return { andou: percurso, andando: false, chegou };
  const u = Math.max(0, s - livre);
  return { andou: Math.min(s, livre) * v + v * u - (v * v * u * u) / (4 * freio), andando: true, chegou: 0 };
}

// Which camera is on: each blader from the front and then the whole place.
export function planoDaEntrada(t, percurso) {
  const p = t / chegadaDe(percurso, 1);
  return p < ENTRADA.virada[0] ? 'blader1' : p < ENTRADA.virada[1] ? 'blader2' : 'lugar';
}

// The pace of a model, measured on its own walking clip: `amostras` has the two soles of one cycle, [forward, height],
// and `chao` the height of the sole standing still. The foot on the ground is the lowest one, and what it goes back is what
// the body goes forward: that way no foot slides, for legs of any size.
export function medirPassada(amostras, chao = 0) {
  const n = amostras.length;
  const apoio = amostras.map((a) => (a[0][1] <= a[1][1] ? 0 : 1));
  const recuo = amostras.map((a, i) => { const b = amostras[(i + 1) % n]; return Math.max(0, a[apoio[i]][0] - b[apoio[i]][0]); });
  const minimo = (recuo.reduce((s, v) => s + v, 0) / n) * 0.35; // when the feet change places the clip does not stop
  const soma = [0];
  for (const r of recuo) soma.push(soma.at(-1) + Math.max(r, minimo));
  const ciclo = soma[n];
  return {
    ciclo,
    fase(andou) {
      const d = ((andou % ciclo) + ciclo) % ciclo;
      const i = Math.min(n - 1, soma.findIndex((v) => v > d) - 1);
      return (i + (d - soma[i]) / (soma[i + 1] - soma[i])) / n;
    },
    // How much the body goes up or down to keep the foot on the floor.
    altura(fase) {
      const x = (((fase % 1) + 1) % 1) * n;
      const [i, j] = [Math.floor(x) % n, (Math.floor(x) + 1) % n];
      const h = (k) => chao - Math.min(amostras[k][0][1], amostras[k][1][1]);
      return h(i) + (h(j) - h(i)) * (x - Math.floor(x));
    },
  };
}
