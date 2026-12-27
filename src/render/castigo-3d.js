// What holds the victim of a main move (D-253): the crystal, the feathers, the wall of water, the thin tornados... Around the victim
// only, from the size of the bey to a metre or two, and always open in the middle so it is seen. Reads bey.castigo, never changes it.
// Meters. `pecasDoCastigo` only does the math, so the test can check it; the class draws.
import {
  BufferGeometry, Color, CylinderGeometry, DodecahedronGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, OctahedronGeometry, Quaternion, RingGeometry, ShaderMaterial, Vector3,
} from 'three';
import { MM } from '../content/arenas-3d.js';
import { ESCALA_ARENA } from '../sim/constants.js';
import { MATERIA, TINTAS } from './arsenal-3d.js';
import { Helice } from './mistura-3d.js';
import { medirPiso, SOBE } from './piso-da-arena.js';

const V = Math.PI * 2;
const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const sorte = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const E = ESCALA_ARENA / 1.35;
// a: angle around the victim; r: distance; y: height from the floor; inclina: leans outwards; giro: turns around itself.
const peca = (forma, a, r, y, tam, cor, mais = {}) => ({ forma, a, r, y, tam, cor, inclina: 0, giro: 0, ...mais });

// Three dark grooves on the floor, from where it was caught to where it is (Stroblitz drags it in a straight line).
const sulco = (dir, foi, k) => [-1, 0, 1].map((n) => ({ ...peca('risco', 0, 0, 0.008 * E, [(n ? 0.009 : 0.02) * k * E, foi * 1.15, 0.004 * E], n ? '#1d4a63' : '#3f86a8', { deitado: dir }), reto: [-foi / 2, n * 0.03 * E] }));
/** The pieces around the victim. t: seconds in; u: 0 to 1; alto: how high the victim is (m); v: who it goes with (k: 0..1 of presence). */
export const DESENHOS = {
  // The wall of the tornado around it: white rings, wide at the top, that climb with the victim.
  orbita: (t, u, alto) => Array.from({ length: 12 }, (_, i) => { const y = (i / 12 + t * 0.8) % 1; return peca('gota', i * 2.4 - t * 9, (0.05 + 0.1 * y) * E, y * (alto + 0.1 * E), Array(3).fill((0.003 + 0.004 * sorte(i)) * E), i % 2 ? '#ffffff' : '#a9cdea'); }),
  // Galaxy Turbo Twister: three thin white snakes that coil from the floor up to the victim and tighten.
  cobras: (t, u, alto) => Array.from({ length: 8 }, (_, i) => peca('gota', i * 2.4 - t * 11, (0.1 + 0.05 * sorte(i)) * E, ((i / 8 + t) % 1) * (alto + 0.05 * E), Array(3).fill(0.004 * E), '#ffffff')),
  // On fire: tongues that trail behind and lose strength.
  queima: (t, u, alto) => [
    ...Array.from({ length: t < 0.35 ? 12 : 0 }, (_, i) => peca('gota', i * 2.4, (0.03 + 0.5 * t * (0.6 + sorte(i))) * E, alto + (0.02 + 0.4 * t * sorte(i, 5)) * E, Array(3).fill(0.009 * (1 - t / 0.35) * E), i % 3 ? '#ffb03a' : '#fff0b0')),
    ...Array.from({ length: 10 }, (_, i) => { const v = (t * (1.2 + sorte(i)) + sorte(i, 2)) % 1; return peca('gota', i * 2.4 + t * 2, (0.02 + 0.03 * v) * E, alto + 0.16 * v * E, Array(3).fill(0.0045 * (1 - v) * E * (1 - 0.6 * u)), i % 2 ? '#ffd34a' : '#ff7a1a'); }),
  ],
  // Tempest: nine red feathers fall one by one and stay stuck around it, tips on the floor, like a sun of nine points.
  penas: (t) => [...Array.from({ length: 22 }, (_, i) => { const v = (t * (0.7 + 0.6 * sorte(i)) + sorte(i, 2)) % 1; return peca('gota', (Math.floor(i * 0.41) / 9) * V + 0.25 * Math.sin(t * 3 + i), (0.118 + 0.03 * v) * E, 0.2 * v * E, Array(3).fill(0.0042 * (1 - v) * suave(t * 4) * E), i % 2 ? '#ffd34a' : '#ff7a1a'); }),
    ...Array.from({ length: 9 }, (_, i) => { const cai = suave((t - i * 0.05) / 0.22); return peca('pena', (i / 9) * V, 0.118 * E, (1 - cai) * 0.9 * E, [0.04 * E, (0.13 + 0.03 * (i % 2)) * E, 0.04 * E], i % 2 ? '#d40d06' : '#ff3a12', { inclina: 0.42 }); })],
  // The black flame opens under it.
  tombo: (t, u) => [
    ...Array.from({ length: 16 }, (_, i) => { const v = (t * 1.8 + sorte(i, 2)) % 1; return peca('gota', i * 2.4, (0.05 + 0.05 * v) * E, 0.3 * v * E, Array(3).fill(0.004 * (1 - v) * E), i % 2 ? '#ff4fc3' : '#6d18cf'); }),
    // Black feathers with a magenta edge, torn off upwards: it is the fire of a phoenix, not smoke.
    ...Array.from({ length: 12 }, (_, i) => {
      const v = Math.min(1, Math.max(0, t * 1.7 - 0.5 * sorte(i, 4)));
      const g = Math.sin(v * Math.PI);
      const base = { inclina: 0.25 + 0.5 * v, giro: 0.6 * Math.sin(t * 5 + i) };
      return peca('pena', i * 2.4 + t * 2.4, (0.06 + 0.09 * v) * E, (0.02 + 0.34 * v) * E, [0.032 * g * E, 0.095 * g * E, 0.032 * g * E], i % 3 ? '#16051f' : '#b01c8c', base);
    }),
  ],
  // The foam at the foot of the water; the wall is the shader.
  prensa: (t) => Array.from({ length: 40 }, (_, i) => { const v = (t * (1.6 + sorte(i)) + sorte(i, 2)) % 1; return peca('gota', (i / 40) * V, (0.1 + 0.07 * v) * E, (0.004 + 0.07 * v * (1 - v) * 4 * sorte(i, 3)) * E, Array(3).fill((0.0065 - 0.004 * v) * E), i % 3 ? '#ffffff' : '#a9e6ff'); }),
  coluna: (t, u, alto) => Array.from({ length: 40 }, (_, i) => { const v = (t * 1.9 + i / 40) % 1; return i % 2 ? peca('gota', i * 2.4 + t * 5, (0.082 + 0.012 * sorte(i)) * E, v * (alto + 0.09 * E), Array(3).fill(0.0045 * E), i % 3 ? '#ffffff' : '#ffb0f4') : peca('gota', i * 2.4, (0.06 + 0.07 * v) * E, 0.05 * 4 * v * (1 - v) * sorte(i, 3) * E, Array(3).fill((0.006 - 0.004 * v) * E), '#ffd9fb'); }),
  // Mist and sparks, then the shards of when it breaks (`fim`).
  cristal: (t, u, alto) => {
    const treme = u > 0.72 ? 0.0025 * E * Math.sin(t * 90) : 0;
    const sobe = (i) => suave((t - 0.32 - 0.02 * i) / 0.14);
    return [
      ...Array.from({ length: 7 }, (_, i) => peca('lasca', i * 2.4 - t * 2.6, (0.1 - 0.03 * suave(t / 0.5) + 0.03 * sorte(i)) * E, alto + (0.01 + 0.09 * sorte(i, 4)) * E, Array(3).fill(0.005 * E * (1 + Math.sin(t * 9 + i))), '#ffffff', { giro: t * 5 + i })),
      ...Array.from({ length: 9 }, (_, i) => { const h = (0.05 + 0.045 * sorte(i, 6)) * E * sobe(i); return peca('lasca', (i / 9) * V + 0.3 * sorte(i, 7), 0.052 * E + treme, 0.3 * h, [0.014 * E * sobe(i), h, 0.014 * E * sobe(i)], i % 2 ? '#a9e2f5' : '#4f9fc4', { inclina: 0.42 }); }),
      // The cracks, white, that open before it bursts.
      ...Array.from({ length: u > 0.62 ? 7 : 0 }, (_, i) => peca('galho', i * 2.4, 0.012 * E, alto + 0.005 * E, [0.028 * E, 0.085 * E * suave((u - 0.62) / 0.3), 0.028 * E], '#ffffff', { inclina: 0.3 + 1.1 * sorte(i, 8), giro: i })),
    ];
  },
  // Slabs of the floor that rise under it, twice.
  erupcao: (t, u, alto, dir) => [...Array.from({ length: 9 }, (_, i) => { // the cracks of the floor: short at the first rise, twice as long at the second
    const abre = 0.12 * suave(t / 0.12) + 0.2 * suave((t - 0.4) / 0.12);
    return peca('galho', dir + (i / 9) * V + 0.35 * sorte(i, 9), 0.04 * E, 0.007 * E, [0.045 * E, abre * (0.75 + 0.5 * sorte(i, 8)) * E, 0.012 * E], '#24150b', { inclina: 1.54 });
  }), ...Array.from({ length: 14 }, (_, i) => { // the gravel, thrown at each rise
    const x = t >= 0.4 ? t - 0.4 : t;
    const g = (0.008 + 0.009 * sorte(i, 5)) * E;
    return peca('laje', i * 2.4, (0.05 + (0.18 + 0.2 * sorte(i, 6)) * x) * E, Math.max(0, (1.1 + 0.7 * sorte(i, 7)) * x - 3.6 * x * x) * E, [g, g * 1.3, g], i % 2 ? '#8a5a2c' : '#4a3423', { giro: x * 20 + i, inclina: x * 12 + i });
  }), ...Array.from({ length: 9 }, (_, i) => {
    const segunda = t >= 0.4;
    const x = (segunda ? t - 0.4 : t) - 0.012 * i; // one after the other, around it
    const s = Math.sin(Math.min(1, Math.max(0, x) / (segunda ? 0.36 : 0.28)) * Math.PI) * (segunda ? 2 : 0.8);
    return peca('laje', dir + (i / 9) * V, (0.075 + 0.02 * (i % 2)) * E, -0.01, [0.036 * E, (0.11 + 0.07 * sorte(i, 3)) * s * E, 0.017 * E], ['#4a3423', '#6b4a2c', '#8a5a2c'][i % 3], { inclina: 0.38 });
  })],
  // Stroblitz: thin straight cuts that pass by it, along the way it is dragged.
  // Two tight lanes of cuts beside it and a few over it, always along the way it is dragged.
  arrasta: (t, u, alto, dir, foi = 0) => [...sulco(dir, foi, 1),
    // Dust torn off the floor all along the way: it says that it was dragged, not only passed by.
    ...Array.from({ length: 40 }, (_, i) => { const v = (t * 2.2 + sorte(i, 2)) % 1; return { ...peca('gota', 0, 0, (0.006 + 0.09 * v * (1 - v) * 4 * sorte(i, 3)) * E, Array(3).fill((0.007 - 0.005 * v) * E), i % 3 ? '#8fb9cc' : '#ffffff', { deitado: dir }), reto: [-foi * sorte(i, 4) - 0.1 * v * E, (sorte(i, 5) - 0.5) * (0.06 + 0.14 * v) * E] }; }), ...Array.from({ length: 14 }, (_, i) => { const v = (t * 2.8 + i / 14) % 1; const lado = i % 5 ? (i % 2 ? 1 : -1) * (0.055 + 0.05 * sorte(i, 3)) : 0; return { ...peca('risco', 0, 0, alto + (i % 5 ? 0.012 + 0.03 * sorte(i, 2) : 0.075) * E, [(i % 3 ? 0.0055 : 0.006) * E, (i % 3 ? 0.85 : 1.15) * Math.sin(v * Math.PI) * E, (i % 3 ? 0.0055 : 0.02) * E], ['#ffffff', '#5fb6dc', '#2a6f94'][i % 3], { deitado: dir }), reto: [(0.35 - v) * 0.7 * E, lado * E] }; })],
  // Spiral Lightning: black roots with a magenta edge wrap it.
  espiral: (t, u, alto) => [...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * V + t * 9; const g = Math.floor(t * 14 + i); const base = { inclina: 0.5 + 0.9 * sorte(i, g), giro: g }; return [peca('galho', a, 0.02 * E, alto + 0.01 * E, [0.034 * E, 0.13 * E, 0.034 * E], '#0a0210', base), peca('halo', a, 0.02 * E, alto + 0.01 * E, [0.05 * E, 0.133 * E, 0.05 * E], '#ff2fa8', base)]; }).flat(),
    // Two bolts climb from the floor to it, so the flight has a cause.
    ...Array.from({ length: 10 }, (_, i) => {
      const passo = Math.max(0.03 * E, alto) / 5;
      const a = (i % 2) * Math.PI - t * 9;
      const g = Math.floor(t * 14 + i);
      return [peca('galho', a, 0.03 * E, Math.floor(i / 2) * passo, [0.034 * E, passo * 1.12, 0.034 * E], '#0a0210', { giro: g }), peca('halo', a, 0.03 * E, Math.floor(i / 2) * passo, [0.05 * E, passo * 1.14, 0.05 * E], '#ff2fa8', { giro: g })];
    }).flat()],
  // Lilac tornado under it, with white rings, that vanishes when it lets go.
  ergue: (t, u, alto) => Array.from({ length: 10 }, (_, i) => { const y = (i / 10 + t * 0.9) % 1; return peca('pena', i * 2.4 - t * 6, (0.04 + 0.05 * y) * E, y * (alto + 0.04 * E), [0.014 * E, 0.045 * E, 0.014 * E], i % 2 ? '#ffffff' : '#c9b6ff', { giro: t * 5 + i, inclina: 0.8 }); }),
  // Zeus: black smoke that goes around it; the flash of each hit is `golpe`.
  trevas: (t, u, alto) => Array.from({ length: 10 }, (_, i) => { const a = i * 2.4 - t * (4 + 2 * sorte(i)); return peca('lasca', a, (0.09 + 0.04 * sorte(i, 2)) * E, alto + 0.09 * sorte(i, 3) * E, Array(3).fill((0.004 + 0.005 * sorte(i, 5)) * E * suave(t * 4)), i % 3 ? '#0a0612' : '#a07bff', { giro: t * 3 + i }); }),
};
/** How far the black flame has turned the victim (rad): upside down, held there a moment, and back on its tip as it falls (T1 ep. 43). */
export const viradaDoTombo = (c) => { const u = c.t / c.dura; return Math.PI * (suave(u / 0.35) + suave((u - 0.65) / 0.35)); };
/** Next to the lens the pieces shrink, or the slabs of the floor covered the whole fight. */
export const cabeNaLente = (longe) => Math.min(1, Math.max(0.2, longe / 1.15));
const ESTILHACOS = { cristal: ['lasca', '#cfeefb'], penas: ['pena', '#ff3a12'], erupcao: ['laje', '#96602c'], prensa: ['gota', '#d8f4ff'], coluna: ['gota', '#d57bff'], trevas: ['lasca', '#4a2a86'], tombo: ['pena', '#5a1070'], cobras: ['gota', '#eaf6ff'], espiral: ['lasca', '#ff2fa8'] };
// Drops and slabs flew as big as the bey and read as toy blocks: each shape has its own size.
const GRAO = { gota: 0.22, laje: 0.42, lasca: 0.5, pena: 1 };
/** When it lets go: the pieces fly away and fall. */
export const pecasDoFim = (tipo, t, dir = 0, foi = 0) => {
  if (tipo === 'arrasta') return t < 0.6 ? sulco(dir, foi, 1 - t / 0.6) : [];
  const [forma, cor] = ESTILHACOS[tipo] ?? [];
  if (!forma || t > 0.7) return [];
  if (tipo === 'cristal') { // eight big plates of the shell part at once, then fall, with the dust of the ice between them
    const abre = 1 - (1 - Math.min(1, t / 0.7)) ** 3;
    const some = 1 - suave((t - 0.4) / 0.3);
    return Array.from({ length: 16 }, (_, i) => {
      const placa = i < 8;
      const g = (placa ? 0.022 + 0.009 * sorte(i) : 0.008) * E * some;
      return peca('lasca', i * (placa ? V / 8 : 2.4), (0.05 + (placa ? 0.2 : 0.34) * (0.7 + 0.5 * sorte(i, 2)) * abre) * E, Math.max(0.01, 0.05 + (0.7 + 0.5 * sorte(i, 3)) * t - 2.4 * t * t) * E, placa ? [g, g * 2.2, g * 0.45] : [g, g, g], i % 2 ? '#a9e2f5' : '#4f9fc4', { inclina: 0.4 + t * 5 * (0.5 + sorte(i, 4)), giro: t * 4 * (i % 3) });
    });
  }
  return Array.from({ length: forma === 'gota' ? 40 : 16 }, (_, i) => { const g = (0.02 + 0.016 * sorte(i)) * (tipo === 'tombo' ? 0.25 : GRAO[forma]) * E * (1 - t / 0.7); return peca(forma, i * 2.4, (0.03 + (0.5 + 0.5 * sorte(i, 2)) * t) * E, Math.max(0, (0.03 + (0.9 + 0.7 * sorte(i, 3)) * t - 2.6 * t * t) * E), forma === 'pena' ? [g, g * 3, g] : [g, g * 1.5, g], cor, { giro: t * 14 + i, inclina: i }); });
};

