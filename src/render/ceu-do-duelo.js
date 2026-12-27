// The sky of the duel (D-255): the edge of the space, the sun and a sea of clouds, far above the arena, and the clouds that the beasts
// tear, drag and leave behind. Everything is drawn by the time of the scene: nothing is kept from one frame to the next.
import { BackSide, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { MARCAS as M, rastroDoCeu } from './roteiro-do-ceu.js';

export const ALTO = 90; // m above the arena; the lens reaches 160
const ABOBADA = 58; // m
const NUVENS = 230;
const SOL = new Vector3(-0.62, 0.2, -0.76).normalize();
const COR = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const RUIDO = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
const sorte = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export class CeuDoDuelo {
  constructor(cena) {
    this.grupo = new Group();
    Object.assign(this.grupo, { visible: false });
    this.u = { t: { value: 0 }, sol: { value: SOL }, furos: { value: [new Vector3(), new Vector3()] } };
    const ceu = new Mesh(new SphereGeometry(ABOBADA, 40, 24), new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t;uniform vec3 sol;varying vec3 d;${RUIDO}
        void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sol),0.);
          vec3 c=mix(vec3(.30,.47,.72),vec3(.035,.085,.24),smoothstep(0.,.24,y));c=mix(c,vec3(.004,.007,.028),smoothstep(.16,.62,y));
          c+=vec3(1.,.55,.24)*(.55*pow(s,5.)*(1.-smoothstep(.0,.35,y))+.5*pow(s,60.));c+=vec3(1.,.9,.72)*6.*smoothstep(.9988,.9995,s);
          vec2 q=vec2(atan(v.x,v.z)*42.,v.y*60.);vec2 id=floor(q);float e=h2(id);
          c+=vec3(.9,.95,1.)*step(.965,e)*smoothstep(.34,.0,length(fract(q)-.5))*(.5+.5*sin(t*3.+e*90.))*smoothstep(.2,.55,y);
          gl_FragColor=vec4(c,1.);${COR}` }));
    ceu.renderOrder = -20;
    const chao = new PlaneGeometry(ABOBADA * 2, ABOBADA * 2, 90, 90).rotateX(-Math.PI / 2);
    const mar = new Mesh(chao, new ShaderMaterial({ uniforms: this.u,
      vertexShader: `uniform float t;uniform vec3 furos[2];varying vec3 w;varying float alto;${RUIDO}
        void main(){vec3 p=position;float b=fbm(p.xz*.2+t*.05);alto=b;p.y+=2.6*(b-.62);
          for(int i=0;i<2;i++){float d=length(p.xz-furos[i].xy);p.y+=furos[i].z*(1.5*exp(-pow((d-1.9)*1.1,2.))-2.4*exp(-d*d*.7));}
          w=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float t;uniform vec3 sol;varying vec3 w;varying float alto;${RUIDO}
        void main(){vec2 p=w.xz*.42+t*.07;float n=fbm(p),m=fbm(p+sol.xz*.38);float luz=clamp(.5+(n-m)*2.6+(alto-.45)*.9,0.,1.);
          vec3 c=mix(vec3(.16,.23,.42),vec3(1.,.83,.68),luz);c=mix(c,vec3(.98,.95,.95),smoothstep(.72,1.,luz)*.7);
          float longe=length(w.xz)/${ABOBADA.toFixed(1)};vec3 fim=mix(vec3(.30,.47,.72),vec3(.95,.66,.46),pow(max(dot(normalize(vec3(w.x,0.,w.z)),normalize(vec3(sol.x,0.,sol.z))),0.),4.));
          c=mix(c,fim,smoothstep(.3,.95,longe));gl_FragColor=vec4(c,1.);${COR}` }));
    mar.renderOrder = -19;
    // Puffs: squares that face the lens, each one a different piece of cloud, lit from the side of the sun.
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new PlaneGeometry(2, 2).getAttribute('position'));
    g.setIndex(new PlaneGeometry(2, 2).getIndex());
    this.onde = new InstancedBufferAttribute(new Float32Array(NUVENS * 4), 4).setUsage(DynamicDrawUsage); // x, y, z, size
    this.tom = new InstancedBufferAttribute(new Float32Array(NUVENS * 2), 2).setUsage(DynamicDrawUsage); // alpha, how much of the colour of the beast
    g.setAttribute('onde', this.onde);
    g.setAttribute('tom', this.tom);
    this.uNuvem = { ...this.u, cor: { value: new Color('#fff') } };
    this.nuvens = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.uNuvem,
      vertexShader: 'attribute vec4 onde;attribute vec2 tom;varying vec2 p,k;varying float i;void main(){p=position.xy;k=tom;i=float(gl_InstanceID);vec4 v=modelViewMatrix*vec4(onde.xyz,1.);v.xy+=position.xy*onde.w;gl_Position=projectionMatrix*v;}',
      fragmentShader: `uniform float t;uniform vec3 cor;varying vec2 p,k;varying float i;${RUIDO}
        void main(){float r=length(p);if(r>1.||k.x<.004)discard;vec2 q=p*1.5+vec2(i*3.7,i*1.3)+t*.12;float n=fbm(q),m=fbm(q+vec2(.3,-.22));
          float a=smoothstep(1.,.25,r+(.55-n)*.95)*k.x;float luz=clamp(.55+(n-m)*2.2-p.x*.22+p.y*.2,0.,1.);
          vec3 c=mix(vec3(.24,.31,.5),vec3(1.,.88,.78),luz);c=mix(c,cor*(.45+.8*luz),k.y);gl_FragColor=vec4(c,a);${COR}` }));
    Object.assign(this.nuvens, { frustumCulled: false, renderOrder: 12 });
    this.grupo.add(ceu, mar);
    this.solto = new Group(); // the puffs also raise the dust of the dish
    this.solto.visible = false;
    this.solto.add(this.nuvens);
    cena.add(this.grupo, this.solto);
  }

  /** @param {number} t s of the scene @param {{ vence: number, cor: string }} o @param {number[][]} feras where the two are, in the set */
  mover(t, { vence, cor, curto, piso, lugar, meio, altura, eixo }, feras) {
    const noCeu = lugar === 'ceu';
    this.grupo.visible = noCeu;
    this.solto.visible = true;
    this.grupo.position.set(0, altura + ALTO, 0);
    this.solto.position.set(noCeu ? 0 : meio.x, altura + (noCeu ? ALTO : 0), noCeu ? 0 : meio.z);
    this.grupo.rotation.y = this.solto.rotation.y = eixo;
    this.u.t.value = t;
    this.uNuvem.cor.value.set(cor);
    let n = 0;
    const poe = (x, y, z, r, a, c = 0) => { if (n >= NUVENS || a < 0.004) return; this.onde.setXYZW(n, x, y, z, r); this.tom.setXY(n++, a, c); };
    if (!noCeu) { this.poeira(t, piso, vence, poe); this.fim(n); return; }
    // The two holes they tore on the way up, and the splash of each one.
    const s = vence ? 1 : -1;
    [[-s * 1.3, 0, M.rompe + 0.3], [s * 1.7, -0.5, M.rompe + 0.36]].forEach(([x, z, em], j) => {
      const k = curto ? 1 : (t - em) / 1.5;
      this.u.furos.value[j].set(x, z, curto ? 0 : suave((t - em) / 0.25) * (1 - 0.7 * suave(k)));
      if (k <= 0 || k >= 1 || curto) return;
      const abre = 1 - (1 - Math.min(1, k * 1.9)) ** 3;
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2 + sorte(i, j);
        const v = 0.6 + 0.8 * sorte(i, j + 2);
        poe(x + Math.cos(a) * (0.5 + 2.1 * abre * v), 2.6 * sorte(i, 5) * abre - 3.6 * k * k, z + Math.sin(a) * (0.5 + 2.1 * abre * v), 0.4 + 0.75 * abre * v, 0.75 * (1 - suave((k - 0.25) / 0.75)));
      }
    });
    // What it drags, and stays as a ring.
    const passo = 0.0155;
    const desde = curto ? M.gira + 0.2 : M.rompe + 0.3;
    for (let i = 0, q = Math.floor(Math.min(t, M.sobe + 0.25) / passo); i < 105; i++, q--) {
      const quando = q * passo;
      if (quando < desde) break;
      const [x, y, z] = rastroDoCeu(quando, vence);
      const idade = t - quando;
      const b = 0.12 + 0.28 * idade;
      poe(x + b * (sorte(q) - 0.5), y - 0.15 + b * (sorte(q, 1) - 0.5) + 0.12 * idade, z + b * (sorte(q, 2) - 0.5), 0.3 + 0.55 * Math.min(1, idade * 1.3) + 0.2 * sorte(q, 3), 0.95 * suave(idade / 0.06) * (1 - suave((idade - 1.2) / 1.2)), 0.15 + 0.6 * (1 - suave(idade / 0.7)));
    }
    // The dive: cones of air torn at the front of the body.
    if (t > M.mergulha) {
      const [x, y, z] = feras[vence];
      for (let i = 0; i < 26; i++) {
        const f = (i / 26 + t * 3.1) % 1;
        const a = i * 2.4 + t * 5;
        poe(x + Math.cos(a) * (0.35 + 1.3 * f), y - 1.2 + 4.2 * f, z + Math.sin(a) * (0.35 + 1.3 * f), 0.18 + 0.5 * f, 0.34 * (1 - f), 0.7);
      }
    }
    this.fim(n);
  }

  fim(n) {
    this.nuvens.geometry.instanceCount = n;
    this.onde.needsUpdate = this.tom.needsUpdate = true;
  }

  // On the dish: a little dust when they leave the floor, and the ring that the fall throws.
  poeira(t, piso, vence, poe) {
    this.uNuvem.cor.value.set('#cbbba4');
    const s = vence ? 1 : -1;
    for (const [em, x, n, forca, dura] of [[0.3, -s * 0.5, 22, 0.45, 0.6], [M.bate, 0, 64, 0.72, 1.15]]) {
      const k = (t - em) / dura;
      if (k <= 0 || k >= 1) continue;
      const abre = 1 - (1 - k) ** 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + sorte(i, 7);
        const r = (0.12 + 1.35 * abre * (0.55 + 0.6 * sorte(i, 8))) * forca;
        const [px, pz] = [x + Math.cos(a) * r, Math.sin(a) * r];
        poe(px, piso(px, pz) + 0.04 + 0.34 * forca * abre * sorte(i, 9), pz, (0.07 + 0.26 * abre * (0.6 + sorte(i, 6))) * forca, 0.6 * (1 - suave((k - 0.15) / 0.85)), 0.85);
      }
    }
  }

  apagar() { this.grupo.visible = this.solto.visible = false; }

  dispose() {
    this.grupo.removeFromParent();
    this.solto.removeFromParent();
    for (const m of [...this.grupo.children, this.nuvens]) { m.geometry.dispose(); m.material.dispose(); }
  }
}
