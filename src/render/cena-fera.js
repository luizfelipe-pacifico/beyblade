// The place and the camera of the special attack video (D-136): one scene per bit beast, drawn frame by frame from the time,
// with nothing random between runs, so scripts/videos-feras.cjs records the same film every time.
import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, FogExp2,
  HemisphereLight, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, PointLight, Points, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderer,
} from 'three';
import { atuacao, CENAS_DAS_FERAS, GOLPE_DO_VIDEO, planoDoVideo, ROTEIRO } from '../content/especiais.js';
import { FERAS_3D } from '../content/feras-3d.js';
import { JEITO, PEDRA, percurso, POUSO } from '../content/percurso-da-fera.js';
import { CenarioDaFera } from './cenario-da-fera.js';
import { FeraViva } from './fera-viva.js';
import { Impacto, materialDePedra, neblina, pedraCortada, pedrinhas, Revelacao } from './materia-do-video.js';
import { poseDoGolpe } from './golpe-da-fera.js';

const acaso = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const SOL = 5.4; // hard and low from the side, with little light in the shadows: the soft one was a catalogue picture (D-258)
const mistura = (a, b, k) => a + (b - a) * k;
function ruido(x, y) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((f) => f * f * (3 - 2 * f));
  const h = (a, b) => acaso(a + b * 57.3);
  return mistura(mistura(h(i, j), h(i + 1, j), u), mistura(h(i, j + 1), h(i + 1, j + 1), u), v);
}
const montes = (x, y) => ruido(x, y) * 0.55 + ruido(x * 2.1 + 7, y * 2.1) * 0.28 + ruido(x * 4.6, y * 4.6 + 3) * 0.17;

const RUIDO_GLSL = `
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<5;k++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;

// What settles on the stones of each place: [colour, how much], the layers in the rock and how wet it is.
const PEDRA_DE = {
  dragoon: { capa: ['#9fb4c0', 0.25], molhado: 1 }, dranzer: { capa: ['#3b2a26', 0.5] }, 'black-dranzer': { capa: ['#2a2140', 0.5] }, driger: { capa: ['#5d7a2c', 0.95], molhado: 0.3 }, draciel: { capa: ['#5b7a6a', 0.7], molhado: 1 },
  'gaia-dragoon': { capa: ['#e0b47c', 0.6], camadas: 1 }, wolborg: { capa: ['#f4fbff', 1] }, falborg: { capa: ['#ffffff', 1], camadas: 0.4 }, galeon: { capa: ['#4a5a48', 0.45], molhado: 1 }, griffolyon: { capa: ['#6d7a5a', 0.4] }, zeus: { capa: ['#30345a', 0.5], camadas: 0.6 },
};
const PO_DE = { dragoon: '#7d909c', 'gaia-dragoon': '#b98a56', driger: '#8d8258', galeon: '#6a6280', wolborg: '#f2faff' };

// How dark the place is around the beast: the light belongs to the beast, the place stays under it (the best marked film was the darkest one).
const PENUMBRA = { driger: 0.5, 'gaia-dragoon': 0.52, wolborg: 0.42, falborg: 0.46, griffolyon: 0.5, dranzer: 0.8, dragoon: 0.8, draciel: 0.8 };
const TOM = { driger: 0.62, 'gaia-dragoon': 0.62, griffolyon: 0.66, falborg: 0.85, wolborg: 0.85, dranzer: 0.85 };
const apagada = (c, k) => ({ ...c, nuvem: escuro(c.nuvem, k), ceu: c.ceu.map((x) => escuro(x, k)), chao: c.chao.map((x) => escuro(x, k)), objetos: { ...c.objetos, cor: escuro(c.objetos.cor, Math.sqrt(k)) } });
const escuro = (cor, k) => `#${new Color(cor).multiplyScalar(k).getHexString()}`;

export class CenaFera {
  constructor(canvas, fera, { largura = 1280, altura = 720 } = {}) {
    this.fera = fera;
    this.cena = apagada(CENAS_DAS_FERAS[fera], PENUMBRA[fera] ?? 1);
    this.salta = JEITO[fera] === 'salta';
    this.aura = new Color(FERAS_3D[fera].aura);
    const r = new WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
    this.renderer = r;
    r.setPixelRatio(1);
    r.setSize(largura, altura, false);
    r.toneMapping = ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(40, largura / altura, 0.05, 260);
    this.revelacao = new Revelacao(r, largura, altura);
    this.t = { value: 0 };
    this.lampejo = { value: 0 };
    this.montar();
  }

