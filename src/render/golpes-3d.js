// The special moves drawn in the arena (D-143): tornado, wave, field, shots, dome, claws, comet and the mark of the dive.
// Reads bey.golpe of the simulation and never changes it. Meters; what lies on the floor follows the curve of the dish.
import { AdditiveBlending, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, NormalBlending, Object3D, PlaneGeometry, RingGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { MM } from '../content/arenas-3d.js';
import { ESCALA_ARENA as E } from '../sim/constants.js';
import { Castigo3D } from './castigo-3d.js';
import { medirPiso, SOBE } from './piso-da-arena.js';

// Element of each beast: 0 wind, 1 fire, 2 lightning, 3 water, 4 ice, 5 earth, 6 darkness.
export const ELEMENTO = { dragoon: 0, falborg: 0, griffolyon: 0, dranzer: 1, 'black-dranzer': 6, driger: 2, galeon: 2, draciel: 3, wolborg: 4, 'gaia-dragoon': 5, zeus: 6 };

export const RUIDO = `float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1)*.3+n(p*4.3)*.15;}
// Lightning is thin and jagged; the others are soft tongues.
float veio(vec2 p){float v=fbm(p);return elem>1.5&&elem<2.5?smoothstep(.1,.0,abs(v-.5))*1.4:smoothstep(.42,.78,v);}`;
const CABECA = `uniform float t,forca,elem,frente;uniform vec3 cor;varying vec2 u;varying vec3 vL;${RUIDO}`;
const FIM = '\n#include <colorspace_fragment>\n}';

export const material = (vertex, fragment, extra = {}) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, blending: AdditiveBlending,
  uniforms: { t: { value: 0 }, forca: { value: 0 }, elem: { value: 0 }, frente: { value: 0 }, cor: { value: new Color() }, curva: { value: new Vector3(0, 1, 0) }, piso: { value: 0 } },
  vertexShader: `varying vec2 u;varying vec3 vL;uniform float piso,t;uniform vec3 curva;${vertex}`,
  fragmentShader: `${CABECA}void main(){${fragment}${FIM}`,
  ...extra,
});
export const SOLTO = 'void main(){u=uv;vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// The disc is laid on the dish point by point: flat, a wide one would sink into the slope.
export const NO_PISO = `void main(){u=uv;vL=position;vec4 w=modelMatrix*vec4(position.x,0.,position.y,1.);w.y=${SOBE}+.004;gl_Position=projectionMatrix*viewMatrix*w;}`;

export const TORNADO = `float a=u.x*6.2832,y=u.y;float g=a*2.-t*11.+y*9.;
  float v=veio(vec2(g*.55,y*5.-t*2.6));float faixa=smoothstep(.55,1.,sin(g+n(vec2(y*7.,t))*2.)*.5+.5);
  float al=(v*.75+faixa*.5)*smoothstep(0.,.08,y)*smoothstep(1.,.62,y)*forca;
  gl_FragColor=vec4(mix(cor,vec3(1.),v*faixa*.5),al*.42);`;
const DISCO = `float r=length(vL.xy),a=atan(vL.y,vL.x);
  // frente<0: a field that swirls. frente>=0: a wave whose crest is at that radius.
  float campo=veio(vec2(a*2.5+r*7.-t*2.4,r*6.-t*1.2));
  float borda=smoothstep(.06,.0,abs(r-.95));float c=(campo*.8+borda)*smoothstep(1.,.93,r)*smoothstep(.02,.3,r);
  float k=r-frente;float crista=smoothstep(.10,.0,abs(k))+smoothstep(-.45,.0,k)*step(k,0.)*campo*.8;
  float f=frente<0.?c:crista*smoothstep(1.,.8,r);
  gl_FragColor=vec4(mix(cor,vec3(1.),clamp(f-.55,0.,.7)),clamp(f,0.,1.)*forca*.85);`;
const REDOMA = `float b=pow(max(0.,1.-abs(normalize(vL).y)),1.5);vec2 q=vec2(atan(vL.z,vL.x)*4.+t*frente,vL.y*30.);float v=veio(q);
  gl_FragColor=vec4(mix(cor,vec3(1.),v*.7),(v*.65+b*.22)*forca);`;
const COMETA = `float y=u.y;float v=veio(vec2(u.x*9.,y*3.+t*7.));
  gl_FragColor=vec4(mix(vec3(1.),cor,smoothstep(1.,.55,y)),(v*.7+.35)*smoothstep(0.,.95,y)*forca);`;
