// O golpe principal muda a arena (D-198) e o ímã suave da mira (D-199).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AMBIENTE, abrirAmbiente } from '../src/sim/ambiente.js';
import { DT } from '../src/sim/constants.js';
import { IMA, comIma } from '../src/sim/ima.js';
import { NEUTRAL_INPUT, createMatch, stepMatch } from '../src/sim/match.js';

const beys = JSON.parse(readFileSync(new URL('../src/content/beys.generated.json', import.meta.url)));
const PRONTO = { ...NEUTRAL_INPUT, attack: true, pressed: { attack: true } };
const FERAS = Object.keys(AMBIENTE).filter((k) => k !== 'dura');

function luta(p1, p2) {
  const s = createMatch({ beys: [beys[p1], beys[p2]], seed: 7 });
  for (let i = 0; s.phase !== 'battle' && i < 2000; i++) stepMatch(s, i % 2 ? [PRONTO, PRONTO] : [NEUTRAL_INPUT, NEUTRAL_INPUT]);
  assert.equal(s.phase, 'battle');
  s.beys.forEach((b, k) => Object.assign(b, { x: k ? 450 : 0, y: 0, vx: 0, vy: 0, alto: 0, air: 0, invuln: 0, bank: 0 }));
  return s;
}
const correr = (s, seg, cada = () => {}) => { for (let i = 0; i < seg / DT; i++) { stepMatch(s); cada(s); } };

test('every beast owns an arena that helps it, hinders the other and has a way out (D-198)', () => {
  assert.equal(FERAS.length, 11);
  for (const id of FERAS) {
    const G = AMBIENTE[id];
    assert.ok(Object.keys(G.dono).length, id);
    assert.ok(Object.keys(G.outro).length || G.puxa || G.roda || G.dreno || G.pulso || G.vira, id);
    assert.ok(G.nome && G.faz && G.sai, id);
  }
});

test('the arena of Draciel pulls the rival to the centre and slows it down (D-198)', () => {
  const longe = (abre) => {
    const s = luta('draciel-g', 'dranzer-g');
    if (abre) abrirAmbiente(s, s.beys[0], s.beys[1], 'draciel');
    let r = 0; let n = 0;
    correr(s, 0.5, (x) => { r += Math.hypot(x.beys[1].x, x.beys[1].y); n++; });
    return r / n;
  };
  assert.ok(longe(true) < longe(false) - 12, `${longe(true)} x ${longe(false)}`);
});

test('hitting Draciel in the middle of its sea throws the attacker away (D-198)', () => {
  const batida = (abre) => {
    const s = luta('draciel-g', 'dranzer-g');
    const [d, a] = s.beys;
    if (abre) { abrirAmbiente(s, d, a, 'draciel'); d.ancora = 1; }
    Object.assign(a, { x: 200, vx: -1200 });
    let contra = false; let sai = 0;
    correr(s, 0.4, (x) => { contra ||= x.events.some((e) => e.type === 'contraAmbiente'); sai = Math.max(sai, a.vx); });
    return { contra, sai };
  };
  const [com, sem] = [batida(true), batida(false)];
  assert.ok(com.contra && !sem.contra);
  assert.ok(com.sai > sem.sai + 300, `${com.sai} x ${sem.sai}`);
});

test('the changed arena ends by itself and leaves nothing behind (D-198)', () => {
  const s = luta('dragoon-g', 'dranzer-g');
  abrirAmbiente(s, s.beys[0], s.beys[1], 'dragoon');
  let fim = false;
  correr(s, AMBIENTE.dura + 0.5, (x) => { fim ||= x.events.some((e) => e.type === 'ambienteFim'); });
  assert.ok(fim && s.ambiente === null);
  assert.ok(s.beys.every((b) => !b.terreno && b.effects.every((e) => e.fx !== 'ambiente')));
});

test('the soft magnet corrects a near aim, and never one that points elsewhere (D-199)', () => {
  const b = { x: 0, y: 0, vx: 0, vy: 0, guard: false };
  const o = { x: 300, y: 0, vx: 0, vy: 0, state: 'active', invuln: 0, air: 0, alto: 0 };
  const em = (a) => ({ x: Math.cos(a), y: Math.sin(a) });
  const rumo = (a, alvo = o, eu = b) => { const m = comIma(eu, alvo, em(a)); return Math.atan2(m.y, m.x); };
  assert.ok(rumo(0.35) < 0.3 && rumo(0.35) > 0.35 - IMA.maximo - 1e-9);
  assert.ok(Math.abs(rumo(1.2) - 1.2) < 1e-9, 'fora do cone não puxa');
  assert.ok(Math.abs(rumo(0.35, { ...o, invuln: 0.2 }) - 0.35) < 1e-9, 'a esquiva continua valendo');
  assert.deepEqual(comIma(b, o, { x: 0, y: 0 }), { x: 0, y: 0 });
  assert.ok(Math.abs(Math.hypot(...Object.values(comIma(b, o, em(0.3)))) - 1) < 1e-9, 'não empurra, só vira');
});

