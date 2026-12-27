// What holds the victim of a main move (D-253): the crystal, the feathers, the wall of water, the thin tornados... Around the victim
// only, from the size of the bey to a metre or two, and always open in the middle so it is seen. Reads bey.castigo, never changes it.
// Meters. `pecasDoCastigo` only does the math, so the test can check it; the class draws.
import {
  BufferGeometry, Color, CylinderGeometry, DodecahedronGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, OctahedronGeometry, Quaternion, ShaderMaterial, Vector3,
} from 'three';
import { ESCALA_ARENA } from '../sim/constants.js';
import { MATERIA, TINTAS } from './arsenal-3d.js';
import { Helice } from './mistura-3d.js';

const V = Math.PI * 2;
const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const sorte = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const E = ESCALA_ARENA / 1.35;
// a: angle around the victim; r: distance; y: height from the floor; inclina: leans outwards; giro: turns around itself.
const peca = (forma, a, r, y, tam, cor, mais = {}) => ({ forma, a, r, y, tam, cor, inclina: 0, giro: 0, ...mais });

/** The pieces around the victim. t: seconds in; u: 0 to 1; alto: how high the victim is (m); v: who it goes with (k: 0..1 of presence). */
export const DESENHOS = {
  // The wall of the tornado around it: white rings, wide at the top, that climb with the victim.
  orbita: (t, u, alto) => Array.from({ length: 12 }, (_, i) => { const y = (i / 12 + t * 0.8) % 1; return peca('gota', i * 2.4 - t * 9, (0.05 + 0.1 * y) * E, y * (alto + 0.1 * E), Array(3).fill((0.003 + 0.004 * sorte(i)) * E), i % 2 ? '#ffffff' : '#a9cdea'); }),
  // Galaxy Turbo Twister: three thin white snakes that coil from the floor up to the victim and tighten.
  cobras: (t, u, alto) => Array.from({ length: 8 }, (_, i) => peca('gota', i * 2.4 - t * 11, (0.1 + 0.05 * sorte(i)) * E, ((i / 8 + t) % 1) * (alto + 0.05 * E), Array(3).fill(0.004 * E), '#ffffff')),
  // On fire: tongues that trail behind and lose strength.
  queima: (t, u, alto) => Array.from({ length: 10 }, (_, i) => { const v = (t * (1.2 + sorte(i)) + sorte(i, 2)) % 1; return peca('gota', i * 2.4 + t * 2, (0.02 + 0.03 * v) * E, alto + 0.16 * v * E, Array(3).fill(0.0035 * (1 - v) * E * (1 - 0.6 * u)), i % 2 ? '#ffd34a' : '#ff7a1a'); }),
  // Tempest: nine red feathers fall one by one and stay stuck around it, tips on the floor, like a sun of nine points.
  penas: (t) => Array.from({ length: 9 }, (_, i) => { const cai = suave((t - i * 0.05) / 0.22); return peca('pena', (i / 9) * V, 0.118 * E, (1 - cai) * 0.9 * E, [0.04 * E, (0.13 + 0.03 * (i % 2)) * E, 0.04 * E], i % 2 ? '#d40d06' : '#ff3a12', { inclina: 0.42 }); }),
  // The black flame opens under it.
  tombo: (t, u) => Array.from({ length: 12 }, (_, i) => { const v = (t * 1.8 + sorte(i, 2)) % 1; return peca('gota', i * 2.4, (0.05 + 0.05 * v) * E, 0.26 * v * E, Array(3).fill(0.004 * (1 - v) * E), i % 2 ? '#ff4fc3' : '#6d18cf'); }),
  // The foam at the foot of the water; the wall is the shader.
  prensa: (t) => Array.from({ length: 20 }, (_, i) => peca('gota', (i / 20) * V + 0.4 * Math.sin(t * 2 + i), (0.1 + 0.014 * Math.sin(t * 13 + i * 2)) * E, 0.006 * E, Array(3).fill((0.01 + 0.012 * sorte(i, Math.floor(t * 9))) * E), i % 3 ? '#ffffff' : '#a9e6ff')),
  coluna: (t, u, alto) => Array.from({ length: 22 }, (_, i) => { const v = (t * 2.2 + i / 22) % 1; return peca('gota', i * 2.4, (0.045 + 0.05 * v) * E, v * (alto + 0.07 * E), Array(3).fill((0.02 - 0.012 * v) * E), i % 3 ? '#ffffff' : '#d57bff'); }),
  // Mist and sparks, then the shards of when it breaks (`fim`).
  cristal: (t, u, alto) => Array.from({ length: 12 }, (_, i) => peca('lasca', i * 2.4 - t * 2.6, (0.1 - 0.035 * suave(t / 0.5) + 0.02 * sorte(i)) * E, alto + (0.01 + 0.07 * sorte(i, 4)) * E, Array(3).fill(0.006 * E * (1 + Math.sin(t * 9 + i))), '#ffffff', { giro: t * 5 + i })),
  // Slabs of the floor that rise under it, twice.
  erupcao: (t) => Array.from({ length: 9 }, (_, i) => { const x = Math.min(t, 0.4) === t ? t : t - 0.4; const s = Math.sin(Math.min(1, x / 0.34) * Math.PI) * (t < 0.4 ? 0.6 : 1); return peca('laje', (i / 9) * V + 0.3 * sorte(i), (0.05 + 0.024 * sorte(i, 2)) * E, -0.01, [0.034 * E, (0.06 + 0.07 * sorte(i, 3)) * s * E, 0.02 * E], ['#7a4a22', '#96602c', '#c8742c'][i % 3], { inclina: 0.5 }); }),
  // Stroblitz: thin straight cuts that pass by it, along the way it is dragged.
  arrasta: (t, u, alto, dir) => Array.from({ length: 14 }, (_, i) => { const v = (t * 3.4 + sorte(i)) % 1; return { ...peca('risco', 0, 0, alto + (0.008 + 0.12 * sorte(i, 2)) * E, [0.0045 * E, 0.3 * Math.sin(v * Math.PI) * E, 0.0045 * E], ['#ffffff', '#8fd8f5', '#0b2a40'][i % 3], { deitado: dir }), reto: [(v - 0.65) * 0.6 * E, (sorte(i, 3) - 0.5) * 0.2 * E] }; }),
  // Spiral Lightning: black roots with a magenta edge wrap it.
  espiral: (t, u, alto) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * V + t * 9; const g = Math.floor(t * 14 + i); const base = { inclina: 0.5 + 0.9 * sorte(i, g), giro: g }; return [peca('galho', a, 0.02 * E, alto + 0.01 * E, [0.034 * E, 0.13 * E, 0.034 * E], '#0a0210', base), peca('halo', a, 0.02 * E, alto + 0.01 * E, [0.05 * E, 0.133 * E, 0.05 * E], '#ff2fa8', base)]; }).flat(),
  // Lilac tornado under it, with white rings, that vanishes when it lets go.
  ergue: (t, u, alto) => Array.from({ length: 10 }, (_, i) => { const y = (i / 10 + t * 0.9) % 1; return peca('pena', i * 2.4 - t * 6, (0.04 + 0.05 * y) * E, y * (alto + 0.04 * E), [0.014 * E, 0.045 * E, 0.014 * E], i % 2 ? '#ffffff' : '#c9b6ff', { giro: t * 5 + i, inclina: 0.8 }); }),
  // Zeus: black smoke that goes around it; the flash of each hit is `golpe`.
  trevas: (t, u, alto) => Array.from({ length: 10 }, (_, i) => { const a = i * 2.4 - t * (4 + 2 * sorte(i)); return peca('lasca', a, (0.09 + 0.04 * sorte(i, 2)) * E, alto + 0.09 * sorte(i, 3) * E, Array(3).fill((0.004 + 0.005 * sorte(i, 5)) * E * suave(t * 4)), i % 3 ? '#0a0612' : '#a07bff', { giro: t * 3 + i }); }),
};
const ESTILHACOS = { cristal: ['lasca', '#cfeefb'], penas: ['pena', '#ff3a12'], erupcao: ['laje', '#96602c'], prensa: ['gota', '#d8f4ff'], coluna: ['gota', '#d57bff'], trevas: ['lasca', '#4a2a86'], tombo: ['gota', '#ff4fc3'] };
/** When it lets go: the pieces fly away and fall. */
export const pecasDoFim = (tipo, t) => {
  const [forma, cor] = ESTILHACOS[tipo] ?? [];
  if (!forma || t > 0.7) return [];
  return Array.from({ length: 16 }, (_, i) => { const g = (0.02 + 0.016 * sorte(i)) * E * (1 - t / 0.7); return peca(forma, i * 2.4, (0.03 + (0.5 + 0.5 * sorte(i, 2)) * t) * E, Math.max(0, (0.03 + (0.9 + 0.7 * sorte(i, 3)) * t - 2.6 * t * t) * E), forma === 'pena' ? [g, g * 3, g] : [g, g * 1.5, g], cor, { giro: t * 14 + i, inclina: i }); });
};

