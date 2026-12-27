// The shape of its own that each main attack has in the anime (D-207, docs/referencias/ATAQUES_NO_ANIME.md): before, the eleven
// were the same funnel in other colours. `pecasDa` only does the math, so the test can compare the shapes; the class draws them.
// Meters; the pieces stay on the rim or up high, so the beys are always in sight.
import {
  BackSide, BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, NormalBlending, OctahedronGeometry, Quaternion, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { FORMA_ARENA } from '../content/arenas-3d.js';
import { MATERIA, TINTAS } from './arsenal-3d.js';

const R = FORMA_ARENA.raio;
const V = Math.PI * 2;
const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const sorte = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// A piece that stands at the angle `a`, `r` from the middle, leaning `inclina` to the outside; `torce` turns it around itself.
/** The colour of a stolen beast at a height of its climb (0 to 1): its own at the floor, the violet of the black fire above. */
export const engolida = (cor, y) => `#${new Color(cor).lerp(new Color('#6d18cf'), suave((y - 0.1) / 0.35)).lerp(new Color('#1a0528'), suave((y - 0.6) / 0.4)).getHexString()}`;
const ROUBADAS = ['#7cff4a', '#ff8a1e', '#ffe14a', '#ff6ad0'].map((cor) => Array.from({ length: 11 }, (_, i) => engolida(cor, i / 11)));
const raia = (forma, a, r, y, inclina, tam, cor, mais = {}) => ({ forma, x: Math.cos(a) * r, y, z: Math.sin(a) * r, a, inclina, torce: 0, tam, cor, ...mais });

// k: how grown it is (0 to 1); t: seconds since it began; az: where the camera is, seen from the middle.
const LAYOUTS = {
  // Tempest: nine giant feathers fall and stay stuck like the rays of a sun, with two wings of fire behind.
  fogo(t, k, az) {
    const p = [];
    for (let i = 0; i < 9; i++) {
      const cai = suave((t - i * 0.07) / 0.35);
      p.push(raia('pena', (i / 9) * V + 0.2, R * (0.93 + 0.5 * (1 - cai)), 0.05 + 2.6 * (1 - cai), 0.55, [0.32, 1.25 * k, 0.32], i % 2 ? '#d61505' : '#ff4a14', { rente: true, torce: Math.PI / 2 }));
    }
    for (const lado of [-1, 1]) for (let i = 0; i < 8; i++) {
      const abre = suave(t / 0.7) * (1 + 0.08 * Math.sin(t * 5));
      const g = (0.25 + i * 0.2) * abre;
      p.push({ ...raia('pena', az + Math.PI + lado * 0.28, R * 1.5, 0.9, 0, [0.5, (2.9 - i * 0.19) * k, 0.5], ['#ffd34a', '#ff8a1e', '#f03a10'][i % 3]), leque: lado * g, torce: Math.PI / 2, fundo: true });
    }
    return p;
  },
  // A black column with a pink edge, and the stolen beasts climbing around it as ribbons of light: each one starts in its own colour
  // and is swallowed on the way up. With one colour from end to end they looked like confetti.
  'fogo-negro'(t, k) {
    const p = [];
    ROUBADAS.forEach((cores, f) => {
      const topo = (f / 4) * V + 5.5 + t * 2.6;
      p.push(raia('brasa', topo, 1.14, 0.15 + 5 * suave(t / 0.9), 0, Array(3).fill(0.17 * k), '#2a0b4e')); // the head of the ribbon
      for (let i = 0; i < 11; i++) {
        const y = i / 11;
        p.push(raia('luz', (f / 4) * V + y * 5.5 + t * 2.6, 0.62 + 0.5 * y * y, 0.15 + y * 5 * suave(t / 0.9), 0.15, [0.075, 0.5 * k * (1 - 0.4 * y), 0.075], cores[i], { torce: 0, tomba: 1.05 }));
      }
    });
    for (let i = 0; i < 4; i++) { const y = (t * 0.45 + i / 4) % 1; p.push(raia('anel', 0, 0, y * 5, 0, [0.62 * k, 0.62 * k, 1.6], '#ff4fc3', { deitado: true, some: y })); }
    return p;
  },
  // Gatling Claw: light tears the floor open like claws, around the beam (drawn apart).
  raio(t, k) {
    return Array.from({ length: 12 }, (_, i) => {
      const garra = Math.floor(i / 4);
      const vez = Math.floor(t * 1.6 + garra * 0.33);
      const vida = (t * 1.6 + garra * 0.33) % 1;
      const a = vez * 2.4 + garra * 2.1 + (i % 4) * 0.13;
      return raia('luz', a, R * 0.9, 0.05, 0.85, [0.05, 1.7 * k * suave(vida * 5) * (1 - suave((vida - 0.55) / 0.45)), 0.13], i % 4 === 3 ? '#ffffff' : '#a6ff6a', { rente: true });
    });
  },
  // Gravity Control: the wave is the shader; here, only the foam along its crest.
  agua(t, k, az) {
    return Array.from({ length: 26 }, (_, i) => {
      const u = i / 25 - 0.5;
      const y = ONDA * 0.9 * crista(0.5 - u) + 0.16 * Math.sin(i * 1.3 + t * 4);
      return raia('gota', az + Math.PI + u * 3.6 + 0.12 * Math.sin(t), R * (1.02 - 0.12 * Math.cos(u * 3)), y * k, 0, Array(3).fill((0.05 + 0.09 * sorte(i)) * k), i % 3 ? '#ffffff' : '#a9e6ff');
    });
  },
  // The floor rises in slabs, and a volcano opens behind and throws rocks.
  terra(t, k, az) {
    const p = [];
    for (let i = 0; i < 11; i++) {
      const sobe = suave((t - 0.05 * i) / 0.4) * k;
      p.push(raia('laje', (i / 11) * V + 0.25 * sorte(i), R * 1.02, -0.1, 0.35 + 0.3 * sorte(i, 2), [0.5 + 0.2 * sorte(i, 3), (0.7 + 0.75 * sorte(i, 4)) * sobe, 0.13], ['#7a4a22', '#96602c', '#5b3517'][i % 3], { rente: true, torce: Math.PI / 2 }));
    }
    const [vx, vz] = [Math.cos(az + Math.PI) * R * 2.3, Math.sin(az + Math.PI) * R * 2.3];
    p.push({ ...raia('monte', az + Math.PI, R * 2.3, -0.5, 0, [1.9, 3.9 * k * suave(t / 0.6), 1.9], '#4a2c17'), fundo: true });
    // Lava at the mouth and down the sides.
    const desce = k * suave((t - 0.4) / 0.9);
    p.push({ ...raia('brasa', 0, 0, 0, 0, [0.56 * desce, 0.2 * desce, 0.56 * desce], '#ffd05a'), x: vx, z: vz, y: -0.5 + 3.9 * k * suave(t / 0.6), fundo: true });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * V + 0.3;
      const L = (1.3 + 2 * sorte(i, 9)) * desce;
      const y = -0.5 + 3.9 * k - L * 0.946;
      const r = 1.92 - (y + 0.5) * 0.341;
      p.push({ ...raia('luz', a, 0, y, -0.33, [0.2, L, 0.3], i % 2 ? '#ff5a12' : '#ffb52e'), x: vx + Math.cos(a) * r, z: vz + Math.sin(a) * r, fundo: true });
    }
    for (let i = 0; i < 14; i++) {
      const v = (t * 0.55 + sorte(i)) % 1;
      const a = sorte(i, 5) * V;
      const longe = v * (1.6 + 1.4 * sorte(i, 6));
      p.push({ ...raia('brasa', 0, 0, 0, 0, Array(3).fill((0.1 + 0.13 * sorte(i, 7)) * k), i % 2 ? '#ff6a12' : '#ffc23a'), x: vx + Math.cos(a) * longe, z: vz + Math.sin(a) * longe, y: 3.3 * k + 6 * v * (1 - v) - 2.6 * v, a: v * 9, fundo: true });
    }
    return p;
  },
  // Novae Rog: two waves of crystals close over the arena from the sides, and giant flakes turn above.
  gelo(t, k, az) {
    const p = [];
    for (const lado of [-1, 1]) for (let i = 0; i < 12; i++) {
      const u = i / 11;
      const cresce = suave((t - u * 0.55) / 0.3) * k;
      p.push(raia('cristal', az + lado * (0.75 + 2 * u), R * (1.06 - 0.02 * i), -0.08, 0.35 - 0.75 * u, [0.14 + 0.1 * u, (0.35 + 1.75 * u ** 1.4 + 0.25 * sorte(i, lado)) * cresce, 0.14 + 0.1 * u], ['#dff6ff', '#9fdcf7', '#6ec4f0'][i % 3], { rente: true }));
    }
    for (let i = 0; i < 4; i++) for (let b = 0; b < 3; b++) {
      const a = az + Math.PI + (i - 1.5) * 0.7;
      p.push({ ...raia('luz', a, R * 1.15, 2.2 + 0.25 * Math.sin(t * 1.4 + i), 0, [0.07, (0.75 + 0.2 * (i % 2)) * k, 0.07], '#ffffff'), leque: (b / 3) * Math.PI + t * 0.5, centro: true });
    }
    return p;
  },
  // Stroblitz: straight, thin and fast cuts, all in the same diagonal. No funnel, no snow.
  lamina(t, k, az) {
    return Array.from({ length: 30 }, (_, i) => {
      const v = (t * (1.1 + 0.6 * sorte(i)) + sorte(i, 2)) % 1;
      const [s, f] = [(v - 0.5) * 6.5, (sorte(i, 3) - 0.72) * 2.6]; // across the screen, and more of them at the back
      const [cx, cz] = [Math.cos(az), Math.sin(az)];
      return { ...raia('luz', az + Math.PI / 2, 0, 0, 0, [0.055, (1.3 + 1.7 * sorte(i, 4)) * k * Math.sin(v * Math.PI), 0.09], ['#ffffff', '#0b2a40', '#8fd8f5'][i % 3]), x: -cz * s + cx * f, z: cx * s + cz * f, y: 0.45 + 1.9 * sorte(i, 5) - s * 0.42, inclina: Math.PI / 2 + 0.4, centro: true };
    });
  },
  // Spiral Lightning: black branches with a magenta edge, like roots in the air.
  'raio-negro'(t, k) {
    const p = [];
    for (let i = 0; i < 13; i++) {
      const vez = Math.floor(t * 4 + sorte(i) * 4);
      const a = (i / 13) * V + 0.5 * sorte(i, vez);
      const galho = (forma, cor, g) => raia(forma, a, 0.2, 0.3, 0.35 + 0.95 * sorte(i, 8), [g, (1.7 + 1.5 * sorte(i, 9)) * k, g], cor, { torce: vez * 1.7, longe: true }); // towards the lens they were a black net over the fight (O-113)
      p.push(galho('galho', '#07020a', 0.6), galho('halo', '#ff2fa8', 1));
    }
    return p;
  },
  // A tornado made of giant feathers, not of wind: they climb in a spiral and open at the top, tied by white rings.
  pena(t, k) {
    const p = [];
    for (let i = 0; i < 5; i++) { const y = (i / 5 + t * 0.12) % 1; const r = (0.95 + 2.1 * y ** 1.4) * k; p.push(raia('anel', t, 0, y * 5 * k, 0.08 * Math.sin(i * 2 + t * 3), [r, r, 1.4], '#ffffff', { deitado: true, some: y })); }
    for (let i = 0; i < 40; i++) {
      const v = (i / 40 + t * 0.16) % 1;
      const vida = Math.min(1, v * 7) * Math.min(1, (1 - v) * 5);
      p.push(raia('pena', i * 2.4 + t * 2.4, R * (0.915 + 1.65 * v ** 1.4) * k, 0.05 + 4.3 * v, 0.25 + 0.5 * v, [(0.38 + 0.3 * v) * k * vida, (1.7 + 1.2 * v) * k * vida, 0.4], ['#ff5ed2', '#ffd9fb', '#c86bff'][i % 3], { torce: Math.PI / 2, tomba: 0.55, rente: true, inteira: true }));
    }
    return p;
  },
  // The black hole is a shader; the rocks of the arena fall into it.
  'raio-gigante'(t, k) {
    return Array.from({ length: 34 }, (_, i) => {
      const v = (t * (0.28 + 0.2 * sorte(i)) + sorte(i, 2)) % 1;
      const r = (1 - v) ** 1.4 * R * 1.5 + 0.35;
      return raia('pedra', sorte(i, 3) * V + v * v * 9, r, 0.1 + BURACO.y * suave(v * 1.15), 0, Array(3).fill((0.05 + 0.13 * sorte(i, 4)) * k * suave(v * 8) * (1 - 0.7 * v)), ['#4a3a8c', '#2a2140', '#8f8577'][i % 3], { torce: t * 3 + i });
    });
  },
};
// The wave of the Draciel: low on one side, it grows to a crest that is never straight. v: 0 to 1 along it.
export const ONDA = 2.9;
export const crista = (v) => 0.16 + 0.84 * suave(v * 1.25) * suave((1 - v) * 5 + 0.25) + 0.05 * Math.sin(v * 23) + 0.035 * Math.sin(v * 41 + 1);
export const BURACO = { y: 1.75, r: 0.8 };
export const COM_FORMA = Object.keys(LAYOUTS);
export const pecasDa = (des, t, k, az = 0) => LAYOUTS[des]?.(t, k, az) ?? [];

