// A bit beast that acts (D-136): walks, takes a breath and roars, solid (the video) or as a spirit (over the bey in battle).
// The sculptures have no skeleton: the legs, the head and the wings move in the vertex shader. The beast looks to +Z, in meters.
import { Box3, BufferAttribute, Color, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { criarPelo } from './pelo.js';

// Four legs: `meio` is where the front ones end (z). `quadril`: height where the leg starts, as a part of the beast.
const PERNAS = {
  driger: { quadril: 0.36, meio: 0.1 }, galeon: { quadril: 0.36, meio: 0.1 }, wolborg: { quadril: 0.44, meio: 0.05 }, zeus: { quadril: 0.42, meio: -0.05 },
};
const DUAS = { quadril: 0.36, meio: null };
export const pernasDa = (fera) => PERNAS[fera] ?? DUAS;

const DECLARA = 'uniform float t,mexe,passo,fase,folego,rugido,quadril,meio,quatro,alto,punho,perna,patas,abre,mao;uniform vec3 rosto;\n';
const ATUA = `
  { vec3 p0=transformed;
    // Legs: each side at its time, the front one with the back one of the other side.
    float lado=smoothstep(-.05,.05,p0.x-rosto.x)*2.-1.;
    float par=mix(1.,smoothstep(-.15,.15,p0.z-meio)*2.-1.,quatro);
    float pe=1.-smoothstep(quadril*.45,quadril*1.05,p0.y);
    float balanca=lado*par*sin(fase), sobe=max(0.,lado*par*cos(fase));
    transformed.z+=(quadril-p0.y)*balanca*.55*pe*passo;
    transformed.y+=(sobe*.16*alto*.5*pe+(1.-pe)*.022*alto*.5*abs(sin(fase)))*passo;
    transformed.x+=sin(fase)*.018*p0.y*passo;
    // The blow of the beast: mao is the side that hits. The trunk turns with the punch; the leg goes out; the front paws rise.
    float ladoG=smoothstep(.04*alto,.16*alto,(p0.x-rosto.x)*mao);
    float braco=ladoG*smoothstep(quadril*.75,quadril*1.25,p0.y)*(1.-smoothstep(rosto.y*.95,rosto.y*1.2,p0.y));
    float vira=punho*mao*-.55*smoothstep(quadril*.6,quadril*1.4,p0.y);
    transformed.xz=mat2(cos(vira),-sin(vira),sin(vira),cos(vira))*transformed.xz;
    transformed+=braco*punho*alto*vec3(-mao*.10,.02,.24);
    transformed+=pe*ladoG*perna*alto*vec3(0.,.16,.30)*(1.-p0.y/max(.01,quadril)*.4);
    transformed+=pe*smoothstep(meio-.05,meio+.12,p0.z)*(.35+.65*ladoG)*patas*alto*vec3(0.,.14,.20);
    // Breathing, larger up and out.
    float h=clamp(p0.y/2.,0.,1.2), longe=length(p0.xz);
    transformed+=vec3(sin(t*1.1-h*1.6-longe*1.4),sin(t*2.2)*.25,cos(t*.9-h*1.3-longe*1.2))*(.010+.03*h*h+.025*longe*h)*mexe;
    // Head: back and up with the breath, thrown forward with the roar; the chest follows.
    float cabeca=1.-smoothstep(.12*alto,.42*alto,distance(p0,rosto));
    float a=(folego*.26-rugido*.10)*cabeca; vec3 eixo=rosto-vec3(0.,.10*alto,.22*alto); vec3 d=transformed-eixo;
    transformed.y=eixo.y+d.y*cos(a)+d.z*sin(a); transformed.z=eixo.z-d.y*sin(a)+d.z*cos(a);
    transformed+=cabeca*vec3(0.,-.02,.16)*alto*.5*rugido-cabeca*vec3(0.,0.,.10)*alto*.5*folego;
    float asa=smoothstep(.22,.75,abs(p0.x-rosto.x))*smoothstep(quadril*.8,quadril*1.5,p0.y);
    transformed.x+=(p0.x-rosto.x)*asa*(.16*rugido+.22*abre-.12*folego); transformed.y+=asa*(.14*rugido+.05*folego+abre*.35*sin(t*15.))*alto*.5;
    transformed+=(cabeca+asa*.6)*rugido*.007*vec3(sin(t*71.+p0.y*9.),sin(t*83.+p0.x*7.),sin(t*64.));
  }`;

const VISTO = `float beira=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.8);
  outgoingLight=mix(outgoingLight,outgoingLight*.55+aura*(.22+1.6*beira),espirito);
  #include <opaque_fragment>
  if(espirito>.5){
    // A hologram: thin lines that climb, a brighter band now and then, and a light that is never quite still.
    float linhas=smoothstep(.25,.75,.5+.5*sin(vAltura*230.-t*16.));
    float faixa=smoothstep(.10,.0,abs(fract(vAltura*.8-t*.45)-.5));
    float treme=.93+.07*step(.12,fract(sin(floor(t*22.))*43758.5));
    gl_FragColor.a=(.40+.40*beira+.20*linhas+.22*faixa)*visivel*treme;
    gl_FragColor.rgb+=aura*(.10*linhas+.35*faixa);
    float corte=vAltura*1.05+.05*sin(vAltura*60.+t*9.);
    if(corte>nasce) discard;
    gl_FragColor.rgb+=aura*smoothstep(.10,.0,nasce-corte)*2.*step(nasce,1.04);
  }`;

export class FeraViva {
  constructor(fera, aura, { espirito = false } = {}) {
    this.fera = fera;
    this.espirito = espirito;
    this.grupo = new Group();
    this.u = Object.fromEntries(Object.entries({ t: 0, mexe: 1, passo: 0, fase: 0, folego: 0, rugido: 0, quadril: 0.7, meio: 0, quatro: 0, alto: 2, punho: 0, perna: 0, patas: 0, abre: 0, mao: 1, espirito: Number(espirito), visivel: 1, nasce: 2 }).map(([k, v]) => [k, { value: v }]));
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
    const { quadril, meio } = pernasDa(this.fera);
    this.altura = alto;
    this.rosto = rosto ?? new Vector3(0, alto * 0.85, 0.3);
    Object.assign(this.u.quadril, { value: quadril * alto });
    Object.assign(this.u.meio, { value: meio ?? 0 });
    Object.assign(this.u.quatro, { value: meio === null ? 0 : 1 });
    Object.assign(this.u.alto, { value: alto });
    this.u.rosto.value.copy(this.rosto);
    for (const o of malhas) {
      // The parts come packed, each one in its own scale: all of them go to the space of the beast, so they move as one.
      for (const nome of ['position', 'normal']) o.geometry.setAttribute(nome, solto(o.geometry.getAttribute(nome)));
      o.geometry.applyMatrix4(o.matrixWorld);
      this.preparar(o.material);
      const m = new Mesh(o.geometry, o.material);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = !this.espirito;
      if (this.espirito) {
        Object.assign(m.material, { transparent: true, depthWrite: false });
        m.renderOrder = 11;
        const fundo = new MeshBasicMaterial({ colorWrite: false }); // only depth first: the spirit never shows its own inside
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
      s.vertexShader = s.vertexShader.replace('void main() {', `${DECLARA}varying float vAltura;\nvoid main() {`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAltura=position.y/alto;${ATUA}`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float t,espirito,visivel,nasce;uniform vec3 aura;varying float vAltura;\nvoid main() {');
      s.fragmentShader = soFundo
        ? s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(vAltura*1.05+.05*sin(vAltura*60.+t*9.)>nasce) discard;')
        : s.fragmentShader.replace('#include <opaque_fragment>', VISTO);
      extra?.(s);
    };
  }

  // Any of: t, passo, fase, folego, rugido, nasce (0 hidden, 1 whole), visivel.
  atuar(estado) {
    for (const [k, v] of Object.entries(estado)) this.u[k].value = v;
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
