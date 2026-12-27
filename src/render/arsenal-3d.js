// The powers of the beasts drawn big (D-177, D-179): what state.pecas holds, the weather of each element over the whole
// arena, a wall of it on the rim and a burst at each hit. Reads the simulation and never changes it. Meters.
// Everything uses normal blending with a dark edge: on the pale dishes, added light disappears.
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshStandardMaterial, NormalBlending, Object3D, PlaneGeometry, Points, RingGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { MM } from '../content/arenas-3d.js';
import { medirPiso, SOBE } from './piso-da-arena.js';

// code of the drawing, dark, middle and light colours.
export const TINTAS = {
  vento: [0, '#2b86b8', '#a5e2fa', '#ffffff'], tornado: [0, '#2b86b8', '#a5e2fa', '#ffffff'], fogo: [1, '#b30d00', '#ff6412', '#ffe680'],
  raio: [2, '#128a1e', '#8dff4a', '#ffffff'], agua: [3, '#0a37a0', '#2c93ff', '#e8fcff'], gelo: [4, '#3f9fdc', '#b4eaff', '#ffffff'], lobo: [4, '#3f9fdc', '#b4eaff', '#ffffff'],
  terra: [5, '#3c210e', '#b06e2a', '#ffd48a'], pedra: [5, '#3c210e', '#b06e2a', '#ffd48a'], trevas: [6, '#040109', '#2c1168', '#a07bff'], pena: [7, '#8f1f82', '#ff8ff0', '#ffffff'],
  'pena-negra': [7, '#0b0314', '#5a1f9c', '#d6a4ff'], lamina: [7, '#2f7fa6', '#d2f3ff', '#ffffff'], 'fogo-negro': [1, '#10031a', '#6d18cf', '#eaa0ff'],
  'raio-negro': [2, '#e0339a', '#0a0410', '#2a0b2e'], 'raio-gigante': [2, '#1b1470', '#7f8cff', '#ffffff'], bolha: [3, '#1c6fd8', '#8fd6ff', '#ffffff'],
};
// Dragoon pale blue, Galeon black with a magenta edge: docs/referencias/ATAQUES_NO_ANIME.md (D-180).
// Element of the power of each beast → drawing.
export const DO_ELEMENTO = { vento: 'vento', fogo: 'fogo', 'fogo-negro': 'fogo-negro', raio: 'raio', agua: 'agua', terra: 'terra', gelo: 'gelo', nevasca: 'lamina', 'raio-negro': 'raio-negro', laminas: 'pena', trevas: 'raio-gigante' };
const SOLIDOS = { pedra: 'pedra', terra: 'pedra', gelo: 'gelo', pena: 'pena', 'pena-negra': 'pena' };
const PENAS = { fogo: new Color('#f0301a'), 'fogo-negro': new Color('#6a2bb8') }; // the feathers take the colour of who throws them
const PENA_ROSA = new Color('#ff9df0');