  // Height of the ground: a path in the middle, where the beast comes from, and hills around.
  chao(x, z) {
    const fora = Math.max(0, Math.hypot(x, Math.max(0, z) * 0.6) - 3.2);
    return Math.min(1, fora / 12) * this.cena.relevo * montes(x * 0.13 + 9, z * 0.13 + 4) * (0.4 + fora / 18) + 0.05 * montes(x * 1.7, z * 1.7);
  }

  montar() {
    const { ceu, nuvem, chao, objetos, ar, raio, lava, agua, sol, aurora, tornado } = this.cena;
    this.neve = this.fera === 'wolborg' ? 0.55 : this.fera === 'falborg' ? 0.68 : 1; // snow under the whole sun was a white picture
    const horizonte = new Color(ceu[2]).lerp(new Color(ceu[1]), 0.45);
    this.scene.fog = new FogExp2(horizonte, 0.034);
    this.sol = new DirectionalLight(sol, SOL * this.neve);
    this.sol.position.set(-5, 8, 6);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(3072, 3072);
    Object.assign(this.sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -5, near: 0.5, far: 26 });
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.012;
    this.contra = new DirectionalLight(this.aura.clone().lerp(new Color('#ffffff'), this.fera === 'driger' ? 0.8 : 0.35), 7.5 * this.neve ** 2);
    this.contra.position.set(4, 5, -7);
    this.nuca = new PointLight(this.aura.clone().lerp(new Color('#ffffff'), 0.6), 0, 4, 1.6); // draws the edge of the head against the place
    this.brilho = new PointLight(this.aura, 0, 14, 1.4);
    this.scene.add(this.nuca, this.sol, this.sol.target, this.contra, this.contra.target, this.brilho, new HemisphereLight(new Color(ceu[1]).lerp(new Color('#fff'), 0.6), new Color(chao[0]).lerp(new Color('#fff'), 0.2), 0.2), this.rebate = new DirectionalLight('#fff', 0));

