// The two elements mixing (D-201): a small two-coloured whirl at every clash, and an enormous one, from edge to edge and up
// into the sky, when the main attack of a beast meets the other beast. Reads the simulation, never changes it. Meters.
import { Color, CylinderGeometry, DoubleSide, Group, Mesh, RingGeometry, ShaderMaterial, Vector2 } from 'three';
import { MM } from '../content/arenas-3d.js';
import { ESCALA_ARENA as E } from '../sim/constants.js';
import { MATERIA, TINTAS } from './arsenal-3d.js';

const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const V = 'varying vec2 u;varying vec3 vL;varying float perto;void main(){u=uv;vL=position;perto=1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FIM = '\n#include <colorspace_fragment>\n}';
// The enormous one is born in two halves (O-57): each element comes in from its side (`vem`), they crash in the middle and then the
// arms wind up (`enrola`). For the small ones both are 1.
// Each element owns one arm of the spiral: `fase` is 0 for one and pi for the other. Where the arms touch, it turns white.
const BRACO = 'float meu=(fase<1.?1.:-1.)*cos(a);float s=sin(a*2.+r*7.-t*9.+fase+(fbm(vec2(a*1.5,r*5.-t))-.5)*2.4);float braco=smoothstep(-.15,.35,s);float toque=smoothstep(.22,.0,abs(s-.05));'
  + 'float onde=meu*rr-(1.-vem)*1.05;float frente=smoothstep(.0,.05,onde);float linha=smoothstep(.09,.0,abs(onde-.03));float bate=smoothstep(.75,1.,vem)*smoothstep(.2,.0,abs(meu*rr));braco=mix(frente,braco,enrola);toque=mix(max(linha,bate),toque,enrola);';
const PISO = `uniform float fase,vem,enrola;void main(){float r=length(vL.xy),a=atan(vL.y,vL.x),rr=r;${BRACO}vec4 m=materia(vL.xy*4.+t*.6,1.);
  gl_FragColor=vec4(mix(m.rgb,c3,toque*.8),max(m.a,.55)*max(braco*.85,toque)*smoothstep(1.,.6,r)*forca);${FIM}`;
const COLUNA = `uniform float fase,vem,enrola;void main(){float a=u.x*6.2832-1.5708,r=u.y,rr=1.;${BRACO}vec4 m=materia(vec2(cos(a)*2.+sin(a),u.y*5.-t*3.),1.);
  gl_FragColor=vec4(mix(m.rgb,c3,toque*.7),max(m.a,.5)*max(braco*.8,toque)*smoothstep(1.,.5,u.y)*smoothstep(0.,.05,u.y)*forca);${FIM}`;

// The edge of the dish shines with the colour of who owns the arena and goes out around it like a clock (O-45). Under it, a dark
// track shows the whole turn, so what is gone reads as time that passed, on ice as well (O-102). The rim is
// often out of the picture: the panel of the owner says the same.
const RELOGIO = `uniform float resto;void main(){float r=length(vL.xy),a=atan(vL.x,vL.y)/6.2832;a=a<0.?a+1.:a;float k=step(a,resto);float ponta=smoothstep(.02,.0,abs(a-resto));float f=fbm(vec2(a*40.,r*9.-t*3.));
  float trilho=smoothstep(.88,.89,r)*smoothstep(1.,.99,r),aceso=max(k,ponta)*smoothstep(.9,.92,r)*smoothstep(.985,.965,r);
  gl_FragColor=vec4(mix(vec3(.02,.025,.05),mix(mix(c2,c3,f*.6),vec3(1.),ponta),aceso),trilho*mix(.62,1.,aceso)*forca);${FIM}`;

const RAIO = 1.35 * E; // m, of the enormous one

// The double helix of Tyson and Kai (GR ep. 30, docs/referencias/ATAQUES_NO_ANIME.md): each element is a thick snake with a body,
// and the two climb braided from the dish to the sky (D-225). The tube is bent here; `sobe` is how far the head has gone.
const COBRA_V = `varying vec2 u;varying vec3 vL;varying float perto;varying float beira;varying float longe;uniform float t,fase,sobe,alto,raio,grosso,voltas;
void main(){u=uv;vL=position;perto=1.;float h=position.y*sobe,solta=step(voltas,8.),a=fase+h*voltas-t*4.2+solta*.5*sin(h*8.-t*3.+fase*3.);float R=raio*(.5+.5*h)*(1.+(.08+.2*solta)*sin(h*9.-t*5.+solta*fase*2.));
  vec3 n=vec3(cos(a),0.,sin(a));vec3 tg=normalize(vec3(-sin(a)*R*voltas,alto,cos(a)*R*voltas));vec3 b=cross(tg,n);
  float g=grosso*mix(.55+.75*h,.22+1.25*h,solta)*smoothstep(1.,.86,position.y)*smoothstep(-.02,.05,position.y);float th=atan(position.z,position.x);g*=1.+.16*sin(position.y*46.-t*13.+th*2.)+.12*sin(position.y*83.-t*21.-th*3.);vec3 lado=n*position.x+b*position.z;
  vec4 v=modelViewMatrix*vec4(n*R+vec3(0.,h*alto,0.)+lado*g,1.);longe=-v.z;beira=1.-abs(dot(normalize(mat3(modelViewMatrix)*lado),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}`;