function folha() {
  const g = new BufferGeometry();
  // Barbs: the edge goes in and out on the way to the tip, or it reads as a stake.
  const [m, l] = [[0, 0.12, 0.3, 0.36, 0.52, 0.57, 0.72, 0.77, 1], [0.03, 0.05, 0.36, 0.24, 0.38, 0.23, 0.3, 0.16, 0]];
  const p = [];
  for (let i = 0; i < m.length - 1; i++) for (const s of [-1, 1]) p.push(0, m[i], 0.12, 0, m[i + 1], 0.12, s * l[i], m[i], 0, 0, m[i + 1], 0.12, s * l[i + 1], m[i + 1], 0, s * l[i], m[i], 0);
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  // Dark at the quill, bright at the edge and the middle rib, or it reads as a paper leaf.
  g.setAttribute('color', new Float32BufferAttribute(p.flatMap((_, i) => (i % 3 ? [] : Array(3).fill(Math.abs(p[i]) < 0.01 ? 0.45 + 0.35 * p[i + 1] : 0.7 + 0.6 * p[i + 1]))), 3));
  g.computeVertexNormals();
  return g;
}
function raiz() {
  const g = new CylinderGeometry(0.02, 0.2, 1, 5, 8).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const n = Math.round(p.getY(i) * 8); if (n) { p.setX(i, p.getX(i) + (sorte(n, 3) - 0.5) * 0.9); p.setZ(i, p.getZ(i) + (sorte(n, 4) - 0.5) * 0.9); } }
  g.computeVertexNormals();
  return g;
}
// Standing water, cut open at the front (GR ep. 16): blue and clear, white foam at the foot, moving down on the victim.
const AGUA_V = 'varying vec2 u;varying float perto;uniform float t;void main(){u=uv;float o=1.+.06*sin(uv.x*25.+t*9.+uv.y*6.)+.05*sin(uv.x*11.-t*6.)+.3*pow(max(1.-uv.y,0.),6.);vec4 w=modelMatrix*vec4(position.x*o,position.y,position.z*o,1.);perto=smoothstep(.2,.7,distance(w.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*w;}';
const AGUA_F = `uniform float t,forca;uniform vec3 c1,c2;varying vec2 u;varying float perto;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float w=n(vec2(u.x*9.,u.y*5.+t*5.))*.6+n(vec2(u.x*21.,u.y*11.+t*9.))*.4;vec3 c=mix(c1,c2,smoothstep(.3,.7,w));c=mix(c,vec3(1.),smoothstep(.72,.8,w)*.8+smoothstep(.13,.02,u.y+.06*w));
float lado=smoothstep(.02,.1+.22*w,u.x)*smoothstep(.98,.9-.22*w,u.x);gl_FragColor=vec4(c,forca*perto*lado*smoothstep(1.,.6,u.y)*(.62+.3*w));
#include <colorspace_fragment>
}`;

