// Effects of the 3D battle, in the style of the Beyblade Burst app (D-135, D-136): trail, sparks, burst of the hit, shock ring,
// charge, the green sphere of the defense and its pieces, and the light of the launch. Meters; everything is drawn on the dish.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Mesh,
  MeshBasicMaterial, Object3D, OctahedronGeometry, PlaneGeometry, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, TetrahedronGeometry, Vector3,
} from 'three';

const FAISCAS = 220;
const CACOS = 44;
const TRECHOS = 34;
const IMPACTOS = 5;
export const VERDE = '#35f07c';

// Plain colour over the dish: many places have a white floor, where light added to it only turns white.
const COR = { transparent: true, depthWrite: false, toneMapped: false };
const PLANO = 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const COR_FINAL = '\n#include <colorspace_fragment>\n}';
const RUIDO = 'float h(float n){return fract(sin(n*91.7)*4758.5);}float vn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}';
const deitado = (material) => { const m = new Mesh(new PlaneGeometry(2, 2), material); m.rotation.x = -Math.PI / 2; m.frustumCulled = false; return m; };

// Flash of metal on metal (D-257): a white-hot point, a short halo and a few hair-thin rays of uneven length. It was a comic star.
function clarao() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  const halo = g.createRadialGradient(0, 0, 0, 0, 0, 100);
  for (const [k, cor] of [[0, 'rgb(255 255 250 / 1)'], [0.13, 'rgb(255 244 214 / 0.95)'], [0.3, 'rgb(255 190 92 / 0.5)'], [0.6, 'rgb(255 130 40 / 0.14)'], [1, 'rgb(255 110 30 / 0)']]) halo.addColorStop(k, cor);
  g.fillStyle = halo;
  g.fillRect(-128, -128, 256, 256);
  g.fillStyle = '#fff3d6';
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996 + 0.5 * Math.sin(i * 7.3);
    const r = 34 + 92 * Math.abs(Math.sin(i * 12.9898)) ** 1.6;
    const l = 1.1 + 1.5 * Math.abs(Math.sin(i * 4.7));
    g.beginPath();
    g.moveTo(-Math.sin(a) * l, Math.cos(a) * l);
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    g.lineTo(Math.sin(a) * l, -Math.cos(a) * l);
    g.fill();
  }
  return new CanvasTexture(c);
}

