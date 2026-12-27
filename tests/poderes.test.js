import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FERAS_3D } from '../src/content/feras-3d.js';
import { PODERES } from '../src/content/poderes.js';
import { DESENHO } from '../src/render/poderes-3d.js';
import { ARENA_RADIUS as R, DT } from '../src/sim/constants.js';
import { createMatch, stepMatch, NEUTRAL_INPUT } from '../src/sim/match.js';
import { PODER } from '../src/sim/poderes.js';

// Poder de cada fera em campo (D-148).
const attrs = { ataque: 7, defesa: 6, stamina: 6, velocidade: 6, peso: 6, equilibrio: 6, resistencia_knockout: 6 };
const bey = (id, tipo = 'balance') => ({ id, slug: id, nome: id, tipo, ponta: 'semi-flat', rotacao: 'direita', atributos: attrs, medidas: { diametro_mm: 46, peso_g: 38 } });
const DE = { dragoon: 'dragoon-g', dranzer: 'dranzer-g', 'black-dranzer': 'black-dranzer', driger: 'driger-g', draciel: 'draciel-g', 'gaia-dragoon': 'gaia-dragoon-g', wolborg: 'wolborg-4', falborg: 'falborg-2', galeon: 'galeon-2', griffolyon: 'griffolyon', zeus: 'zeus' };

function luta(fera, comFera = true) {
  const s = createMatch({ beys: [bey(DE[fera]), bey('sem-fera')], seed: 5 });
  s.launch.forEach((l) => { l.pronto = true; });
  while (s.phase === 'launch') stepMatch(s);
  if (comFera) s.beys[0].effects.push({ t: 40, fx: 'fera' });
  return s;
}
const passar = (s, segundos, arruma = () => {}, entrada = NEUTRAL_INPUT) => {
  const eventos = [];
  for (let t = 0; t < segundos / DT; t++) { arruma(s); stepMatch(s, [NEUTRAL_INPUT, entrada]); eventos.push(...s.events); }
  return eventos;
};

test('every bit beast has a power of its own: element, colour, name and drawing', () => {
  assert.deepEqual(Object.keys(PODERES).sort(), Object.keys(FERAS_3D).sort());
  for (const k of ['elemento', 'cor', 'nome']) assert.equal(new Set(Object.values(PODERES).map((p) => p[k])).size, 11, k);
  for (const p of Object.values(PODERES)) assert.ok(PODER[p.elemento] && DESENHO[p.elemento] !== undefined && p.faz.length > 20, p.nome);
  // Pedido do usuário: a Dranzer emana luz vermelha.
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(PODERES.dranzer.cor.slice(i, i + 2), 16));
  assert.ok(r > 200 && g < 100 && b < 100);
});

test('every power reaches the other bey, and only while the beast is out', () => {
  for (const fera of Object.keys(DE)) {
    const perde = (com) => {
      const s = luta(fera, com);
      let n = 0;
      passar(s, 9, () => {
        // Vizinhas, com um choque de vez em quando; a Dranzer passa por cima do lugar da outra.
        const a = (n / 60) * 2;
        Object.assign(s.beys[0], n++ % 60 < 50 ? { x: 200 + 110 * Math.cos(a), y: 110 * Math.sin(a), vx: 0, vy: 0 } : { x: 162, y: 0, vx: 700, vy: 0 });
        Object.assign(s.beys[1], { x: 205, y: 0, vx: 0, vy: 0 });
      });
      return s;
    };
    const [com, sem] = [perde(true), perde(false)];
    assert.ok(com.beys[1].spin < sem.beys[1].spin - 0.002 || com.beys[1].sofre, `${fera}: ${com.beys[1].spin.toFixed(4)} × ${sem.beys[1].spin.toFixed(4)}`);
    assert.ok(com.beys[0].poder && !sem.beys[0].poder, fera);
    com.beys[0].effects = [];
    stepMatch(com);
    assert.ok(!com.beys[0].poder && !com.beys[1].sofre, `${fera} continuou agindo sem a fera`);
  }
});

test("Draciel's water mill pulls the other to the middle, slows and weakens it, and Draciel stays there", () => {
  // Uma trajetória só varia demais (de 0,2 a 2,1 da distância): a média de doze posições é que mostra o moinho.
  let [com, sem, longe, s] = [0, 0, 0, null];
  for (let k = 0; k < 12; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 6;
    const semAgua = luta('draciel', false);
    s = luta('draciel');
    for (const m of [s, semAgua]) {
      Object.assign(m.beys[0], { x: 250, y: 0, vx: 0, vy: 0 });
      Object.assign(m.beys[1], { x: 0.6 * R * Math.cos(a), y: 0.6 * R * Math.sin(a), vx: 0, vy: 0 });
    }
    passar(s, 6, () => { com += Math.hypot(s.beys[1].x, s.beys[1].y); });
    passar(semAgua, 6, () => { sem += Math.hypot(semAgua.beys[1].x, semAgua.beys[1].y); });
    longe += Math.hypot(s.beys[0].x, s.beys[0].y) / 12;
  }
  assert.ok(com < sem * 0.85, `${(com / sem).toFixed(2)} da distância sem o moinho`);
  assert.ok(longe < 0.3 * R, 'a Draciel saiu do centro');
  const { sofre } = s.beys[1];
  assert.ok(sofre.speed < 1 && sofre.dmgOut < 1 && sofre.dmgIn > 1 && sofre.contra > 1);
  assert.equal(s.beys[0].sofre, null); // nada disso pesa nela
});

test('the fire of Dranzer is a continuous trail along the path', () => {
  const s = luta('dranzer');
  passar(s, 2, () => { Object.assign(s.beys[0], { x: 400 * Math.cos(s.tick / 25), y: 400 * Math.sin(s.tick / 25), vx: 0, vy: 0 }); });
  const c = s.beys[0].poder.coisas;
  assert.ok(c.length > 20);
  for (let i = 1; i < c.length; i++) assert.ok(Math.hypot(c[i].x - c[i - 1].x, c[i].y - c[i - 1].y) < 90, 'buraco no rastro');
});

test('a dodge goes through a power', () => {
  const s = luta('dranzer');
  passar(s, 3, () => {
    Object.assign(s.beys[0], { x: 60 * Math.sin(s.tick / 9), y: 0, vx: 0, vy: 0 });
    Object.assign(s.beys[1], { x: 0, y: 0, vx: 0, vy: 0, air: 0, invuln: 1 });
  });
  assert.ok(!s.beys[0].poder.arde);
});

test('drawing a power never writes to the simulation', () => {
  assert.doesNotMatch(readFileSync(new URL('../src/render/poderes-3d.js', import.meta.url), 'utf8'), /\bc\.\w+ (\?\?)?= |\bp\.\w+ (\?\?)?= |\bb\.\w+ (\?\?)?= /);
});

// Regressão (D-216): a escuridão esvaziava a barra do outro na arena toda, e a fera dele quase não aparecia.
test('the darkness of Zeus does not empty the beast bar of the other', () => {
  const s = luta('zeus');
  s.beys[1].special = 0.5;
  passar(s, 3);
  assert.ok(s.beys[1].special >= 0.5, `${s.beys[1].special}`);
});