// Leaf with a crease in the middle, one unit tall.
function pena() {
  const g = new BufferGeometry();
  const [m, l] = [[0, 0.16, 0.42, 0.75, 1], [0.03, 0.05, 0.42, 0.36, 0]];
  const p = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const [a, b, c, d] = [[0, m[i], 0.09], [0, m[i + 1], 0.09], [s * l[i], m[i], 0], [s * l[i + 1], m[i + 1], 0]];
    p.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
// A crooked root that thins out, one unit tall.
function galho() {
  const g = new CylinderGeometry(0.008, 0.055, 1, 5, 9).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const n = Math.round(p.getY(i) * 9);
    p.setX(i, p.getX(i) + (n ? (sorte(n, 3) - 0.5) * 0.17 : 0));
    p.setZ(i, p.getZ(i) + (n ? (sorte(n, 4) - 0.5) * 0.17 : 0));
  }
  g.computeVertexNormals();
  return g;
}

const FIM = '\n#include <colorspace_fragment>\n}';
const VERT = 'varying vec2 u;varying vec3 vL;varying float perto;varying float beira;void main(){u=uv;vL=position;vec4 w=modelMatrix*vec4(position,1.);perto=smoothstep(.45,1.3,distance(w.xyz,cameraPosition));beira=1.-abs(dot(normalize(mat3(modelMatrix)*normal),normalize(cameraPosition-w.xyz)));gl_Position=projectionMatrix*viewMatrix*w;}';
const LUZES = {
  // White inside and green at the edge, rushing up.
  feixe: `void main(){float a=u.x*6.2832;float l=fbm(vec2(cos(a)*2.+sin(a)*3.,u.y*5.-t*7.));vec3 c=mix(vec3(1.),c2,smoothstep(.25,.95,beira+.35*l-.1));gl_FragColor=vec4(c,(.55+.45*l)*smoothstep(1.,.7,u.y)*forca*perto);${FIM}`,
  // Pitch black with a pink edge that burns: what marks the Black Dranzer is the dark, not a purple flame.
  coluna: `void main(){float a=u.x*6.2832;float l=fbm(vec2(cos(a)*2.+sin(a)*3.,u.y*6.-t*3.));float b=smoothstep(.5,.93,beira+.3*l-.08);gl_FragColor=vec4(mix(vec3(.012,0.,.02),mix(vec3(1.,.12,.62),vec3(1.,.75,.95),l*b),b),smoothstep(1.,.75,u.y)*forca*mix(.96,.8,b));${FIM}`,
  // Only the skin of the dome shows: the beys stay visible inside.
  domo: `void main(){float l=n(vL.xz*7.+t*2.);gl_FragColor=vec4(mix(c2,vec3(1.),beira),clamp(pow(beira,2.6)+.12*l,0.,1.)*forca*perto);${FIM}`,
  // Night with a burning violet edge.
  buraco: `void main(){float l=fbm(vL.xy*3.+vec2(t*.6,-t));float b=smoothstep(.45,.98,beira+.22*l);gl_FragColor=vec4(mix(vec3(.004,0.,.012),mix(c2,vec3(.72,.5,1.),l),b),forca*mix(1.,.7,b));${FIM}`,
  // Sea water that stands: dark at the foot, clear lines going up and foam on the crest.
  onda: `void main(){float w=fbm(vec2(u.x*9.+t*.5,u.y*2.2-t*1.6));float li=smoothstep(.62,.7,fract(u.y*5.-t*1.1+w*1.6));vec3 c=mix(c1,c2,u.y*.8+w*.35);c=mix(c,c3,li*.5);c=mix(c,vec3(1.),smoothstep(.72,.95,u.y+.3*w));float lado=smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x);gl_FragColor=vec4(c,.93*lado*smoothstep(1.03,.93,u.y+.08*w)*forca*perto);${FIM}`,
};
// The wave: 200 degrees, it grows from one end to the other and curls in where it is tall.
function parede() {
  const g = new CylinderGeometry(1, 1, 1, 72, 16, true, 0, 3.5).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const h = crista(Math.atan2(x, z) < -0.01 ? (Math.atan2(x, z) + V) / 3.5 : Math.atan2(x, z) / 3.5);
    const r = 1.02 + 0.2 * Math.sin(y * 2.6) - 0.62 * h * Math.max(0, y - 0.62) ** 1.1;
    p.setXYZ(i, x * r, (y - 0.4 * Math.max(0, y - 0.82)) * h, z * r);
  }
  g.computeVertexNormals();
  return g;
}