// The skin of wind, fire or dark around the victim, in the matter of the elements. The half near the lens is almost clear.
export const CAPAS = {
  orbita: { des: 'vento', base: 0.055, topo: 0.17, alto: 0.2, gira: 9, forca: 0.95, chao: true },
  ergue: { cor: [0, '#43289a', '#a88cf5', '#ffffff'], base: 0.04, topo: 0.2, alto: 0.14, gira: 7, forca: 1, chao: true },
  coluna: { cor: [3, '#7a12b0', '#e23ee0', '#ffe0fb'], base: 0.095, topo: 0.075, alto: 0.12, gira: 3.5, forca: 1, chao: true },
  queima: { des: 'fogo', base: 0.05, topo: 0.02, alto: 0.25, gira: 1.6, forca: 1, apaga: 0.4 },
  tombo: { cor: [1, '#a93cff', '#22063a', '#030006'], base: 0.085, topo: 0.15, alto: 0.14, gira: 2.2, forca: 1, abre: true, chao: true },
  trevas: { cor: [1, '#6a35d8', '#160a30', '#020106'], base: 0.06, topo: 0.19, alto: 0.15, gira: -5, forca: 1, chao: true },
};
/** The mark on the floor under the victim: what ties the move to the arena. cor: element and colours; raio: m; forca. */
export const PISOS = {
  orbita: { des: 'vento', raio: 0.19, forca: 0.8 }, cobras: { des: 'vento', raio: 0.17, forca: 0.8 }, ergue: { cor: CAPAS.ergue.cor, raio: 0.17, forca: 0.8 }, queima: { des: 'fogo', raio: 0.13, forca: 0.85 },
  penas: { des: 'fogo', raio: 0.17, forca: 0.6 }, tombo: { cor: CAPAS.tombo.cor, raio: 0.2, forca: 0.95 }, prensa: { des: 'agua', raio: 0.2, forca: 0.8, bate: (t) => (t * 1.7) % 1 }, coluna: { cor: CAPAS.coluna.cor, raio: 0.19, forca: 0.85 },
  cristal: { des: 'gelo', raio: 0.17, forca: 0.85 }, erupcao: { des: 'terra', raio: 0.29, forca: 0.95, bate: (t) => Math.min(1, (t < 0.4 ? t : t - 0.4) / 0.33) }, espiral: { des: 'raio-negro', raio: 0.17, forca: 0.8 }, trevas: { des: 'trevas', raio: 0.24, forca: 0.9 },
};
const CAPA_V = `varying vec2 u;varying vec3 vL;varying float perto,face;uniform float t,base,topo;
void main(){u=uv;vL=position;float y=position.y,r=mix(base,topo,pow(max(y,0.),1.4))*(1.+.09*sin(uv.x*12.566+t*7.+y*8.));vec4 w=modelMatrix*vec4(position.x*r,y,position.z*r,1.);
vec2 v=normalize(cameraPosition.xz-modelMatrix[3].xz);face=abs(dot(normalize(position.xz),v));perto=mix(1.,.3,smoothstep(-.1,.75,dot(normalize(position.xz),v)))*smoothstep(.2,.7,distance(w.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*w;}`;
const CAPA_F = `${MATERIA}uniform float gira;varying float face;void main(){float a=u.x*6.2832-t*gira-u.y*4.;vec2 q=vec2(cos(a)*1.9+u.y,u.y*2.6-t*(elem>.5&&elem<1.5?4.5:1.8)+sin(a)*1.5);vec4 m=materia(q,1.-u.y*.8);if(elem<.5){float k=smoothstep(.35,.6,fbm(q*vec2(.6,2.)+3.));m.rgb=mix(m.rgb,c1*.7,k*.55*(1.-smoothstep(.5,.9,m.a)));m.a=max(m.a,k*.7);}
float topo=smoothstep(1.,.45,u.y+.35*n(q*1.6));gl_FragColor=vec4(m.rgb,m.a*topo*smoothstep(0.,.06,u.y)*smoothstep(0.,.5,face+.25*n(q*2.))*forca*perto); // no hard side: a tube of flame read as a box
#include <colorspace_fragment>
}`;

