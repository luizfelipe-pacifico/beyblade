// The main attack of each beast as a catastrophe (D-188): a funnel that tears houses, a firestorm, a tsunami, a storm of
// giant bolts, a mountain of ice. It stands over the whole arena, sweeps the rubble of the place and drags the bladers.
// Reads the simulation and never changes it. Meters.
import { Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshStandardMaterial, NormalBlending, Object3D, PlaneGeometry, Quaternion, RingGeometry, ShaderMaterial, Vector3 } from 'three';
import { MM } from '../content/arenas-3d.js';
import { ESCALA_ARENA as E } from '../sim/constants.js';
import { MATERIA, TINTAS } from './arsenal-3d.js';
import { Assinatura3D } from './assinatura-3d.js';
import { Helice } from './mistura-3d.js';

const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
// base, topo: radius at the floor and up there; gira: turns per second; ergue: how far it lifts the bladers; nuvem: storm over it;
// funil: false when the attack has another shape (D-207, assinatura-3d.js).
const VENTO = { base: 0.75, topo: 3.6, alto: 7.2, gira: 1, ergue: 0.42, detritos: ['#6b5a48', '#8f8577', '#4f6b3a', '#a08a6a'], nuvem: '#5b7a90' };
const FORMAS = {
  vento: VENTO,
  lamina: { ...VENTO, funil: false, topo: 3, gira: 1.5, ergue: 0.25, detritos: ['#d8f4ff', '#a8dcf2'] },
  pena: { ...VENTO, funil: false, topo: 2.6, alto: 5.8, gira: 0.9, ergue: 0.22, detritos: ['#ff9df0', '#ffd2fa', '#c94bbd'], nuvem: '#8a4a9c' },
  fogo: { funil: false, base: 0.8, topo: 2.3, alto: 6.6, gira: 0.55, ergue: 0.1, detritos: ['#ffb03a', '#ff5a1a', '#3a1206'], nuvem: '#5a1206' },
  'fogo-negro': { funil: false, base: 0.5, topo: 0.8, alto: 6.6, gira: 0.5, ergue: 0.1, detritos: ['#6d18cf', '#1a0528', '#eaa0ff'], nuvem: '#12041c' },
  agua: { funil: false, base: 1.25, topo: 2.2, alto: 3.6, gira: 0.4, ergue: 0.2, detritos: ['#bfeaff', '#ffffff', '#4aa8ff'], nuvem: '#234a78' },
  raio: { funil: false, base: 0.35, topo: 3, alto: 6.4, gira: 0.35, ergue: 0.08, raios: 4, detritos: ['#8dff4a', '#d8ffc0', '#3a4a34'], nuvem: '#16301c' },
  'raio-negro': { funil: false, base: 0.35, topo: 3, alto: 6.4, gira: 0.35, ergue: 0.08, detritos: ['#e0339a', '#1a0820'], nuvem: '#1c0a24' },
  gelo: { funil: false, base: 0.8, topo: 2.8, alto: 5, gira: 0.5, ergue: 0.1, detritos: ['#dff6ff', '#9fdcf7', '#ffffff'], nuvem: '#8fb8d0' },
  terra: { funil: false, base: 0.85, topo: 2.6, alto: 4.4, gira: 0.3, ergue: 0.16, detritos: ['#7a4a22', '#b06e2a', '#3c210e'], nuvem: '#5a4430' },
  'raio-gigante': { funil: false, base: 0.5, topo: 3.8, alto: 7.4, gira: -0.7, ergue: 0.36, raios: 3, detritos: ['#4a3a8c', '#15102a', '#8f8577'], nuvem: '#0b0618' },
};

const FIM = '\n#include <colorspace_fragment>\n}';
const RUIDO_V = 'varying vec2 u;varying vec3 vL;varying float perto;uniform float t,base,topo,camada;';
const FUNIL_V = `${RUIDO_V}
void main(){u=uv;vL=position;float y=position.y;float r=mix(base,topo,pow(y,1.55))*(1.+camada*.16)*(1.+.05*sin(uv.x*18.85+t*6.+y*9.));
  vec3 q=vec3(position.x*r,y,position.z*r);q.x+=.34*y*y*sin(t*1.7+y*2.6)*topo*.25;q.z+=.34*y*y*cos(t*1.3+y*2.2)*topo*.25;
  vec4 w=modelMatrix*vec4(q,1.);vec2 d=normalize(q.xz+1e-4),v=normalize(cameraPosition.xz-modelMatrix[3].xz);
  perto=mix(1.,.72,smoothstep(.1,.8,dot(d,v)))*smoothstep(.35,1.3,distance(w.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*w;}`;