test('a player who aims a little off meets the rival more often with the magnet (D-199)', () => {
  const passa = (erro) => { // a menor distância a que chega de um alvo parado
    const s = luta('dragoon-g', 'draciel-g');
    const [a, d] = s.beys;
    Object.assign(a, { x: -400 }); Object.assign(d, { x: 100 });
    let min = 1e9;
    for (let i = 0; i < 1.2 / DT; i++) {
      Object.assign(d, { x: 100, y: 0, vx: 0, vy: 0 });
      const t = Math.atan2(d.y - a.y, d.x - a.x) + erro;
      stepMatch(s, [{ ...NEUTRAL_INPUT, move: { x: Math.cos(t), y: Math.sin(t) } }, NEUTRAL_INPUT]);
      min = Math.min(min, Math.hypot(d.x - a.x, d.y - a.y) - a.r - d.r);
    }
    return min;
  };
  assert.ok(passa(0.3) < 20, String(passa(0.3)));
});

test('every clash mixes the two elements a little, and more with the beasts out (D-201)', () => {
  const bater = (feras) => {
    const s = luta('dranzer-g', 'draciel-g');
    if (feras) for (const b of s.beys) b.effects.push({ t: 30, fx: 'fera' });
    correr(s, 0.1);
    Object.assign(s.beys[0], { x: -200, y: 0, vx: 1300, vy: 0 });
    Object.assign(s.beys[1], { x: 0, y: 0, vx: 0, vy: 0 });
    let e = null;
    correr(s, 0.5, (x) => { e ??= x.events.find((q) => q.type === 'mistura'); });
    return e;
  };
  const [sem, com] = [bater(false), bater(true)];
  assert.ok(sem && com);
  assert.equal(com.forca, 1);
  assert.ok(sem.forca < com.forca);
});

test('the main attack against a beast makes an enormous fusion that hits both beys (D-201)', () => {
  const s = luta('dragoon-g', 'draciel-g');
  for (const b of s.beys) b.effects.push({ t: 60, fx: 'fera' });
  correr(s, 0.1);
  abrirAmbiente(s, s.beys[0], s.beys[1], 'dragoon');
  let f = null; let antes = null;
  correr(s, 5.5, (x) => {
    if (!f) antes = x.beys.map((b) => b.spin);
    f ??= x.events.find((e) => e.type === 'reacao' && e.enorme);
  });
  assert.ok(f, 'a fusão enorme não saiu');
  assert.ok(s.beys.every((b, i) => b.spin < antes[i] - 0.004));
  // Regressão (O-56): outro golpe principal saía 0,9 s depois da fusão, um vídeo em cima do outro.
  assert.ok(s.beys.every((b) => b.superUsed && b.superVolta > 5), 'os dois esperam depois da fusão');
});

test('the main attack charges again while the beast stays on the field (D-201)', () => {
  const s = luta('dragoon-g', 'draciel-g');
  Object.assign(s.beys[0], { superUsed: true, superVolta: 1 });
  correr(s, 0.8);
  assert.equal(s.beys[0].superUsed, true);
  correr(s, 0.4);
  assert.equal(s.beys[0].superUsed, false);
});

// Regressão (O-103): nove golpes principais seguidos viraram a mesma fusão, sempre 203 ticks depois.
test('after the first enormous fusion of the round, only a clash in the last phase calls another one', () => {
  const s = luta('dragoon-g', 'draciel-g');
  const enorme = (bate) => {
    for (const b of s.beys) { b.effects = [{ t: 60, fx: 'fera' }]; Object.assign(b, { spin: 0.9, state: 'active' }); }
    Object.assign(s, { fusao: null, ambiente: null, dueloEspera: 99 }); // o choque também abre o duelo (O-108): aqui, só a fusão
    correr(s, 0.1);
    abrirAmbiente(s, s.beys[0], s.beys[1], 'dragoon');
    let em = null; let t = 0;
    correr(s, 8.5, (x) => {
      t += DT;
      if (em === null && x.events.some((e) => e.type === 'reacao' && e.enorme)) em = t;
      Object.assign(x.beys[0], { x: -500, y: 0, vx: 0, vy: 0 });
      const vai = bate && t > 6 && em === null;
      if (!vai) Object.assign(x.beys[1], { x: -300, y: 0, vx: 0, vy: 0 });
      else Object.assign(x.beys[1], { y: 0, vx: -1300, vy: 0 });
    });
    return em;
  };
  assert.ok(Math.abs(enorme(false) - 3.4) < 0.2, 'a primeira nasce sozinha');
  assert.equal(enorme(false), null, 'sem choque, o golpe vive até o fim');
  assert.equal(enorme(true), null, 'antes da reta final, uma por rodada (O-124)');
  s.fase = 2;
  assert.equal(enorme(true), null, 'logo depois da primeira, não (O-138): vinham duas em 15 s');
  s.phaseTicks += 45 / DT;
  assert.ok(enorme(true) > 5.9, 'na reta final cabe outra, e o choque é que chama');
});
