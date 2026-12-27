import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FERAS_3D } from '../src/content/feras-3d.js';
import { CORPO, gesto, MANIA, MANIAS, passarMania, semMania } from '../src/render/gesto-da-fera.js';
import { DURA, GOLPES_DA_FERA } from '../src/render/golpe-da-fera.js';
import { ESQUELETOS, MAX_OSSOS, matrizes, ossosDa, pesos } from '../src/render/ossos-da-fera.js';

// The bit beasts were stiff: they breathed, but no leg, neck or wing moved (D-203).
const FERAS = Object.keys(FERAS_3D);
// Where the tip of a bone goes in a pose.
function ponta(ossos, m, nome) {
  const i = ossos.findIndex((o) => o.n === nome);
  const [x, y, z] = ossos[i].b;
  return [0, 1, 2].map((k) => m[i * 16 + k] * x + m[i * 16 + 4 + k] * y + m[i * 16 + 8 + k] * z + m[i * 16 + 12 + k]);
}
const lugar = (fera, estado, nome) => { const o = ossosDa(fera); return ponta(o, matrizes(o, gesto(fera, estado)), nome); };
const longe = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('every beast has a skeleton with parents before their children, and it fits in the shader', () => {
  assert.deepEqual(Object.keys(CORPO).sort(), FERAS.slice().sort());
  for (const f of [...FERAS, 'dragoon-projeto']) {
    const ossos = ossosDa(f);
    assert.ok(ossos.length <= MAX_OSSOS, `${f}: ${ossos.length} ossos`);
    ossos.forEach((o, i) => assert.ok(o.pai < i && (o.pai >= 0 || o.p === null), `${f}: ${o.n} sem pai antes dele`));
    assert.equal(new Set(ossos.map((o) => o.n)).size, ossos.length, `${f}: osso repetido`);
    for (const n of ['raiz', 'peito', 'pescoco', 'cabeca', 'mandibula']) assert.ok(ossos.some((o) => o.n === n), `${f} sem ${n}`);
  }
});

test('the skeleton follows the model when the exporter moves it to the centre', () => {
  const rosto = [0.1, 0.78, 0.89];
  const [a, b] = [ossosDa('driger')[0], ossosDa('driger', rosto)[0]];
  const [x, y, z] = ESQUELETOS.driger.rosto;
  assert.ok(longe(b.a.map((v, i) => v - a.a[i]), [rosto[0] - x, rosto[1] - z, rosto[2] + y]) < 1e-9);
});

test('without a pose nothing leaves its place', () => {
  const o = ossosDa('zeus');
  const m = matrizes(o, {});
  for (const x of o) assert.ok(longe(ponta(o, m, x.n), x.b) < 1e-6, x.n);
});

test('the weights of every vertex add up to one, and a claw moves as one piece', () => {
  const o = ossosDa('driger');
  const pata = o.find((x) => x.n === 'maoE').b;
  const x = Float32Array.from([...pata, pata[0], pata[1], pata[2] + 0.05, pata[0], pata[1] - 0.02, pata[2] + 0.09, 0, 0.9, 0]);
  for (const material of ['pele', 'garras']) {
    const { w } = pesos(o, { x, indice: [0, 1, 2], material });
    for (let v = 0; v < 4; v++) assert.ok(Math.abs(w[v * 4] + w[v * 4 + 1] + w[v * 4 + 2] + w[v * 4 + 3] - 1) < 1e-5);
  }
  const { i, w } = pesos(o, { x, indice: [0, 1, 2], material: 'garras' });
  assert.equal(o[i[0]].n, 'maoE');
  assert.deepEqual([...i.slice(0, 4), ...w.slice(0, 4)], [...i.slice(8, 12), ...w.slice(8, 12)]);
});