// The matter of each element. p runs along the flow; s is how near the edge it is (0 at the edge, 1 inside).
export const MATERIA = `uniform float t,forca,elem;uniform vec3 c1,c2,c3;varying vec2 u;varying vec3 vL;varying float perto;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1)*.3+n(p*4.3)*.15;}
vec4 materia(vec2 p,float s){
  float f=fbm(p),k=0.,al=0.;
  if(elem<.5){float l=fbm(vec2(p.x*.7,p.y*3.4));k=smoothstep(.48,.78,l);al=.25+k*.75;}
  else if(elem<1.5){float l=fbm(p*1.3+vec2(0.,f*1.5));k=smoothstep(.25,.85,l+s*.35-.12);al=smoothstep(.22,.46,l+s*.35);}
  else if(elem<2.5){vec2 q=p*1.4+floor(t*16.)*vec2(1.7,3.1);float v=1.-smoothstep(.0,.05,abs(fbm(q)-.5));float w=1.-smoothstep(.0,.03,abs(fbm(q*1.9+7.)-.5));k=max(v,w);al=.28+k;}
  else if(elem<3.5){float w=fbm(p*1.2+f);k=smoothstep(.55,.72,w)*.9;al=.72+.28*k;k=k+.35*w;}
  else if(elem<4.5){float v=1.-smoothstep(.0,.035,abs(fbm(p*1.6)-.5));k=.35+.4*f+v*.6;al=.72+v*.3;}
  else if(elem<5.5){float v=1.-smoothstep(.0,.05,abs(fbm(p*1.3)-.5));k=.25+.5*f-v*.6;al=.88;}
  else if(elem<6.5){float w=fbm(p*1.1+f*1.6);k=smoothstep(.58,.8,w);al=.9;}
  else{float l=fbm(vec2(p.x*.9,p.y*4.));k=smoothstep(.45,.7,l);al=k*.95+.12;}
  k=clamp(k,0.,1.);vec3 c=k<.5?mix(c1,c2,k*2.):mix(c2,c3,k*2.-1.);return vec4(c,clamp(al,0.,1.));}`;
const FIM = '\n#include <colorspace_fragment>\n}';
const VERT = {
  piso: `void main(){u=uv;vL=position;perto=1.;vec4 w=modelMatrix*vec4(position.x,0.,position.y,1.);w.y=${SOBE}+.006;gl_Position=projectionMatrix*viewMatrix*w;}`,
  solto: 'void main(){u=uv;vL=position;vec4 w=modelMatrix*vec4(position,1.);perto=smoothstep(.5,1.35,distance(w.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*w;}',
  // The rim: the wall stands on the edge and only its far half is opaque, so it never hides the fight.
  borda: 'void main(){u=uv;vL=position;vec4 w=modelMatrix*vec4(position,1.);vec2 v=normalize(cameraPosition.xz);perto=smoothstep(.35,-.35,dot(normalize(w.xz),v));gl_Position=projectionMatrix*viewMatrix*w;}',
};
const FRAG = {
  disco: `void main(){float r=length(vL.xy);float a=t*1.6+(1.-r)*4.;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*vL.xy*3.2;vec4 m=materia(q,1.-r);
    float b=smoothstep(.09,.0,abs(r-.93+.03*n(vL.xy*9.+t*3.)));m.rgb=mix(m.rgb,c3,b*.8);gl_FragColor=vec4(m.rgb,max(m.a*.86,b)*smoothstep(1.,.95,r)*forca);${FIM}`,
  alvo: `void main(){float r=length(vL.xy),a=atan(vL.y,vL.x);float b=smoothstep(.075,.0,abs(r-.92));float f=smoothstep(.03,.0,r-forca*.9);float g=step(.5,fract(a*2.546+t*1.5))*smoothstep(.05,.0,abs(r-.74));
    gl_FragColor=vec4(mix(c1,c3,b*.6+g*.5),clamp(b+f*.42+g*.8,0.,.95)*step(r,1.));${FIM}`,
  onda: `void main(){float r=length(vL.xy),a=atan(vL.y,vL.x);float x=r-forca;vec4 m=materia(vec2(cos(a)*3.+sin(a)*2.,r*9.-t*5.),1.);float k=smoothstep(.10,.0,abs(x))+.45*smoothstep(-.32,.0,x)*step(x,0.);
    gl_FragColor=vec4(mix(m.rgb,c3,smoothstep(.04,.0,abs(x))),clamp(k,0.,1.)*max(m.a,.5)*smoothstep(1.02,.7,forca));${FIM}`,
  coluna: `void main(){float a=u.x*6.2832-t*(elem<.5||elem>6.5?7.:elem>2.5&&elem<3.5?3.:1.2)-u.y*5.;vec2 q=vec2(cos(a)*1.9,u.y*3.6-t*3.2+sin(a)*1.3);vec4 m=materia(q,1.-u.y);
    float topo=smoothstep(1.,.55,u.y+.25*n(q*1.5));gl_FragColor=vec4(m.rgb,m.a*topo*smoothstep(0.,.22,u.y)*forca*perto*.9);${FIM}`,
  borda: `void main(){float a=u.x*6.2832;vec2 q=vec2(cos(a)*7.+t*.8*(elem<.5?4.:1.),u.y*2.2-t*2.6+sin(a)*7.);vec4 m=materia(q,1.-u.y);
    float topo=smoothstep(1.,.25,u.y+.55*n(q*1.1));gl_FragColor=vec4(m.rgb,m.a*topo*forca*mix(.07,.92,perto));${FIM}`,
  esfera: `void main(){vec3 v=normalize(vL);vec4 m=materia(vec2(v.x*2.+v.z,v.y*2.4-t*2.),.6);float b=pow(max(0.,1.-abs(v.y)),2.);gl_FragColor=vec4(mix(m.rgb,c3,b*.35),(elem>2.5&&elem<3.5?.42+b*.3:.92)*forca);${FIM}`,
  // A bolt with a dark halo, a coloured body and a white core; it jumps 20 times a second and has two branches.
  raio: `float traco(vec2 q,float s,float am){float z=(fbm(vec2(q.y*7.+s,floor(t*20.)*.37+s))-.5)*am+(n(vec2(q.y*26.,s+floor(t*20.)))-.5)*am*.35;return abs(q.x-z);}
    void main(){vec2 q=vec2((u.x-.5)*2.,u.y);float ab=smoothstep(0.,.12,u.y);float d=traco(q,1.,1.1*ab);float e=min(traco(q+vec2(-.12,0.),5.,1.9*ab*(1.-u.y)),traco(q+vec2(.12,0.),9.,1.9*ab*(1.-u.y)))*1.8;d=min(d,e);
    float cor=smoothstep(.13,.05,d),nu=smoothstep(.05,.015,d),ha=smoothstep(.34,.0,d);gl_FragColor=vec4(mix(mix(c1,c2,cor),c3,nu),clamp(ha*.55+cor,0.,1.)*forca);${FIM}`,
};
const novo = (v, f) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, blending: NormalBlending,
  uniforms: { t: { value: 0 }, forca: { value: 0 }, elem: { value: 0 }, curva: { value: new Vector3(0, 1, 0) }, piso: { value: 0 }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() } },
  vertexShader: `varying vec2 u;varying vec3 vL;varying float perto;uniform float piso;uniform vec3 curva;${VERT[v]}`,
  fragmentShader: `${MATERIA}${FRAG[f]}`,
});

