// The arrival of the beast in the battle (D-196): Dragoon tears the sky open and comes down through the rip, Draciel breaks
// out of the water, Driger falls with the lightning. No video and no pause: it happens over the bey, in about two seconds.
import { Color, CylinderGeometry, DoubleSide, Group, Mesh, PlaneGeometry, RingGeometry, ShaderMaterial, Vector3 } from 'three';
import { ESCALA_ARENA as E } from '../sim/constants.js';
import { MATERIA, TINTAS } from './arsenal-3d.js';

// de: where it comes from. ceu: a rip above, and the beast descends; chao: a column from the floor, and it climbs out of it;
// raio: bolts strike the bey and it is there.
const JEITO = {
  vento: { de: 'ceu', alto: 3.4 }, pena: { de: 'ceu', alto: 3 }, lamina: { de: 'ceu', alto: 3 }, fogo: { de: 'ceu', alto: 3.2, coluna: 1 }, 'fogo-negro': { de: 'ceu', alto: 3.2, coluna: 1 },
  'raio-gigante': { de: 'ceu', alto: 3.6, raios: 4 }, agua: { de: 'chao', fundo: 0.9 }, terra: { de: 'chao', fundo: 0.8 }, gelo: { de: 'chao', fundo: 0.8 },
  raio: { de: 'raio', raios: 6 }, 'raio-negro': { de: 'raio', raios: 6 },
};
export const ENTRADA = { dura: 2.4, chega: 1.15, filma: 1.9 }; // s: the whole effect, when it reaches the bey, the wide shot
const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const jeitoDaEntrada = (des) => JEITO[des] ?? JEITO.vento;

const FIM = '\n#include <colorspace_fragment>\n}';
const V = 'varying vec2 u;varying vec3 vL;varying float perto;void main(){u=uv;vL=position;perto=1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// The rip: a jagged slit, white at the lips, with the storm of the beast turning inside.
const RASGO = `void main(){vec2 q=(u-.5)*2.;float corta=(fbm(vec2(q.x*4.,3.))-.5)*.34+(n(vec2(q.x*17.,8.))-.5)*.12;float boca=forca*.42*pow(max(0.,1.-q.x*q.x),.7)*(.75+.5*n(vec2(q.x*9.,t*2.)));
  float d=abs(q.y-corta)-boca;vec4 m=materia(vec2(q.x*2.+t*.6,q.y*3.-t*1.2),1.);vec3 fundo=mix(c1*.22,m.rgb,.55);float labio=smoothstep(.09,.0,abs(d))*step(.01,forca);
  float raios=smoothstep(.5,.0,d)*smoothstep(.55,.9,n(vec2(q.x*30.,floor(t*14.))))*forca*(1.-abs(q.x));
  float al=max(smoothstep(.02,-.02,d),max(labio,max(raios*.7,smoothstep(.45,.0,d)*.35*forca*(1.-abs(q.x)))));
  gl_FragColor=vec4(mix(mix(c2,fundo,smoothstep(.02,-.02,d)),c3,clamp(labio+raios*.6,0.,1.)),al*step(.01,forca));${FIM}`;
const COLUNA = `void main(){float a=u.x*6.2832+t*3.;vec4 m=materia(vec2(cos(a)*2.2+sin(a),u.y*5.-t*5.+sin(a)*1.5),1.-u.y);float k=fbm(vec2(a*2.,u.y*4.-t*4.));
  gl_FragColor=vec4(mix(m.rgb,c3,smoothstep(.55,.85,k)*.7),max(m.a,.6)*smoothstep(1.,.55,u.y+.35*k)*smoothstep(0.,.04,u.y)*forca);${FIM}`;
const ONDA = `void main(){float r=length(vL.xy),a=atan(vL.y,vL.x);vec4 m=materia(vec2(cos(a)*4.,sin(a)*4.+r*6.-t*4.),1.);float x=r-u.x*0.-(1.-forca);float k=smoothstep(.16,.0,abs(x))+.5*smoothstep(-.4,.0,x)*step(x,0.);
  gl_FragColor=vec4(mix(m.rgb,c3,smoothstep(.06,.0,abs(x))),clamp(k,0.,1.)*smoothstep(0.,.25,forca));${FIM}`;
const RAIO = `float tr(vec2 q,float s){float z=(fbm(vec2(q.y*6.+s,floor(t*20.)*.37+s))-.5)*1.1+(n(vec2(q.y*24.,s+floor(t*20.)))-.5)*.4;return abs(q.x-z*smoothstep(0.,.12,u.y));}
void main(){float d=tr(vec2((u.x-.5)*2.,u.y),1.);float cor=smoothstep(.15,.06,d),nu=smoothstep(.06,.02,d);gl_FragColor=vec4(mix(mix(c1,c2,cor),c3,nu),clamp(smoothstep(.45,.0,d)*.6+cor,0.,1.)*forca);${FIM}`;

