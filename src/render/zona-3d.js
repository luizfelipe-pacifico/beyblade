// The clash zone on the floor (D-209): a circle that charges as a warning, burns while it counts and bursts in the colour of
// who took it. White line with a dark edge, so it shows on any floor. Reads the simulation; meters.
import { BufferAttribute, Color, CylinderGeometry, DoubleSide, Group, Mesh, RingGeometry, ShaderMaterial } from 'three';
import { MM } from '../content/arenas-3d.js';
import { ARENA_RADIUS } from '../sim/constants.js';
import { ZONA } from '../sim/zona.js';

const OURO = '#ffd83a';
const LADO = ['#ff3b2f', '#2f8bff'];
const FIM = '\n#include <colorspace_fragment>\n}';
const PISO_V = 'attribute vec2 plano;varying vec2 p;void main(){p=plano;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const PISO_F = `uniform float t,carga,acesa,forca,some;uniform vec3 cor;varying vec2 p;
void main(){float r=length(p),a=atan(p.y,p.x);
  float linha=smoothstep(.045,.02,abs(r-.94)),fundo=smoothstep(.1,.055,abs(r-.94));
  float dentes=step(.5,fract(a*1.9099+t*.35))*smoothstep(.05,.03,abs(r-.8));
  float enche=smoothstep(.05,.0,abs(r-carga))*(1.-acesa);
  float raios=pow(max(0.,sin(a*6.+t*2.2-r*5.)),5.)*acesa*smoothstep(.1,.5,r)*step(r,.76);
  float bate=acesa*(.2+.14*sin(t*7.))*step(r,.94);
  float claro=clamp(linha+dentes+enche+raios+some,0.,1.);
  vec3 c=mix(vec3(.05,.03,.02),mix(cor,vec3(1.),max(linha,enche)*.8),max(claro,bate*2.));
  gl_FragColor=vec4(c,clamp(max(fundo*.8,max(claro,bate)),0.,1.)*forca);${FIM}`;
const PAREDE_V = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const PAREDE_F = `uniform float t,forca,acesa;uniform vec3 cor;varying vec2 u;
void main(){float l=.5+.5*sin(u.x*75.4+t*3.);gl_FragColor=vec4(mix(cor,vec3(1.),.35),pow(1.-u.y,1.6)*(.3+.5*l)*forca*(.35+.65*acesa));${FIM}`;

export class Zona3D {
  constructor(cena, chao) {
    this.chao = chao;
    this.cor = new Color(OURO);
    this.u = { t: { value: 0 }, carga: { value: 0 }, acesa: { value: 0 }, forca: { value: 0 }, some: { value: 0 }, cor: { value: this.cor } };
    const mat = (vertexShader, fragmentShader) => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: this.u, vertexShader, fragmentShader });
    this.raio = ZONA.raio * ARENA_RADIUS * MM;
    const g = new RingGeometry(0.001, 1, 72, 8);
    const p = g.getAttribute('position');
    const plano = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) plano.set([p.getX(i), p.getY(i)], i * 2);
    g.setAttribute('plano', new BufferAttribute(plano, 2));
    this.piso = new Mesh(g, mat(PISO_V, PISO_F));
    this.parede = new Mesh(new CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), mat(PAREDE_V, PAREDE_F));
    this.piso.renderOrder = 2.5;
    this.parede.renderOrder = 6;
    this.grupo = new Group();
    this.grupo.visible = false;
    for (const m of [this.piso, this.parede]) { m.frustumCulled = false; this.grupo.add(m); }
    cena.add(this.grupo);
    this.fim = 0; // s left of the burst after someone took it
  }

  // Lays the disc on the curve of the dish.
  assentar(x, z, k = 1) {
    const p = this.piso.geometry.getAttribute('position');
    const plano = this.piso.geometry.getAttribute('plano');
    for (let i = 0; i < p.count; i++) {
      const [px, pz] = [x + plano.getX(i) * this.raio * k, z + plano.getY(i) * this.raio * k];
      p.setXYZ(i, px, this.chao(px, pz) + 0.008, pz);
    }
    p.needsUpdate = true;
    this.parede.position.set(x, this.chao(x, z) - 0.02, z);
    this.parede.scale.set(this.raio * 0.95 * k, 0.3, this.raio * 0.95 * k);
  }

  tomada(slot) {
    this.fim = 0.6;
    this.cor.set(LADO[slot]);
  }

  mover(state, dt) {
    const Z = state.phase === 'battle' ? state.zona : null;
    const { u } = this;
    u.t.value += dt;
    if (Z) {
      if (this.n !== Z.n) { this.n = Z.n; this.onde = [Z.x * MM, Z.y * MM]; this.cor.set(OURO); this.assentar(...this.onde); }
      this.fim = 0;
      u.some.value = 0;
      u.acesa.value = Number(Z.acesa);
      u.carga.value = 0.94 * (1 - Z.t / ZONA.avisa);
      const acaba = Z.acesa && Z.t > ZONA.dura - 2; // the last two seconds blink
      u.forca.value = acaba ? 0.55 + 0.45 * Math.sin(Z.t * 18) : Math.min(1, 0.4 + Z.t * 2);
    } else if (this.fim > 0) {
      this.fim -= dt;
      const k = Math.max(0, this.fim / 0.6);
      this.assentar(...this.onde, 1 + 0.7 * (1 - k));
      u.some.value = k;
      u.forca.value = k;
    } else { u.forca.value = 0; this.n = null; }
    this.grupo.visible = u.forca.value > 0.01;
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