// Weather: each dot finds its own place from its seed and the clock, so nothing is uploaded per frame.
const GOTAS = 420;
const CLIMA_V = `attribute vec4 s;uniform float t,elem,forca,px;varying float vA,vR;varying vec2 vC;
void main(){float k=fract(s.w+t*(.16+.22*s.y));float a=s.x*6.2832,r=.12+.86*sqrt(s.z);vec3 p;float g=1.;
  if(elem<.5||elem>6.5){a+=t*(1.6+2.2*s.y);p=vec3(cos(a)*r,.05+.75*s.w+.05*sin(t*3.+s.x*20.),sin(a)*r);g=1.6;}
  else if(elem<1.5){a+=.6*sin(t+s.x*9.);p=vec3(cos(a)*r,.02+1.1*k,sin(a)*r);g=1.5-k;}
  else if(elem<2.5){p=vec3(cos(a+floor(t*7.+s.y*7.)*2.4)*r,.03+.7*fract(s.w+floor(t*7.+s.y*7.)*.37),sin(a+floor(t*7.+s.y*7.)*2.4)*r);g=1.3;}
  else if(elem<3.5){p=vec3(cos(a)*r,.02+.55*4.*k*(1.-k)*s.y,sin(a)*r);}
  else if(elem<4.5){a+=t*.35;p=vec3(cos(a)*r,1.1*(1.-k),sin(a)*r);g=1.2;}
  else if(elem<5.5){p=vec3(cos(a)*r,.02+.5*4.*k*(1.-k)*s.y,sin(a)*r);g=1.9;}
  else{a-=t*.9;p=vec3(cos(a)*r*(1.-k*.7),.05+.6*k,sin(a)*r*(1.-k*.7));g=2.2;}
  vA=(elem<.5||elem>6.5?.85:sin(3.1416*k))*forca;vR=s.y;vec4 m=modelViewMatrix*vec4(p,1.);vec4 q=projectionMatrix*m;gl_Position=q;
  vC=vec2(-sin(a),0.);vA*=smoothstep(.2,.5,-m.z);gl_PointSize=g*px*(.011+.016*s.y)/max(.08,-m.z);}`;
