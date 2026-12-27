// What the fight leaves on the floor (D-219): each main attack and each enormous fusion burns a scar of cracks in the colour of who
// made it. It cools until dark, and in the last phase of the fight the cracks glow again. Only the picture: no rule reads it.
import { BufferAttribute, Color, DoubleSide, Mesh, RingGeometry, ShaderMaterial } from 'three';

export const CICATRIZ = { quantas: 2, esfria: 5, raio: 0.3, enorme: 0.42, forca: 0.55 }; // s to cool; metres
const VERT = 'attribute vec2 plano;varying vec2 p;void main(){p=plano;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FRAG = `uniform float calor,abre,forca,semente;uniform vec3 cor;varying vec2 p;
vec2 h(vec2 c){c+=semente;return fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);}
// Distance to the border between the two nearest cells: the drawing of a cracked floor.
float racha(vec2 x){vec2 n=floor(x),f=fract(x);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 r=g+h(n+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){float r=length(p),ang=atan(p.y,p.x);
  float borda=.74+.1*sin(ang*5.+semente)+.09*sin(ang*13.-semente*2.);
  float dentro=smoothstep(borda,borda*.45,r/max(abre,.01));
  float larga=.16*(1.-r)+.03;float d=racha(p*3.4);
  float fenda=smoothstep(larga,larga*.35,d)*dentro,miolo=smoothstep(larga*.55,0.,d)*dentro;
  vec3 c=mix(vec3(.05,.035,.03),mix(cor,vec3(1.),miolo*.55*calor),calor*smoothstep(0.,.6,fenda));
  gl_FragColor=vec4(c,clamp(fenda*.9+dentro*.1+calor*dentro*.12,0.,1.)*forca);
  #include <colorspace_fragment>
}`;

/** How hot a scar is: burning when it opens, dark after a while, and alive again in the last phase. */
export const calorDa = (idade, fase, t = 0) => Math.max(Math.exp(-idade / (CICATRIZ.esfria / 2.5)), fase >= 2 ? 0.2 + 0.06 * Math.sin(t * 2.2) : 0);

export class Cicatrizes3D {
  constructor(cena, chao) {
    this.chao = chao;
    this.t = 0;
    this.vez = 0;
    this.marcas = Array.from({ length: CICATRIZ.quantas }, (_, n) => {
      const g = new RingGeometry(0.001, 1, 40, 7);
      const p = g.getAttribute('position');
      const plano = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) plano.set([p.getX(i), p.getY(i)], i * 2);
      g.setAttribute('plano', new BufferAttribute(plano, 2));
      const u = { calor: { value: 0 }, abre: { value: 0 }, forca: { value: 0 }, semente: { value: 3.7 * (n + 1) }, cor: { value: new Color() } };
      const m = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: u, vertexShader: VERT, fragmentShader: FRAG }));
      Object.assign(m, { frustumCulled: false, visible: false, renderOrder: 2.2 });
      cena.add(m);
      return { m, u, idade: 0, viva: false };
    });
  }

  abrir(x, z, cor, raio = CICATRIZ.raio) {
    const c = this.marcas[this.vez++ % this.marcas.length]; // the oldest one gives its place
    const p = c.m.geometry.getAttribute('position');
    const plano = c.m.geometry.getAttribute('plano');
    for (let i = 0; i < p.count; i++) {
      const [px, pz] = [x + plano.getX(i) * raio, z + plano.getY(i) * raio];
      p.setXYZ(i, px, this.chao(px, pz) + 0.005, pz);
    }
    p.needsUpdate = true;
    c.u.cor.value.set(cor);
    c.u.semente.value += 1.37;
    Object.assign(c, { idade: 0, viva: true });
  }

  limpar() { for (const c of this.marcas) c.viva = false; }

  // `acende`: the last hit of the match lights them all.
  mover(dt, fase, acende = 0) {
    this.t += dt;
    for (const c of this.marcas) {
      c.idade += dt;
      c.u.abre.value = 1 - (1 - Math.min(1, c.idade / 0.35)) ** 3;
      c.u.calor.value = Math.min(1, Math.max(acende, calorDa(c.idade, fase, this.t)));
      c.u.forca.value += (Number(c.viva) * CICATRIZ.forca - c.u.forca.value) * (1 - Math.exp(-(c.viva ? 30 : 4) * dt));
      c.m.visible = c.u.forca.value > 0.02;
    }
  }

  dispose() { for (const { m } of this.marcas) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
}
