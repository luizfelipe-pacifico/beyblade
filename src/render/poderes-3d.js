// The power of each bit beast while it is out (D-148): the element takes the arena, in the colour of the beast.
// Reads bey.poder of the simulation and never changes it. Meters; what lies on the floor follows the curve of the dish.
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Mesh, NormalBlending, Object3D, RingGeometry, SphereGeometry, Vector3, Group } from 'three';
import { NO_PISO, RUIDO, SOLTO, TORNADO, material } from './golpes-3d.js';
import { MM } from '../content/arenas-3d.js';
import { SOBRIO } from './batalha-efeitos.js';
import { ESCALA_ARENA as E } from '../sim/constants.js';
import { medirPiso, SOBE } from './piso-da-arena.js';

export const DESENHO = { vento: 0, fogo: 1, raio: 2, agua: 3, gelo: 4, terra: 5, trevas: 6, 'fogo-negro': 7, nevasca: 8, 'raio-negro': 9, laminas: 10 };
// Radius of the field on the floor (m, in the arena of the app: E makes it follow the size of ours), and whether it lies in the middle of the dish or goes with the bey.
const CAMPO = { vento: 0.2, fogo: 0.2, raio: 0.17, agua: 0.66, gelo: 0.8, terra: 0.36, trevas: 0.6, 'fogo-negro': 0.33, nevasca: 0.2, 'raio-negro': 0.15, laminas: 0.17 };
const NO_MEIO = new Set(['agua', 'gelo']);
const COISAS = 40;

// One shader for the floor of the eleven; elem picks the element.
const PISO = `float r=length(vL.xy),a=atan(vL.y,vL.x);float luz=exp(-r*3.4);vec3 c=cor;float al=0.;
  float fim=smoothstep(1.,.82,r);
  if(elem<.5||elem>7.5&&elem<8.5){float v=smoothstep(.55,.8,n(vec2(a*2.+r*9.-t*7.,r*7.)));al=v*.5+luz*.5;}
  else if(elem<1.5){float f=fbm(vec2(a*2.,r*5.-t*2.2));al=luz*1.1+smoothstep(.5,.75,f)*(1.-r)*.8;c=mix(cor,vec3(1.,.75,.25),luz*.5);}
  else if(elem<2.5||elem>8.5&&elem<9.5){float f=smoothstep(.05,.0,abs(fbm(vec2(a*2.2+floor(t*11.)*3.1,r*6.))-.5));al=f*(1.-r)*1.6+luz*.5;c=mix(cor,vec3(1.),f*.7);}
  else if(elem<3.5){ // the water mill: arms of a spiral with foam on the crest, running to the middle
    float g=a*3.*frente+log(r+.05)*7.+t*5.;float w=sin(g+fbm(vec2(a*2.,r*6.-t))*2.6);float e=smoothstep(.62,1.,w);
    float espuma=e*smoothstep(.35,.7,fbm(vec2(a*6.+t*2.*frente,r*16.+t*2.)));
    c=mix(cor*.35,cor*1.1,.5+.5*w);c=mix(c,vec3(.93,.98,1.),espuma*.95+smoothstep(.1,.02,r)*.5);al=.62+.3*e;}
  else if(elem<4.5){float g=fbm(vL.xy*9.),k=smoothstep(.035,.0,abs(fbm(vL.xy*5.+3.)-.5))+smoothstep(.02,.0,abs(fbm(vL.xy*12.)-.48))*.5;
    float brilho=pow(n(vL.xy*60.),9.)*(.5+.5*sin(t*3.+g*30.))*3.;c=mix(cor*.75,vec3(1.),g*.5+k+brilho);al=smoothstep(1.,.5,r+g*.25)*.5+k*.5+brilho*.4;}
  else if(elem<5.5){float k=smoothstep(.045,.0,abs(fbm(vL.xy*4.5+7.)-.5));al=k*(1.-r)*1.5+luz*.4;c=mix(cor,vec3(1.,.95,.7),k*.6);}
  else if(elem<6.5){float g=a*2.+log(r+.04)*6.+t*3.4;float v=fbm(vec2(sin(g)*1.6,r*7.+t));c=mix(vec3(.01,.0,.05),cor,smoothstep(.55,.85,v)*(1.-r)*1.3);al=.8;}
  else if(elem<7.5){float v=smoothstep(.45,.8,fbm(vec2(a*3.+r*5.+t*2.,r*6.+t*2.6)));c=mix(vec3(.03,.0,.07),cor,v);al=(.45+v)*(1.-r);}
  else{float v=smoothstep(.8,.97,sin(a*9.-t*6.)*.5+.5)*smoothstep(.25,.6,r);al=v*.6+luz*.4;}
  gl_FragColor=vec4(c,clamp(al,0.,1.)*fim*forca);`;