test('running moves the paws, and the tiger leaps: front paws ahead, back paws behind, body up', () => {
  for (const f of FERAS.filter((x) => CORPO[x] === 'quatro')) {
    const [a, b] = [0, Math.PI].map((fase) => lugar(f, { passo: 1, corre: 1, fase: fase + Math.PI / 2 }, 'maoE'));
    assert.ok(longe(a, b) > 0.4, `${f}: a pata anda só ${longe(a, b).toFixed(2)} m`);
    const [solo, voo] = [0, 0.37].map((k) => ['maoD', 'peE', 'raiz'].map((n) => lugar(f, k ? { golpe: 'bote', k } : {}, n)));
    assert.ok(voo[0][2] > solo[0][2] + 0.05 && voo[1][2] < solo[1][2] - 0.2, `${f}: salta esticado`);
    assert.ok(voo[2][1] > solo[2][1], `${f}: sai do chão`);
  }
});

test('who has wings beats them, harder when flying', () => {
  for (const f of ['dranzer', 'black-dranzer', 'falborg', 'griffolyon', 'gaia-dragoon', 'zeus']) {
    const curso = (voa) => { const y = Array.from({ length: 80 }, (_, i) => lugar(f, { t: i * 0.03, voa }, 'asa3D')[1]); return Math.max(...y) - Math.min(...y); };
    assert.ok(curso(0) > 0.2, `${f}: a asa sobe e desce só ${curso(0).toFixed(2)} m`);
    assert.ok(curso(1) > curso(0) * 1.5, f);
  }
});

test('the roar opens the mouth and lifts the head', () => {
  for (const f of FERAS) {
    const [q, r] = [{ mexe: 0 }, { mexe: 0, rugido: 1 }].map((e) => gesto(f, e));
    assert.ok(r.mandibula[0] - q.mandibula[0] > 0.5, f);
    assert.ok(r.pescoco[0] + r.cabeca[0] < -0.3, f);
  }
});

test('every blow of every beast moves its own bones and ends where it began', () => {
  for (const f of FERAS) {
    const nomes = new Set(ossosDa(f).map((o) => o.n));
    for (const golpe of GOLPES_DA_FERA[f]) {
      assert.ok(DURA[golpe]);
      const meio = gesto(f, { golpe, k: 0.36, mexe: 0 });
      const parada = gesto(f, { mexe: 0 });
      const mexeu = [...nomes].filter((n) => Math.hypot(...(meio[n] ?? [0]).slice(0, 3).map((v, i) => v - (parada[n]?.[i] ?? 0))) > 0.15);
      assert.ok(mexeu.length >= 4, `${f} ${golpe}: só ${mexeu}`);
      for (const n of nomes) assert.ok(Math.hypot(...(gesto(f, { golpe, k: 0.999, mexe: 0 })[n] ?? [0]).slice(0, 3).map((v, i) => v - (parada[n]?.[i] ?? 0))) < 0.05, `${f} ${golpe}: ${n} não volta`);
    }
  }
});

// D-213: parada, a fera só respirava. Cada uma tem as suas manias, e qualquer ordem da luta passa na frente.
test('every beast has its habits, they start and end in the resting pose, and a blow interrupts them', () => {
  const maior = (a, b) => Math.max(...Object.keys({ ...a, ...b }).flatMap((o) => [0, 1, 2].map((i) => Math.abs((a[o]?.[i] ?? 0) - (b[o]?.[i] ?? 0)))));
  for (const fera of Object.keys(CORPO)) {
    assert.ok(MANIAS[fera]?.length >= 2, fera);
    const nomes = new Set(ossosDa(fera).map((o) => o.n));
    MANIAS[fera].forEach((mania, vez) => {
      const ini = vez * MANIA.cada + MANIA.cada - MANIA.dura;
      const vista = [0.3, 0.45, 0.6].some((q) => {
        const t = ini + MANIA.dura * q;
        const [meio, calma] = [gesto(fera, { t }), gesto(fera, { t, golpe: 'bote', k: 0 })];
        return Object.entries(meio).some(([o, r]) => nomes.has(o) && r.some((v, i) => Math.abs(v - (calma[o]?.[i] ?? 0)) > 0.1)); // in a bone it does have
      });
      assert.ok(vista, `${fera}: ${mania} quase não se vê`);
      for (let t = ini - 0.1; t < ini + MANIA.dura + 0.1; t += 1 / 60) assert.ok(maior(gesto(fera, { t }), gesto(fera, { t: t + 1 / 60 })) < 0.3, `${fera}: ${mania} dá tranco em ${t.toFixed(2)}`);
    });
  }
});

