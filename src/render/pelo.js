// Fur of the bit beasts (D-095): the skin drawn again in thin layers, each one a cut across the hairs.
// The direction and the length of the hair come with the model, in the attribute _PELO (scripts/blender/feras/escultura.py).
import { BufferGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, MeshPhysicalMaterial } from 'three';

export const CAMADAS = 26;
const FIOS_POR_METRO = 320;

// Only the triangles that grow hair, so armour and claws are not drawn again in every layer.
export function peludos(indice, pelo) {
  const longo = (i) => Math.hypot(pelo.getX(i), pelo.getY(i), pelo.getZ(i)) > 0.0015;
  const usa = [];
  for (let i = 0; i < indice.count; i += 3) {
    const t = [indice.getX(i), indice.getX(i + 1), indice.getX(i + 2)];
    if (t.some(longo)) usa.push(...t);
  }
  return usa;
}

/** @param {(m: import('three').Material, antes: (s: object) => void) => void} preparar the sway and the looks, shared with the skin */
export function criarPelo(malha, preparar) {
  const g = malha.geometry;
  const pelo = g.getAttribute('_pelo');
  if (!pelo || !g.index) return null;
  const usa = peludos(g.index, pelo);
  if (!usa.length) return null;
  const geo = new BufferGeometry();
  for (const [nome, a] of Object.entries(g.attributes)) geo.setAttribute(nome, a);
  geo.setIndex(usa);
  const m = new MeshPhysicalMaterial({ map: malha.material.map, roughness: 0.78, aoMap: malha.material.aoMap, metalness: 0, alphaToCoverage: true });
  m.name = 'pelo';
  // Hair traps the light of the room; with the shine of plain skin, black fur turns grey.
  m.envMapIntensity = 0.45;
  m.specularIntensity = 0.3;
  preparar(m, (s) => {
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute vec3 _pelo;\nvarying float vCamada,vLongo;varying vec3 vRaiz,vNormalLocal,vPente;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float h=(float(gl_InstanceID)+1.)/${CAMADAS.toFixed(1)};
        vLongo=length(_pelo); vCamada=h; vRaiz=position*pelMetro; vNormalLocal=normalize(normal);
        vPente=_pelo/max(vLongo,1e-5);
        // Tufts: neighbouring hairs lean together, some more than others.
        vec3 q=vRaiz*21.;
        vec3 tufo=vec3(sin(q.x+1.7*sin(q.y*1.3)),sin(q.y*1.1+1.9*sin(q.z)),sin(q.z*1.2+1.6*sin(q.x*.9)));
        tufo-=vNormalLocal*dot(tufo,vNormalLocal);
        float curva=pow(h,1.5);
        transformed+=(vNormalLocal*h*(1.-.42*h)*.62+vPente*curva*.95+tufo*curva*.16)*vLongo/pelMetro;`)
      .replace('void main() {', 'uniform float pelMetro;\nvoid main() {');
    s.uniforms.pelMetro = { value: malha.matrixWorld.getMaxScaleOnAxis() }; // meshopt stores the positions in its own unit
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying float vCamada,vLongo;varying vec3 vRaiz,vNormalLocal,vPente;
        vec3 sorte(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
        void main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        if(vLongo<.0012) discard;
        // Turned grid: aligned with the axes, the rows of hair would show as a weave.
        const mat3 giro=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
        vec3 celula=giro*vRaiz*${FIOS_POR_METRO.toFixed(1)}, id=floor(celula), r=sorte(id);
        vec3 d=celula-id-(.36+.28*r); vec3 nl=giro*normalize(vNormalLocal); d-=nl*dot(d,nl);
        float altura=.42+.58*r.x, sobe=vCamada/altura;
        float raio=.40*pow(max(1.-sobe,0.),.55)+.03;
        float dentro=raio-length(d);
        float suave=max(fwidth(length(d)),.02);
        diffuseColor.a=smoothstep(-suave,suave,dentro)*step(sobe,1.);
        if(diffuseColor.a<.25) discard;
        // Dark at the root, sun-bleached at the tip, and no two hairs alike.
        diffuseColor.rgb*=mix(mix(.72,.26,smoothstep(.006,.022,vLongo)),1.14,pow(max(0.,vCamada),.75))*(.70+.52*r.y);
        #ifdef USE_AOMAP
          diffuseColor.rgb*=mix(.45,1.,texture2D(aoMap,vAoMapUv).r);
        #endif`)
      // Hair shines across its length, not as a ball.
      .replace('#include <opaque_fragment>', `vec3 fibra=normalize((viewMatrix*vec4(vPente,0.)).xyz+normal*.35);
        float brilho=pow(sqrt(max(0.,1.-pow(dot(fibra,normalize(vViewPosition)),2.))),28.);
        outgoingLight+=diffuseColor.rgb*brilho*vCamada*.16;
        #include <opaque_fragment>`);
  });
  const camadas = new InstancedMesh(geo, m, CAMADAS);
  camadas.instanceMatrix.setUsage(DynamicDrawUsage);
  for (let i = 0; i < CAMADAS; i += 1) camadas.setMatrixAt(i, new Matrix4());
  camadas.frustumCulled = false;
  camadas.receiveShadow = true;
  camadas.raycast = () => {};
  return camadas;
}