const INST = 'attribute vec2 f;varying vec2 vF;void main(){u=uv;vL=position;vF=f;vec3 q=position;';
// The trail of fire is one curtain along the path: u.x runs with the distance (m), vF.x is how much fire is left.
const CORTINA_V = `attribute vec2 f;varying vec2 vF;void main(){u=uv;vF=f;vec3 q=position;vL=q;
  q.xz+=vec2(sin(t*7.+u.x*40.),cos(t*6.+u.x*33.))*.012*u.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`;
const CORTINA = `float v=fbm(vec2(u.x*26.,u.y*1.7-t*2.6))*.65+fbm(vec2(u.x*60.+5.,u.y*3.-t*4.))*.35;float h=u.y/max(.05,vF.x);
  float al=smoothstep(h*.95-.12,h*.95+.12,v+.12)*smoothstep(1.,.7,h);
  vec3 c=mix(vec3(1.,.86,.35),cor,smoothstep(.0,.42,h+.25*(1.-v)));c=mix(c,cor*.5,smoothstep(.5,1.,h));gl_FragColor=vec4(c,al*forca*min(1.,vF.x*2.5));`;
const BRASA = 'float x=abs(u.y-.5)*2.;float v=fbm(vec2(u.x*30.,u.y*4.+t));gl_FragColor=vec4(mix(cor,vec3(1.,.75,.3),smoothstep(.7,.0,x)*v),smoothstep(1.,.1,x)*forca*vF.x*.8);';
const LAMINA = 'float x=abs(vL.x);gl_FragColor=vec4(mix(cor,vec3(1.),smoothstep(.6,1.,length(vL.xy))),forca*vF.x*smoothstep(.45,1.,length(vL.xy))*smoothstep(1.,.5,x));';
const PENA = 'gl_FragColor=vec4(mix(cor,vec3(1.),smoothstep(-.2,.5,vL.y)),forca*vF.x);';
const MARCA_V = `attribute vec2 f;varying vec2 vF;void main(){u=uv;vL=position;vF=f;vec4 w=modelMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.);w.y=${SOBE}+.005;gl_Position=projectionMatrix*viewMatrix*w;}`;
const MARCA = 'float r=length(vL.xy);float m=smoothstep(.1,.0,abs(r-.9))+smoothstep(.12,.0,abs(r-vF.x))+.25*step(r,.9);gl_FragColor=vec4(cor,clamp(m,0.,1.)*forca);';
const ONDA = 'float r=length(vL.xy);float k=smoothstep(.72,.96,r)*smoothstep(1.,.96,r);float v=fbm(vec2(atan(vL.y,vL.x)*9.,r*20.));gl_FragColor=vec4(mix(cor,vec3(1.,.95,.75),v),k*(.55+v)*forca);';
const CASCA = `vec2 q=vec2(atan(vL.z,vL.x)*2.5,vL.y*3.);float k=smoothstep(.07,.0,abs(fbm(q+floor(t*13.)*2.3)-.5));float b=1.-abs(normalize(vL).y);
  gl_FragColor=vec4(mix(cor,vec3(1.),k*.8),(k+.12*b)*forca);`;