// Next to the lens it goes away: with the camera back in the fight, an arm covered the picture (O-126).
const COBRA_F = `varying float beira;varying float longe;uniform float sobe;uniform vec2 lente;void main(){vec4 m=materia(vec2(u.x*3.+u.y*9.,u.y*26.-t*6.),.55);
  float aneis=smoothstep(.55,.95,.5+.5*sin(u.y*150.-t*20.+u.x*6.2832+3.*m.a))*(elem<.5?.6:.12);float cabeca=smoothstep(.8,.97,u.y);
  vec3 c=mix(mix(c1,c2,m.a),m.rgb,.6);c=mix(c,c3,clamp(aneis+.7*beira*beira*beira+.8*cabeca,0.,1.));gl_FragColor=vec4(c,forca*(.78+.22*beira)*smoothstep(lente.x,lente.y,longe));${FIM}`;

/** The two snakes in time, from the seconds of the enormous fusion: how high the heads are and how strong they show. */
export const cobras = (t) => ({ sobe: suave((t - 0.9) / 1), forca: suave((t - 0.9) / 0.15) * suave((3 - t) / 0.55) });

export class Helice {
  // lente: from which distance to the camera, in meters, an arm shows.
  constructor(pai, quantos = 2, lente = [1.1, 2.3]) {
    this.bracos = Array.from({ length: quantos }, (_, i) => {
      const u = Object.fromEntries(['elem', 't', 'forca', 'sobe', 'fase', 'alto', 'raio', 'grosso', 'voltas'].map((k) => [k, { value: 0 }]));
      for (const k of ['c1', 'c2', 'c3']) u[k] = { value: new Color() };
      u.lente = { value: new Vector2(...lente) };
      u.fase.value = (i / quantos) * Math.PI * 2;
      const m = new Mesh(new CylinderGeometry(1, 1, 1, 14, 120, true).translate(0, 0.5, 0), new ShaderMaterial({ transparent: true, side: DoubleSide, toneMapped: false, uniforms: u, vertexShader: COBRA_V, fragmentShader: MATERIA + COBRA_F }));
      Object.assign(m, { frustumCulled: false, renderOrder: 5.8, visible: false });
      pai.add(m);
      return m;
    });
  }

  vestir(des) {
    this.bracos.forEach((m, i) => {
      const [e, a, b, c] = TINTAS[des[i]] ?? TINTAS.vento;
      const { uniforms: q } = m.material;
      q.elem.value = e; q.c1.value.set(a); q.c2.value.set(b); q.c3.value.set(c);
    });
  }

  // Meters. The arms do not climb together when there are more than two.
  mover({ sobe, forca }, y, lado, t, { alto = 3.6 * E, raio = 0.5 * RAIO, grosso = 0.13 * RAIO, voltas = 11 } = {}) {
    for (const [i, m] of this.bracos.entries()) {
      m.visible = forca > 0.02;
      if (!m.visible) continue;
      m.position.y = y;
      m.rotation.y = lado;
      const q = m.material.uniforms;
      const torta = this.bracos.length > 2 ? 0.25 * Math.sin(i * 2.6) : 0;
      q.t.value = t; q.sobe.value = sobe * (1 + torta) / (1 + Math.abs(torta)); q.forca.value = forca; q.alto.value = alto; q.raio.value = raio * (1 + torta); q.grosso.value = grosso * (1 - 0.6 * torta); q.voltas.value = voltas * (1 - 0.5 * torta);
    }
  }
}

class Redemoinho {
  constructor(pai, coluna) {
    this.grupo = new Group();
    pai.add(this.grupo);
    const nova = (g, f, i, ordem) => {
      const m = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { elem: { value: 0 }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() }, t: { value: 0 }, forca: { value: 0 }, vem: { value: 1 }, enrola: { value: 1 }, fase: { value: i * Math.PI } }, vertexShader: V, fragmentShader: MATERIA + f }));
      m.frustumCulled = false;
      m.renderOrder = ordem + i * 0.05;
      this.grupo.add(m);
      return m;
    };
    this.piso = [0, 1].map((i) => { const m = nova(new RingGeometry(0.02, 1, 56, 8), PISO, i, 3.6); m.rotation.x = -Math.PI / 2; m.position.y = 0.035; return m; });
    this.coluna = coluna ? [0, 1].map((i) => nova(new CylinderGeometry(1, 0.62, 1, 48, 10, true).translate(0, 0.5, 0), COLUNA, i, 5.6)) : [];
  }

  vestir(des) {
    for (const lista of [this.piso, this.coluna]) lista.forEach((m, i) => {
      const [e, a, b, c] = TINTAS[des[i]] ?? TINTAS.vento;
      const { uniforms: q } = m.material;
      q.elem.value = e; q.c1.value.set(a); q.c2.value.set(b); q.c3.value.set(c);
    });
  }

  nascer(vem, enrola) { for (const m of [...this.piso, ...this.coluna]) { m.material.uniforms.vem.value = vem; m.material.uniforms.enrola.value = enrola; } }

  mover(x, y, z, raio, alto, forca, t, denso = 0.62, largo = 0.62) {
    this.grupo.visible = forca > 0.01;
    if (!this.grupo.visible) return;
    this.grupo.position.set(x, y, z);
    for (const m of this.piso) m.scale.set(raio, raio, 1);
    for (const m of this.coluna) m.scale.set(raio * largo, alto, raio * largo);
    for (const m of [...this.piso, ...this.coluna]) { m.material.uniforms.forca.value = forca * (m.renderOrder > 5 ? denso : 1); m.material.uniforms.t.value = t; }
  }
}