    const u = { t: this.t, lampejo: this.lampejo, a: { value: new Color(ceu[0]) }, b: { value: new Color(ceu[1]) }, c: { value: new Color(ceu[2]) }, n: { value: new Color(nuvem) }, luz: { value: new Color(raio ?? sol) }, au: { value: new Color(aurora ?? '#000') }, gira: { value: tornado ? 1 : 0 } };
    const abobada = new Mesh(new SphereGeometry(200, 48, 32), new ShaderMaterial({
      side: BackSide, fog: false, depthWrite: false, uniforms: u,
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,lampejo,gira;uniform vec3 a,b,c,n,luz,au;varying vec3 d;${RUIDO_GLSL}
        void main(){float y=max(d.y,0.);vec3 cor=mix(c,b,smoothstep(0.,.26,y));cor=mix(cor,a,smoothstep(.2,.8,y));
          vec2 q=d.xz/(d.y+.22);float r=length(q-vec2(0.,-1.6));
          float w=gira*(5./(r+.5)-t*.35);vec2 e=q+vec2(0.,1.6);vec2 s=q*1.3+vec2(t*.05,t*.02);if(gira>.5)s=vec2(cos(w)*e.x-sin(w)*e.y,sin(w)*e.x+cos(w)*e.y)*1.2;
          float nu=smoothstep(.42,.8,fbm(s*1.6))*smoothstep(.0,.12,d.y);
          cor=mix(cor,n*(.55+.6*fbm(s*3.+4.)),nu*.75);
          cor+=luz*lampejo*(.25+.9*nu);
          // Two ranges of mountains far away, the farther one paler: the place has a size.
          float az=atan(d.x,-d.z);for(int k=0;k<2;k++){float fk=float(k);float q2=az*(3.2+2.2*fk)+fk*7.;float crista=(.085-.03*fk)*(.35+1.5*abs(fbm(vec2(q2,3.+fk))-.5)*2.+.5*abs(vn(vec2(q2*4.3,fk))-.5)+.16*vn(vec2(q2*17.,fk)));
            float dentro=smoothstep(.002,-.002,d.y-crista);float lado=.5+.5*vn(vec2(q2*9.+d.y*60.,d.y*40.));cor=mix(cor,mix(a*.55+b*.25,c,.62-.26*fk-(crista-d.y)*1.5)*(.8+.35*lado),dentro*step(-.02,d.y));}
          float f=sin(d.x*7.+t*.4+2.*fbm(d.xz*3.+t*.1));cor+=au*smoothstep(.5,1.,f)*smoothstep(.12,.35,d.y)*smoothstep(.8,.35,d.y)*.7;
          gl_FragColor=vec4(cor,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.scene.add(abobada);
    // The sky also lights and shines on everything.
    const so = new Scene();
    so.add(abobada.clone());
    const gera = new PMREMGenerator(this.renderer);
    this.scene.environment = gera.fromScene(so, 0.02, 0.1, 300).texture;
    this.scene.environmentIntensity = { 'gaia-dragoon': 0.28, falborg: 0.26, wolborg: 0.22, driger: 0.42 }[this.fera] ?? 0.5;
    gera.dispose();

    const g = new PlaneGeometry(130, 130, 260, 260).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const [c0, c1, cor] = [new Color(chao[0]), new Color(chao[1]), new Color()];
    const cores = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i), p.getZ(i)];
      const y = this.chao(x, z);
      p.setY(i, y);
      cor.copy(c0).lerp(c1, Math.min(1, 0.15 + y / this.cena.relevo + 0.5 * montes(x * 0.8, z * 0.8))).toArray(cores, i * 3);
    }
    g.setAttribute('color', new BufferAttribute(cores, 3));
    g.computeVertexNormals();
    const solo = new MeshStandardMaterial({ vertexColors: true, roughness: agua ? 0.5 : 0.95 });
    const pousa = JEITO[this.fera] === 'pousa';
    this.golpeNoChao = { value: -1 };
    const molhado = PEDRA_DE[this.fera].molhado ?? 0;
    solo.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { t: this.t, lava: { value: new Color(lava ?? '#000') }, tem: { value: lava ? 1 : 0 }, bate: this.golpeNoChao, molhado: { value: molhado }, folhas: { value: this.fera === 'driger' ? 1 : 0 } });
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vP;\nvoid main() {\nvP=position;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float t,tem,bate,molhado,folhas;uniform vec3 lava;varying vec3 vP;${RUIDO_GLSL}
        // Relief of the ground: mounds, stones half buried and grit; where a heavy one fell, a hollow with open cracks.
        float grude(vec2 p){float g=vn(p*9.+3.);return fbm(p*2.1)*.55+.3*smoothstep(.55,.8,g)*(.6+.4*vn(p*31.))+.1*vn(p*46.);}
        float rachado(vec2 p){if(bate<0.)return 0.;float r=length(p),a=atan(p.y,p.x);float s=a*2.4+1.3*(fbm(p*1.3)-.5)*3.;float raio=smoothstep(.07+.05*r,.0,abs(fract(s)-.5)*.42*r);float anel=smoothstep(.05,.0,abs(fract(r*1.1+.8*vn(vec2(a*3.,2.)))-.5)*.5);
          float ate=2.6*(1.-exp(-bate*14.));return max(raio,anel*step(.45,vn(vec2(a*4.,floor(r*1.1))))) *smoothstep(ate,ate*.55,r)*smoothstep(.1,.3,r);}
        float gCh=0.,gPoca=0.;
        void main() {`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          gCh=grude(vP.xz);float fenda=rachado(vP.xz);gPoca=molhado*smoothstep(.47,.4,fbm(vP.xz*.42+9.))*(1.-fenda);
          diffuseColor.rgb*=mix(.5,1.35,smoothstep(.2,.75,gCh));diffuseColor.rgb*=1.-.93*fenda;diffuseColor.rgb*=1.-.55*gPoca;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.13,.035)*(.6+vn(vP.xz*60.)),folhas*smoothstep(.5,.62,vn(vP.xz*24.))*.7);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.05,smoothstep(.3,.8,gPoca));')
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          { float e=.014;vec2 gd=vec2(grude(vP.xz+vec2(e,0.)),grude(vP.xz+vec2(0.,e)))-gCh;gd-=2.2*(vec2(rachado(vP.xz+vec2(e,0.)),rachado(vP.xz+vec2(0.,e)))-rachado(vP.xz));
            vec3 nm=inverseTransformDirection(normal,viewMatrix);float longe=smoothstep(24.,4.,length(vViewPosition));
            nm=normalize(nm-vec3(gd.x,0.,gd.y)/e*.16*longe*(1.-gPoca));
            if(gPoca>.3){vec2 q=vP.xz*9.;nm=normalize(mix(nm,vec3(.03*sin(q.x*3.+t*9.),1.,.03*cos(q.y*3.4-t*8.)),gPoca));}
            normal=normalize((viewMatrix*vec4(nm,0.)).xyz); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float racha=abs(fbm(vP.xz*.55+3.)-.5);float veio=smoothstep(.035,.0,racha)*smoothstep(1.1,2.6,abs(vP.x)+.5*max(0.,-vP.z-4.));
          totalEmissiveRadiance+=lava*tem*veio*(2.6+.8*sin(t*2.+vP.z));`);
    };
    const terreno = new Mesh(g, solo);
    terreno.receiveShadow = true;
    this.scene.add(terreno);

    if (agua) this.mar(agua);
    this.espalhar(objetos);
    const pd = PEDRA_DE[this.fera];
    this.pedra = materialDePedra({ cor: new Color(chao[1]).lerp(new Color(objetos.cor), 0.4), capa: pd.capa[0], quanto: pd.capa[1] * 0.5, molhado: pd.molhado });
    this.scene.add(pedrinhas((x, z) => this.chao(x, z), this.pedra), neblina(this.t, new Color(ceu[2]).lerp(new Color(nuvem), 0.4), (x, z) => this.chao(x, z), this.neve < 1 ? 0.4 : agua || this.fera === 'driger' ? 0.65 : 1));
    this.impactos = [];
    if (pousa) this.impactos.push(new Impacto(this.scene, { quando: POUSO.bate, onde: [0, this.chao(0, 0), 0], cor: PO_DE[this.fera], forca: 1, pedra: this.pedra }));
    if (this.salta) this.impactos.push(new Impacto(this.scene, { quando: 3.6, onde: [0, this.chao(0, 0) + PEDRA.alto, 0], cor: PO_DE[this.fera], forca: 0.42, pedra: this.pedra }));
    this.noAr(ar);
    this.vivo = new CenarioDaFera(this.scene, this.fera, { t: this.t, chao: (x, z) => this.chao(x, z) });
    // Dust of the steps and the roar: rings of air that open from the mouth.
    this.ondas = Array.from({ length: 4 }, () => new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      transparent: true, blending: AdditiveBlending, depthWrite: false, uniforms: { cor: { value: this.aura.clone().lerp(new Color('#fff'), 0.4) }, k: { value: 0 } },
      vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 cor;uniform float k;varying vec2 p;${RUIDO_GLSL}
        void main(){float r=length(p),a=atan(p.y,p.x);float o=smoothstep(.16,.0,abs(r-.82))*(.35+.9*vn(vec2(a*14.,k*6.)))+.35*smoothstep(.05,.0,abs(r-.66))*vn(vec2(a*22.,k*9.));
          gl_FragColor=vec4(cor,o*(1.-k)*(1.-k)*smoothstep(0.,.15,k)*.07);
          #include <colorspace_fragment>
        }`,
    })));
    this.scene.add(...this.ondas);
  }

  mar(cor) {
    const g = new PlaneGeometry(130, 130, 200, 200).rotateX(-Math.PI / 2);
    const m = new MeshStandardMaterial({ color: cor, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.86 });
    m.onBeforeCompile = (s) => {
      s.uniforms.t = this.t;
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float t;varying float vO;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
        float o=sin(position.x*.7+t*1.6)*cos(position.z*.6+t*1.2)+.5*sin(position.x*1.9-t*2.1+position.z*1.4);transformed.y+=o*.11*smoothstep(2.4,7.,abs(position.x));vO=o;`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vO;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb+=smoothstep(.75,1.4,vO)*.55;');
    };
    const agua = new Mesh(g, m);
    agua.position.y = 0.34;
    // The path is a reef above the water, and falls into the sea where the turtle comes from.
    this.scene.traverse((o) => {
      if (!o.isMesh || !o.receiveShadow) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const f = Math.max(0, Math.min(1, (p.getZ(i) + 5) / 3.4));
        const seco = f * f * (3 - 2 * f);
        p.setY(i, p.getY(i) + Math.max(0, 1 - Math.abs(p.getX(i)) / 3.4) * (0.42 * seco - 3 * (1 - seco)));
      }
      p.needsUpdate = true;
      o.geometry.computeVertexNormals();
    });
    this.sobe = 0.42;
    this.scene.add(agua);
  }

  espalhar({ tipo, cor, n, alto }) {
    const bruto = (geo, forca) => {
      const p = geo.attributes.position;
      const v = new Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const k = 1 + forca * (montes(v.x * 2.3 + v.y * 1.7, v.z * 2.3 - v.y) - 0.5) * 2;
        p.setXYZ(i, v.x * k, v.y, v.z * k);
      }
      geo.computeVertexNormals();
      return geo;
    };
    const geo = {
      rocha: () => pedraCortada(3),
      cristal: () => bruto(new ConeGeometry(0.2, 1, 7, 6), 0.75).toNonIndexed(), // broken faces, not a paper cone
      bambu: () => new CylinderGeometry(0.011, 0.014, 1, 8, 1),
      pilar: () => { // ledges, one over the other, as the wind leaves them
        const c = new CylinderGeometry(0.17, 0.25, 1, 44, 90);
        const q = c.attributes.position;
        for (let i = 0; i < q.count; i++) { const y = q.getY(i); const k = 1 + 0.13 * Math.sin(y * 31 + 2 * Math.sin(y * 13)) + 0.07 * Math.sign(Math.sin(y * 57 + 1)); q.setXYZ(i, q.getX(i) * k, y, q.getZ(i) * k); }
        return bruto(c, 0.5);
      },
      coluna: () => { // fluted, with a wider foot and top
        const c = new CylinderGeometry(0.075, 0.085, 1, 96, 40);
        const q = c.attributes.position;
        for (let i = 0; i < q.count; i++) {
          const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)];
          const k = Math.abs(y) > 0.45 ? 1.3 : 1 - 0.07 * Math.abs(Math.sin(Math.atan2(z, x) * 8));
          q.setXYZ(i, x * k, y, z * k);
        }
        c.computeVertexNormals();
        return c;
      },
    }[tipo]();
    if (tipo === 'cristal') geo.computeVertexNormals();
    const pd = PEDRA_DE[this.fera];
    const m = tipo === 'cristal' ? new MeshStandardMaterial({ color: '#fff', roughness: 0.42, metalness: 0, flatShading: true, emissive: cor, emissiveIntensity: 0.07 })
      : tipo === 'bambu' ? new MeshStandardMaterial({ color: '#fff', roughness: 0.55 }) : materialDePedra({ capa: pd.capa[0], quanto: pd.capa[1] * (tipo === 'coluna' ? 0.5 : 1), camadas: pd.camadas ?? 0, molhado: pd.molhado });
    const malha = new InstancedMesh(geo, m, n);
    const o = new Object3D();
    const base = new Color(cor);
    for (let i = 0; i < n; i++) {
      // Two rows along the path, farther ones larger.
      const lado = i % 2 ? 1 : -1;
      const longe = tipo === 'bambu' ? 2 + 9 * acaso(i, 1) ** 1.3 : 3 + 15 * acaso(i, 1) ** 1.6;
      const x = lado * longe;
      const z = tipo === 'coluna' ? -Math.floor(i / 2) * 2.3 + 4 : 6 - 48 * acaso(i, 2);
      const h = alto * (0.45 + 0.85 * acaso(i, 3)) * (tipo === 'bambu' ? 1 : 0.7 + longe / 14);
      o.position.set(tipo === 'coluna' ? lado * 3.6 : x, this.chao(tipo === 'coluna' ? lado * 3.6 : x, z) + (tipo === 'rocha' ? h * 0.1 : h * (tipo === 'coluna' ? 0.44 - 0.3 * Number(acaso(i, 9) > 0.7) : 0.46)), z);
      o.rotation.set((acaso(i, 4) - 0.5) * (tipo === 'cristal' ? 0.7 : 0.12), acaso(i, 5) * 6.3, (acaso(i, 6) - 0.5) * (tipo === 'cristal' ? 0.7 : 0.12));
      const naLente = tipo !== 'coluna' && this.salta && ((z > -7 && Math.abs(x) < 5.2) || (x > 0 && x < 6 && z > -19)); // the lens runs beside the tiger there
      const larga = naLente ? 0.001 : tipo === 'bambu' ? 5 : tipo === 'coluna' ? alto : h * (0.8 + 0.5 * acaso(i, 7));
      o.scale.set(larga, naLente ? 0.001 : h, larga);
      o.updateMatrix();
      malha.setMatrixAt(i, o.matrix);
      malha.setColorAt(i, new Color().copy(base).multiplyScalar(0.7 + 0.6 * acaso(i, 8)));
    }
    malha.castShadow = malha.receiveShadow = true;
    malha.frustumCulled = false;
    this.scene.add(malha);
    if (tipo !== 'bambu') return;
    // Bamboo: the knots of each stalk and its bunches of leaves.
    const nos = new InstancedMesh(new CylinderGeometry(0.0165, 0.0165, 0.004, 8), new MeshStandardMaterial({ color: '#d9e6a0', roughness: 0.7 }), n * 9);
    const folhas = new InstancedMesh(new PlaneGeometry(0.09, 0.62).translate(0, -0.31, 0), new MeshStandardMaterial({ color: '#79b544', roughness: 0.8, side: DoubleSide }), n * 16);
    const [pai, q] = [new Object3D(), new Object3D()];
    for (let i = 0; i < n; i++) {
      malha.getMatrixAt(i, pai.matrix);
      pai.matrix.decompose(pai.position, pai.quaternion, pai.scale);
      const h = pai.scale.y;
      for (let k = 0; k < 9; k++) {
        q.position.copy(pai.position).setY(pai.position.y - h / 2 + h * (0.06 + k * 0.105));
        q.rotation.set(0, 0, 0);
        q.scale.set(5, 5, 5);
        q.updateMatrix();
        if (h < 0.01) q.matrix.makeScale(0, 0, 0);
        nos.setMatrixAt(i * 9 + k, q.matrix);
      }
      for (let k = 0; k < 16; k++) {
        q.position.copy(pai.position).setY(pai.position.y - h / 2 + h * (0.42 + 0.58 * acaso(i, 20 + k)));
        q.rotation.set(0.5 + acaso(i, 40 + k) * 1.2, acaso(i, 60 + k) * 6.3, 0, 'YXZ');
        q.scale.setScalar(0.8 + 0.8 * acaso(i, 80 + k));
        q.updateMatrix();
        if (h < 0.01) q.matrix.makeScale(0, 0, 0);
        folhas.setMatrixAt(i * 16 + k, q.matrix);
      }
    }
    for (const x of [nos, folhas]) { x.castShadow = x.receiveShadow = true; x.frustumCulled = false; this.scene.add(x); }
  }

  noAr(tipo) {
    const { n, cor, tam, cai, vento } = {
      brasa: { n: 700, cor: this.cena.lava ?? '#ff8a2a', tam: 26, cai: -0.9, vento: 0.5 }, neve: { n: 1500, cor: '#ffffff', tam: 26, cai: 1.1, vento: 1.4 },
      chuva: { n: 1300, cor: '#cfe6ff', tam: 70, cai: 11, vento: 1.5 }, folha: { n: 320, cor: this.fera === 'driger' ? '#b8dc62' : '#e0a070', tam: 38, cai: 0.6, vento: 1.8 }, po: { n: 900, cor: '#ffd9a0', tam: 18, cai: 0.1, vento: 2.4 },
    }[tipo];
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => acaso(i, 11)), 3));
    const pontos = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: tipo === 'brasa' ? AdditiveBlending : undefined,
      uniforms: { t: this.t, cor: { value: new Color(cor) }, cai: { value: cai }, vento: { value: vento }, tam: { value: tam }, risco: { value: tipo === 'chuva' ? 1 : 0 } },
      vertexShader: `uniform float t,cai,vento,tam;varying float v;void main(){vec3 s=position;vec3 p;
        p.y=mod(s.y*9.-t*cai*(.6+.8*s.x),9.);p.x=mod(s.x*22.+t*vento*(.5+s.z)+sin(t*1.3+s.y*20.)*.3,22.)-11.;p.z=s.z*20.-13.;
        vec4 m=viewMatrix*vec4(p,1.);v=smoothstep(.3,1.4,-m.z)*(.45+.55*s.x);gl_PointSize=min(90.,tam*(.4+.8*s.z)/-m.z);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform vec3 cor;uniform float risco;varying float v;void main(){vec2 q=gl_PointCoord-.5;float d=risco>.5?abs(q.x+q.y*.12)*22.+abs(q.y)*1.2:length(q)*2.;
        gl_FragColor=vec4(cor,smoothstep(1.,.2,d)*v*mix(.85,.4,risco));
        #include <colorspace_fragment>
      }`,
    }));
    pontos.frustumCulled = false;
    this.scene.add(pontos);
  }

  async carregar(url) {
    this.viva = await new FeraViva(this.fera, this.aura).carregar(url);
    this.escala = 2 / this.viva.altura;
    this.viva.grupo.scale.setScalar(this.escala);
    const tom = TOM[this.fera] ?? 1; // some skins were painted for a brighter place
    if (tom < 1) this.viva.grupo.traverse((o) => { for (const m of o.isMesh ? [o.material].flat() : []) { m.color?.multiplyScalar(tom); if (m.emissive) m.emissiveIntensity *= tom * tom; } });
    this.scene.add(this.viva.grupo);
    await this.renderer.compileAsync(this.scene, this.camera);
  }

  quadro(t) {
    const a = atuacao(t);
    const plano = planoDoVideo(t);
    const { viva, camera, escala } = this;
    this.t.value = t;
    const c = percurso(this.fera, t);
    const { z } = c;
    const y = this.chao(0, z) + (this.sobe ?? 0) + c.y;
    this.vivo.mover(t);
    const tipo = GOLPE_DO_VIDEO[this.fera];
    const pose = poseDoGolpe(tipo, a.golpe);
    viva.grupo.rotation.order = 'YXZ';
    viva.grupo.position.set(c.x, y + 1.6 * pose.sobe, z + 2 * pose.avanca); // jumps at the lens (D-206)
    viva.grupo.rotation.set(0.6 * pose.inclina + c.inclina, c.giro, c.rolo);
    viva.atuar({ t, passo: c.passo, corre: c.corre, fase: (c.andou / (0.62 + 0.75 * c.corre)) * Math.PI, folego: a.folego, rugido: a.rugido * (this.fera === 'wolborg' ? 0.3 : 1), // the wolf howled at the sky and the lens saw only its neck
      golpe: a.golpe > 0 ? tipo : c.salto ? 'bote' : null, k: a.golpe || (c.salto?.k ?? 0), voa: Math.max(pose.abre, c.voa), curva: c.rolo, mexe: 1, deita: c.deita, agacha: c.agacha });
    viva.grupo.updateMatrixWorld(true);
    // Every beast ends with the face at the same distance of the lens: some went through it and left an empty place, others stayed far (O-75).
    if (a.golpe && this.parado) {
      const chega = Math.min(1, a.golpe / 0.3);
      const falta = mistura(this.parado.z, this.parado.z + 1.12, chega * chega) - viva.grupo.localToWorld(viva.ondeEstaORosto()).z;
      viva.grupo.position.z += falta * Math.min(1, a.golpe / 0.08);
      viva.grupo.updateMatrixWorld(true);
    }
    // The face where the gesture put it: the roar throws the head up, and the lens looked at an empty place.
    const rosto = viva.grupo.localToWorld(viva.ondeEstaORosto());
    if (!a.golpe) (this.parado ??= new Vector3()).copy(rosto); // the lens stays; it is the beast that comes
    this.sol.target.position.set(c.x, y + 0.8, z);
    this.sol.position.set(-7, y + 5.2, z + 3.4);
    this.contra.target.position.copy(this.sol.target.position);
    this.contra.position.set(4, y + 5, z - 7);

    // Lightning: two short flashes in the places with a storm, and one with the roar in all of them.
    const pisca = (q) => { const x = t - q; return x < 0 || x > 0.42 ? 0 : (1 - x / 0.42) * (0.55 + 0.45 * Math.cos(x * 60)); };
    this.lampejo.value = (this.cena.raio ? pisca(0.45) + pisca(3.1) : 0) + pisca(ROTEIRO.ruge + 0.08) * 0.35;
    this.golpeNoChao.value = c.jeito === 'pousa' ? t - POUSO.bate : -1;
    for (const i of this.impactos) i.mover(t);
    this.sol.intensity = SOL * this.neve + 2.5 * this.lampejo.value;
    this.nuca.position.set(rosto.x + 0.7, rosto.y + 0.9, rosto.z - 1);
    this.nuca.intensity = (plano === 'rosto' ? 9 : 4) * (this.fera === 'driger' ? 0.4 : 1);
    this.brilho.position.set(rosto.x, rosto.y - 0.2, rosto.z + 1.1);
    this.brilho.intensity = 1 + (this.fera === 'driger' ? 0.4 : 1.8) * a.rugido;

    this.rebate.position.set(rosto.x - 1.5, rosto.y + 0.6, rosto.z + 4); // the face has to be read in the close picture
    this.rebate.intensity = plano === 'rosto' ? 0.7 : 0.35;

    const treme = a.rugido * 0.035;
    const [sx, sy] = [Math.sin(t * 61) * treme, Math.sin(t * 73 + 1) * treme];
    const olha = new Vector3();
    let torto = 0; // rad, the lens leaning
    const longe = c.jeito === 'voa' || c.jeito === 'salta' || c.jeito === 'pousa'; // they come from far, and the lens goes with them
    if (plano === 'lugar') { // the place, low over the ground; the beast is a shape in the mist
      const k = t / ROTEIRO.passos;
      camera.fov = longe ? 50 : 46;
      camera.position.set(mistura(-3.4, -1.7, k), mistura(2.7, 1.25, k) + this.chao(0, 0) + (this.sobe ?? 0), longe ? mistura(4.4, 1.5, k) : mistura(5.2, 3, k));
      olha.set(longe ? c.x * 0.6 : 0, longe ? y + 0.8 : this.chao(0, z) + 1.25, z);
    } else if (plano === 'passos') { // beside it: the paws on the ground, or the whole body in the air
      const k = (t - ROTEIRO.passos) / (ROTEIRO.chega - ROTEIRO.passos);
      camera.fov = longe ? 44 : 38;
      if (c.jeito === 'voa' || c.jeito === 'pousa') camera.position.set(c.x + mistura(3.6, 2.2, k), y + mistura(0.1, 0.5, k), z + mistura(1.2, 3.1, k));
      else if (longe) camera.position.set(c.x + mistura(3.1, 2.1, k), y + mistura(0.45, 0.6, k), z + mistura(0.5, 2.7, k));
      else if (this.fera === 'zeus') camera.position.set(mistura(2.6, 1.7, k), y + mistura(0.4, 0.7, k), z + mistura(4.4, 3.8, k)); // on four legs, twice as long
      else camera.position.set(0.95, y + 0.26 + 0.1 * k + (c.jeito === 'mar' ? 0.9 : 0), z + mistura(2.9, 2.2, k) + (c.jeito === 'mar' ? 1.2 : 0));
      olha.set(c.x, y + (c.jeito === 'voa' || c.jeito === 'pousa' ? 0.9 : longe ? 0.8 : mistura(0.42, 0.85, k) + (c.jeito === 'mar' ? 0.7 : 0) + (this.fera === 'zeus' ? 0.45 : 0)), z);
    } else if (plano === 'chega') {
      const k = (t - ROTEIRO.chega) / (ROTEIRO.folego - ROTEIRO.chega);
      camera.fov = longe ? 46 : 40;
      if (c.jeito === 'pousa') { // low, where it is going to fall: it comes down on the lens
        camera.fov = 52;
        camera.position.set(mistura(-1.7, -2.1, k), this.chao(0, 0) + mistura(0.3, 0.75, k), mistura(3.3, 3.7, k));
        olha.set(0, this.chao(0, 0) + 0.95 + c.y * 0.72, z * 0.5);
      } else if (c.jeito === 'salta') { // under the jump, and up with it to the rock
        camera.position.set(mistura(-3.6, -2.3, k), this.chao(0, 0) + mistura(0.55, 1.75, k), mistura(2.4, 3.9, k));
        olha.set(c.x, y + 0.85, z);
      } else {
        camera.position.set(c.x + mistura(-3.2, -2, k), y + mistura(0.75, 1.0, k), z + mistura(3.4, 3.7, k));
        olha.set(c.x, y + 1.05, z);
      }
    } else { // in front of the face
      const k = Math.min(1, (t - ROTEIRO.folego) / (ROTEIRO.fim - ROTEIRO.folego));
      camera.fov = mistura(36, 45, a.rugido) - 15 * a.golpe / 0.36; // closes in on the blow
      const d = mistura(2.55, 2.05, k);
      const foco = this.parado ?? rosto;
      const alta = this.fera === 'wolborg' || this.fera === 'zeus'; // they roar at the sky: from below the lens saw only the neck
      camera.position.set(foco.x + mistura(2.3, 1.5, k) + sx, Math.min(foco.y - (alta ? 0.1 : 0.55), y + (alta ? 1.8 : 1.15)) + sy, foco.z + d); // from below and from the side
      olha.copy(foco).lerp(rosto, a.golpe ? mistura(0.35, 0.85, Math.min(1, a.golpe / 0.2)) : 0.35).add(new Vector3(sx + 0.42 * (1 - Math.min(1, a.golpe / 0.15)), sy - 0.16, 0)); // on the left third, with air on the side it looks at
      torto = 0.055 * (1 - k) + 0.03 + 0.09 * (a.golpe / 0.36);
    }
    camera.position.y = Math.max(camera.position.y, this.chao(camera.position.x, camera.position.z) + (this.sobe ?? 0) + 0.12); // never under the ground
    const abalo = this.impactos.reduce((s, i) => s + i.tremor(t), 0);
    if (abalo > 0.004) { // the ground hits the lens too
      const v = new Vector3(Math.sin(t * 97) * 0.05 + Math.sin(t * 61 + 1) * 0.04, Math.sin(t * 83 + 2) * 0.09, 0).multiplyScalar(abalo);
      camera.position.add(v);
      olha.addScaledVector(v, -1.4);
    }
    camera.lookAt(olha);
    camera.rotateZ(torto);
    camera.updateProjectionMatrix();

    this.ondas.forEach((o, i) => {
      const k = ((t - ROTEIRO.ruge - 0.1 - i * 0.2) / 0.62) % 1.3;
      o.visible = t > ROTEIRO.ruge + 0.1 + i * 0.2 && k < 1;
      if (!o.visible) return;
      o.position.copy(rosto).lerp(camera.position, 0.12 + 0.62 * k);
      o.quaternion.copy(camera.quaternion);
      o.scale.setScalar(0.5 + 1.6 * k); // air that opens past the head: it was a halo over the face
      o.material.uniforms.k.value = k;
    });
    this.renderer.toneMappingExposure = 1.05 * mistura(Math.min(1, t / 0.9) ** 1.6, 9, a.clarao ** 2);
    this.revelacao.desenhar(this.scene, camera, t);
  }

  dispose() {
    this.viva?.dispose();
    this.revelacao.dispose();
    this.renderer.dispose();
  }
}
