// What is alive behind each beast in its video (D-243): tornadoes, water spouts, the tsunami, the jungle, lightning, fire.
// Everything comes from the time of the film and from fixed numbers: the same frame is always the same picture.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, Mesh, MeshStandardMaterial,
  NormalBlending, Object3D, PlaneGeometry, Points, ShaderMaterial, Vector3,
} from 'three';
import { ROTEIRO } from '../content/especiais.js';
import { JEITO, PEDRA } from '../content/percurso-da-fera.js';
import { materialDePedra } from './materia-do-video.js';

const acaso = (i, k = 0) => { const x = Math.sin(i * 91.7 + k * 217.3) * 43758.5453; return x - Math.floor(x); };
const suave = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
const RUIDO = `
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
const FIM = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// Funnels: [x, z, height, radius at the top, radius at the floor, lean]. cor: body; luz: the edge; fogo: adds light.
const FUNIS = {
  dragoon: { cor: '#5c7488', luz: '#c4d8e4', lista: [[-8.5, -17, 17, 6.5, 0.8, 2.5], [9.5, -21, 19, 7, 0.9, -3], [2.5, -31, 22, 9, 1.3, 1.5]] },
  draciel: { cor: '#4a64ac', luz: '#c6d6f6', lista: [[-9, -13, 15, 3.2, 0.9, 2], [10.5, -16, 17, 3.6, 1, -2.4], [-19, -26, 20, 5, 1.4, 1]] },
  'gaia-dragoon': { cor: '#a87842', luz: '#e6c28e', lista: [[-10, -20, 17, 7, 1.2, 2], [12, -27, 20, 8, 1.4, -2]] },
  dranzer: { cor: '#ff5a14', luz: '#ffd36b', fogo: true, lista: [[-10.5, -11, 11, 1.9, 0.9, 0.6], [8.5, -13, 13, 2.1, 1, -0.8], [-19, -22, 17, 3, 1.4, 1], [16, -25, 18, 3, 1.4, -1]] },
  'black-dranzer': { cor: '#7a22e6', luz: '#e6b3ff', fogo: true, lista: [[-10.5, -11, 11, 1.9, 0.9, 0.6], [8.5, -13, 13, 2.1, 1, -0.8], [-19, -22, 17, 3, 1.4, 1], [16, -25, 18, 3, 1.4, -1]] },
  falborg: { cor: '#a9c0d2', luz: '#f2f8ff', lista: [[-11, -19, 15, 6, 1, 2.2], [13, -25, 18, 7, 1.2, -2]] },
  wolborg: { cor: '#8fb8cc', luz: '#e6f6ff', lista: [[-13, -23, 15, 5.5, 0.8, 2]] },
};
const RAIOS = { dragoon: '#d8f2ff', driger: '#d6ff8a', galeon: '#d9b0ff', zeus: '#a9b6ff', draciel: '#dfe4ff' };
const PEDRAS = { driger: '#56624a', galeon: '#5a546e', wolborg: '#a9cfe2' };
const JORRO = { // what bursts from the ground behind it with the roar: [colour, size, light]
  dragoon: ['#dff3ff', 26, false], draciel: ['#d8e8ff', 34, false], 'gaia-dragoon': ['#d9a566', 34, false], driger: ['#b9e060', 30, false], dranzer: ['#ff8a2a', 30, true], 'black-dranzer': ['#b04dff', 30, true],
  falborg: ['#ffffff', 32, false], wolborg: ['#e6f8ff', 30, false], galeon: ['#cda0ff', 26, true], griffolyon: ['#ffd8a0', 28, false], zeus: ['#8fa0ff', 28, true],
};

export class CenarioDaFera {
  /** chao(x, z): height of the ground. t: the uniform with the time of the film. */
  constructor(scene, fera, { t, chao }) {
    Object.assign(this, { scene, fera, t, chao, moveis: [] });
    if (FUNIS[fera]) this.funis(FUNIS[fera]);
    if (RAIOS[fera]) this.raios(RAIOS[fera]);
    if (JEITO[fera] === 'salta') this.pedra(PEDRAS[fera]);
    if (fera === 'draciel') { this.tsunami(); }
    if (fera === 'driger') this.selva();
    this.jorro(...JORRO[fera]);
  }

  por(o) { o.frustumCulled = false; this.scene.add(o); return o; }

  funis({ cor, luz, fogo = false, lista }) {
    lista.forEach(([x, z, alto, topo, pe, pende], n) => {
      for (const casca of [1, 0.72]) {
        const m = new ShaderMaterial({
          transparent: true, depthWrite: false, side: DoubleSide, blending: fogo ? AdditiveBlending : NormalBlending,
          uniforms: { t: this.t, cor: { value: new Color(cor) }, luz: { value: new Color(luz) }, d: { value: [alto, topo * casca, pe * casca, pende] }, s: { value: n * 7.3 + casca * 3 }, fogo: { value: Number(fogo) } },
          vertexShader: `uniform float t,s;uniform vec4 d;varying vec2 u;varying float b;void main(){u=uv;float y=uv.y;
            float r=mix(d.z,d.y,pow(y,1.7))*(1.+.09*sin(uv.x*18.85+y*9.-t*5.+s)+.06*sin(y*21.-t*6.));
            vec3 p=vec3(position.x*r,y*d.x,position.z*r);p.x+=d.w*y*y+.55*sin(y*4.-t*1.7+s)*y;p.z+=.45*cos(y*3.4-t*1.5+s)*y;
            vec4 m=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*vec3(position.x,.15,position.z));b=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}`,
          fragmentShader: `uniform float t,s,fogo;uniform vec3 cor,luz;varying vec2 u;varying float b;${RUIDO}
            void main(){float a=u.x*6.2832;vec2 q=vec2(u.x*9.+u.y*5.-t*1.5+s,u.y*7.-t*mix(.7,2.6,fogo));
              float n=vn(vec2(sin(a)*2.+q.y,cos(a)*2.+u.y*3.-t*2.2+s))*.5+vn(vec2(mod(q.x,9.)*1.4,q.y*2.))*.5;
              float faixa=smoothstep(.38,.72,n+.16*sin(u.y*24.-t*7.+a*2.));
              // Threads that climb around it, thinner and thinner: a funnel is made of what it pulls.
              float fio=vn(vec2(sin(a+u.y*9.-t*2.6)*5.+s,cos(a+u.y*9.-t*2.6)*5.+u.y*26.))*.6+vn(vec2(sin(a+u.y*14.-t*3.4)*13.,cos(a+u.y*14.-t*3.4)*13.+u.y*60.))*.4;
              faixa=mix(faixa*smoothstep(.2,.75,fio+.15),faixa,fogo);
              float beira=mix(smoothstep(.05,.95,b+.35*(fio-.5)),smoothstep(.0,.55,b),fogo);float ponta=smoothstep(0.,.05,u.y)*smoothstep(1.,mix(.72,.25,fogo),u.y);
              vec3 c=mix(cor*.75,luz,faixa*(fogo>.5?1.-u.y:.85));
              gl_FragColor=vec4(c*mix(.55,1.05,fogo),mix(.12+.6*faixa+.2*fio,.28+.62*faixa,fogo)*beira*ponta*mix(.8,.62,fogo));${FIM}}`,
        });
        const o = this.por(new Mesh(new CylinderGeometry(1, 1, 1, 56, 60, true), m));
        o.position.set(x, this.chao(x, z) - 0.4, z);
        o.renderOrder = 2;
        const [vx, vz] = [(acaso(n, 1) - 0.5) * 0.9, 0.5 * acaso(n, 2)];
        this.moveis.push((t) => { o.position.x = x + vx * t; o.position.z = z + vz * t; });
      }
    });
  }

  // A bolt is a crooked strip with branches; each one has its own instants.
  raios(cor) {
    const quando = [[0.45, 0.62], [1.9, 2.02], [3.1, 3.3], [ROTEIRO.ruge, 5.05], [5.2, 5.36], [5.5, 5.9]];
    quando.forEach((q, n) => {
      const pontos = [];
      const risco = (de, ate, largo, passos, semente) => {
        let a = de.clone();
        for (let i = 1; i <= passos; i++) {
          const b = de.clone().lerp(ate, i / passos);
          if (i < passos) b.add(new Vector3((acaso(semente + i, 1) - 0.5) * 1.7, 0, 0));
          const w = largo * (1 - 0.6 * (i / passos));
          pontos.push(a.x - w, a.y, a.z, a.x + w, a.y, a.z, b.x + w * 0.9, b.y, b.z, a.x - w, a.y, a.z, b.x + w * 0.9, b.y, b.z, b.x - w * 0.9, b.y, b.z);
          if (passos > 8 && i % 4 === 2) risco(b, b.clone().add(new Vector3((acaso(semente + i, 3) - 0.5) * 7, -3 - 2 * acaso(semente + i, 4), 0)), w * 0.5, 5, semente + i * 13);
          a = b;
        }
      };
      const x = (n % 2 ? 1 : -1) * (6 + 6 * acaso(n, 5));
      const z = -12 - 9 * acaso(n, 6);
      risco(new Vector3(x + 2, 17, z), new Vector3(x, this.chao(x, z), z), 0.13, 16, n * 100);
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pontos), 3));
      const m = new ShaderMaterial({
        transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { cor: { value: new Color(cor).multiplyScalar(3.4) }, v: { value: 0 } },
        vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 cor;uniform float v;void main(){gl_FragColor=vec4(cor,v);${FIM}}`,
      });
      const o = this.por(new Mesh(g, m));
      o.renderOrder = 3;
      this.moveis.push((t) => { const v = t >= q[0] && t <= q[1] ? 0.55 + 0.45 * Math.cos((t - q[0]) * 70) : 0; o.visible = v > 0.02; m.uniforms.v.value = v; });
    });
  }

  // Where the tiger, the lion and the wolf land.
  pedra(cor) {
    const g = new SphereGeometry(1, 72, 44);
    const p = g.attributes.position;
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const a = Math.atan2(v.z, v.x);
      const quina = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7 + v.y * 5) + 0.05 * Math.sin(v.y * 13 + a * 2);
      const y = Math.sign(v.y) * Math.min(1, Math.abs(v.y) * 1.65); // a flat top
      const r = Math.hypot(v.x, v.z) > 1e-4 ? Math.min(1, Math.hypot(v.x, v.z) * 1.28) / Math.hypot(v.x, v.z) : 0;
      p.setXYZ(i, v.x * r * quina * PEDRA.raio * (1.15 - 0.15 * y), y * PEDRA.alto, v.z * r * quina * (PEDRA.raio + 0.35) * (1.15 - 0.15 * y));
    }
    g.computeVertexNormals();
    const o = this.por(new Mesh(g, materialDePedra({ cor, capa: { driger: '#5d7a2c', galeon: '#4a5a48', wolborg: '#f4fbff' }[this.fera], quanto: { driger: 0.55, galeon: 0.3, wolborg: 0.9 }[this.fera], camadas: 0.5 })));
    o.position.set(0, this.chao(0, 0) - 0.03, 0);
    o.castShadow = o.receiveShadow = true;
  }

  // The wall of water grows behind the turtle while it leaves the sea, and curls over when it roars.
  tsunami() {
    const m = new ShaderMaterial({
      side: DoubleSide, transparent: true, uniforms: { t: this.t, k: { value: 0 }, fundo: { value: new Color('#071a2e') }, claro: { value: new Color('#1f6072') }, espuma: { value: new Color('#77909c') } },
      vertexShader: `uniform float t,k;varying vec2 u;varying float c;${RUIDO}void main(){u=uv;float x=(uv.x-.5)*70.;float y=uv.y;
        float alto=k*(10.5+2.*sin(x*.16+t*.7)+1.2*sin(x*.43-t*1.1));
        float dobra=smoothstep(.62,1.,y);float a=dobra*2.3*k;
        vec3 p=vec3(x,y*alto-dobra*alto*.12*(1.-cos(a)),-9.*(1.-y)*(1.-y)*0.+3.2*y*y*k+dobra*3.6*sin(a)*k);
        p.y+=.35*sin(x*.9+t*2.4+y*6.)*y*k;c=dobra;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float t,k;uniform vec3 fundo,claro,espuma;varying vec2 u;varying float c;${RUIDO}void main(){
        // A wall of dark water: ridges that climb, light only through the thin crest, foam torn by the wind.
        float x=u.x*70.;float veio=fbm(vec2(x*.55+sin(u.y*5.)*.6,u.y*3.2-t*1.35));float fio=smoothstep(.5,.72,vn(vec2(x*2.6,u.y*2.4-t*2.)));
        vec3 cor=mix(fundo,claro,smoothstep(.25,.95,u.y)*.75+.35*(veio-.4));cor*=.62+.75*fbm(vec2(x*.9+veio*2.,u.y*7.-t*1.1));cor=mix(cor,espuma,.22*fio*fio*u.y*vn(vec2(x*7.,u.y*16.-t*3.)));
        float e=smoothstep(.8,1.05,u.y+.5*(fbm(vec2(x*1.4,t*1.6+u.y*6.))-.45))*(.35+.8*fbm(vec2(x*5.,u.y*22.-t*4.)))+smoothstep(.13,.0,u.y-.05*vn(vec2(x,t*2.)));cor=mix(cor,espuma,clamp(e,0.,1.));
        gl_FragColor=vec4(cor,smoothstep(0.,.2,k));${FIM}}`,
    });
    const o = this.por(new Mesh(new PlaneGeometry(1, 1, 220, 70), m));
    o.renderOrder = 1;
    this.moveis.push((t) => { m.uniforms.k.value = 0.12 + 0.88 * suave((t - 1.4) / 3.6); o.position.set(0, 0.1, -25 + 9 * suave((t - 2.2) / 4)); });
  }

  // The jungle: thick trunks with vines, and large leaves that the wind of the run shakes.
  selva() {
    const o = new Object3D();
    const tronco = this.por(new InstancedMesh(new CylinderGeometry(0.34, 0.6, 1, 16, 8), materialDePedra({ cor: '#5a4630', capa: '#5d7a2c', quanto: 0.6 }), 26));
    const cipo = this.por(new InstancedMesh(new CylinderGeometry(0.035, 0.035, 1, 6), new MeshStandardMaterial({ color: '#4c7a2c', roughness: 0.9 }), 52));
    for (let i = 0; i < 26; i++) {
      const lado = i % 2 ? 1 : -1;
      const x = lado * (6 + 8 * acaso(i, 1));
      const z = 4 - 34 * acaso(i, 2);
      const h = 13 + 5 * acaso(i, 3);
      o.position.set(x, this.chao(x, z) + h / 2 - 0.4, z);
      o.rotation.set(0.1 * (acaso(i, 4) - 0.5), acaso(i, 5) * 6, 0.12 * (acaso(i, 6) - 0.5));
      o.scale.set(0.8 + acaso(i, 7), h, 0.8 + acaso(i, 7));
      o.updateMatrix();
      tronco.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 2; k++) {
        const c = 4 + 4 * acaso(i, 8 + k);
        o.position.set(x - lado * (0.7 + k * 0.6), this.chao(x, z) + 9 - c / 2, z + 0.5 * k);
        o.rotation.set(0, 0, 0.08 * (acaso(i, 10 + k) - 0.5));
        o.scale.set(1, c, 1);
        o.updateMatrix();
        cipo.setMatrixAt(i * 2 + k, o.matrix);
      }
    }
    tronco.castShadow = tronco.receiveShadow = cipo.castShadow = true;
    // A fern: leaves that go up, bend and hang, all from the same foot.
    const folha = new PlaneGeometry(0.34, 1.5, 6, 12).translate(0, 0.75, 0);
    const p = folha.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 1.5;
      const recorte = 0.72 + 0.28 * Math.abs(Math.sin(y * 34));
      p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, 0.1 + y * 0.92)) * recorte, 1.15 * y - 0.75 * y * y, 1.25 * y * y + 0.15 * y + 0.35 * Math.abs(p.getX(i)));
    }
    folha.computeVertexNormals();
    const porPe = 8;
    const pes = 80;
    const mat = new MeshStandardMaterial({ roughness: 0.6, side: DoubleSide });
    mat.onBeforeCompile = (s) => {
      s.uniforms.t = this.t;
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float t;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz+=vec2(sin(t*3.1+instanceMatrix[3].x*2.),cos(t*2.6+instanceMatrix[3].z*2.))*.09*position.z;');
    };
    const mato = this.por(new InstancedMesh(folha, mat, porPe * pes));
    for (let i = 0; i < pes; i++) {
      const lado = i % 2 ? 1 : -1;
      const z = 2.2 - 25 * acaso(i, 32);
      const x = lado * ((lado > 0 && z > -19 ? 6 : z > -7 ? 4 : 2) + 5.5 * acaso(i, 31) ** 1.4);
      const e = 0.7 + 0.8 * acaso(i, 33);
      for (let k = 0; k < porPe; k++) {
        o.position.set(x, this.chao(x, z) - 0.05, z);
        o.rotation.set(0, (k / porPe) * Math.PI * 2 + acaso(i * porPe + k, 34) * 0.6, 0);
        o.scale.setScalar(e * (0.75 + 0.4 * acaso(i * porPe + k, 35)));
        o.updateMatrix();
        mato.setMatrixAt(i * porPe + k, o.matrix);
        mato.setColorAt(i * porPe + k, new Color('#5fa336').multiplyScalar(0.55 + 0.75 * acaso(i * porPe + k, 36)));
      }
    }
    mato.castShadow = mato.receiveShadow = true;
  }

  // With the roar, the place answers: water, sand, sparks or leaves burst from the ground around it.
  jorro(cor, tam, luz) {
    const n = 2200;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => acaso(i, 51)), 3));
    const m = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: luz ? AdditiveBlending : NormalBlending, uniforms: { k: { value: 0 }, cor: { value: new Color(cor) }, tam: { value: tam }, base: { value: this.chao(0, -2) } },
      vertexShader: `uniform float k,tam,base;varying float v;void main(){vec3 s=position;float a=s.x*6.2832;float r=1.6+1.6*s.y;float q=max(0.,k-s.z*.35);
        float f=3.5+7.*s.y*s.y;vec3 p=vec3(cos(a)*(r+q*2.6*(.4+s.z)),base+q*f-4.6*q*q,-1.6-abs(sin(a))*(r+q*2.6*(.4+s.z))*.8);
        vec4 m=viewMatrix*vec4(p,1.);v=step(.001,q)*smoothstep(1.7,.7,q)*smoothstep(.25,1.1,-m.z);gl_PointSize=min(46.,tam*(.1+.6*s.z*s.z*s.z)*(1.+.7*q)*1.7/-m.z);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform vec3 cor;varying float v;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(cor,smoothstep(1.,.15,d)*v*.6);${FIM}}`,
    });
    const o = this.por(new Points(g, m));
    o.renderOrder = 4;
    this.moveis.push((t) => { const k = t - ROTEIRO.ruge; o.visible = k > 0; m.uniforms.k.value = k; });
  }

  mover(t) { for (const f of this.moveis) f(t); }
}