// What goes around each bey: contact shadow, ring in the colour of the player, wind, charge, shield and trail.
class Aura {
  constructor(cena, cor, corFera) {
    this.cor = new Color(cor);
    this.grupo = new Group();
    this.sombra = deitado(new MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false }));
    this.sombra.material.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 p;\nvoid main() {\np=position.xy;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 p;\nvoid main() {').replace('#include <opaque_fragment>', 'diffuseColor.a=.62*smoothstep(1.,.25,length(p));\n#include <opaque_fragment>');
    };
    this.u = { t: { value: 0 }, cor: { value: this.cor }, fera: { value: new Color(corFera) }, carga: { value: 0 }, giro: { value: 1 }, sentido: { value: 1 }, solta: { value: 0 }, brilho: { value: 0 }, corBey: { value: new Color(cor) } };
    this.disco = deitado(new ShaderMaterial({ ...COR, uniforms: this.u, vertexShader: PLANO, fragmentShader: `uniform float t,carga,giro,sentido,solta,brilho;uniform vec3 cor,fera,corBey;varying vec2 p;${RUIDO}
      vec4 junta(vec4 b,vec4 f){f.a=clamp(f.a,0.,1.);b.a=clamp(b.a,0.,1.);float a=f.a+b.a*(1.-f.a);return vec4((f.rgb*f.a+b.rgb*b.a*(1.-f.a))/max(a,1e-4),a);}
      void main(){float r=length(p)*4.,a=atan(p.y,p.x);if(r>4.)discard;
        // Ring of the player, so nobody loses their bey.
        // With a dark edge: on ice and on the white floor of the BEGA the colour alone was lost (O-98).
        float aro=abs(r-1.62);
        vec4 c=junta(vec4(vec3(.03,.03,.06),smoothstep(.37,.27,aro)*.8),vec4(vec3(1.),smoothstep(.24,.2,aro)*.95)); // white between the two: the red of the first player was lost on a red floor (O-41)
        c=junta(c,vec4(cor,smoothstep(.17,.13,aro)));c=junta(vec4(cor,smoothstep(.6,.0,aro)*.3),c);
        // Three arrowheads run around the bey, to the side it spins (D-189).
        float s=(fract((a+sentido*t*1.4)*.4775)-.5)*sentido;c=junta(c,vec4(mix(cor,vec3(1.),.7),step(-.13,s)*step(s,.13)*smoothstep(.0,.06,(s+.13)*1.5-abs(r-2.08))*.95));
        // Wind of the spin: broken arcs running around.
        float w=0.;for(int i=0;i<3;i++){float f=float(i);float q=vn((a+sentido*t*(9.+3.*f)+f*2.1)*1.6+f*9.);w+=smoothstep(.62,.95,q)*smoothstep(.07,.0,abs(r-1.25-.32*f-.1*q));}
        c=junta(c,vec4(mix(cor,vec3(1.),.75),w*.8*giro));
        // Charge: rays that rush in, white at the bey.
        float raio=vn(a*11.+floor(t*24.)*3.7)*smoothstep(3.9,1.,r);
        c=junta(c,vec4(mix(vec3(1.,.36,.05),vec3(1.,.95,.72),smoothstep(2.1,1.,r)),(smoothstep(.45,.8,raio)+smoothstep(2.6,.9,r)*.9)*carga));
        c=junta(c,vec4(mix(fera*.8,vec3(1.),smoothstep(2.,.9,r)*.6),(smoothstep(3.7,.8,r)*.5+smoothstep(.5,.8,vn(a*7.-t*3.)*smoothstep(3.9,1.2,r))*.8)*solta));
        // Engine Gear: the bey lights up the floor around it with its own colour.
        c=junta(c,vec4(mix(corBey,vec3(1.),smoothstep(1.7,.9,r)*.6),(smoothstep(3.6,.8,r)*.75+smoothstep(.12,.0,abs(r-1.2-2.4*fract(t*1.8)))*.6*(1.-fract(t*1.8)))*brilho));
        gl_FragColor=vec4(c.rgb,min(c.a,1.));${COR_FINAL}` }));
    this.disco.renderOrder = 3;
    // The defense: a green sphere of hexagons (D-136).
    this.ue = { t: this.u.t, cor: { value: new Color(VERDE) }, vida: { value: 1 }, abre: { value: 0 }, bate: { value: 0 }, lado: { value: new Vector3(1, 0, 0) } };
    this.escudo = new Mesh(new SphereGeometry(1, 48, 32), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: this.ue,
      vertexShader: 'varying vec3 q,nv,vv;void main(){q=position;vec4 m=modelViewMatrix*vec4(position,1.);nv=normalize(normalMatrix*normal);vv=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: `uniform float t,vida,abre,bate;uniform vec3 cor,lado;varying vec3 q,nv,vv;
      float hexa(vec2 u){vec2 s=vec2(1.,1.7320508);vec2 a=mod(u,s)-s*.5,b=mod(u-s*.5,s)-s*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);return max(dot(g,normalize(s)),g.x);}
      void main(){float beira=pow(max(0.,1.-abs(dot(nv,vv))),1.7);
        vec2 u=vec2(atan(q.z,q.x)*2.9,asin(clamp(q.y,-1.,1.))*3.1)*1.15;
        float linha=smoothstep(.40,.49,hexa(u));
        float onda=smoothstep(.16,.0,abs(acos(clamp(dot(normalize(q),lado),-1.,1.))-(1.-bate)*2.6))*bate;
        float falha=mix(.45+.55*step(.35,fract(sin(floor(t*20.))*43.7)),1.,smoothstep(.2,.45,vida));
        vec3 c=mix(cor*.75,vec3(.86,1.,.9),beira*.5+onda*.8);
        float a=(.14+.62*beira+linha*(.30+.5*onda)+onda*.5)*falha*abre;
        gl_FragColor=vec4(c,min(a,.95));${COR_FINAL}` }));
    this.escudo.renderOrder = 6;
    this.escudo.visible = false;
    // Trail on the dish: thin, with thorns, in the colour of the player.
    const g = new BufferGeometry();
    this.pontos = Array.from({ length: TRECHOS }, () => new Vector3(0, -9, 0));
    g.setAttribute('position', new BufferAttribute(new Float32Array(TRECHOS * 6), 3).setUsage(DynamicDrawUsage));
    g.setAttribute('v', new BufferAttribute(Float32Array.from({ length: TRECHOS * 4 }, (_, i) => { const n = Math.floor(i / 4); const lado = Math.floor(i / 2) % 2; return i % 2 ? lado * 2 - 1 : n / (TRECHOS - 1); }), 2));
    g.setIndex(Array.from({ length: TRECHOS - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    this.rastro = new Mesh(g, new ShaderMaterial({ ...COR, side: DoubleSide, uniforms: { ...this.u, forca: { value: 0 }, quente: { value: 0 } },
      vertexShader: 'attribute vec2 v;varying vec2 w;void main(){w=v;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 cor;uniform float forca,quente,t;varying vec2 w;${RUIDO}
      void main(){float e=abs(w.y);float espinho=.25+.75*vn(w.x*40.-t*30.);float o=smoothstep(espinho,espinho*.25,e)*(1.-w.x)*(1.-w.x)*forca;
        vec3 c=mix(mix(cor,vec3(1.,.62,.12),quente),vec3(1.),smoothstep(.3,.05,e)*(1.-w.x)*.9);gl_FragColor=vec4(c,min(1.,o*1.5));${COR_FINAL}` }));
    this.rastro.frustumCulled = false;
    // The rage of the special attack (D-137): two shells of flame, in the colour of the beast, much larger than the bey.
    this.uf = { t: this.u.t, fera: this.u.fera, furia: { value: 0 } };
    this.chamas = new Group();
    for (const [raio, alto, fase] of [[1, 1, 0], [0.62, 1.45, 5.3]]) {
      const m = new Mesh(new CylinderGeometry(1.25, 0.72, 1, 40, 12, true).translate(0, 0.5, 0), new ShaderMaterial({ ...COR, side: DoubleSide, uniforms: { ...this.uf, fase: { value: fase } },
        vertexShader: 'uniform float t,furia,fase;varying vec2 w;void main(){w=uv;vec3 q=position;float a=uv.x*6.2832;q.xz*=1.+.16*uv.y*sin(a*5.+t*13.+fase);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
        fragmentShader: `uniform float t,furia,fase;uniform vec3 fera;varying vec2 w;
          float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
          float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float px=14.;return mix(mix(h2(vec2(mod(i.x,px),i.y)),h2(vec2(mod(i.x+1.,px),i.y)),f.x),mix(h2(vec2(mod(i.x,px),i.y+1.)),h2(vec2(mod(i.x+1.,px),i.y+1.)),f.x),f.y);}
          void main(){float n=n2(vec2(w.x*14.,w.y*2.4-t*5.5+fase))*.65+n2(vec2(w.x*14.+3.,w.y*6.-t*10.))*.35;
            float ponta=n+.62-w.y*1.25;float o=smoothstep(.42,.62,ponta)*smoothstep(0.,.06,w.y);
            float miolo=smoothstep(.72,1.02,ponta);
            vec3 c=mix(fera*.85,vec3(1.),miolo*.8);c=mix(fera*.45,c,smoothstep(.42,.66,ponta));
            gl_FragColor=vec4(c,o*furia*(.68+.32*miolo)*(.28+.72*smoothstep(.02,.3,w.y)));${COR_FINAL}` }));
      m.scale.set(raio, alto, raio);
      m.frustumCulled = false;
      m.renderOrder = 8;
      this.chamas.add(m);
    }
    this.chamas.visible = false;
    // The light that leaves the bit chip and draws the beast over the bey, like the projector of a hologram.
    this.feixe = new Mesh(new CylinderGeometry(1, 0.1, 1, 40, 1, true).translate(0, 0.5, 0), new ShaderMaterial({ ...COR, side: DoubleSide, uniforms: { t: this.u.t, fera: this.u.fera, abre: { value: 0 }, forca: { value: 1 } },
      vertexShader: 'varying vec2 w;varying vec3 nv,vv;void main(){w=uv;vec4 m=modelViewMatrix*vec4(position,1.);nv=normalize(normalMatrix*normal);vv=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: `uniform float t,abre,forca;uniform vec3 fera;varying vec2 w;varying vec3 nv,vv;${RUIDO}
        void main(){float beira=pow(max(0.,1.-abs(dot(nv,vv))),1.5);float raios=smoothstep(.35,.9,vn(w.x*26.+t*1.5))*.5+smoothstep(.45,.95,vn(w.x*61.-t*2.3))*.35;
          float sobe=smoothstep(.8,1.,fract(w.y*5.-t*1.7))*.25;float o=(.34+.6*raios+.3*beira+sobe)*pow(max(0.,1.-w.y),.9)*step(w.y,abre);
          gl_FragColor=vec4(mix(fera,vec3(1.),pow(max(0.,1.-w.y),4.)*.85),min(.92,(o*smoothstep(.05,.3,w.y))*min(1.,abre*3.))*forca);${COR_FINAL}` }));
    this.feixe.frustumCulled = false;
    this.feixe.renderOrder = 7;
    this.feixe.visible = false;
    // The shock wave of a supersonic bey (D-147): a cone with its tip ahead of it, in the direction it runs.
    this.cone = new Mesh(new CylinderGeometry(1, 0.05, 1, 48, 1, true), new ShaderMaterial({ ...COR, side: DoubleSide, uniforms: { t: this.u.t, fera: this.u.fera, forca: { value: 0 } },
      vertexShader: 'varying vec2 w;varying vec3 nv,vv;void main(){w=uv;vec4 m=modelViewMatrix*vec4(position,1.);nv=normalize(normalMatrix*normal);vv=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: `uniform float t,forca;uniform vec3 fera;varying vec2 w;varying vec3 nv,vv;${RUIDO}
        void main(){float beira=pow(max(0.,1.-abs(dot(nv,vv))),2.);float risco=smoothstep(.55,.95,vn(w.x*44.+floor(t*30.)*1.7));
          float onda=smoothstep(.12,.0,abs(fract(w.y*2.2-t*4.)-.5));float some=pow(max(0.,1.-w.y),1.3);
          gl_FragColor=vec4(mix(fera,vec3(1.),.35+some*.55),min(.95,(.22+.85*beira+.6*risco+.45*onda)*some*forca));${COR_FINAL}` }));
    this.cone.frustumCulled = false;
    this.cone.renderOrder = 7;
    this.cone.visible = false;
    this.rastro.renderOrder = 2;
    this.grupo.add(this.sombra, this.disco);
    cena.add(this.grupo, this.escudo, this.rastro, this.chamas, this.feixe, this.cone);
    this.limpa = true;
  }

  // pos: on the floor; normal: of the floor; dados: { r, spin, carga, escudo, guarda, fera, vel, investe, visivel, altura }.
  mover(t, dt, pos, normal, d) {
    const { u, ue } = this;
    u.t.value = t;
    this.grupo.visible = this.rastro.visible = d.visivel;
    this.grupo.position.copy(pos).addScaledVector(normal, 0.0016);
    this.grupo.quaternion.setFromUnitVectors(CIMA, normal);
    this.sombra.scale.setScalar(d.r * (1.5 + d.altura * 5));
    this.disco.scale.setScalar(d.r * (4 + 3 * this.uf.furia.value));
    u.brilho.value = d.brilho;
    // With the beast out the bey burns all the time; the special attack takes it to the top.
    const queima = Math.max(d.furia, d.fera ? 0.62 : 0);
    this.uf.furia.value += (queima - this.uf.furia.value) * (1 - Math.exp(-(queima ? 10 : 3) * dt));
    const furia = this.uf.furia.value;
    this.chamas.visible = d.visivel && furia > 0.02;
    this.chamas.position.copy(pos).addScaledVector(normal, 0.001);
    this.chamas.quaternion.copy(this.grupo.quaternion);
    this.chamas.scale.set(d.r * 3.6 * (0.6 + 0.4 * furia), 0.26 * (0.3 + 0.7 * furia), d.r * 3.6 * (0.6 + 0.4 * furia));
    const k = 1 - Math.exp(-14 * dt);
    u.carga.value += (d.carga - u.carga.value) * k;
    u.giro.value = d.spin;
    u.sentido.value = d.sentido;
    u.solta.value += (Number(d.fera) - u.solta.value) * k;
    ue.abre.value += (Number(d.guarda) - ue.abre.value) * (1 - Math.exp(-18 * dt));
    ue.vida.value = d.escudo;
    ue.bate.value = Math.max(0, ue.bate.value - dt * 2.4);
    this.escudo.visible = d.visivel && ue.abre.value > 0.03;
    this.escudo.position.copy(pos).addScaledVector(normal, d.r * 0.55);
    this.escudo.scale.setScalar(d.r * 1.95 * (0.55 + 0.45 * ue.abre.value) * (1 + 0.06 * ue.bate.value));
    const forca = d.visivel ? d.sonico ?? 0 : 0;
    this.cone.visible = forca > 0.03;
    if (this.cone.visible) {
      const v = LADO.set(d.vx, 0, d.vz).normalize().projectOnPlane(normal).normalize();
      this.cone.quaternion.setFromUnitVectors(CIMA, v.clone().negate()); // the tip looks ahead
      const longo = d.r * (8 + 9 * forca);
      this.cone.position.copy(pos).addScaledVector(normal, d.r * 0.6 + d.altura).addScaledVector(v, d.r * 2.2 - longo / 2);
      this.cone.scale.set(d.r * 4.2, longo, d.r * 4.2);
      this.cone.material.uniforms.forca.value = forca;
    }
    this.riscar(t, dt, pos, normal, d);
  }

  riscar(t, dt, pos, normal, d) {
    const p = this.pontos;
    if (this.limpa || !d.visivel) { for (const x of p) x.copy(pos); this.limpa = !d.visivel; }
    // At 30 fps a bey runs 5 cm in a frame: the curve between two frames is filled in, or the trail is made of straight pieces.
    this.passou = (this.passou ?? 0) + dt;
    const n = Math.min(6, Math.floor(this.passou * 60 + 0.01));
    if (n) {
      this.passou = 0;
      const b = pos.clone().addScaledVector(normal, 0.0022);
      const a = p[0].clone();
      const ta = (this.saida ?? new Vector3()).clone();
      const tb = b.clone().multiplyScalar(2).sub(a).sub(a).sub(ta); // keeps turning the way it was
      if (tb.dot(ta) < 0 || tb.length() > 2 * b.distanceTo(a)) { ta.subVectors(b, a); tb.copy(ta); } // a hit: a corner
      for (let i = 1; i <= n; i++) {
        const s = i / n;
        const [s2, s3] = [s * s, s * s * s];
        p.unshift(p.pop().copy(a).multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(ta, s3 - 2 * s2 + s).addScaledVector(b, 3 * s2 - 2 * s3).addScaledVector(tb, s3 - s2));
      }
      this.saida = tb;
    }
    const a = this.rastro.geometry.attributes.position;
    const larga = d.r * (0.5 + 0.8 * d.investe);
    for (let i = 0; i < TRECHOS; i++) {
      LADO.subVectors(p[Math.max(0, i - 1)], p[Math.min(TRECHOS - 1, i + 1)]).cross(normal);
      if (LADO.lengthSq() > 1e-10) LADO.normalize();
      const w = larga * (1 - 0.7 * (i / TRECHOS));
      a.setXYZ(i * 2, p[i].x - LADO.x * w, p[i].y - LADO.y * w, p[i].z - LADO.z * w);
      a.setXYZ(i * 2 + 1, p[i].x + LADO.x * w, p[i].y + LADO.y * w, p[i].z + LADO.z * w);
    }
    a.needsUpdate = true;
    const m = this.rastro.material.uniforms;
    m.forca.value = Math.min(1, d.vel / 0.9) * d.spin;
    m.quente.value += (d.investe - m.quente.value) * (1 - Math.exp(-10 * dt));
  }

  bater(direcao) {
    this.ue.bate.value = 1;
    this.ue.lado.value.copy(direcao).normalize();
  }
}

const CIMA = new Vector3(0, 1, 0);
const LADO = new Vector3();

// Menos efeito na tela (D-240): o que acontece a cada batida fica pequeno, para a cena grande ser grande. Em fração do que era.
export const SOBRIO = { faisca: 0.5, brasa: 0.4, impacto: 0.75, anel: 0.5, campo: 0.5, parede: 0.35, coluna: 0.55, atras: 0.3 };

export class EfeitosDaBatalha {
  constructor(cena, cores, coresFera, chao) {
    this.chao = chao; // (x, z) → height of the dish
    this.auras = cores.map((c, i) => new Aura(cena, c, coresFera[i]));
    this.molde = new Object3D();
    this.cor = new Color();
    this.faiscas = Array.from({ length: FAISCAS }, () => ({ vida: 0, p: new Vector3(), v: new Vector3() }));
    this.riscos = new InstancedMesh(new OctahedronGeometry(1, 0), new MeshBasicMaterial({ toneMapped: false }), FAISCAS);
    this.cacos = Array.from({ length: CACOS }, () => ({ vida: 0, p: new Vector3(), v: new Vector3(), g: new Vector3() }));
    this.vidros = new InstancedMesh(new TetrahedronGeometry(1, 0), new MeshBasicMaterial({ color: VERDE, ...COR, opacity: 0.85 }), CACOS);
    for (const m of [this.riscos, this.vidros]) { m.frustumCulled = false; m.instanceMatrix.setUsage(DynamicDrawUsage); cena.add(m); }
    this.apagar(this.riscos, FAISCAS);
    this.apagar(this.vidros, CACOS);
    const mapa = clarao();
    this.impactos = Array.from({ length: IMPACTOS }, () => {
      const s = new Sprite(new SpriteMaterial({ map: mapa, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
      const anel = deitado(new ShaderMaterial({ ...COR, uniforms: { k: { value: 0 }, peso: { value: 1 }, cor: { value: new Color('#ffb45a') } }, vertexShader: PLANO,
        fragmentShader: `uniform float k,peso;uniform vec3 cor;varying vec2 p;void main(){float r=length(p);float o=smoothstep(.12,.0,abs(r-.85))+smoothstep(.9,.3,r)*.25*(1.-k);gl_FragColor=vec4(cor,peso*min(1.,o*(1.-k)*(1.-k)*1.3));${COR_FINAL}` }));
      s.visible = anel.visible = false;
      s.renderOrder = 9;
      cena.add(s, anel);
      return { s, anel, vida: 0, dura: 1, tam: 0 };
    });
    // Launch: a column of light on each bey and the white whirl on the floor.
    this.colunas = cores.map((c) => {
      const m = new Mesh(new CylinderGeometry(0.022, 0.034, 0.9, 24, 1, true), new ShaderMaterial({ ...COR, side: DoubleSide, uniforms: { k: { value: 1 }, t: { value: 0 }, cor: { value: new Color(c) } },
        vertexShader: 'varying vec2 w;void main(){w=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform float k,t;uniform vec3 cor;varying vec2 w;${RUIDO}void main(){float o=(1.-k)*pow(max(0.,1.-w.y),1.5)*(.5+.7*vn(w.x*22.+t*20.));gl_FragColor=vec4(mix(cor,vec3(1.),.35*o),min(.9,o));${COR_FINAL}` }));
      m.visible = false;
      cena.add(m);
      return m;
    });
  }

  apagar(malha, n) {
    this.molde.scale.setScalar(0);
    this.molde.updateMatrix();
    for (let i = 0; i < n; i++) { malha.setMatrixAt(i, this.molde.matrix); if (malha === this.riscos) malha.setColorAt(i, this.cor.set('#fff')); }
    malha.instanceMatrix.needsUpdate = true;
  }

  // Sparks leave along `lado` (the edges scrape) and up. `forca` 0 to 1.
  faiscar(pos, lado, forca, cor = null) {
    let faltam = Math.round((5 + 46 * forca) * SOBRIO.faisca);
    for (const f of this.faiscas) {
      if (f.vida > 0) continue;
      if (faltam-- <= 0) break;
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 1.5) * (0.5 + forca);
      const s = Math.random() < 0.5 ? 1 : -1;
      f.p.copy(pos);
      f.v.set(Math.cos(a) * 0.45 + lado.x * s, 0.25 + Math.random() * 0.8, Math.sin(a) * 0.45 + lado.z * s).multiplyScalar(v);
      f.vida = f.dura = 0.18 + Math.random() * 0.42;
      f.cor = cor ?? (Math.random() > 0.45 ? '#ff8a1c' : '#ffe27a');
    }
  }

  // Embers of the rage: they go up around the bey.
  brasas(pos, r, cor, n) {
    n = Math.ceil(n * SOBRIO.brasa);
    for (const f of this.faiscas) {
      if (f.vida > 0) continue;
      if (n-- <= 0) break;
      const a = Math.random() * Math.PI * 2;
      f.p.set(pos.x + Math.cos(a) * r * 2, pos.y + 0.004, pos.z + Math.sin(a) * r * 2);
      f.v.set(Math.cos(a) * 0.12, 0.7 + Math.random() * 0.7, Math.sin(a) * 0.12);
      f.vida = f.dura = 0.25 + Math.random() * 0.35;
      f.cor = cor;
    }
  }

  impacto(pos, forca, cor = '#ffb45a') {
    const i = this.impactos.reduce((a, b) => (b.vida < a.vida ? b : a));
    i.vida = i.dura = 0.12 + 0.12 * forca;
    i.tam = (0.05 + 0.17 * forca) * SOBRIO.impacto;
    i.anel.material.uniforms.peso.value = SOBRIO.anel;
    i.semEstrela = false;
    i.s.position.copy(pos);
    i.s.material.rotation = Math.random() * 6;
    i.anel.position.set(pos.x, this.chao(pos.x, pos.z) + 0.004, pos.z);
    i.anel.material.uniforms.cor.value.set(cor);
  }

  // Ring that runs on the floor, without the star.
  onda(pos, cor) {
    this.impacto(pos, 1, cor);
    Object.assign(this.impactos.find((i) => i.vida === i.dura && i.s.position.equals(pos)), { semEstrela: true });
  }

  quebrar(pos, r) {
    for (const c of this.cacos) {
      c.p.randomDirection();
      c.v.copy(c.p).multiplyScalar(0.35 + Math.random() * 0.6).setY(Math.abs(c.p.y) * 0.5 + 0.35);
      c.p.multiplyScalar(r * 1.9).add(pos);
      c.g.randomDirection().multiplyScalar(12);
      c.vida = c.dura = 0.55 + Math.random() * 0.4;
      c.tam = 0.003 + Math.random() * 0.006;
    }
    this.impacto(pos, 0.7, VERDE);
  }

  lancar(slot, pos) {
    const c = this.colunas[slot];
    c.visible = true;
    c.material.uniforms.k.value = 0;
    c.position.copy(pos).setY(pos.y + 0.45);
    this.impacto(pos, 0.6, '#5fb8ff');
    this.faiscar(pos, new Vector3(1, 0, 0), 0.9);
  }

  avancar(t, dt) {
    const m = this.molde;
    let vivas = false;
    this.faiscas.forEach((f, i) => {
      if (f.vida <= 0 && !f.suja) return;
      vivas = true;
      f.vida -= dt;
      f.suja = f.vida > 0;
      if (f.suja) {
        f.v.y -= 2.6 * dt;
        f.v.multiplyScalar(Math.exp(-1.6 * dt));
        f.p.addScaledVector(f.v, dt);
        const piso = this.chao(f.p.x, f.p.z) + 0.002;
        if (f.p.y < piso) { f.p.y = piso; f.v.y = Math.abs(f.v.y) * 0.45; }
        const k = f.vida / f.dura;
        m.position.copy(f.p);
        m.scale.set(0.0011 * k + 0.0003, 0.0011 * k + 0.0003, 0.004 + 0.011 * f.v.length() * k);
        m.lookAt(LADO.copy(f.p).add(f.v));
        this.riscos.setColorAt(i, this.cor.set(f.cor).multiplyScalar(0.8 + 1.6 * k));
      } else m.scale.setScalar(0);
      m.updateMatrix();
      this.riscos.setMatrixAt(i, m.matrix);
    });
    if (vivas) { this.riscos.instanceMatrix.needsUpdate = true; this.riscos.instanceColor.needsUpdate = true; }
    this.cacos.forEach((c, i) => {
      if (c.vida <= 0 && !c.sujo) return;
      c.vida -= dt;
      c.sujo = c.vida > 0;
      c.v.y -= 2.2 * dt;
      c.p.addScaledVector(c.v, dt);
      m.position.copy(c.p);
      m.rotation.set(c.g.x * c.vida, c.g.y * c.vida, c.g.z * c.vida);
      m.scale.set(1, 1, 0.12).multiplyScalar(c.sujo ? c.tam * Math.min(1, (3 * c.vida) / c.dura) : 0);
      m.updateMatrix();
      this.vidros.setMatrixAt(i, m.matrix);
      this.vidros.instanceMatrix.needsUpdate = true;
    });
    for (const i of this.impactos) {
      i.vida = Math.max(0, i.vida - dt);
      i.s.visible = i.anel.visible = i.vida > 0;
      if (!i.vida) continue;
      const k = 1 - i.vida / i.dura;
      i.s.visible = !i.semEstrela;
      i.s.scale.setScalar(i.tam * (0.45 + 0.75 * Math.sqrt(k)));
      i.s.material.opacity = 1 - k ** 3;
      i.anel.scale.setScalar(i.tam * (0.5 + 1.9 * k));
      i.anel.material.uniforms.k.value = k;
    }
    for (const c of this.colunas) {
      if (!c.visible) continue;
      const u = c.material.uniforms;
      u.k.value += dt / 0.7;
      u.t.value = t;
      c.visible = u.k.value < 1;
    }
  }
}