const CLIMA_F = `uniform float elem;uniform vec3 c1,c2,c3;varying float vA,vR;varying vec2 vC;
void main(){vec2 q=gl_PointCoord-.5;float d=length(q);
  if(elem<.5)d=length(q*vec2(1.,5.));else if(elem>6.5)d=length(vec2(q.x+q.y,(q.x-q.y)*3.));else if(elem>1.5&&elem<2.5)d=min(length(q*vec2(1.,7.)),length(q*vec2(7.,1.)));
  float al=smoothstep(.5,.28,d);if(al*vA<.02)discard;gl_FragColor=vec4(mix(c2,c3,smoothstep(.3,.05,d)),al*vA);${FIM}`;

const POOL = { disco: 16, alvo: 18, onda: 5, coluna: 16, esfera: 10, raio: 16 };

export class Arsenal3D {
  // chao(x, z): height of the floor; raio: of the dish (m); pontoPorPixel(): pixels of one meter at one meter.
  constructor(cena, chao, raio, pontoPorPixel) {
    Object.assign(this, { chao, raio, escala: pontoPorPixel, t: 0 });
    const { piso, curva } = medirPiso(chao);
    this.grupo = new Group();
    cena.add(this.grupo);
    const GEO = {
      disco: new RingGeometry(0.002, 1, 56, 10), alvo: new RingGeometry(0.002, 1, 48, 6), onda: new RingGeometry(0.002, 1, 80, 22),
      coluna: new CylinderGeometry(1, 0.55, 1, 36, 10, true).translate(0, 0.5, 0), esfera: new SphereGeometry(1, 24, 16), raio: new PlaneGeometry(1, 1).translate(0, 0.5, 0),
    };
    const V = { disco: 'piso', alvo: 'piso', onda: 'piso', coluna: 'solto', esfera: 'solto', raio: 'solto' };
    const ORDEM = { disco: 2.7, alvo: 2.9, onda: 3.1, coluna: 5.2, esfera: 5.4, raio: 6.4 };
    this.malha = (geo, m, ordem) => {
      const x = new Mesh(geo, m);
      Object.assign(x, { frustumCulled: false, visible: false, renderOrder: ordem });
      m.uniforms.curva.value = curva;
      m.uniforms.piso.value = piso;
      this.grupo.add(x);
      return x;
    };
    this.pool = Object.fromEntries(Object.entries(POOL).map(([k, n]) => [k, Array.from({ length: n }, () => this.malha(GEO[k], novo(V[k], k), ORDEM[k]))]));
    this.usou = {};
    // Solid things: rock, ice and feather blades that come out of the floor.
    const solido = (geo, cor, extra) => { const m = new InstancedMesh(geo, new MeshStandardMaterial({ color: cor, roughness: 0.75, metalness: 0, ...extra }), 40); m.count = 0; m.frustumCulled = false; m.castShadow = true; this.grupo.add(m); return m; };
    this.solidos = {
      pedra: solido(new DodecahedronGeometry(1, 0).scale(1, 1, 1).translate(0, 0.55, 0), '#a5662c', { flatShading: true }),
      gelo: solido(new ConeGeometry(1, 1, 5).translate(0, 0.5, 0), '#bff0ff', { flatShading: true, roughness: 0.15, emissive: '#3f9fdc', emissiveIntensity: 0.35, transparent: true, opacity: 0.88 }),
      pena: solido(new ConeGeometry(1, 1, 4).scale(1, 1, 0.25).rotateX(Math.PI).translate(0, 0.5, 0), '#ffffff', { flatShading: true, roughness: 0.35 }),
    };
    // One side of the weather for each beast.
    this.clima = [0, 1].map(() => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(GOTAS * 3), 3));
      g.setAttribute('s', new BufferAttribute(Float32Array.from({ length: GOTAS * 4 }, () => Math.random()), 4));
      const m = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, vertexShader: CLIMA_V, fragmentShader: CLIMA_F, uniforms: { t: { value: 0 }, elem: { value: 0 }, forca: { value: 0 }, px: { value: 700 }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() } } }));
      Object.assign(m, { frustumCulled: false, visible: false, renderOrder: 6.2 });
      m.position.y = piso;
      m.scale.set(raio, 1, raio);
      this.grupo.add(m);
      const borda = this.malha(new CylinderGeometry(1, 0.985, 1, 96, 8, true).translate(0, 0.5, 0), novo('borda', 'borda'), 2.2);
      borda.position.y = chao(raio * 0.99, 0) - 0.01;
      return { pontos: m, borda, nivel: 0, pulso: 0, cintila: 0 };
    });
    this.vivos = []; // what outlives its piece: bolts, bursts
    this.aux = new Object3D();
    this.v = new Vector3();
  }

  pintar(m, des) {
    const u = m.material.uniforms;
    const [e, a, b, c] = TINTAS[des] ?? TINTAS.vento;
    if (m.userData.des !== des) { m.userData.des = des; u.elem.value = e; u.c1.value.set(a); u.c2.value.set(b); u.c3.value.set(c); }
    return u;
  }

  // Takes one of the pool for this frame.
  usar(tipo, des, forca) {
    const i = (this.usou[tipo] = (this.usou[tipo] ?? 0) + 1) - 1;
    const m = this.pool[tipo][i];
    if (!m) return null;
    const u = this.pintar(m, des);
    u.t.value = this.t + i * 1.7;
    u.forca.value = forca;
    m.visible = forca > 0.01;
    return m;
  }

  no(m, x, z, sobe = 0) { m?.position.set(x, this.chao(x, z) + sobe, z); return m; }

  // A bolt from the sky, `alto` meters tall.
  raio3d(des, x, z, alto, largo, camera, forca) {
    const m = this.no(this.usar('raio', des, forca), x, z);
    if (!m) return;
    m.scale.set(largo, alto, 1);
    m.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
  }

  // Burst of the element: at each hit with the beast out and when a power lands. Meters.
  explodir(des, x, z, forca = 1, r = 0.12) {
    if (this.vivos.length > 14) this.vivos.shift();
    this.vivos.push({ des, x, z, r, forca, t: 0, dura: 0.55 });
    this.clima.forEach((c) => { if (c.des === des) c.pulso = Math.min(1, c.pulso + 0.5 * forca); });
  }

  evento(e) {
    const [x, z] = [e.x * MM, e.y * MM];
    if (e.type === 'arsenalAcerta') this.explodir(e.des ?? 'vento', x, z, 0.5 + e.forca, 0.11);
    else if (e.type === 'pecaNasce' && e.tipo === 'golpe') this.explodir(e.des, x, z, Math.min(1.6, 0.5 + e.r / 260), Math.min(0.46, e.r * MM));
    else if (e.type === 'quebrou' || e.type === 'sumiu' || e.type === 'surgiu') this.explodir(e.des ?? e.dono ?? 'vento', x, z, 0.8, 0.08);
  }

  bater(tipo, x, y, z, r, alto, gira, slot = 0) {
    if (tipo === 'pena') this.solidos.pena.setColorAt(Math.min(39, this.solidos.pena.count), PENAS[this.elementos?.[slot]] ?? PENA_ROSA);
    const m = this.solidos[tipo];
    if (m.count >= 40) return;
    this.aux.position.set(x, y, z);
    this.aux.rotation.set(tipo === 'pena' ? 0.18 : 0, gira, tipo === 'gelo' ? 0.12 * Math.sin(gira * 5) : 0);
    this.aux.scale.set(r, alto, r);
    this.aux.updateMatrix();
    m.setMatrixAt(m.count++, this.aux.matrix);
  }

  peca(c, camera) {
    const { m } = c;
    const tinta = m.des.startsWith('pena') ? this.elementos?.[c.slot] ?? m.des : m.des; // fire around the feathers of Dranzer
    const [x, z] = [c.x * MM, c.y * MM];
    const r = c.r * MM;
    const alto = (m.alto ?? 0) * MM;
    if (c.t < 0) { // the warning: the ring fills until it strikes
      const falta = -c.t;
      if (falta > c.prep) return;
      const a = this.usar('alvo', tinta, 1 - falta / c.prep);
      if (a) { a.position.set(x, 0, z); a.scale.setScalar(m.anel ? 0.13 : Math.min(r, m.dentro ? r : 0.8)); }
      if (m.des === 'raio-gigante' && falta < 0.3) this.raio3d(m.des, x, z, 1.6, 0.16, camera, 0.4);
      return;
    }
    const entra = Math.min(1, c.t / 0.22) * Math.min(1, Math.max(0, m.dura - c.t) / 0.35);
    const s = SOLIDOS[m.des];
    if (m.tipo === 'golpe') {
      if (m.anel) {
        const o = this.usar('onda', tinta, Math.min(1.02, c.t / 0.75));
        if (o) { o.position.set(x, 0, z); o.scale.setScalar(r * 1.02); }
        if (alto && c.t < 0.3) this.raio3d(m.des, x, z, alto, 0.7, camera, 1 - c.t / 0.3);
        return;
      }
      const k = Math.min(1, c.t / 0.07) * (1 - Math.max(0, c.t - 0.25) / 0.25);
      if (m.des.startsWith('raio')) { this.raio3d(m.des, x, z, Math.max(alto, 1.1), m.des === 'raio-gigante' ? 0.85 : 0.5, camera, k); return; }
      if (s) { for (let i = 0; i < 6; i++) { const a = i * 1.05 + c.i; const d = r * (i ? 0.55 : 0); this.bater(s, x + Math.cos(a) * d, this.chao(x, z) - 0.02 + (s === 'pena' ? 0.3 * (1 - Math.min(1, c.t / 0.08)) : 0), z + Math.sin(a) * d, s === 'pena' ? 0.022 : 0.045, (i ? 0.13 : 0.24) * k + 0.001, a * 3, c.slot); } return; }
      const col = this.no(this.usar('coluna', tinta, k * 1.3), x, z);
      if (col) col.scale.set(r * 0.8, Math.max(alto, 0.4) * (0.5 + 0.5 * k), r * 0.8);
      return;
    }
    if (m.tipo === 'pilar') {
      if (s === 'pena') { // a fan of thin feathers stuck in the floor, never a block
        for (let i = -1; i < 2; i++) this.bater('pena', x + i * r * 0.55, this.chao(x, z) - 0.012, z + (i ? r * 0.2 : 0), Math.min(0.02, r * 0.4), Math.min(0.24, alto) * (i ? 0.75 : 1) * entra + 0.001, c.i * 2.3 + i * 0.5, c.slot);
      } else if (s) this.bater(s, x, this.chao(x, z) - 0.015, z, r * 1.05, Math.max(0.05, alto * (s === 'pedra' ? 0.62 : 1)) * entra + 0.001, c.i * 2.3 + c.ox);
      else if (m.des.startsWith('raio')) { this.raio3d(m.des, x, z, alto, 0.2, camera, entra); const d = this.usar('disco', tinta, entra); if (d) { d.position.set(x, 0, z); d.scale.setScalar(r * 1.6); } }
      else { const col = this.no(this.usar('coluna', tinta, entra * 1.2), x, z); if (col) col.scale.set(r * 1.2, alto * entra + 0.001, r * 1.2); }
      return;
    }
    if (m.tipo === 'tiro') {
      if (alto) { const col = this.no(this.usar('coluna', tinta, entra * 1.3), x, z); if (col) col.scale.set(r * 1.15, alto, r * 1.15); return; }
      if (s && s !== 'gelo') { const g = Math.atan2(c.vx, c.vy); this.bater(s, x, this.chao(x, z) + 0.012, z, Math.min(0.02, r * 0.5), Math.min(0.13, r * 1.5), g + this.t * 14, c.slot); return; }
      const e = this.no(this.usar('esfera', tinta, entra), x, z, r * 0.7);
      if (e) { e.scale.set(r, r, r * 1.25); e.rotation.y = Math.atan2(c.vx, c.vy); }
      return;
    }
    // Zone
    const pisca = m.pisca && Math.floor((c.t + c.i * 0.37) / m.pisca) % 2 ? 0.12 : 1;
    if (m.des === 'bolha') { const e = this.no(this.usar('esfera', 'bolha', entra), x, z, 0.02); if (e) e.scale.setScalar(Math.max(0.075, r * 0.8)); return; }
    const d = this.usar('disco', tinta, entra * pisca * (r > 0.8 ? 0.72 : 1));
    if (d) { d.position.set(x, 0, z); d.scale.setScalar(Math.min(r, this.raio * 0.98)); }
    if (m.des.startsWith('raio') && (alto || r > 0.2)) {
      const w = Math.floor(this.t * 9 + c.i * 3);
      const a = w * 2.4;
      const q = m.des === 'raio-gigante' && r < 0.3 ? 0 : r * 0.7 * Math.abs(Math.sin(w * 1.3));
      this.raio3d(m.des, x + Math.cos(a) * q, z + Math.sin(a) * q, Math.max(0.35, alto), alto > 1 ? 0.6 : 0.22, camera, entra);
    } else if (alto && r < 0.5) {
      const col = this.no(this.usar('coluna', tinta, entra * pisca * 1.2), x, z);
      if (col) col.scale.set(r * 0.95, alto * entra + 0.001, r * 0.95);
    } else if (!alto && ['fogo', 'fogo-negro'].includes(m.des) && r < 0.6) { // fire is never only on the floor
      const col = this.no(this.usar('coluna', tinta, entra * pisca), x, z);
      if (col) col.scale.set(r * 0.85, 0.1 + r * 0.7, r * 0.85);
    }
  }

  // Weather and wall of one beast.
  tempo(c, b, dt, camera, i) {
    const p = b?.poder;
    // The main special (D-182): the element stands up around the whole dish; with the beast, a wall taller than the bladers.
    const furia = Boolean(b?.effects.some((e) => e.fx === 'furia'));
    c.des = this.elementos?.[i] ?? c.des;
    c.alto = (c.alto ?? 0) + ((furia ? (p ? 2.6 : 1) : 0) - (c.alto ?? 0)) * (1 - Math.exp(-(furia ? 3 : 2) * dt));
    const alvo = p ? 1 : furia ? 0.8 : 0;
    c.nivel += (alvo - c.nivel) * (1 - Math.exp(-(alvo ? 1.8 : 3) * dt));
    c.pulso = Math.max(0, c.pulso - 1.3 * dt);
    const liga = c.nivel > 0.02 && c.des;
    c.pontos.visible = c.borda.visible = Boolean(liga);
    if (!liga) return;
    const u = this.pintar(c.pontos, c.des);
    Object.assign(u.t, { value: this.t });
    u.forca.value = c.nivel;
    u.px.value = this.escala();
    const w = this.pintar(c.borda, c.des);
    w.t.value = this.t;
    w.forca.value = c.nivel * (0.8 + 0.2 * c.pulso);
    const forte = Math.min(1, (b?.turbo ?? 0) + c.pulso + (p?.furacao ? 1 : 0));
    const chefe = p?.elemento === 'trevas' ? 1.7 : 1;
    c.borda.scale.set(this.raio, (0.17 + 0.2 * forte) * c.nivel * chefe + c.alto + 0.001, this.raio);
    // The electric ones flash around the dish all the time; the king of the storm, with giant bolts.
    if (c.des.startsWith('raio')) {
      c.cintila -= dt;
      if (c.cintila <= 0) { c.cintila = 0.16 + 0.3 * Math.random(); const a = Math.random() * 6.283; const d = this.raio * (0.9 + 0.5 * Math.random()); c.lampejo = { x: Math.cos(a) * d, z: Math.sin(a) * d, t: 0.13 }; }
      if (c.lampejo && (c.lampejo.t -= dt) > 0) this.raio3d(c.des, c.lampejo.x, c.lampejo.z, c.des === 'raio-gigante' ? 2.6 : 1.2, c.des === 'raio-gigante' ? 0.6 : 0.34, camera, c.nivel);
    }
  }

  mover(state, pes, alturas, camera, dt) {
    this.t += dt;
    this.usou = {};
    for (const s of Object.values(this.solidos)) s.count = 0;
    const luta = state.phase === 'battle' || state.phase === 'finishing';
    state.beys.forEach((b, i) => this.tempo(this.clima[i], luta ? b : null, dt, camera, i));
    if (luta) for (const c of state.pecas ?? []) this.peca(c, camera);
    if (luta && state.elo) { // the chain between the two
      const [p, q] = pes;
      const des = DO_ELEMENTO[state.beys[state.elo.slot].poder?.elemento] ?? 'raio';
      const m = this.usar('raio', des, 1);
      if (m) {
        m.position.copy(p).setY(p.y + 0.03 + alturas[0]);
        this.v.copy(q).sub(p);
        m.scale.set(0.2, Math.max(0.01, this.v.length()), 1);
        m.quaternion.setFromUnitVectors(this.aux.up, this.v.normalize());
      }
    }
    this.vivos = this.vivos.filter((v) => (v.t += dt) < v.dura);
    for (const v of this.vivos) {
      const k = v.t / v.dura;
      const col = this.no(this.usar('coluna', v.des, (1 - k) * (0.45 + 0.85 * (this.palco ?? 1))), v.x, v.z);
      if (col) col.scale.set(v.r * (0.6 + 1.1 * k), (0.12 + 0.34 * v.forca) * Math.sin(Math.min(1, k * 2.2) * 1.57), v.r * (0.6 + 1.1 * k));
      const o = this.usar('onda', v.des, Math.min(1, 0.15 + k));
      if (o) { o.position.set(v.x, 0, v.z); o.scale.setScalar(v.r * 2.6); }
      if (v.des.startsWith('raio') && k < 0.45) this.raio3d(v.des, v.x, v.z, 0.9 + 0.5 * v.forca, 0.4, camera, 1 - k * 2);
    }
    for (const [k, l] of Object.entries(this.pool)) for (let i = this.usou[k] ?? 0; i < l.length; i++) l[i].visible = false;
    for (const s of Object.values(this.solidos)) { s.instanceMatrix.needsUpdate = true; if (s.instanceColor) s.instanceColor.needsUpdate = true; }
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  }
}
