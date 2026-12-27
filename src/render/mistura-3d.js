// The two elements mixing (D-201): a small two-coloured whirl at every clash, and an enormous one, from edge to edge and up
// into the sky, when the main attack of a beast meets the other beast. Reads the simulation, never changes it. Meters.
import { Color, CylinderGeometry, DoubleSide, Group, Mesh, RingGeometry, ShaderMaterial } from 'three';
import { MM } from '../content/arenas-3d.js';
import { ESCALA_ARENA as E } from '../sim/constants.js';
import { MATERIA, TINTAS } from './arsenal-3d.js';

const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const V = 'varying vec2 u;varying vec3 vL;varying float perto;void main(){u=uv;vL=position;perto=1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FIM = '\n#include <colorspace_fragment>\n}';
// Each element owns one arm of the spiral: `fase` is 0 for one and pi for the other. Where the arms touch, it turns white.
const BRACO = 'float s=sin(a*2.+r*7.-t*9.+fase+(fbm(vec2(a*1.5,r*5.-t))-.5)*2.4);float braco=smoothstep(-.15,.35,s);float toque=smoothstep(.22,.0,abs(s-.05));';
const PISO = `uniform float fase;void main(){float r=length(vL.xy),a=atan(vL.y,vL.x);${BRACO}vec4 m=materia(vL.xy*4.+t*.6,1.);
  gl_FragColor=vec4(mix(m.rgb,c3,toque*.8),max(m.a,.55)*max(braco*.85,toque)*smoothstep(1.,.6,r)*forca);${FIM}`;
const COLUNA = `uniform float fase;void main(){float a=u.x*6.2832,r=u.y;${BRACO}vec4 m=materia(vec2(cos(a)*2.+sin(a),u.y*5.-t*3.),1.);
  gl_FragColor=vec4(mix(m.rgb,c3,toque*.7),max(m.a,.5)*max(braco*.8,toque)*smoothstep(1.,.5,u.y)*smoothstep(0.,.05,u.y)*forca);${FIM}`;

// The edge of the dish shines with the colour of who owns the arena and goes out around it like a clock (O-45).
const RELOGIO = `uniform float resto;void main(){float r=length(vL.xy),a=atan(vL.x,vL.y)/6.2832;a=a<0.?a+1.:a;float k=step(a,resto);float ponta=smoothstep(.02,.0,abs(a-resto));float f=fbm(vec2(a*40.,r*9.-t*3.));
  gl_FragColor=vec4(mix(mix(c2,c3,f),vec3(1.),ponta),(k*(.65+.35*f)+ponta)*smoothstep(.9,.93,r)*smoothstep(1.,.97,r)*forca);${FIM}`;

class Redemoinho {
  constructor(pai, coluna) {
    this.grupo = new Group();
    pai.add(this.grupo);
    const nova = (g, f, i, ordem) => {
      const m = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { elem: { value: 0 }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() }, t: { value: 0 }, forca: { value: 0 }, fase: { value: i * Math.PI } }, vertexShader: V, fragmentShader: MATERIA + f }));
      m.frustumCulled = false;
      m.renderOrder = ordem + i * 0.05;
      this.grupo.add(m);
      return m;
    };
    this.piso = [0, 1].map((i) => { const m = nova(new RingGeometry(0.02, 1, 56, 8), PISO, i, 3.6); m.rotation.x = -Math.PI / 2; m.position.y = 0.035; return m; });
    this.coluna = coluna ? [0, 1].map((i) => nova(new CylinderGeometry(1, 0.5, 1, 48, 10, true).translate(0, 0.5, 0), COLUNA, i, 5.6)) : [];
  }

  vestir(des) {
    for (const lista of [this.piso, this.coluna]) lista.forEach((m, i) => {
      const [e, a, b, c] = TINTAS[des[i]] ?? TINTAS.vento;
      const { uniforms: q } = m.material;
      q.elem.value = e; q.c1.value.set(a); q.c2.value.set(b); q.c3.value.set(c);
    });
  }

  mover(x, y, z, raio, alto, forca, t) {
    this.grupo.visible = forca > 0.01;
    if (!this.grupo.visible) return;
    this.grupo.position.set(x, y, z);
    for (const m of this.piso) m.scale.set(raio, raio, 1);
    for (const m of this.coluna) m.scale.set(raio * 0.62, alto, raio * 0.62);
    for (const m of [...this.piso, ...this.coluna]) { m.material.uniforms.forca.value = forca * (m.renderOrder > 5 ? 0.62 : 1); m.material.uniforms.t.value = t; }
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
    this.nivel = 0;
    this.filme = 99;
    this.relogio = new Mesh(new RingGeometry(0.88, 1, 128, 3), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { elem: { value: 0 }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() }, t: { value: 0 }, forca: { value: 0 }, resto: { value: 1 } }, vertexShader: V, fragmentShader: MATERIA + RELOGIO }));
    this.relogio.rotation.x = -Math.PI / 2;
    this.relogio.renderOrder = 4.8;
    this.relogio.frustumCulled = false;
    this.grupo.add(this.relogio);
  }

  // The wide shot when the enormous fusion is born: 0 (camera of the game) to 1.
  get cena() { return suave(this.filme / 0.35) * suave((2.3 - this.filme) / 0.6); }

  mover(state, des, dt) {
    this.t += dt;
    this.filme += dt;
    const lista = state.phase === 'battle' ? (state.misturas ?? []).slice(-2) : [];
    this.menores.forEach((w, i) => {
      const m = lista[i];
      if (!m) { w.grupo.visible = false; return; }
      w.vestir(des);
      const [x, z] = [m.x * MM, m.y * MM];
      const k = m.t / 0.9;
      w.mover(x, this.chao(x, z), z, (0.1 + 0.26 * m.k * suave(k * 2.2)) * E, 0, (1 - k) ** 1.2 * (0.55 + 0.45 * m.k), this.t);
    });
    this.marcar(state.phase === 'battle' ? state.ambiente : null, des);
    const f = state.phase === 'battle' && state.fusao?.enorme ? state.fusao : null;
    if (f && this.f !== f) { this.filme = 0; this.enorme.vestir(des); }
    this.f = f;
    const alvo = f ? suave(f.t / 0.5) * suave((f.dura - f.t) / 1.2) * (f.t < 2.4 ? 1 : 0.45) : 0; // after the birth it opens, so the beys are seen
    this.nivel += (alvo - this.nivel) * (1 - Math.exp(-4 * dt));
    this.enorme.mover(0, this.chao(0, 0), 0, 1.35 * E * (0.3 + 0.7 * Math.min(1, this.nivel * 2)), 2.6 * E * this.nivel, this.nivel, this.t * 0.45);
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