const GARRA = `float x=abs(u.x-.5)*2.;float l=smoothstep(.16*(1.-x*x)+.01,.0,abs(u.y-.5-(.25-.25*x*x)));
  gl_FragColor=vec4(mix(cor,vec3(1.),l),l*forca*smoothstep(1.,.7,x));`;
// White head, coloured tail that fades.
const TIRO = 'gl_FragColor=vec4(mix(cor,vec3(1.),smoothstep(.1,.8,vL.x)),forca*smoothstep(-1.,.5,vL.x));';
const ALVO = `float r=length(vL.xy),a=atan(vL.y,vL.x);float m=smoothstep(.07,.0,abs(r-.9+.1*frente))+smoothstep(.06,.0,abs(r-.45))*step(.3,fract(a*1.2732+t));
  gl_FragColor=vec4(cor,clamp(m,0.,1.)*forca);`;

const TIROS = 8;
const CORTES = 5;

export class Golpes3D {
  // chao(x, z): height of the floor; cores: aura of each beast; feras: slug of each beast.
  constructor(cena, chao, cores, feras) {
    this.chao = chao;
    this.t = 0;
    const { piso, curva } = medirPiso(chao);
    this.grupo = new Group();
    cena.add(this.grupo);
    this.lados = [0, 1].map((i) => {
      const novo = (geo, m) => {
        const malha = new Mesh(geo, m);
        malha.frustumCulled = false;
        malha.visible = false;
        malha.renderOrder = 4;
        Object.assign(m.uniforms, { cor: { value: new Color(cores[i]) }, elem: { value: ELEMENTO[feras[i]] ?? 0 }, curva: { value: curva }, piso: { value: piso } });
        this.grupo.add(malha);
        return malha;
      };
      const tubo = new CylinderGeometry(1, 0.16, 1, 40, 14, true).translate(0, 0.5, 0);
      const tiros = new InstancedMesh(new SphereGeometry(1, 12, 8), material('void main(){u=uv;vL=position;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', TIRO, { blending: NormalBlending }), TIROS);
      tiros.count = 0;
      tiros.frustumCulled = false;
      Object.assign(tiros.material.uniforms, { cor: { value: new Color(cores[i]) }, forca: { value: 0.95 } });
      this.grupo.add(tiros);
      return {
        tornado: novo(tubo, material(SOLTO, TORNADO)),
        nucleo: novo(tubo, material(SOLTO, TORNADO)),
        disco: novo(new RingGeometry(0.01, 1, 72, 20), material(NO_PISO, DISCO)),
        alvo: novo(new RingGeometry(0.01, 1, 48, 6), material(NO_PISO, ALVO, { blending: NormalBlending })),
        redoma: novo(new SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), material(SOLTO, REDOMA)),
        cometa: novo(new ConeGeometry(1, 1, 28, 8, true).rotateZ(Math.PI).translate(0, -0.5, 0), material(SOLTO, COMETA)),
        cortes: Array.from({ length: CORTES }, () => Object.assign(novo(new PlaneGeometry(1, 0.6), material(SOLTO, GARRA)), { vida: 0 })),
        tiros,
        nivel: {},
      };
    });
    this.castigos = new Castigo3D(this.grupo, chao); // what holds the victim (D-253)
    this.aux = new Object3D();
    this.v = new Vector3();
  }

  // A claw mark in front of who hit.
  cortar(i, pos, angulo) {
    const c = this.lados[i].cortes.find((x) => x.vida <= 0) ?? this.lados[i].cortes[0];
    c.vida = 0.26;
    c.position.copy(pos);
    c.position.y += 0.03;
    c.rotation.set(-0.5 + Math.random() * 0.5, Math.PI / 2 - angulo, (Math.random() - 0.5) * 1.8);
    c.scale.setScalar(0.17);
  }

  // Lets everything fade in and out instead of popping.
  nivel(l, nome, quer, dt, vel = 9) {
    l.nivel[nome] = (l.nivel[nome] ?? 0) + (quer - (l.nivel[nome] ?? 0)) * (1 - Math.exp(-vel * dt));
    const m = l[nome];
    m.visible = l.nivel[nome] > 0.01;
    m.material.uniforms.forca.value = l.nivel[nome];
    m.material.uniforms.t.value = this.t;
    return m;
  }

  // pes: position on the floor of each bey; altura of each one off the floor (m).
  mover(state, pes, alturas, dt, camera) {
    this.t += dt;
    this.castigos.mover(state, pes, alturas, dt, camera);
    state.beys.forEach((b, i) => {
      const l = this.lados[i];
      const e = state.phase === 'battle' && b.state === 'active' ? b.golpe : null;
      const o = 1 - i;
      const forma = e?.forma;
      const pos = pes[i];
      const k = Math.min(1.3, e?.poder ?? 1);

      const gira = forma === 'tornado';
      const tornado = this.nivel(l, 'tornado', gira ? 1 : 0, dt, 6);
      const nucleo = this.nivel(l, 'nucleo', gira ? 0.6 : 0, dt, 8);
      if (gira) l.raioTornado = e.raio * MM;
      const R = (l.raioTornado ?? 0.3 * E) * (0.35 + 0.65 * (l.nivel.tornado ?? 0));
      tornado.position.copy(pos);
      tornado.scale.set(R * 0.82, 0.46 * E * k, R * 0.82);
      nucleo.position.copy(pos);
      nucleo.scale.set(R * 0.4, 0.38 * E * k, R * 0.4);

      const onda = forma === 'onda' && e.foi;
      const campo = forma === 'campo' || gira;
      const disco = this.nivel(l, 'disco', onda ? 1 : campo ? 0.75 : forma === 'centro' || forma === 'respiro' ? 0.5 : 0, dt, onda ? 30 : 7);
      if (onda || campo) {
        const centro = forma === 'campo' && e.alvo !== 'si' ? (e.alvo === 'arena' ? this.v.set(0, 0, 0) : pes[o]) : pos;
        disco.position.set(centro.x, 0, centro.z);
        disco.scale.setScalar(forma === 'campo' && e.alvo === 'arena' ? 0.8 * E : e.raio * MM * (forma === 'campo' && e.alvo === 'oponente' ? 0.5 : 1));
      } else if (e) { disco.position.set(pos.x, 0, pos.z); disco.scale.setScalar(0.13); }
      disco.material.uniforms.frente.value = onda ? Math.min(1, (e.t - 0.22) / 0.4) : -1;

      const alvo = this.nivel(l, 'alvo', forma === 'mergulho' ? 1 : 0, dt, 14);
      if (forma === 'mergulho') {
        alvo.position.set(pes[o].x, 0, pes[o].z);
        alvo.scale.setScalar(E * (0.07 + 0.09 * Math.max(0, 1 - e.t / e.dura)));
      }

      const redoma = this.nivel(l, 'redoma', forma === 'muralha' ? 1 : forma === 'aura' ? 0.9 : 0, dt);
      redoma.position.copy(pos);
      redoma.position.y += alturas[i] - 0.004;
      if (e) redoma.scale.setScalar(forma === 'aura' ? 0.062 : 0.08);
      redoma.material.uniforms.frente.value = forma === 'aura' ? 14 : 2;

      const vel = Math.hypot(b.vx, b.vy) * MM;
      const cai = forma === 'mergulho' && e.t > e.sobe;
      const corre = (forma === 'investida' && e.foi && vel > 0.6) || forma === 'garras' || cai;
      const cometa = this.nivel(l, 'cometa', corre ? 1 : 0, dt, 12);
      if (corre) {
        cometa.position.copy(pos);
        cometa.position.y += alturas[i] + 0.022;
        const [dx, dy, dz] = cai ? [b.vx * MM * 0.3, -1.4, b.vy * MM * 0.3] : [b.vx, 0, b.vy];
        cometa.quaternion.setFromUnitVectors(this.v.set(0, 1, 0), new Vector3(dx, dy, dz).normalize());
        cometa.scale.set(0.045, 0.16 + 0.09 * vel, 0.045);
      }

      for (const c of l.cortes) {
        c.vida -= dt;
        c.visible = c.vida > 0;
        c.material.uniforms.forca.value = Math.max(0, c.vida / 0.26);
        c.scale.multiplyScalar(1 + 1.6 * dt);
      }

      const tiros = (forma === 'projetil' ? e.tiros : []).filter((q) => q.vive > 0);
      l.tiros.count = Math.min(TIROS, tiros.length);
      tiros.slice(0, TIROS).forEach((q, j) => {
        const [x, z] = [q.x * MM, q.y * MM];
        const r = Math.max(0.011, e.raio * MM * 0.42);
        this.aux.position.set(x, this.chao(x, z) + 0.026, z);
        this.aux.rotation.set(0, -q.a, 0);
        this.aux.scale.set(r * 5, r * 0.9, r * 0.9);
        this.aux.updateMatrix();
        l.tiros.setMatrixAt(j, this.aux.matrix);
      });
      l.tiros.instanceMatrix.needsUpdate = true;
    });
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