const PISO_V = `varying vec2 u;varying vec3 vL;varying float perto;uniform float piso;uniform vec3 curva;void main(){u=uv;vL=position;perto=1.;vec4 w=modelMatrix*vec4(position.x,0.,position.y,1.);w.y=${SOBE}+.005;gl_Position=projectionMatrix*viewMatrix*w;}`;
const PISO_F = `${MATERIA}uniform float onda;void main(){float r=length(vL.xy),a=atan(vL.y,vL.x),g=a+t*2.2-r*4.;vec4 m=materia(vec2(cos(g),sin(g))*r*2.6,1.-r);float beira=.62+.2*n(vec2(cos(a),sin(a))*3.+t);
float al=m.a*smoothstep(beira,beira-.28,r)*smoothstep(.0,.2,r);float x=r-onda;float aro=onda>.01?smoothstep(.07,.0,abs(x))*smoothstep(1.,.55,onda):0.;gl_FragColor=vec4(mix(m.rgb,c3,aro),max(al,aro)*forca);
#include <colorspace_fragment>
}`;

const TETO = { pena: 16, gota: 44, lasca: 16, laje: 24, risco: 17, galho: 19, halo: 19 };

export class Castigo3D {
  // chao(x, z): height of the floor. One set for each victim.
  constructor(cena, chao) {
    this.chao = chao;
    this.grupo = new Group();
    cena.add(this.grupo);
    const luz = (mais = {}) => new MeshBasicMaterial({ color: '#fff', toneMapped: false, ...mais });
    const solido = (mais = {}) => new MeshStandardMaterial({ color: '#fff', roughness: 0.7, flatShading: true, ...mais });
    const { piso, curva } = medirPiso(chao);
    const materia = (extra) => ({ ...Object.fromEntries(['t', 'forca', 'elem', ...extra].map((k) => [k, { value: 0 }])), c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() } });
    this.lados = [0, 1].map(() => {
      const g = new Group();
      g.visible = false;
      this.grupo.add(g);
      const formas = {
        pena: [folha(), luz({ side: DoubleSide, vertexColors: true })],
        gota: [new OctahedronGeometry(1, 1), luz()], lasca: [new OctahedronGeometry(1, 0), solido({ roughness: 0.15, emissive: '#6fb8c8', emissiveIntensity: 0.5 })], laje: [new CylinderGeometry(0.7, 1, 1, 5).translate(0, 0.5, 0), solido()],
        risco: [new OctahedronGeometry(0.5, 0), luz()], galho: [raiz(), luz()], halo: [raiz(), luz({ side: 1 })],
      };
      const malhas = Object.fromEntries(Object.entries(formas).map(([nome, [geo, m]]) => {
        const x = new InstancedMesh(geo, m, TETO[nome]);
        Object.assign(x, { frustumCulled: false, renderOrder: 7, castShadow: Boolean(m.isMeshStandardMaterial) });
        g.add(x);
        return [nome, x];
      }));
      const cristal = new Mesh(new DodecahedronGeometry(1, 0), new MeshPhysicalMaterial({ color: '#a8e6dc', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, flatShading: true, emissive: '#3f9d98', emissiveIntensity: 0.35, clearcoat: 1, depthWrite: false }));
      const agua = new Mesh(new CylinderGeometry(1.35, 1, 1, 40, 8, true, 0.55, V - 1.9).translate(0, 0.5, 0), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { t: { value: 0 }, forca: { value: 0 }, c1: { value: new Color() }, c2: { value: new Color() } }, vertexShader: AGUA_V, fragmentShader: AGUA_F }));
      const cano = new CylinderGeometry(1, 1, 1, 40, 14, true).translate(0, 0.5, 0);
      const capas = [0, 1].map(() => new Mesh(cano, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: materia(['base', 'topo', 'gira']), vertexShader: CAPA_V, fragmentShader: CAPA_F })));
      const marca = new Mesh(new RingGeometry(0.01, 1, 48, 10), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { ...materia(['onda']), piso: { value: piso }, curva: { value: curva } }, vertexShader: PISO_V, fragmentShader: PISO_F }));
      const cobras = new Helice(g, 3, [0.35, 0.9]);
      cobras.vestir(Array(3).fill('vento'));
      for (const m of [cristal, agua, ...capas, marca]) { Object.assign(m, { frustumCulled: false, visible: false, renderOrder: 7.1 }); g.add(m); }
      marca.renderOrder = 3.4;
      return { g, malhas, cristal, agua, capas, marca, cobras, tipo: null, t: 0, fim: 99, pos: new Vector3(), piso: 0, flash: 0, bateu: 0 };
    });
    this.a = { m: new Matrix4(), p: new Vector3(), q: new Quaternion(), r: new Quaternion(), s: new Vector3(), c: new Color(), x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
  }

  // pes: floor position of each bey; alturas: how high each one is (m).
  mover(state, pes, alturas, dt, camera) {
    state.beys.forEach((b, i) => {
      const l = this.lados[i];
      const c = b.castigo;
      if (c) {
        if (l.tipo !== c.tipo || c.t < l.t) Object.assign(l, { bateu: 0, flash: 0 });
        Object.assign(l, { tipo: c.tipo, t: c.t, u: Math.min(1, c.t / c.dura), dir: c.dir, foi: Math.hypot(b.x - c.x, b.y - c.y) * MM, fim: -1, alto: alturas[i] });
        l.pos.copy(pes[i]);
        if (c.bateu !== l.bateu) { l.bateu = c.bateu; l.flash = 1; }
      } else if (l.fim < 0) l.fim = 0;
      else l.fim += dt;
      l.flash = Math.max(0, l.flash - 3.5 * dt);
      const pecas = c ? DESENHOS[l.tipo]?.(l.t, l.u, l.alto, l.dir, l.foi) ?? [] : pecasDoFim(l.tipo, l.fim, l.dir, l.foi);
      l.g.visible = pecas.length > 0 || Boolean(c) || (l.fim >= 0 && l.fim < 0.6 && Boolean(l.tipo));
      if (!l.g.visible) return;
      l.g.position.set(l.pos.x, l.pos.y, l.pos.z);
      this.por(l, pecas, cabeNaLente(camera ? camera.position.distanceTo(l.pos) : 9));
      const d = c && CAPAS[l.tipo];
      l.capas.forEach((m, k) => {
        m.visible = Boolean(d);
        if (!d) return;
        const q = this.tingir(m, d, l.flash * 0.18);
        const abre = (d.abre ? suave(l.u * 2.5) : 1) * (k ? 1.45 : 1); // the second one is the loose air around the first
        q.t.value = l.t + i * 3 + k * 1.7; q.gira.value = d.gira * (k ? 0.6 : 1); q.topo.value = d.topo * E * abre * (1 + 0.45 * l.flash);
        q.base.value = d.base * E * abre * (1 - 0.35 * l.flash); // each hit squeezes and blows it (Zeus): four pulses, not only a whirl
        q.forca.value = d.forca * (k ? 0.4 : 1) * suave(l.t / 0.15) * suave((1 - l.u) * 6) * (1 - (d.apaga ?? 0) * l.u);
        m.position.y = d.chao ? 0 : l.alto;
        m.scale.y = (d.alto * E + (d.chao ? l.alto : 0)) * (d.abre ? 0.4 + 0.6 * Math.sin(Math.min(1, l.u * 1.2) * Math.PI) : 1) * (k ? 0.8 : 1);
      });
      const f = PISOS[l.tipo];
      l.marca.visible = Boolean(f) && (Boolean(c) || l.fim < 0.6);
      if (l.marca.visible) {
        const q = this.tingir(l.marca, f, 0);
        l.marca.scale.setScalar(f.raio * E * (c ? 0.5 + 0.5 * suave(l.t / 0.25) : 1 + 0.5 * l.fim) * 1.25);
        q.t.value = l.t + Math.max(0, l.fim); q.forca.value = f.forca * (c ? suave(l.t / 0.15) : 1 - l.fim / 0.6);
        // The shock ring: when it lets go, and at each hit of the dark one.
        q.onda.value = c ? f.bate?.(l.t) ?? (l.flash > 0.01 ? 1 - l.flash : 0) : Math.min(1, 0.05 + l.fim / 0.5);
      }
      l.cobras.mover({ sobe: suave(l.t / 0.35), forca: c && l.tipo === 'cobras' ? suave((1 - l.u) * 6) : 0 }, 0, 0, l.t * 1.6, { alto: l.alto + 0.14 * E, raio: 0.165 * E * (1 - 0.3 * (l.u ?? 0)), grosso: 0.018 * E, voltas: 5 });
      const gelo = c && l.tipo === 'cristal' ? suave((l.t - 0.35) / 0.18) : 0;
      l.cristal.visible = gelo > 0.02;
      l.cristal.position.y = l.alto + 0.014 * E;
      l.cristal.scale.set(0.055 * E * gelo, 0.082 * E * gelo, 0.055 * E * gelo);
      const molha = c && l.tipo === 'prensa' ? suave(l.t / 0.25) : 0;
      l.agua.visible = molha > 0.02;
      if (molha) {
        const u = l.agua.material.uniforms;
        const r = 0.115 - 0.04 * l.u - 0.012 * Math.sin(l.t * 1.7 * V);
        l.agua.scale.set(r * E, 0.62 * E * molha, r * E);
        // The opening always looks at the lens, or the wall would hide who is inside.
        if (camera) l.agua.rotation.y = Math.atan2(camera.position.x - l.pos.x, camera.position.z - l.pos.z) + 0.4;
        u.t.value = l.t; u.forca.value = molha;
        u.c1.value.set('#0a6fd8'); u.c2.value.set('#26cdf0');
      }
    });
  }

  tingir(m, d, claro) {
    const q = m.material.uniforms;
    const [elem, ...cores] = d.cor ?? TINTAS[d.des];
    q.elem.value = elem;
    cores.forEach((x, k) => { q[`c${k + 1}`].value.set(x); if (claro) q[`c${k + 1}`].value.lerp(this.clarao ??= new Color('#b79bff'), claro); });
    return q;
  }

  por(l, pecas, cabe = 1) {
    const { a } = this;
    const usou = {};
    for (const p of pecas) {
      const malha = l.malhas[p.forma];
      const n = usou[p.forma] ?? 0;
      if (n >= malha.instanceMatrix.count) continue;
      usou[p.forma] = n + 1;
      a.q.setFromAxisAngle(a.y, -p.a);
      a.p.set(Math.cos(p.a) * p.r, p.y, Math.sin(p.a) * p.r);
      if (p.reto) { // along the way the victim goes
        const [f, s] = p.reto;
        a.p.set(Math.cos(p.deitado) * f - Math.sin(p.deitado) * s, p.y, Math.sin(p.deitado) * f + Math.cos(p.deitado) * s);
        a.q.setFromAxisAngle(a.y, -p.deitado).multiply(a.r.setFromAxisAngle(a.z, Math.PI / 2));
      } else a.q.multiply(a.r.setFromAxisAngle(a.z, -p.inclina));
      if (p.giro) a.q.multiply(a.r.setFromAxisAngle(a.y, p.giro));
      a.s.set(Math.max(1e-5, p.tam[0] * cabe), Math.max(1e-5, p.tam[1] * cabe), Math.max(1e-5, p.tam[2] * cabe));
      malha.setMatrixAt(n, a.m.compose(a.p, a.q, a.s));
      a.c.set(p.cor);
      if (l.flash) a.c.lerp(this.branco ??= new Color('#fff'), l.flash * 0.5);
      malha.setColorAt(n, a.c);
    }
    for (const [nome, m] of Object.entries(l.malhas)) {
      m.count = usou[nome] ?? 0;
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
