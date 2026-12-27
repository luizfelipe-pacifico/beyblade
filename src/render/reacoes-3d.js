// What is born when the powers of the two beasts meet (D-157): fog, waterspout, storm, lava, mud, live water, dark.
// Reads state.fusao, state.nevoa and bey.poder; never changes them. Meters.
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, Group, Mesh, NormalBlending, PlaneGeometry, Points, RingGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { NO_PISO, SOLTO, TORNADO, material } from './golpes-3d.js';
import { MM } from '../content/arenas-3d.js';
import { ESCALA_ARENA as E } from '../sim/constants.js';
import { medirPiso, SOBE } from './piso-da-arena.js';

// nevoa: colour and density of the air. piso: [drawing, radius, colour]. funil: colours of the two walls, radius, height.
export const VISUAL = {
  'nevoa-glacial': { nevoa: ['#d9f3ff', 1], clarao: '#dff6ff' },
  vapor: { nevoa: ['#f2ece6', 0.95], clarao: '#ffffff' },
  tromba: { funil: ['#2f7bff', '#c9f3ff', 0.23, 0.95], piso: ['agua', 0.3, '#3f8bff'], clarao: '#bfe6ff' },
  'tufao-de-fogo': { funil: ['#ff3b1a', '#ffc04a', 0.2, 0.85], piso: ['brasa', 0.27, '#ff6a1a'], nevoa: ['#5a3a34', 0.25], clarao: '#ffb14a' },
  'nevasca-total': { nevoa: ['#eaf8ff', 0.75], piso: ['gelo', 0.84, '#c4efff'], clarao: '#ffffff' },
  tempestade: { nevoa: ['#59638a', 0.6], clarao: '#c9d4ff' },
  areia: { funil: ['#d9a95a', '#f2dca6', 0.26, 0.6], nevoa: ['#d8b274', 0.6], clarao: '#ffe0a0' },
  'agua-eletrica': { piso: ['choque', 0.56, '#7fd0ff'], clarao: '#dff2ff' },
  lama: { piso: ['lama', 0.52, '#6b4a2c'], clarao: '#caa06a' },
  lava: { nevoa: ['#4a2f2a', 0.22], clarao: '#ff8a2a' },
  explosao: { clarao: '#fff1c2' },
  escuridao: { nevoa: ['#0a0618', 1], piso: ['breu', 0.84, '#1a1040'], clarao: '#8a6bff' },
};
const PISOS = { agua: 0, brasa: 1, gelo: 2, choque: 3, lama: 4, breu: 5 };
const CAMADAS = 5;
const NEVOA_V = `uniform float frente;varying vec4 tela;void main(){u=uv;vL=position;vec4 w=modelMatrix*vec4(position.x,0.,position.y,1.);w.y=${SOBE}+.012+frente*.034;gl_Position=tela=projectionMatrix*viewMatrix*w;}`;
// Billows that roll slowly; each layer sees another slice of the noise, so it has depth.
const NEVOA = `float r=length(vL.xy);vec2 p=vL.xy*3.1+vec2(t*.10,-t*.07)+frente*vec2(1.7,2.3);float g=fbm(p+fbm(p*1.7-t*.12)*1.3);
  float al=smoothstep(.30,.78,g)*smoothstep(1.,.72,r)*forca*(.62-.07*frente);
  // The air opens around each bey, as the lens sees it (O-98): a hole in the floor was covered by the layers in front.
  vec2 q=tela.xy/tela.w*vec2(aspecto,1.);for(int i=0;i<2;i++)al*=mix(.06,1.,smoothstep(.55,1.25,length(q-furo[i].xy)/furo[i].z));
  gl_FragColor=vec4(cor*(.82+.3*g),al);`;