export class Assinatura3D {
  constructor(cena, altura) {
    this.altura = altura;
    this.grupo = new Group();
    this.grupo.visible = false;
    cena.add(this.grupo);
    const cheio = (brilho = 0.35, mais = {}) => new MeshStandardMaterial({ color: '#fff', roughness: 0.6, flatShading: true, side: DoubleSide, emissive: '#fff', emissiveIntensity: 0, ...mais, userData: { brilho } });
    const luz = (mais = {}) => new MeshBasicMaterial({ color: '#fff', toneMapped: false, ...mais });
    const formas = {
      pena: [pena(), luz({ side: DoubleSide }), 40], cristal: [new ConeGeometry(1, 1, 6).translate(0, 0.5, 0), cheio(0.2, { roughness: 0.2 }), 24], laje: [new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), cheio(), 11],
      monte: [new CylinderGeometry(0.3, 1, 1, 9).translate(0, 0.5, 0), cheio(), 1], pedra: [new DodecahedronGeometry(1, 0), cheio(), 34], gota: [new OctahedronGeometry(1, 1), luz(), 26],
      brasa: [new DodecahedronGeometry(1, 0), luz(), 15], luz: [new OctahedronGeometry(0.5, 0).translate(0, 0.5, 0), luz(), 44], anel: [new TorusGeometry(1, 0.012, 5, 64), luz({ transparent: true, opacity: 0.8, depthWrite: false }), 7],
      galho: [galho(), luz(), 13], halo: [galho(), luz({ side: BackSide }), 13],
    };
    this.solidos = Object.fromEntries(Object.entries(formas).map(([nome, [g, m, n]]) => {
      const x = new InstancedMesh(g, m, n);
      Object.assign(x, { frustumCulled: false, castShadow: m.isMeshStandardMaterial === true, renderOrder: 6 });
      this.grupo.add(x);
      return [nome, x];
    }));
    this.u = { t: { value: 0 }, forca: { value: 0 }, elem: { value: 0 }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() } };
    const pele = (nome, g) => {
      const m = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: nome === 'buraco', side: nome === 'buraco' ? 0 : DoubleSide, toneMapped: false, blending: NormalBlending, uniforms: { ...this.u, forca: { value: 0 } }, vertexShader: VERT, fragmentShader: `varying float beira;${MATERIA}${LUZES[nome]}` }));
      Object.assign(m, { frustumCulled: false, visible: false, renderOrder: 6.1 });
      this.grupo.add(m);
      return m;
    };
    this.peles = {
      feixe: pele('feixe', new CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0)), domo: pele('domo', new SphereGeometry(1, 40, 20, 0, V, 0, Math.PI / 2)),
      buraco: pele('buraco', new SphereGeometry(1, 40, 28)), onda: pele('onda', parede()), coluna: pele('coluna', new CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0)),
    };
    this.aux = { m: new Matrix4(), p: new Vector3(), q: new Quaternion(), r: new Quaternion(), s: new Vector3(), c: new Color(), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1), x: new Vector3(1, 0, 0) };
  }

  // k: how much of the attack is there. `centro`: where it is (meters).
  mover(des, t, k, centro, camera, calmo) {
    this.grupo.visible = k > 0.02 && COM_FORMA.includes(des);
    if (!this.grupo.visible) return;
    this.grupo.position.set(centro.x, this.altura, centro.z);
    const dx = camera.position.x - centro.x;
    const dz = camera.position.z - centro.z;
    // The back of the picture follows the camera slowly: a wall that turned with it would look glued to the screen.
    const alvo = Math.atan2(dz, dx);
    if (this.des !== des || t < 0.05) { this.des = des; this.az = alvo; }
    const falta = Math.atan2(Math.sin(alvo - this.az), Math.cos(alvo - this.az));
    this.az += falta * (0.012 + 0.16 * suave((Math.abs(falta) - 0.4) / 0.7)); // the wide shot turns the camera at once: then it runs after it
    const atras = suave((Math.cos(falta) - 0.1) / 0.5); // the big scenery never stands between the lens and the arena
    const tempo = calmo ? Math.min(t, 1.2) + t * 0.12 : t;
    const usou = {};
    const a = this.aux;
    for (const p of pecasDa(des, tempo, k, this.az)) {
      const malha = this.solidos[p.forma];
      const i = usou[p.forma] ?? 0;
      if (i >= malha.instanceMatrix.count) continue;
      usou[p.forma] = i + 1;
      // What stands on the rim in front of the camera shrinks, or it would cover the fight.
      const frente = p.rente || p.longe ? suave((Math.cos(p.a - alvo) - 0.25) / 0.5) : 0;
      a.q.setFromAxisAngle(a.y, -p.a);
      if (p.leque !== undefined) a.q.multiply(a.r.setFromAxisAngle(a.x, p.leque));
      if (p.tomba) a.q.multiply(a.r.setFromAxisAngle(a.x, p.tomba));
      a.q.multiply(a.r.setFromAxisAngle(p.deitado ? a.x : a.z, p.deitado ? Math.PI / 2 + p.inclina : -p.inclina));
      if (p.torce) a.q.multiply(a.r.setFromAxisAngle(a.y, p.torce));
      let some = p.some === undefined ? 1 : suave(p.some * 8) * suave((1 - p.some) * 5);
      if (p.fundo && atras < 0.02) { usou[p.forma] = i; continue; }
      if (p.fundo) some *= atras;
      if (p.longe) some *= 0.25 + 0.75 * suave((Math.hypot(dx, dz) - 0.7) / 1.3);
      if (p.inteira) some *= 1 - frente; // shrinks as a whole: only shorter, a feather became a stub
      a.s.set(p.tam[0] * some, Math.max(1e-4, p.tam[1] * some * (1 - 0.78 * frente)), p.tam[2] * some);
      a.p.set(p.x, p.y, p.z);
      if (p.centro) a.p.addScaledVector(a.x.set(0, 1, 0).applyQuaternion(a.q), -a.s.y / 2), a.x.set(1, 0, 0);
      malha.setMatrixAt(i, a.m.compose(a.p, a.q, a.s));
      malha.setColorAt(i, a.c.set(p.cor));
    }
    for (const [nome, m] of Object.entries(this.solidos)) {
      m.count = usou[nome] ?? 0;
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
    const [e, c1, c2, c3] = TINTAS[des];
    this.u.t.value = tempo; this.u.elem.value = e; this.u.c1.value.set(c1); this.u.c2.value.set(c2); this.u.c3.value.set(c3);
    const { feixe, domo, buraco, onda, coluna } = this.peles;
    for (const m of Object.values(this.peles)) m.visible = false;
    const liga = (m, forca, y, sx, sy, sz) => { m.visible = forca > 0.02; m.material.uniforms.forca.value = Math.min(1, forca); m.position.y = y; m.scale.set(sx, sy, sz); };
    if (des === 'raio') {
      const pulso = 1 + 0.06 * Math.sin(tempo * 21);
      liga(feixe, 0.85 * k, 0, 0.42 * pulso, 8 * suave(tempo / 0.35), 0.42 * pulso);
      liga(domo, k * suave((3 - tempo) / 1.2), 0, 1.75 * suave(tempo / 0.8), 2.7 * suave(tempo / 0.8), 1.75 * suave(tempo / 0.8));
    } else if (des === 'fogo-negro') {
      const pulso = 1 + 0.05 * Math.sin(tempo * 13);
      liga(coluna, k, 0, 0.5 * pulso, 7.5 * suave(tempo / 0.5), 0.5 * pulso);
    } else if (des === 'agua') {
      liga(onda, k, -0.05, R, ONDA * k * suave(tempo / 0.6) * (1 + 0.05 * Math.sin(tempo * 2.2)), R);
      onda.rotation.y = -(this.az + Math.PI) + Math.PI / 2 - 1.75 + 0.12 * Math.sin(tempo);
    } else if (des === 'raio-gigante') {
      const r = BURACO.r * k * suave(tempo / 0.8) * (1 + 0.04 * Math.sin(tempo * 9));
      liga(buraco, k > 0.05 ? 1 : 0, BURACO.y * k, r, r, r);
    }
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
