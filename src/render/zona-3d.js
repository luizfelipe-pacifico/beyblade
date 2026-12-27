// The clash zone on the floor (D-209): a circle that charges as a warning, burns while it counts and bursts in the colour of
// who took it. White line with a dark edge, so it shows on any floor. Reads the simulation; meters.
import { BackSide, BufferAttribute, Color, CylinderGeometry, DoubleSide, Group, Mesh, RingGeometry, ShaderMaterial } from 'three';
import { MM } from '../content/arenas-3d.js';
import { ARENA_RADIUS } from '../sim/constants.js';
import { muroDaZona, ZONA } from '../sim/zona.js';

const OURO = '#ffd83a';
export const LADO = ['#ff3b2f', '#2f8bff'];
const FIM = '\n#include <colorspace_fragment>\n}';
const PISO_V = 'attribute vec2 plano;varying vec2 p;void main(){p=plano;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const PISO_F = `uniform float t,carga,acesa,forca,some;uniform vec3 cor;varying vec2 p;
void main(){float r=length(p),a=atan(p.y,p.x);
  float linha=smoothstep(.045,.02,abs(r-.94)),fundo=smoothstep(.1,.055,abs(r-.94));
  float dentes=step(.5,fract(a*1.9099+t*.35))*smoothstep(.05,.03,abs(r-.8));
  float enche=smoothstep(.05,.0,abs(r-carga))*(1.-acesa);
  float raios=pow(max(0.,sin(a*6.+t*2.2-r*5.)),5.)*acesa*smoothstep(.1,.5,r)*step(r,.76);
  // A sight in the middle (it was a comic star, D-257), and four arrows that close on it: hit the other one here (O-90).
  float mira=.2+.015*sin(t*7.);float traco=step(abs(abs(fract(a*.63662+.125)-.5)-.5)*mira*1.5708,.012);float estrela=acesa*max(smoothstep(.014,.004,abs(r-mira)),max(smoothstep(.03,.02,r),traco*step(mira,r)*step(r,mira+.11)));
  float ao=abs(fract(a*.63662+.5)-.5)*1.5708,rr=r-(.62-.1*fract(t*1.3));float seta=acesa*step(abs(rr),.075)*step(ao*r,.5*(rr+.075))*(1.-fract(t*1.3)*.6);
  raios*=1.-seta;float bate=acesa*(.2+.14*sin(t*7.))*step(r,.94);
  float claro=clamp(linha+dentes+enche+raios*.35+some+estrela+seta,0.,1.);
  vec3 c=mix(vec3(.05,.03,.02),mix(cor,vec3(1.),max(max(linha,estrela),enche)*.85),max(claro,bate*2.));
  gl_FragColor=vec4(c,clamp(max(fundo*.8,max(claro,bate)),0.,1.)*forca);${FIM}`;
const PAREDE_V = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const PAREDE_F = `uniform float t,forca,acesa;uniform vec3 cor;varying vec2 u;
void main(){float l=pow(.5+.5*sin(u.x*75.4+t*3.),4.);float sobe=smoothstep(.06,.0,abs(fract(u.y*2.-t*.9)-.5)*(1.-u.y+.3));gl_FragColor=vec4(mix(cor,vec3(1.),.3+.5*l),(pow(max(0.,1.-u.y),2.)*(.12+.5*l)+.35*sobe*(1.-u.y))*forca*(.35+.65*acesa));${FIM}`;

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
    this.parede = new Mesh(new CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), Object.assign(mat(PAREDE_V, PAREDE_F), { side: BackSide }));
    // Only the far half of the wall: the near one was a fog over the beys.
    this.piso.renderOrder = 2.5;
    this.parede.renderOrder = 6;
    this.grupo = new Group();
    this.grupo.visible = false;
    for (const m of [this.piso, this.parede]) { m.frustumCulled = false; this.grupo.add(m); }
    cena.add(this.grupo);
    this.sobe = 0; // how tall the wall of the ring is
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
    this.parede.scale.set(this.raio * 0.95 * k, 0.3 + 0.75 * this.sobe, this.raio * 0.95 * k);
  }

  tomada(slot) {
    this.fim = 0.6;
    this.cor.set(LADO[slot]);
  }

  mover(state, dt) {
    const Z = state.phase === 'battle' ? state.zona : null;
    const { u } = this;
    u.t.value += dt;
    this.sobe += ((Z?.ringue > 0 ? 1 : 0) - this.sobe) * (1 - Math.exp(-dt * 9));
    if (Z) {
      this.raio = Z.r * MM * (1 + (muroDaZona(Z) - 1) * this.sobe);
      if (this.n !== Z.n) { this.n = Z.n; this.onde = [Z.x * MM, Z.y * MM]; this.cor.set(OURO); this.sobe = 0; this.alta = -1; }
      if (Math.abs(this.sobe + this.raio * 4 - this.alta) > 0.01) { this.alta = this.sobe + this.raio * 4; this.assentar(...this.onde); } // only when it changes: 600 points
      if (Z.ringue > 0) this.cor.set(OURO).lerp(new Color('#ff3a10'), Math.min(1, (ZONA.muro - muroDaZona(Z)) * 1.6)); // hotter as it closes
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