const PISO = `float r=length(vL.xy),a=atan(vL.y,vL.x);vec3 c=cor;float al=0.;float f=fbm(vL.xy*6.+t*.25);
  if(elem<.5){float w=sin(a*3.+log(r+.05)*8.+t*7.);al=.5+.3*w;c=mix(cor*.5,vec3(.9,.97,1.),smoothstep(.6,1.,w));}
  else if(elem<1.5){al=smoothstep(.45,.7,fbm(vec2(a*2.,r*5.-t*2.)))*(1.-r);c=mix(cor,vec3(1.,.85,.4),1.-r);}
  else if(elem<2.5){float k=smoothstep(.03,.0,abs(fbm(vL.xy*5.)-.5));al=.35+.3*f+k*.5;c=mix(cor,vec3(1.),k+.4*f);}
  else if(elem<3.5){float k=smoothstep(.035,.0,abs(fbm(vL.xy*5.+floor(t*14.)*1.7)-.5))+smoothstep(.02,.0,abs(fbm(vL.xy*9.-floor(t*11.)*2.1)-.5));al=.3+k;c=mix(cor*.6,vec3(1.),k);}
  else if(elem<4.5){float b=smoothstep(.62,.7,fbm(vL.xy*11.+vec2(sin(t*.5),t*.1)));al=.82;c=cor*(.7+.6*f)+b*.12;}
  else{al=.6;c=cor*(.5+f);}
  gl_FragColor=vec4(c,clamp(al,0.,1.)*smoothstep(1.,.86,r)*forca);`;
const POCA = `float r=length(vL.xy);float f=fbm(vL.xy*3.5+vec2(t*.18,-t*.1)+elem*7.);float borda=smoothstep(1.,.72,r+f*.35);
  float veia=smoothstep(.14,.0,abs(f-.5));vec3 c=mix(vec3(.16,.04,.02),cor,smoothstep(.36,.62,f));c=mix(c,vec3(1.,.86,.36),veia*.9);gl_FragColor=vec4(c,borda*forca);`;
const MARCA = 'float r=length(vL.xy);float m=smoothstep(.1,.0,abs(r-.9))+smoothstep(.1,.0,abs(r-forca*.9));gl_FragColor=vec4(cor,clamp(m,0.,1.)*.9);';
const RAIO = `float y=u.y;float x=(u.x-.5)*2.;float z=(fbm(vec2(y*9.,elem*5.))-.5)*1.5*(1.-y*.3)*smoothstep(0.,.25,y);float d=abs(x-z);
  float k=smoothstep(.07,.0,d)+.35*smoothstep(.4,.0,d);gl_FragColor=vec4(mix(cor,vec3(1.),smoothstep(.12,.0,d)),k*forca);`;
const CLARAO = 'float b=abs(normalize(vL).y);float v=fbm(vL.xz*4.+t*2.);gl_FragColor=vec4(mix(cor,vec3(1.),forca),forca*(.35+.65*v)*.8);';
const PUFFS = 90;