function folha() {
  const g = new BufferGeometry();
  const [m, l] = [[0, 0.2, 0.55, 1], [0.04, 0.34, 0.4, 0]];
  const p = [];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.push(0, m[i], 0.12, 0, m[i + 1], 0.12, s * l[i], m[i], 0, 0, m[i + 1], 0.12, s * l[i + 1], m[i + 1], 0, s * l[i], m[i], 0);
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
const AGUA_V = 'varying vec2 u;varying float perto;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);perto=smoothstep(.2,.7,distance(w.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*w;}';
const AGUA_F = `uniform float t,forca;uniform vec3 c1,c2;varying vec2 u;varying float perto;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float w=n(vec2(u.x*9.,u.y*5.+t*5.))*.6+n(vec2(u.x*21.,u.y*11.+t*9.))*.4;vec3 c=mix(c1,c2,smoothstep(.3,.7,w));c=mix(c,vec3(1.),smoothstep(.72,.8,w)*.8+smoothstep(.13,.02,u.y+.06*w));
float lado=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x);gl_FragColor=vec4(c,forca*perto*lado*smoothstep(1.,.6,u.y)*(.62+.3*w));
#include <colorspace_fragment>
}`;

// The skin of wind, fire or dark around the victim, in the matter of the elements. The half near the lens is almost clear.
export const CAPAS = {
  orbita: { des: 'vento', base: 0.055, topo: 0.17, alto: 0.2, gira: 9, forca: 0.85, chao: true },
  ergue: { cor: [0, '#5a3fb0', '#c9b6ff', '#ffffff'], base: 0.035, topo: 0.12, alto: 0.06, gira: 7, forca: 0.85, chao: true },
  queima: { des: 'fogo', base: 0.034, topo: 0.012, alto: 0.15, gira: 1.6, forca: 1, apaga: 0.5 },
  tombo: { des: 'fogo-negro', base: 0.07, topo: 0.11, alto: 0.3, gira: 2.2, forca: 1, abre: true },
  trevas: { des: 'trevas', base: 0.09, topo: 0.15, alto: 0.17, gira: -5, forca: 0.95 },
};
const CAPA_V = `varying vec2 u;varying vec3 vL;varying float perto;uniform float t,base,topo;
void main(){u=uv;vL=position;float y=position.y,r=mix(base,topo,pow(y,1.4))*(1.+.09*sin(uv.x*12.566+t*7.+y*8.));vec4 w=modelMatrix*vec4(position.x*r,y,position.z*r,1.);
vec2 v=normalize(cameraPosition.xz-modelMatrix[3].xz);perto=mix(1.,.3,smoothstep(-.1,.75,dot(normalize(position.xz),v)))*smoothstep(.2,.7,distance(w.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*w;}`;
const CAPA_F = `${MATERIA}uniform float gira;void main(){float a=u.x*6.2832-t*gira-u.y*4.;vec2 q=vec2(cos(a)*1.9+u.y,u.y*2.6-t*(elem>.5&&elem<1.5?4.5:1.8)+sin(a)*1.5);vec4 m=materia(q,1.-u.y*.8);
float topo=smoothstep(1.,.45,u.y+.35*n(q*1.6));gl_FragColor=vec4(m.rgb,m.a*topo*smoothstep(0.,.06,u.y)*forca*perto);
#include <colorspace_fragment>
}`;

const TETO = { pena: 16, gota: 22, lasca: 16, laje: 16, risco: 14, galho: 9, halo: 9 };

export class Castigo3D {
  // chao(x, z): height of the floor. One set for each victim.
  constructor(cena, chao) {
    this.chao = chao;
    this.grupo = new Group();
    cena.add(this.grupo);
    const luz = (mais = {}) => new MeshBasicMaterial({ color: '#fff', toneMapped: false, ...mais });
    const solido = (mais = {}) => new MeshStandardMaterial({ color: '#fff', roughness: 0.7, flatShading: true, ...mais });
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
      const capa = new Mesh(new CylinderGeometry(1, 1, 1, 40, 14, true).translate(0, 0.5, 0), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { ...Object.fromEntries(['t', 'forca', 'elem', 'base', 'topo', 'gira'].map((k) => [k, { value: 0 }])), c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() } }, vertexShader: CAPA_V, fragmentShader: CAPA_F }));
      const cobras = new Helice(g, 3, [0.35, 0.9]);
      cobras.vestir(Array(3).fill('vento'));
      for (const m of [cristal, agua, capa]) { Object.assign(m, { frustumCulled: false, visible: false, renderOrder: 7.1 }); g.add(m); }
      return { g, malhas, cristal, agua, capa, cobras, tipo: null, t: 0, fim: 99, pos: new Vector3(), piso: 0, flash: 0, bateu: 0 };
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
        Object.assign(l, { tipo: c.tipo, t: c.t, u: Math.min(1, c.t / c.dura), dir: c.dir, fim: -1, alto: alturas[i] });
        l.pos.copy(pes[i]);
        if (c.bateu !== l.bateu) { l.bateu = c.bateu; l.flash = 1; }
      } else if (l.fim < 0) l.fim = 0;
      else l.fim += dt;
      l.flash = Math.max(0, l.flash - 5 * dt);
      const pecas = c ? DESENHOS[l.tipo]?.(l.t, l.u, l.alto, l.dir) ?? [] : pecasDoFim(l.tipo, l.fim);
      l.g.visible = pecas.length > 0;
      if (!l.g.visible) return;
      l.g.position.set(l.pos.x, l.pos.y, l.pos.z);
      this.por(l, pecas);
      const d = c && CAPAS[l.tipo];
      l.capa.visible = Boolean(d);
      if (d) {
        const q = l.capa.material.uniforms;
        const [elem, ...cores] = d.cor ?? TINTAS[d.des];
        cores.forEach((x, k) => q[`c${k + 1}`].value.set(x));
        const abre = d.abre ? suave(l.u * 2.5) : 1;
        q.elem.value = elem; q.t.value = l.t + i * 3; q.gira.value = d.gira; q.base.value = d.base * E * abre; q.topo.value = d.topo * E * abre;
        q.forca.value = d.forca * suave(l.t / 0.15) * suave((1 - l.u) * 6) * (1 - (d.apaga ?? 0) * l.u);
        l.capa.position.y = d.chao ? 0 : l.alto;
        l.capa.scale.y = (d.alto * E + (d.chao ? l.alto : 0)) * (d.abre ? 0.4 + 0.6 * Math.sin(Math.min(1, l.u * 1.2) * Math.PI) : 1);
      }
      l.cobras.mover({ sobe: suave(l.t / 0.35), forca: c && l.tipo === 'cobras' ? suave((1 - l.u) * 6) : 0 }, 0, 0, l.t * 1.6, { alto: l.alto + 0.14 * E, raio: 0.13 * E * (1 - 0.35 * (l.u ?? 0)), grosso: 0.026 * E, voltas: 5 });
      const gelo = c && l.tipo === 'cristal' ? suave((l.t - 0.35) / 0.18) : 0;
      l.cristal.visible = gelo > 0.02;
      l.cristal.position.y = l.alto + 0.014 * E;
      l.cristal.scale.set(0.05 * E * gelo, 0.068 * E * gelo, 0.05 * E * gelo);
      const molha = c && ['prensa', 'coluna'].includes(l.tipo) ? suave(l.t / 0.25) : 0;
      l.agua.visible = molha > 0.02;
      if (molha) {
        const u = l.agua.material.uniforms;
        const [r, h] = l.tipo === 'prensa' ? [0.1, 0.62] : [0.06, 0.12 + l.alto / E];
        l.agua.scale.set(r * E, h * E * molha, r * E);
        // The opening always looks at the lens, or the wall would hide who is inside.
        if (camera) l.agua.rotation.y = Math.atan2(camera.position.x - l.pos.x, camera.position.z - l.pos.z) + 0.4;
        u.t.value = l.t; u.forca.value = molha;
        u.c1.value.set(l.tipo === 'prensa' ? '#0a6fd8' : '#a01ad8'); u.c2.value.set(l.tipo === 'prensa' ? '#26cdf0' : '#ff52e0');
      }
    });
  }

  por(l, pecas) {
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
      a.s.set(Math.max(1e-5, p.tam[0]), Math.max(1e-5, p.tam[1]), Math.max(1e-5, p.tam[2]));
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