// Bands that climb in a spiral, dark at the back and white on the crests; torn at the edges, dense in the middle.
// Fire climbs in tongues; the others wind around (O-49).
const FUNIL_F = `uniform float gira,alto,chama;
void main(){float a=u.x*6.2832-t*gira*6.2832*(1.+.5*(1.-u.y))+camada*2.1;float s=u.y*alto*.62;float z=u.x*6.2832-t*.7+camada*2.1;vec2 q=vec2(cos(a)*2.1+s*.55,s*1.25-t*1.6*abs(gira)-t+sin(a)*2.1);q=mix(q,vec2(cos(z)*3.4+sin(z*2.)*.6,s*.55-t*2.6+sin(z)*3.),chama);vec4 m=materia(q,1.-u.y*.7);
  float faixa=fbm(mix(vec2(a*1.6+s*1.4,s*3.2-t*2.4),vec2(cos(z)*4.+fbm(vec2(s-t*2.,cos(z)))*1.4,sin(z)*4.+s*.7-t*3.2),chama));
float claro=smoothstep(.55,.8,faixa);vec3 c=mix(m.rgb,c1*.55,smoothstep(.5,.2,faixa)*.7);c=mix(c,c3,claro*.55);
  c=mix(c,c1*.3,smoothstep(.62,.34,fbm(mix(vec2(a*1.1+s*.6,s*1.1-t*1.2),vec2(cos(z)*2.,sin(z)*2.+s*.5-t*2.),chama)))*.6);float al=max(m.a,.62+.38*smoothstep(.3,.6,faixa));al*=smoothstep(0.,.03,u.y)*smoothstep(1.,.72,u.y+.2*faixa);
  gl_FragColor=vec4(c,clamp(al,0.,1.)*forca*perto*(camada<.5?.97:.62));${FIM}`;
const POEIRA_F = `void main(){float r=length(vL.xy),a=atan(vL.y,vL.x);float z=a+t*2.4-r*3.5;vec4 m=materia(vec2(cos(z)*r*4.,sin(z)*r*4.),.5);float k=fbm(vec2(cos(z)*3.+r*5.,sin(z)*3.-t));
  gl_FragColor=vec4(mix(m.rgb,c3,k*.35),m.a*smoothstep(.25,.65,k+.25)*smoothstep(1.,.45,r)*forca*.85);${FIM}`;
const NUVEM_F = `uniform vec3 nuvem;void main(){float r=length(vL.xy),a=atan(vL.y,vL.x)+t*.5-r*2.2;float k=fbm(vec2(cos(a)*r*5.+3.,sin(a)*r*5.))*.7+fbm(vec2(cos(a)*r*11.,sin(a)*r*11.))*.3;
  gl_FragColor=vec4(mix(nuvem*.35,mix(nuvem,c2,.35),smoothstep(.3,.8,k)),smoothstep(1.,.55,r+.3*k)*smoothstep(.12,.42,k+.2)*forca*.95);${FIM}`;