const TIGRE = 'float y=u.y;float k=smoothstep(.09,.0,abs(fbm(vec2(u.x*6.,y*5.-t*9.))-.5));gl_FragColor=vec4(mix(cor,vec3(1.),k),(k+.3)*smoothstep(0.,.3,y)*smoothstep(1.,.85,y)*forca);';
const MIRA = `float r=length(vL.xy),a=atan(vL.y,vL.x);float m=smoothstep(.09,.0,abs(r-.9))+smoothstep(.08,.0,abs(r-.5-.1*sin(t*9.)))*step(.35,fract(a*.6366+t*.8))+smoothstep(.12,.05,r);
  gl_FragColor=vec4(mix(cor,vec3(1.,.95,.6),smoothstep(.2,.0,r)),clamp(m,0.,1.)*forca);`;
const varia = (f) => `varying vec2 vF;${f}`;

export class Poderes3D {
  // chao(x, z): height of the floor; feras: { elemento, cor } of each bey, or null.
  constructor(cena, chao, feras) {
    this.chao = chao;
    this.t = 0;
    const { piso, curva } = medirPiso(chao);
    this.grupo = new Group();
    cena.add(this.grupo);
    this.aux = new Object3D();
    this.v = new Vector3();
    this.w = new Vector3();
    this.lados = feras.map((def) => {
      if (!def) return null;
      const el = def.elemento;
      const pronto = (malha, ordem = 4) => {
        malha.frustumCulled = false;
        malha.visible = false;
        malha.renderOrder = ordem;
        Object.assign(malha.material.uniforms, { cor: { value: new Color(def.cor) }, elem: { value: DESENHO[el] }, curva: { value: curva }, piso: { value: piso } });
        this.grupo.add(malha);
        return malha;
      };
      const varios = (geo, v, f, n, extra) => {
        const m = material(v, f, extra);
        m.fragmentShader = varia(m.fragmentShader);
        geo.setAttribute('f', new InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(DynamicDrawUsage));
        const malha = pronto(new InstancedMesh(geo, m, n));
        malha.count = 0;
        return malha;
      };
      const l = { def, nivel: 0, pos: new Vector3(), campo: pronto(new Mesh(new RingGeometry(0.005, 1, 80, 24), material(NO_PISO, PISO, { blending: NormalBlending })), 2) };
      // The technique of the accelerator (D-156): a column that grows with the charge, the ring of a wave and the mark of the dive.
      l.coluna = pronto(new Mesh(new CylinderGeometry(1, 0.3, 1, 44, 18, true).translate(0, 0.5, 0), material(SOLTO, TORNADO, { blending: NormalBlending })));
      l.anelao = pronto(new Mesh(new RingGeometry(0.6, 1, 96, 10), material(NO_PISO, ONDA)));
      l.mira = pronto(new Mesh(new RingGeometry(0.01, 1, 56, 8), material(NO_PISO, MIRA, { blending: NormalBlending })), 5);
      if (el === 'vento') l.furacoes = [0, 1].map(() => pronto(new Mesh(new CylinderGeometry(1, 0.14, 1, 40, 16, true).translate(0, 0.5, 0), material(SOLTO, TORNADO, { blending: NormalBlending }))));
      if (el === 'fogo') {
        const fita = (f, ordem) => {
          const g = new BufferGeometry();
          for (const [nome, k] of [['position', 3], ['uv', 2], ['f', 2]]) g.setAttribute(nome, new BufferAttribute(new Float32Array((COISAS + 1) * 2 * k), k).setUsage(DynamicDrawUsage));
          g.setIndex(new BufferAttribute(new Uint16Array(COISAS * 6), 1).setUsage(DynamicDrawUsage));
          const m = material(CORTINA_V, f, { blending: NormalBlending });
          m.fragmentShader = varia(m.fragmentShader);
          return pronto(new Mesh(g, m), ordem);
        };
        [l.cortina, l.brasa] = [fita(CORTINA, 4), fita(BRASA, 3)];
      }
      if (el === 'nevasca') l.laminas = varios(new RingGeometry(0.4, 1, 28, 3, 0, Math.PI), `${INST}gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(q,1.);}`, LAMINA, 4);
      if (el === 'laminas') {
        l.penas = varios(new ConeGeometry(0.35, 1, 4, 1).rotateX(Math.PI), `${INST}gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(q,1.);}`, PENA, COISAS, { blending: NormalBlending });
        l.marcas = varios(new RingGeometry(0.01, 1, 32, 4), MARCA_V, MARCA, COISAS, { blending: NormalBlending });
      }
      if (el === 'terra') l.onda = pronto(new Mesh(new RingGeometry(0.6, 1, 96, 10), material(NO_PISO, ONDA)));
      if (el === 'raio-negro') l.casca = pronto(new Mesh(new SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.6), material(SOLTO, CASCA)));
      if (el === 'raio') l.tigre = pronto(new Mesh(new ConeGeometry(1, 1, 16, 8, true).translate(0, -0.5, 0), material(SOLTO, TIGRE)));
      if (el === 'agua') l.parede = pronto(new Mesh(new CylinderGeometry(1.06, 0.98, 1, 72, 8, true).translate(0, 0.5, 0), material(SOLTO, TORNADO)));
      return l;
    });
  }

  ligar(malha, forca, t = this.t) {
    malha.visible = forca > 0.01;
    malha.material.uniforms.forca.value = forca;
    malha.material.uniforms.t.value = t;
  }

  // Writes the instances: `por(coisa, aux)` places each one and returns [age, phase].
  espalhar(malha, coisas, por) {
    malha.count = Math.min(coisas.length, malha.instanceMatrix.count);
    const f = malha.geometry.attributes.f;
    for (let i = 0; i < malha.count; i++) {
      this.aux.rotation.set(0, 0, 0);
      const [a, b] = por(coisas[i], this.aux, i);
      this.aux.updateMatrix();
      malha.setMatrixAt(i, this.aux.matrix);
      f.setXY(i, a, b);
    }
    malha.instanceMatrix.needsUpdate = f.needsUpdate = true;
  }

  // Lays a ribbon on the points: standing up (`alto`) or flat on the floor (`largo`). Far points are not joined: the bey jumped.
  fita(malha, pontos, alto, largo) {
    const { position, uv, f } = malha.geometry.attributes;
    const { index } = malha.geometry;
    const total = Math.min(COISAS + 1, pontos.length);
    let k = 0;
    for (let i = 0; i < total; i++) {
      const c = pontos[i];
      const [a, z] = [pontos[Math.max(0, i - 1)], pontos[Math.min(total - 1, i + 1)]];
      const m = Math.hypot(z.x - a.x, z.y - a.y) || 1;
      const [nx, nz] = [(-(z.y - a.y) / m) * largo, ((z.x - a.x) / m) * largo];
      const [x, w] = [c.x * MM, c.y * MM];
      const y = this.chao(x, w) + 0.004;
      const vida = Math.min(1, c.t / 1.1);
      position.setXYZ(i * 2, x - nx, y, w - nz);
      position.setXYZ(i * 2 + 1, x + nx, y + alto, w + nz);
      uv.setXY(i * 2, c.s * MM, 0);
      uv.setXY(i * 2 + 1, c.s * MM, 1);
      f.setXY(i * 2, vida, 0);
      f.setXY(i * 2 + 1, vida, 0);
      if (!i || c.corta || Math.hypot(c.x - a.x, c.y - a.y) > 160) continue; // `corta`: a hole made by the other bey (D-157)
      const v = i * 2;
      for (const q of [v - 2, v, v - 1, v - 1, v, v + 1]) index.setX(k++, q);
    }
    malha.geometry.setDrawRange(0, k);
    for (const a of [position, uv, f, index]) a.needsUpdate = true;
  }

  tecnica(l, b, p, i, pes, alturas, dt) {
    const alto = Math.max(0, alturas[i]);
    const forte = p?.furacao || p?.eclipse || b.voo ? 1 : 0.75 * (p?.carga ?? 0) * Number(!p?.espera);
    l.forte = (l.forte ?? 0) + (forte - (l.forte ?? 0)) * (1 - Math.exp(-6 * dt));
    this.ligar(l.coluna, l.forte > 0.03 ? Math.min(1, l.forte * 1.3) * 2.2 * (p?.furacao?.gigante ? 1 : SOBRIO.coluna) : 0, this.t * 1.5);
    const largo = (p?.furacao?.gigante ? 0.2 + 0.46 * p.furacao.gigante : p?.furacao ? 0.26 : p?.eclipse ? 0.3 : 0.11) * E * (0.4 + 0.6 * l.forte);
    l.larga = (l.larga ?? largo) + (largo - (l.larga ?? largo)) * (1 - Math.exp(-5 * dt));
    l.coluna.position.copy(pes[i]);
    l.coluna.scale.set(l.larga * b.dir, Math.max(alto + 0.12, (p?.furacao?.gigante ? 0.8 + 3.4 * p.furacao.gigante : p?.furacao ? 0.85 : 0.34) * E * l.forte), l.larga);
    if (b.voo?.invertido && b.voo.fase !== 'cai') { // hangs from the sky: narrow at the bey, wide on the floor
      const k = b.voo.fase === 'sobe' ? 0.3 : 1;
      l.coluna.position.y = pes[i].y + alto;
      l.coluna.scale.set(l.larga * b.dir * (0.4 + 2 * k), -Math.max(0.05, alto), l.larga * (0.4 + 2 * k));
    }
    const w = p?.onda?.G ? p.onda : null;
    this.ligar(l.anelao, w ? Math.max(0, 1.3 * E - w.r * MM) * SOBRIO.anel * 1.4 : 0);
    if (w) { l.anelao.position.set(w.x * MM, 0, w.y * MM); l.anelao.scale.setScalar(Math.max(0.01, w.r * MM * 1.03)); }
    this.ligar(l.mira, b.voo ? 1 : 0);
    if (b.voo?.x !== undefined) { l.mira.position.set(b.voo.x * MM, 0, b.voo.y * MM); l.mira.scale.setScalar(0.165 * E); }
  }

  // pes: position on the floor of each bey; alturas: of each one off the floor (m).
  mover(state, pes, alturas, dt) {
    this.t += dt;
    // Com uma cena grande em campo, o desenho do poder de cada uma recua (D-240).
    this.fundo = (this.fundo ?? 1) + ((state.ambiente || state.suprema || state.fusao?.enorme ? SOBRIO.atras : 1) - (this.fundo ?? 1)) * (1 - Math.exp(-3 * dt));
    const { fundo } = this;
    state.beys.forEach((b, i) => {
      const l = this.lados[i];
      if (!l) return;
      const p = state.phase === 'battle' || state.phase === 'finishing' ? b.poder : null;
      l.nivel += ((p ? 1 : 0) - l.nivel) * (1 - Math.exp(-(p ? 2.6 : 4) * dt));
      const n = l.nivel;
      const el = l.def.elemento;
      if (p) l.pos.copy(NO_MEIO.has(el) ? this.v.set(0, 0, 0) : pes[i]);
      this.ligar(l.campo, n * SOBRIO.campo * fundo);
      l.campo.position.set(l.pos.x, 0, l.pos.z);
      l.campo.scale.setScalar(E * CAMPO[el] * (0.3 + 0.7 * n));
      l.campo.material.uniforms.frente.value = b.dir;
      this.tecnica(l, b, p, i, pes, alturas, dt);
      const coisas = p?.coisas ?? [];
      const perto = (c, sobe = 0) => this.aux.position.set(c.x * MM, this.chao(c.x * MM, c.y * MM) + sobe, c.y * MM);

      l.furacoes?.forEach((m, j) => {
        const c = coisas[j];
        this.ligar(m, c ? n * 2.1 : 0, this.t * (0.8 + 0.1 * j));
        if (!c) return;
        const k = 1 + 0.35 * Math.min(1, (c.preso ?? 0) * 2);
        m.position.set(c.x * MM, this.chao(c.x * MM, c.y * MM), c.y * MM);
        m.scale.set(0.14 * E * k * c.lado, 0.42 * E * k, 0.14 * E * k);
        m.rotation.z = 0.12 * Math.sin(this.t * 2 + j * 2);
      });
      if (l.cortina) {
        this.ligar(l.cortina, n);
        this.ligar(l.brasa, n);
        const fim = coisas.at(-1);
        const pontos = fim && b.state === 'active' && !alturas[i] ? [...coisas, { x: b.x, y: b.y, t: 9, s: fim.s + Math.hypot(b.x - fim.x, b.y - fim.y) }] : coisas;
        this.fita(l.cortina, pontos, 0.1, 0);
        this.fita(l.brasa, pontos, 0, 0.026);
      }
      if (l.laminas) {
        this.ligar(l.laminas, n);
        this.espalhar(l.laminas, coisas, (c, a) => {
          perto(c, 0.004);
          a.rotation.set(0, Math.atan2(c.vx, c.vy), 0);
          a.scale.setScalar(0.062 * E);
          return [Math.min(1, c.t * 5), 0];
        });
      }
      if (l.penas) {
        this.ligar(l.penas, n);
        this.ligar(l.marcas, n * 0.9);
        this.espalhar(l.penas, coisas, (c, a) => {
          perto(c, 0.03 + 0.75 * c.t);
          a.rotation.y = this.t * 9;
          a.scale.set(0.02, 0.075, 0.02);
          return [Math.min(1, 1.6 - c.t), 0];
        });
        this.espalhar(l.marcas, coisas, (c, a) => {
          perto(c);
          a.scale.setScalar(0.066 * E);
          return [Math.min(1, c.t / 0.6), 0];
        });
      }
      if (l.onda) {
        const o = p?.onda?.G ? null : p?.onda;
        this.ligar(l.onda, o ? n * Math.max(0, 1.2 * E - o.r * MM) : 0);
        if (o) { l.onda.position.set(o.x * MM, 0, o.y * MM); l.onda.scale.setScalar(Math.max(0.01, o.r * MM * 1.03)); }
      }
      if (l.casca) {
        this.ligar(l.casca, n * (p?.falta ? 0.45 : 0.95));
        l.casca.position.copy(pes[i]);
        l.casca.position.y += alturas[i] + 0.004;
        l.casca.scale.setScalar(0.055);
      }
      if (l.tigre) {
        // It runs from where the hit was to the other bey.
        const e = p?.eco;
        this.ligar(l.tigre, e ? 1 : 0);
        if (e) {
          const k = 1 - Math.max(0, e.t) / 0.32;
          const de = this.v.set(e.x * MM, this.chao(e.x * MM, e.y * MM) + 0.03, e.y * MM);
          const rumo = this.w.copy(pes[1 - i]).setY(pes[1 - i].y + 0.03).sub(de);
          l.tigre.position.copy(de).addScaledVector(rumo, k);
          l.tigre.quaternion.setFromUnitVectors(this.v.set(0, 1, 0), rumo.normalize());
          l.tigre.scale.set(0.045, 0.24, 0.045);
        }
      }
      if (l.parede) {
        this.ligar(l.parede, n * SOBRIO.parede * fundo, this.t * 0.35 * b.dir);
        l.parede.position.set(0, this.chao(E * CAMPO.agua, 0) - 0.01, 0);
        l.parede.scale.set(E * CAMPO.agua * (0.4 + 0.6 * n), 0.1 * E, E * CAMPO.agua * (0.4 + 0.6 * n));
      }
    });
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
