// A bit beast that acts (D-136): walks, takes a breath and roars, solid (the video) or as a spirit (over the bey in battle).
// The skeleton is given here (ossos-da-fera.js) and moved by the gestures (gesto-da-fera.js), D-203. The beast looks to +Z, in meters.
import { Box3, BufferAttribute, Color, Group, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { gesto } from './gesto-da-fera.js';
import { MAX_OSSOS, matrizes, ossosDa, pesos } from './ossos-da-fera.js';
import { criarPelo } from './pelo.js';
import { deitarNoAr, quantoDeita } from './voo-do-dragao.js';

const DECLARA = `uniform float t,mexe,rugido,alto,pluma;uniform vec3 rosto;uniform mat4 ossos[${MAX_OSSOS}];attribute vec4 ossoI,ossoW;mat4 osso;\n`;
const SEGUE = 'osso=ossos[int(ossoI.x)]*ossoW.x+ossos[int(ossoI.y)]*ossoW.y+ossos[int(ossoI.z)]*ossoW.z+ossos[int(ossoI.w)]*ossoW.w;\n';
// The bones carry the body; on top of them, only what has no bone: hair and feathers in the air, and the shake of the roar.
const ATUA = `
  { vec3 p0=transformed;
    float h=clamp(p0.y/2.,0.,1.2), longe=length(p0.xz);
    transformed+=vec3(sin(t*1.1-h*1.6-longe*1.4),sin(t*2.2)*.25,cos(t*.9-h*1.3-longe*1.2))*(.004+.012*h*h+.014*longe*h)*mexe;
    float rabo=pluma*smoothstep(.25,1.1,-p0.z+.25*abs(p0.x)); // each feather of the tail on its own (D-258)
    transformed+=rabo*mexe*vec3(sin(t*2.7+p0.x*6.+p0.y*4.)+.6*sin(t*4.9-p0.y*9.),.8*sin(t*3.3+p0.x*8.-p0.z*3.)+.5*sin(t*5.7+p0.z*7.),.4*sin(t*2.1+p0.y*7.))*.035;
    float cabeca=1.-smoothstep(.12*alto,.42*alto,distance(p0,rosto));
    transformed+=cabeca*rugido*.004*vec3(sin(t*71.+p0.y*9.),sin(t*83.+p0.x*7.),sin(t*64.));
    transformed=(osso*vec4(transformed,1.)).xyz;
  }`;

const VISTO = `float beira=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),1.8);
  outgoingLight=mix(outgoingLight,outgoingLight*.55+aura*(.22+1.6*beira),espirito);
  if(palco>.5) outgoingLight=mix(diffuseColor.rgb*.55+outgoingLight*.85+aura*.5*beira*beira,outgoingLight,espirito); // in the flesh it never gets lost in a dark arena
  #include <opaque_fragment>
  if(espirito>.5){
    // A hologram: thin lines that climb, a brighter band now and then, and a light that is never quite still.
    float linhas=smoothstep(.25,.75,.5+.5*sin(vAltura*230.-t*16.));
    float faixa=smoothstep(.10,.0,abs(fract(vAltura*.8-t*.45)-.5));
    float treme=.93+.07*step(.12,fract(sin(floor(t*22.))*43758.5));
    gl_FragColor.a=(.40+.40*beira+.20*linhas+.22*faixa)*visivel*treme;
    gl_FragColor.rgb+=aura*(.10*linhas+.35*faixa);
    if(corpo>.01){ // in the wide shot of its attack it stands out of the effect (O-121): almost solid, its own colours, a dark outline
      gl_FragColor.rgb=mix(gl_FragColor.rgb,diffuseColor.rgb*.72+gl_FragColor.rgb*.32,.9*corpo);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,aura*.06,corpo*smoothstep(.34,.62,beira));
      gl_FragColor.a=mix(gl_FragColor.a,visivel,corpo);
    }
    if(ferida>.01){ // hurt, the image fails (O-117): paler, and now and then whole slices of it go out
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.33)))*.8,.5*ferida);
      float falha=step(.62,fract(sin(floor(t*5.)*17.31)*4375.5))*step(.3,mexe)*ferida;
      float fatia=step(.45,fract(sin(floor(vAltura*24.)*3.7+floor(t*5.)*7.1)*4375.5));
      gl_FragColor.a*=1.-falha*(.2+.65*fatia);
    }
    float corte=vAltura*1.05+.05*sin(vAltura*60.+t*9.);
    if(corte>nasce) discard;
    gl_FragColor.rgb+=aura*smoothstep(.10,.0,nasce-corte)*2.*step(nasce,1.04);
  } else gl_FragColor.a=1.;`;

export class FeraViva {
  constructor(fera, aura, { espirito = false } = {}) {
    this.fera = fera;
    this.espirito = espirito;
    this.grupo = new Group();
    this.u = Object.fromEntries(Object.entries({ t: 0, mexe: 1, rugido: 0, alto: 2, espirito: Number(espirito), visivel: 1, nasce: 2, ferida: 0, corpo: 0, palco: Number(espirito), pluma: Number(/dranzer$/.test(fera)) }).map(([k, v]) => [k, { value: v }]));
    this.u.ossos = { value: matrizes([], {}) };
    this.ossos = [];
    this.u.rosto = { value: new Vector3(0, 1.6, 0.4) };
    this.u.aura = { value: new Color(aura) };
  }

  async carregar(url) {
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    scene.updateMatrixWorld(true);
    const malhas = [];
    let rosto = null;
    scene.traverse((o) => { if (o.isMesh) malhas.push(o); if (o.userData.rosto) rosto = new Vector3(...o.userData.rosto); });
    const caixa = new Box3().setFromObject(scene);
    const alto = caixa.max.y - Math.max(0, caixa.min.y);
    this.altura = alto;
    this.focinho = caixa.max.z;
    this.porte = Math.max(alto, 0.72 * (caixa.max.z - caixa.min.z)); // the four-legged ones are longer than they are tall
    this.rosto = rosto ?? new Vector3(0, alto * 0.85, 0.3);
    Object.assign(this.u.alto, { value: alto });
    this.u.rosto.value.copy(this.rosto);
    this.ossos = ossosDa(this.fera, this.rosto.toArray(), { projeto: !url.includes('feras-local') }) ?? [{ n: 'raiz', pai: -1, a: [0, 0, 0], b: [0, alto, 0], r: 1 }];
    for (const o of malhas) {
      // The parts come packed, each one in its own scale: all of them go to the space of the beast, so they move as one.
      for (const nome of ['position', 'normal']) o.geometry.setAttribute(nome, solto(o.geometry.getAttribute(nome)));
      o.geometry.applyMatrix4(o.matrixWorld);
      const { i, w } = pesos(this.ossos, { x: o.geometry.getAttribute('position').array, indice: o.geometry.index?.array ?? null, material: o.material.name });
      o.geometry.setAttribute('ossoI', new BufferAttribute(i, 4));
      o.geometry.setAttribute('ossoW', new BufferAttribute(w, 4));
      this.preparar(o.material);
      const m = new Mesh(o.geometry, o.material);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = !this.espirito;
      if (this.espirito) {
        Object.assign(m.material, { transparent: true, depthWrite: false });
        m.renderOrder = 11; // after the water and the floor effects
        const fundo = new MeshBasicMaterial({ colorWrite: false, transparent: true }); // in the list of the transparent ones, or it was drawn before the water and left a hole in it (O-63); only depth first: the spirit never shows its own inside
        this.preparar(fundo, null, true);
        const f = new Mesh(o.geometry, fundo);
        f.frustumCulled = false;
        f.renderOrder = 10;
        this.grupo.add(f);
      } else if (m.material.alphaTest > 0) m.material.alphaToCoverage = true;
      this.grupo.add(m);
      if (!this.espirito && o.geometry.getAttribute('_pelo')) {
        const p = criarPelo(m, (mat, extra) => this.preparar(mat, extra));
        if (p) this.grupo.add(p);
      }
    }
    return this;
  }

  preparar(m, extra = null, soFundo = false) {
    m.customProgramCacheKey = () => `fera-viva-${extra ? 'pelo' : soFundo ? 'fundo' : 'pele'}`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('void main() {', `${DECLARA}varying float vAltura;\nvoid main() {${SEGUE}`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=mat3(osso)*objectNormal;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAltura=position.y/alto;${ATUA}`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float t,espirito,visivel,nasce,palco,ferida,corpo,mexe;uniform vec3 aura;varying float vAltura;\nvoid main() {');
      s.fragmentShader = soFundo
        ? s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(vAltura*1.05+.05*sin(vAltura*60.+t*9.)>nasce) discard;')
        : s.fragmentShader.replace('#include <opaque_fragment>', VISTO);
      extra?.(s);
    };
  }

  // The body (see gesto) and the looks: nasce (0 hidden, 1 whole), visivel.
  atuar({ visivel, nasce, ...estado }) {
    this.estado = { ...this.estado, ...estado };
    const { t = 0, mexe = 1, rugido = 0 } = this.estado;
    Object.assign(this.u.t, { value: t });
    Object.assign(this.u.mexe, { value: mexe });
    Object.assign(this.u.rugido, { value: rugido });
    if (visivel !== undefined) this.u.visivel.value = visivel;
    if (nasce !== undefined) this.u.nasce.value = nasce;
    this.u.ferida.value = this.estado.ferida ?? 0;
    this.u.corpo.value = this.estado.corpo ?? 0;
    const deita = quantoDeita(this.fera, this.estado);
    const pose = gesto(this.fera, deita ? { ...this.estado, passo: (this.estado.passo ?? 0) * (1 - deita) } : this.estado); // who flies does not step
    matrizes(this.ossos, deitarNoAr(this.ossos, pose, deita, this.estado), this.u.ossos.value);
  }

  // Where the face is now, with the body moving, in the space of the beast.
  ondeEstaORosto(v = new Vector3()) {
    const i = this.ossos.findIndex((o) => o.n === 'cabeca');
    v.copy(this.rosto);
    return i < 0 ? v : v.applyMatrix4(new Matrix4().fromArray(this.u.ossos.value, i * 16));
  }

  // From spirit (0) to flesh (1): the duel and the supreme mode. The fragment shader changes sides at half way.
  solidificar(k) {
    if (!this.espirito || k === this.solida) return;
    this.solida = k;
    this.u.espirito.value = 1 - k;
    this.grupo.traverse((o) => { if (o.isMesh && o.renderOrder === 11) o.material.depthWrite = k > 0.5; });
  }

  dispose() {
    this.grupo.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) { for (const v of Object.values(o.material)) v?.isTexture && v.dispose(); o.material.dispose(); }
    });
  }
}

// Packed integers → plain floats, so the matrix of the part can be applied without losing precision.
function solto(a) {
  const n = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) n.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
  return new BufferAttribute(n, 3);
}