export class Reacoes3D {
  constructor(cena, chao, pontoPorPixel = () => 700) {
    this.chao = chao;
    this.escala = pontoPorPixel;
    this.t = 0;
    const { piso, curva } = medirPiso(chao);
    this.grupo = new Group();
    cena.add(this.grupo);
    const nova = (geo, m, ordem) => {
      const malha = new Mesh(geo, m);
      malha.frustumCulled = false;
      malha.visible = false;
      malha.renderOrder = ordem;
      Object.assign(m.uniforms, { curva: { value: curva }, piso: { value: piso } });
      this.grupo.add(malha);
      return malha;
    };
    const normal = { blending: NormalBlending };
    const disco = new RingGeometry(0.002, 1, 72, 16);
    this.furos = { aspecto: { value: 1 }, furo: { value: [new Vector3(9, 9, 1), new Vector3(9, 9, 1)] } };
    this.camadas = Array.from({ length: CAMADAS }, (_, i) => { const m = nova(disco, material(NEVOA_V, NEVOA, normal), 7 + i * 0.1); m.material.fragmentShader = `varying vec4 tela;uniform float aspecto;uniform vec3 furo[2];${m.material.fragmentShader}`; Object.assign(m.material.uniforms, this.furos, { frente: { value: i } }); m.scale.setScalar(0.86 * E); return m; });
    this.piso = nova(disco, material(NO_PISO, PISO, normal), 2.5);
    const tubo = new CylinderGeometry(1, 0.2, 1, 44, 18, true).translate(0, 0.5, 0);
    this.funil = [nova(tubo, material(SOLTO, TORNADO, normal), 4), nova(tubo, material(SOLTO, TORNADO), 4.1)];
    this.pocas = Array.from({ length: 6 }, (_, i) => { const m = nova(new RingGeometry(0.002, 1, 32, 6), material(NO_PISO, POCA, normal), 2.6); m.material.uniforms.elem.value = i; m.material.uniforms.cor.value.set('#ff5a1a'); return m; });
    this.marcas = Array.from({ length: 6 }, () => { const m = nova(new RingGeometry(0.002, 1, 32, 4), material(NO_PISO, MARCA, normal), 4); m.material.uniforms.cor.value.set('#dfe6ff'); return m; });
    this.raios = Array.from({ length: 6 }, (_, i) => { const m = nova(new PlaneGeometry(0.2, 1.3, 1, 24).translate(0, 0.65, 0), material(SOLTO, RAIO), 6); m.material.uniforms.elem.value = i + 1; m.material.uniforms.cor.value.set('#9fb4ff'); m.userData.vida = 0; return m; });
    this.clarao = nova(new SphereGeometry(1, 28, 16), material(SOLTO, CLARAO), 5);
    this.clarao.userData.vida = 0;
    // Loose smoke: soft dots that grow and fade.
    const g = new BufferGeometry();
    for (const [nome, k] of [['position', 3], ['dado', 2]]) g.setAttribute(nome, new BufferAttribute(new Float32Array(PUFFS * k), k).setUsage(DynamicDrawUsage));
    this.fumaca = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, uniforms: { px: { value: 700 } },
      vertexShader: 'attribute vec2 dado;varying vec2 v;uniform float px;void main(){v=dado;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=px*(.045+.075*dado.x)/max(.05,-m.z);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}\nvoid main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float g=n(q*5.+v.y*9.+v.x*1.5)*.6+n(q*11.+v.y*4.)*.4;float al=smoothstep(1.,.15,r+g*.35)*(1.-v.x)*smoothstep(0.,.12,v.x)*.62;gl_FragColor=vec4(mix(vec3(.55,.52,.52),vec3(.95),v.y>0.?1.:g),al);\n#include <colorspace_fragment>\n}',
    }));
    this.fumaca.frustumCulled = false;
    this.fumaca.renderOrder = 6.5;
    this.grupo.add(this.fumaca);
    this.ar = 0;
    this.nivel = 0;
  }

  ligar(m, forca) { m.visible = forca > 0.01; m.material.uniforms.forca.value = forca; m.material.uniforms.t.value = this.t; }

  // The flash of the meeting, in meters. Returns the colour, for the sparks of the scene.
  estourar(forma, x, y) {
    const cor = VISUAL[forma]?.clarao ?? '#ffffff';
    this.clarao.position.set(x, this.chao(x, y) + 0.03, y);
    this.clarao.material.uniforms.cor.value.set(cor);
    this.clarao.userData.vida = 1;
    return cor;
  }

  cair(x, y) {
    const m = this.raios.reduce((a, b) => (a.userData.vida <= b.userData.vida ? a : b));
    m.position.set(x, this.chao(x, y), y);
    m.material.uniforms.elem.value = 1 + Math.random() * 40;
    m.userData.vida = 1;
  }

  mover(state, camera, dt) {
    this.t += dt;
    const luta = state.phase === 'battle' || state.phase === 'finishing';
    const f = luta ? state.fusao : null;
    const V = f ? VISUAL[f.forma] : null;
    const entra = f ? Math.min(1, f.t / 0.5) * Math.min(1, (f.dura - f.t) / 1.2) : 0;
    this.nivel += (Math.max(0, entra) - this.nivel) * (1 - Math.exp(-7 * dt));
    // The air: the fusion rules; without one, the ice of Wolborg keeps a low glacial fog over the whole dish.
    const glacial = luta && state.beys.some((b) => b.poder?.elemento === 'gelo' && b.poder.t > 0.3);
    const [cor, denso] = V?.nevoa ?? (glacial ? ['#d9f3ff', 0.55] : [null, 0]);
    this.ar += (denso * (V?.nevoa ? entra : 1) - this.ar) * (1 - Math.exp(-2.4 * dt));
    this.corDoAr ??= new Color('#d9f3ff');
    if (cor) this.corDoAr.lerp(new Color(cor), 1 - Math.exp(-5 * dt));
    if (this.ar > 0.01) {
      this.furos.aspecto.value = camera.aspect;
      state.beys.forEach((b, i) => {
        const [x, z] = [b.x * MM, b.y * MM];
        const p = this.furos.furo.value[i].set(x, this.chao(x, z) + 0.03, z).applyMatrix4(camera.matrixWorldInverse);
        const fundo = Math.max(0.05, -p.z);
        p.applyMatrix4(camera.projectionMatrix);
        p.set(p.x * camera.aspect, p.y, (0.14 * camera.projectionMatrix.elements[5]) / fundo); // 14 cm around it
      });
    }
    this.camadas.forEach((m) => { m.material.uniforms.cor.value.copy(this.corDoAr); this.ligar(m, this.ar); });
    if (V?.piso) {
      const [desenho, raio, tinta] = V.piso;
      Object.assign(this.piso.material.uniforms.elem, { value: PISOS[desenho] });
      this.piso.material.uniforms.cor.value.set(tinta);
      this.piso.scale.setScalar(E * raio * (0.4 + 0.6 * this.nivel));
      const segue = V.funil ? 1 : 0;
      this.piso.position.set(f.x * MM * segue, 0, f.y * MM * segue);
    }
    this.ligar(this.piso, V?.piso || this.piso.visible ? this.nivel * (V && !V.piso ? 0 : 1) : 0);
    this.funil.forEach((m, i) => {
      if (V?.funil) {
        const [a, b, raio, alto] = V.funil;
        m.material.uniforms.cor.value.set(i ? b : a);
        const x = f.x * MM; const z = f.y * MM;
        m.position.set(x, this.chao(x, z), z);
        const k = E * this.nivel * (i ? 0.62 : 1);
        m.scale.set(raio * k + 0.001, E * alto * this.nivel * (i ? 1.12 : 1) + 0.001, raio * k + 0.001);
        m.rotation.z = 0.1 * Math.sin(this.t * 1.7 + i);
      }
      this.ligar(m, V?.funil ? this.nivel * (i ? 1.6 : 2.6) : 0);
    });
    const pocas = f?.forma === 'lava' ? f.coisas : [];
    this.pocas.forEach((m, i) => { const c = pocas[i]; if (c) { m.position.set(c.x * MM, 0, c.y * MM); m.scale.setScalar(0.1 * E * (0.3 + 0.7 * this.nivel)); } this.ligar(m, c ? this.nivel : 0); });
    const alvos = f?.forma === 'tempestade' ? f.coisas : [];
    this.marcas.forEach((m, i) => { const c = alvos[i]; if (c) { m.position.set(c.x * MM, 0, c.y * MM); m.scale.setScalar(0.085 * E); } this.ligar(m, c ? Math.max(0.05, c.t / 0.6) : 0); });
    for (const m of this.raios) {
      m.userData.vida = Math.max(0, m.userData.vida - dt / 0.28);
      if (m.userData.vida) m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
      this.ligar(m, m.userData.vida * (0.6 + 0.4 * Math.sin(this.t * 90)));
    }
    const c = this.clarao;
    c.userData.vida = Math.max(0, c.userData.vida - dt / 0.45);
    c.scale.setScalar(0.06 + 0.42 * (1 - c.userData.vida ** 2));
    this.ligar(c, c.userData.vida ** 1.5);
    // Smoke of the holes in the fire and steam of the water.
    const { position, dado } = this.fumaca.geometry.attributes;
    let n = 0;
    if (luta) for (const p of state.nevoa ?? []) {
      if (n >= PUFFS) break;
      const k = 1 - p.t;
      const [x, z] = [p.x * MM, p.y * MM];
      position.setXYZ(n, x + 0.012 * Math.sin(p.x + this.t), this.chao(x, z) + 0.02 + 0.11 * k, z);
      dado.setXY(n++, Math.min(1, Math.max(0, k)), p.cor === 'vapor' ? 1 : -1);
    }
    this.fumaca.geometry.setDrawRange(0, n);
    this.fumaca.visible = n > 0;
    this.fumaca.material.uniforms.px.value = this.escala();
    if (n) position.needsUpdate = dado.needsUpdate = true;
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