export class Mistura3D {
  constructor(cena, chao) {
    this.chao = chao;
    this.t = 0;
    this.grupo = new Group();
    cena.add(this.grupo);
    this.menores = [0, 1].map(() => new Redemoinho(this.grupo, false));
    this.enorme = new Redemoinho(this.grupo, true);
    this.helice = new Helice(this.grupo);
    // The floor of the enormous one follows the dish: flat, the curve buried all of it but the middle.
    for (const m of this.enorme.piso) {
      const p = m.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setZ(i, chao(Math.hypot(p.getX(i), p.getY(i)) * RAIO, 0) - chao(0, 0));
    }
    this.nivel = 0;
    this.filme = 99;
    this.relogio = new Mesh(new RingGeometry(0.88, 1, 128, 3), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { elem: { value: 0 }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() }, t: { value: 0 }, forca: { value: 0 }, resto: { value: 1 } }, vertexShader: V, fragmentShader: MATERIA + RELOGIO }));
    this.relogio.rotation.x = -Math.PI / 2;
    this.relogio.renderOrder = 4.8;
    this.relogio.frustumCulled = false;
    this.grupo.add(this.relogio);
  }

  // The wide shot when the enormous fusion is born: 0 (camera of the game) to 1.
  get cena() { return suave(this.filme / 0.35) * suave((2.8 - this.filme) / 0.6); }

  // `lado`: angle that puts the first element beside its blader.
  mover(state, des, dt, lado = 0) {
    this.t += dt;
    this.filme += dt;
    const lista = state.phase === 'battle' ? (state.misturas ?? []).slice(-2) : [];
    this.menores.forEach((w, i) => {
      const m = lista[i];
      if (!m) { w.grupo.visible = false; return; }
      w.vestir(des);
      const [x, z] = [m.x * MM, m.y * MM];
      const k = m.t / 0.9;
      w.mover(x, this.chao(x, z), z, (0.08 + 0.36 * m.k * suave(k * 2.2)) * E, 0, (1 - k) ** 1.2 * (0.55 + 0.45 * m.k), this.t);
    });
    this.marcar(state.phase === 'battle' ? state.ambiente : null, des);
    const f = state.phase === 'battle' && state.fusao?.enorme ? state.fusao : null;
    if (f && this.f !== f) { this.filme = 0; this.enorme.vestir(des); this.helice.vestir(des); }
    this.f = f;
    this.helice.mover(cobras(f?.t ?? 0), this.chao(0, 0), lado, this.t);
    const alvo = f ? suave(f.t / 0.5) * suave((f.dura - f.t) / 1.2) * (f.t < 2.4 ? 1 : 0.45) : 0; // after the birth it opens, so the beys are seen
    const enrola = f ? suave((f.t - 1) / 0.6) : 1;
    if (f) { this.enorme.nascer(suave(f.t / 0.75), enrola); this.enorme.grupo.rotation.y = lado; }
    this.nivel += (alvo - this.nivel) * (1 - Math.exp(-4 * dt));
    this.enorme.mover(0, this.chao(0, 0), 0, RAIO * (0.3 + 0.7 * Math.min(1, this.nivel * 2)), 3.4 * E * this.nivel, this.nivel, this.t * 0.45, 0.4 + 0.52 * (1 - enrola), 0.62 + 0.24 * (1 - enrola) + 0.12);
  }

  marcar(A, des) {
    const m = this.relogio;
    m.visible = Boolean(A);
    if (!A) return;
    const { uniforms: q } = m.material;
    const [e, a, b, c] = TINTAS[des[A.slot]] ?? TINTAS.vento;
    q.elem.value = e; q.c1.value.set(a); q.c2.value.set(b); q.c3.value.set(c);
    q.t.value = this.t; q.resto.value = A.t / A.total; q.forca.value = Math.min(1, (A.total - A.t) / 0.5);
    const raio = 850 * MM * 0.99;
    m.scale.set(raio, raio, 1);
    m.position.y = this.chao(raio * 0.95, 0) + 0.02;
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