const PLANO_V = 'varying vec2 u;varying vec3 vL;varying float perto;void main(){u=uv;vL=position;perto=1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const RAIO_F = `float tr(vec2 q,float s,float am){float z=(fbm(vec2(q.y*6.+s,floor(t*18.)*.37+s))-.5)*am+(n(vec2(q.y*24.,s+floor(t*18.)))-.5)*am*.35;return abs(q.x-z);}
void main(){vec2 q=vec2((u.x-.5)*2.,u.y);float ab=smoothstep(0.,.1,u.y);float d=tr(q,1.,1.2*ab);d=min(d,min(tr(q+vec2(-.12,0.),5.,2.*ab*(1.-u.y)),tr(q+vec2(.12,0.),9.,2.*ab*(1.-u.y)))*1.7);
  float cor=smoothstep(.15,.06,d),nu=smoothstep(.06,.02,d);gl_FragColor=vec4(mix(mix(c1,c2,cor),c3,nu),clamp(smoothstep(.42,0.,d)*.6+cor,0.,1.)*forca);${FIM}`;

const DETRITOS = 110;
/** How much of a piece is left by how large it looks (size over distance): a rock beside the lens covered the beys and the panel (D-214). */
export const cabeNaLente = (tamanho, longe) => Math.min(1, (0.075 * longe) / Math.max(1e-6, tamanho));
const ESPINHOS = 26;
const RAIOS = 8;

export class Monstro3D {
  constructor(cena, altura) {
    this.altura = altura;
    this.t = 0;
    this.grupo = new Group();
    this.grupo.visible = false;
    cena.add(this.grupo);
    this.u = { t: { value: 0 }, forca: { value: 0 }, elem: { value: 0 }, base: { value: 1 }, topo: { value: 3 }, alto: { value: 6 }, gira: { value: 1 }, chama: { value: 0 }, nuvem: { value: new Color() }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() } };
    const mat = (v, f, mais = {}) => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, blending: NormalBlending, uniforms: { ...this.u, camada: { value: 0 }, ...mais }, vertexShader: v, fragmentShader: f });
    const por = (g, m, ordem) => { const x = new Mesh(g, m); x.frustumCulled = false; x.renderOrder = ordem; this.grupo.add(x); return x; };
    const cano = new CylinderGeometry(1, 1, 1, 56, 30, true).translate(0, 0.5, 0);
    const comMateria = (f) => MATERIA + f;
    this.funis = [2, 1, 0].map((c, i) => por(cano, mat(FUNIL_V, `${MATERIA}uniform float camada;${FUNIL_F}`, { camada: { value: c }, forca: { value: 0 } }), 5 + i * 0.1));
    this.poeira = por(new RingGeometry(0.02, 1, 64, 8), mat(PLANO_V, comMateria(POEIRA_F)), 3.2);
    this.teto = por(new RingGeometry(0.02, 1, 64, 8), mat(PLANO_V, comMateria(NUVEM_F)), 4.5);
    this.raios = Array.from({ length: RAIOS }, () => por(new PlaneGeometry(1, 1).translate(0, 0.5, 0), mat(PLANO_V, comMateria(RAIO_F), { t: { value: 0 }, forca: { value: 0 } }), 6.5));
    this.detritos = new InstancedMesh(new DodecahedronGeometry(1, 0), new MeshStandardMaterial({ color: '#fff', roughness: 0.8, flatShading: true }), DETRITOS);
    this.espinhos = new InstancedMesh(new ConeGeometry(1, 1, 5).translate(0, 0.5, 0), new MeshStandardMaterial({ color: '#fff', roughness: 0.35, flatShading: true }), ESPINHOS);
    for (const m of [this.detritos, this.espinhos]) { m.frustumCulled = false; m.castShadow = true; this.grupo.add(m); }
    this.assinatura = new Assinatura3D(cena, altura);
    this.cobras = new Helice(this.grupo, 3); // Galaxy Turbo Twister (GR ep. 27): thin whirls like snakes around the funnel (D-226)
    this.cobras.vestir(Array(3).fill('vento')); // were five: they hid the beast (D-240)
    this.longe = new Vector3();
    this.sorte = Array.from({ length: DETRITOS }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
    this.aux = new Object3D();
    this.q = new Quaternion();
    this.eixo = new Vector3();
    this.forca = 0;
    this.cheio = 0;
    this.filme = 99;
    this.cor = new Color();
  }

  // Which monster is on now: { des, k: 0..1, x, z } in meters, or null.
  static qual(state, elementos) {
    if (state.phase !== 'battle') return null;
    for (const [i, b] of state.beys.entries()) {
      const f = b.poder?.furacao;
      if (f?.gigante) return { des: 'vento', k: 0.35 + 0.65 * Math.min(1, f.gigante), x: 0, z: 0, quem: i };
      if (b.voo?.invertido && b.voo.fase !== 'cai') return { des: 'vento', k: b.voo.fase === 'sobe' ? 0.4 : 1, x: b.x * MM, z: b.y * MM, quem: i };
      // Only with the beast on the field (D-194): it is what makes the attack a catastrophe.
      if (b.poder && b.effects.some((e) => e.fx === 'furia')) {
        const c = b.golpe?.caca; // the hurricane that hunts (D-197)
        return { des: elementos[i], k: 1, x: (c?.x ?? 0) * MM, z: (c?.y ?? 0) * MM, quem: i };
      }
    }
    const a = state.ambiente;
    if (a) return { des: elementos[a.slot], k: 0.42 * Math.min(1, a.t / 0.8), x: 0, z: 0, quem: a.slot, aberto: true };
    return null;
  }

  vestir(des) {
    if (this.des === des) return;
    this.des = des;
    this.f = FORMAS[des] ?? VENTO;
    const [e, a, b, c] = TINTAS[des] ?? TINTAS.vento;
    const { u } = this;
    u.elem.value = e; u.c1.value.set(a); u.c2.value.set(b); u.c3.value.set(c);
    u.gira.value = this.f.gira; u.chama.value = des.startsWith('fogo') ? 1 : 0; u.nuvem.value.set(this.f.nuvem);
    this.sorte.forEach((s, i) => this.detritos.setColorAt(i, this.cor.set(this.f.detritos[i % this.f.detritos.length])));
    for (let i = 0; i < ESPINHOS; i++) this.espinhos.setColorAt(i, this.cor.set(this.f.detritos[i % this.f.detritos.length]));
    this.detritos.instanceColor.needsUpdate = this.espinhos.instanceColor.needsUpdate = true;
  }

  mover(state, elementos, camera, dt, calmo) {
    this.t += dt;
    const m = Monstro3D.qual(state, elementos);
    // Coming over the arena another beast left changed, the old one goes out fast and this one is born whole (O-96): it had no shot.
    const grande = m && !m.aberto;
    const nasce = grande && !this.antes;
    if (m && (this.forca < 0.02 || (grande && this.forca < 0.08 && m.des !== this.des))) { if (grande && m.des !== this.des) this.t = 0; this.vestir(m.des); }
    if (nasce && this.forca < 0.05) this.t = 0; // the walls wind with the time: after minutes they were only stripes
    if (nasce && this.filme > 7) this.filme = 0; // the wide shot, once per monster
    this.antes = Boolean(grande);
    this.filme += dt;
    const alvo = m && m.des === this.des ? m.k : 0;
    this.forca += (alvo - this.forca) * (1 - Math.exp(-(alvo ? 2.6 : grande ? 9 : 2) * dt));
    this.grupo.visible = this.forca > 0.02;
    if (!this.grupo.visible) return void (this.assinatura.grupo.visible = false);
    const { u, f, forca: k } = this;
    if (m) { this.grupo.position.x += (m.x - this.grupo.position.x) * (1 - Math.exp(-4 * dt)); this.grupo.position.z += (m.z - this.grupo.position.z) * (1 - Math.exp(-4 * dt)); }
    this.grupo.position.y = this.altura;
    u.t.value = this.t;
    u.forca.value = Math.min(1, k * 1.6);
    // While only the changed arena is left (D-198), the funnel opens so the beys can be seen.
    this.cheio += ((m && !m.aberto && !state.fusao?.enorme ? 1 : 0) - this.cheio) * (1 - Math.exp(-2.5 * dt));
    for (const x of this.funis) { x.material.uniforms.forca.value = u.forca.value * this.cheio * (this.des === 'vento' ? 0.45 : 1); x.visible = f.funil !== false && this.cheio > 0.03; }
    this.assinatura.mover(this.des, this.t, suave(k * 1.5) * this.cheio, this.grupo.position, camera, calmo);
    // Only in the wide shot: beside the lens of the fight they would cover the beys.
    this.cobras.mover({ sobe: suave((this.filme - 0.35) / 1.1), forca: this.des === 'vento' ? this.cheio * suave(this.cena * 1.6 - 0.5) : 0 }, 0, 0, this.t * (calmo ? 0.3 : 1), { alto: 0.86 * f.alto * k * E, raio: 1.55 * E, grosso: 0.19 * E, voltas: 4 });
    const porte = 0.35 + 0.65 * k;
    const [base, topo, alto] = [f.base * porte * E, f.topo * porte * E, f.alto * k * E];
    u.base.value = base; u.topo.value = topo; u.alto.value = alto;
    for (const x of this.funis) x.scale.y = Math.max(0.01, alto);
    this.poeira.rotation.x = this.teto.rotation.x = -Math.PI / 2;
    this.poeira.position.y = 0.05;
    this.poeira.scale.setScalar(2.6 * porte * E);
    this.teto.position.y = Math.max(0.5, alto * 0.93);
    this.teto.scale.setScalar(topo * 1.9);
    // Rubble: climbs the funnel turning with it, larger pieces lower.
    this.sorte.forEach(([a, b, c, d], i) => {
      const y = (d + this.t * (0.1 + 0.16 * b) * (calmo ? 0.4 : 1)) % 1;
      const r = (base + (topo - base) * y ** 1.55) * (1.02 + 0.35 * c);
      const g = a * 6.283 + this.t * f.gira * 6.283 * (0.5 + 0.35 * b) * (calmo ? 0.3 : 1);
      let s = (i % 9 ? 0.02 + 0.05 * b : 0.13 + 0.09 * b) * porte * Math.min(1, 8 * y) * Math.min(1, 6 * (1 - y));
      this.aux.position.set(Math.cos(g) * r, y * alto, Math.sin(g) * r);
      this.aux.rotation.set(this.t * 3 * b + a * 6, this.t * 2 * c, d * 6);
      this.longe.copy(this.aux.position).add(this.grupo.position);
      s *= cabeNaLente(s, this.longe.distanceTo(camera.position));
      this.aux.scale.set(s, s * (0.35 + c), s * (0.6 + b));
      this.aux.updateMatrix();
      this.detritos.setMatrixAt(i, this.aux.matrix);
    });
    this.detritos.instanceMatrix.needsUpdate = true;
    this.detritos.visible = f.funil !== false;
    this.espinhos.visible = Boolean(f.espinhos);
    if (f.espinhos) {
      for (let i = 0; i < ESPINHOS; i++) {
        const [a, b] = this.sorte[i];
        const g = (i / ESPINHOS) * 6.283 + a * 0.3;
        const nasce = suave(k * 1.8 - 0.8 * b);
        const r = (0.95 + 0.35 * b) * E;
        this.aux.position.set(Math.cos(g) * r, -0.05, Math.sin(g) * r);
        this.aux.rotation.set(Math.sin(g) * 0.35, 0, -Math.cos(g) * 0.35);
        this.aux.scale.set(0.09 + 0.08 * b, f.espinhos * (0.45 + 0.55 * a) * nasce + 0.001, 0.09 + 0.08 * b);
        this.aux.updateMatrix();
        this.espinhos.setMatrixAt(i, this.aux.matrix);
      }
      this.espinhos.instanceMatrix.needsUpdate = true;
    }
    this.raios.forEach((x, i) => {
      const liga = f.raios && i < f.raios;
      const w = Math.floor(this.t * (calmo ? 1 : 3.2) + i * 0.37);
      const viva = (this.t * (calmo ? 1 : 3.2) + i * 0.37) % 1;
      x.visible = Boolean(liga) && viva < 0.55;
      if (!x.visible) return;
      const g = w * 2.4 + i * 1.9;
      const r = 0.25 + 1.7 * E * Math.abs(Math.sin(w * 1.7 + i));
      x.position.set(Math.cos(g) * r, 0, Math.sin(g) * r);
      x.scale.set(1.3, Math.max(0.1, alto * 0.95), 1);
      x.rotation.y = Math.atan2(camera.position.x - x.position.x - this.grupo.position.x, camera.position.z - x.position.z - this.grupo.position.z);
      x.material.uniforms.t.value = this.t + i * 3;
      x.material.uniforms.forca.value = Math.min(1, k * 1.5) * (1 - viva / 0.55);
    });
  }

  // The wide shot: 0 (camera of the game) to 1 (from the side, low, with the two bladers under the monster).
  get cena() { return suave(this.filme / 0.45) * suave((2.9 - this.filme) / 0.6); }

  // Drags a blader: leans back, slides away and, in the wind, leaves the floor. Everything returns with the end of it.
  arrastar(b, i, calmo) {
    const m = b.modelo;
    if (this.forca < 0.02) {
      if (b.casa) { m.position.copy(b.casa.p); m.quaternion.copy(b.casa.q); b.casa = null; }
      return;
    }
    b.casa ??= { p: m.position.clone(), q: m.quaternion.clone() };
    const k = suave((this.forca - 0.25) / 0.75) * (calmo ? 0.25 : 1);
    const { ergue } = this.f;
    const d = Math.hypot(b.casa.p.x, b.casa.p.z) || 1;
    const [ox, oz] = [b.casa.p.x / d, b.casa.p.z / d];
    const onda = Math.sin(this.t * 3.1 + i * 2.2);
    const treme = Math.sin(this.t * 23 + i) * 0.012 * k;
    const sai = (0.12 + 0.75 * ergue) * k;
    m.position.set(b.casa.p.x + ox * sai + treme, b.casa.p.y + ergue * k * (0.75 + 0.35 * onda), b.casa.p.z + oz * sai);
    this.eixo.set(oz, 0, -ox); // leans to the outside
    this.q.setFromAxisAngle(this.eixo, (0.14 + 0.85 * ergue) * k * (0.85 + 0.2 * onda));
    m.quaternion.copy(b.casa.q).premultiply(this.q);
  }

  dispose() {
    this.assinatura.dispose();
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