export class Entrada3D {
  constructor(cena, des) {
    this.des = des;
    this.jeito = jeitoDaEntrada(des);
    this.t = 99;
    this.grupo = new Group();
    this.grupo.visible = false;
    cena.add(this.grupo);
    const [e, a, b, c] = TINTAS[des] ?? TINTAS.vento;
    const cores = { elem: { value: e }, c1: { value: new Color(a) }, c2: { value: new Color(b) }, c3: { value: new Color(c) } };
    const por = (g, f, ordem) => {
      const m = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { ...cores, t: { value: 0 }, forca: { value: 0 } }, vertexShader: V, fragmentShader: MATERIA + f }));
      m.frustumCulled = false;
      m.renderOrder = ordem;
      this.grupo.add(m);
      return m;
    };
    const { jeito } = this;
    this.rasgo = jeito.de === 'ceu' ? por(new PlaneGeometry(1, 1), RASGO, 4.6) : null;
    this.coluna = jeito.de === 'chao' || jeito.coluna ? por(new CylinderGeometry(1.5, 0.7, 1, 40, 12, true).translate(0, 0.5, 0), COLUNA, 6.2) : null;
    this.onda = por(new RingGeometry(0.02, 1, 64, 10), ONDA, 3.3);
    this.onda.rotation.x = -Math.PI / 2;
    this.raios = Array.from({ length: jeito.raios ?? 0 }, () => por(new PlaneGeometry(1, 1).translate(0, 0.5, 0), RAIO, 6.6));
    this.v = new Vector3();
  }

  comecar() { this.t = 0; }

  get ativa() { return this.t < ENTRADA.dura; }

  // 0 (camera of the game) to 1 (the wide shot).
  get cena() { return suave(this.t / 0.3) * suave((ENTRADA.filma - this.t) / 0.45); }

  // How far the beast still is from its place over the bey (m), and how much of it is seen (0 to 1).
  get deslocamento() {
    if (!this.ativa) return 0;
    const k = suave(this.t / ENTRADA.chega);
    if (this.jeito.de === 'ceu') return this.jeito.alto * (1 - k) * (1 - k * 0.3);
    return this.jeito.de === 'chao' ? -this.jeito.fundo * (1 - k) : 0;
  }

  // pe: the bey on the floor.
  mover(pe, camera, dt) {
    if (!this.ativa) { this.grupo.visible = false; return; }
    this.t += dt;
    const { t, jeito } = this;
    this.grupo.visible = true;
    this.grupo.position.copy(pe);
    const acaba = suave((ENTRADA.dura - t) / 0.6);
    const virar = (m, x = 0, z = 0) => { m.rotation.y = Math.atan2(camera.position.x - pe.x - x, camera.position.z - pe.z - z); };
    const ligar = (m, forca) => { m.material.uniforms.t.value = t; m.material.uniforms.forca.value = forca; m.visible = forca > 0.01; };
    if (this.rasgo) {
      ligar(this.rasgo, suave(t / 0.35) * suave((ENTRADA.dura - 0.3 - t) / 0.6));
      this.rasgo.position.y = jeito.alto * 0.92;
      this.rasgo.scale.set(4.2 * E, 2.1 * E, 1);
      virar(this.rasgo);
    }
    if (this.coluna) {
      const nasce = jeito.de === 'chao' ? suave(t / 0.3) : suave((t - ENTRADA.chega * 0.7) / 0.25);
      ligar(this.coluna, nasce * acaba);
      const largo = 0.42 * E * (0.5 + 0.5 * nasce);
      this.coluna.scale.set(largo, 2.7 * E * nasce + 0.01, largo);
    }
    // The floor answers when it arrives.
    const bate = jeito.de === 'chao' ? 0.1 : ENTRADA.chega * 0.85;
    const o = (t - bate) / 0.9;
    ligar(this.onda, o > 0 && o < 1 ? 1 - o : 0);
    this.onda.position.y = 0.03;
    this.onda.scale.setScalar(1.3 * E);
    this.raios.forEach((m, i) => {
      const w = Math.floor(t * 7 + i * 0.43);
      const viva = (t * 7 + i * 0.43) % 1;
      ligar(m, i && t > ENTRADA.chega * 1.3 ? 0 : (1 - viva) * acaba * (i ? 0.8 : 1));
      const a = w * 2.4 + i;
      const r = i ? 0.25 + 0.35 * i * E * 0.5 : 0;
      m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      m.scale.set(1.5, 5.5 * E, 1);
      virar(m, m.position.x, m.position.z);
    });
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