// O-62: as lâminas do Driger e as asas do Wolborg não tinham osso e ficavam paradas em todos os gestos.
test('the blades of the tiger and the wings of the wolf open in the roar', () => {
  for (const fera of ['driger', 'wolborg']) {
    const [parada, ruge] = [{ t: 0.2 }, { t: 0.2, rugido: 1 }].map((e) => ['E', 'D'].map((x) => lugar(fera, e, `asa3${x}`)));
    const vao = ([a, b]) => Math.abs(a[0] - b[0]);
    assert.ok(vao(ruge) > vao(parada) + 0.3, `${fera}: ${vao(parada).toFixed(2)} → ${vao(ruge).toFixed(2)}`);
  }
});

// D-213: medido na luta, a fera não ficava parada nenhuma vez em 12 s; a mania presa ao parado nunca aparecia.
test('in the fight the habit shows even while walking, leaves the legs alone and gives way without a jerk', () => {
  const m = semMania();
  const tudo = [];
  for (let i = 0; i < 60 * 6; i++) {
    passarMania(m, i < 60 * 2, 1 / 60); // two seconds of peace, then the fight
    tudo.push({ q: m.q, peso: m.peso, p: gesto('driger', { t: 1, passo: 0.7, fase: 0, mania: { ...m } }), base: gesto('driger', { t: 1, passo: 0.7, fase: 0, mania: { vez: 0, q: 0, peso: 0 } }) });
  }
  const mexe = (o) => Math.max(...tudo.map(({ p, base }) => Math.max(...[0, 1, 2].map((k) => Math.abs((p[o]?.[k] ?? 0) - (base[o]?.[k] ?? 0))))));
  assert.ok(mexe('pescoco') > 0.15, `pescoço ${mexe('pescoco').toFixed(2)}`);
  assert.ok(mexe('bracoD') < 1e-9 && mexe('coxaE') < 1e-9, 'as patas andam');
  for (let i = 1; i < tudo.length; i++) for (const [o, r] of Object.entries(tudo[i].p)) for (let k = 0; k < 3; k++) assert.ok(Math.abs(r[k] - (tudo[i - 1].p[o]?.[k] ?? 0)) < 0.12, `tranco em ${o}, quadro ${i}`);
  assert.equal(tudo.at(-1).q, 0);
  assert.equal(m.vez, 1);
  const cedo = semMania(); // O-111: 7 de 58 terminavam, e cada corte pulava para outra
  for (let i = 0; i < 60 * 1.2; i++) passarMania(cedo, i < 48, 1 / 60);
  assert.equal(cedo.vez, 0, 'cortada no começo, a mesma recomeça');
});

// O-107: aves, dragões e tartaruga rugiam com o corpo parado, e o Zeus só mexia as asas.
test('the roar throws the head ahead, Zeus shifts its weight, and a wounded beast hangs its head', () => {
  for (const f of FERAS) {
    const cab = (e) => lugar(f, { t: 0, mexe: 0, ...e }, 'cabeca');
    assert.ok(longe(cab({ folego: 1 }), cab({ rugido: 1 })) > 0.25, `${f}: rugido anda ${longe(cab({ folego: 1 }), cab({ rugido: 1 })).toFixed(2)}`);
    assert.ok(cab({ ferida: 1 })[1] < cab({})[1] - 0.04, `${f}: cabeça ferida`);
  }
  const pe = (t) => lugar('zeus', { t }, 'peD');
  assert.ok(longe(pe(2.5), pe(7.6)) > 0.05, longe(pe(2.5), pe(7.6)).toFixed(3));
});
