// The fire of the blader (D-220): in the anime, whoever throws the main attack burns in the element of the beast, and Kai opens wings
// of fire behind the back (docs/referencias/ATAQUES_NO_ANIME.md). The half in front of the body is almost clear: the face is the scene.
import { Color, CylinderGeometry, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { MATERIA, TINTAS } from './arsenal-3d.js';

const FIM = '\n#include <colorspace_fragment>\n}';
const VERT = `varying vec2 u;varying vec3 vL;varying float perto;uniform float asa;
void main(){u=uv;vL=position;vec3 nv=normalize(mat3(modelViewMatrix)*vec3(position.x,0.,position.z));perto=asa>.5?1.:mix(1.,.16,smoothstep(-.3,.45,nv.z));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const CHAMA = `void main(){float a=u.x*6.2832;float g=elem<.5||elem>6.5?t*3.:0.;vec2 q=vec2(cos(a+g)*2.2,u.y*2.6-t*2.4+sin(a+g)*1.6);bool raio=elem>1.5&&elem<2.5;if(raio)q*=.42;vec4 m=materia(q,1.-u.y);if(raio)m.rgb=mix(m.rgb,c2,.45);
  float topo=smoothstep(1.05,.62,u.y+.42*n(vec2(a*2.2,t*1.8-u.y*2.)));float pe=smoothstep(0.,.05,u.y);gl_FragColor=vec4(m.rgb,min(1.,m.a*1.35)*topo*pe*perto*forca*.9);${FIM}`;
// A fan of feathers of fire from the shoulder: the edge is cut in tips, longer above.
const ASA = `void main(){vec2 w=u;float an=atan(w.y-.12,w.x+.001),r=length(w-vec2(0.,.12));float pena=abs(fract(an*4.6)-.5)*2.;float borda=(.62+.36*smoothstep(-.1,1.1,an))*(1.-.24*pena*pena)*forca;
  vec4 m=materia(vec2(an*3.2,r*3.4-t*2.2),1.-r/max(borda,.01));float den=smoothstep(borda,borda-.09,r)*smoothstep(-.22,-.05,an)*smoothstep(1.5,1.25,an);
  gl_FragColor=vec4(mix(m.rgb,c3,.45*smoothstep(.55,1.,1.-pena)*smoothstep(.2,.7,r)),max(m.a,.4)*den*forca*.92);${FIM}`;
const COM_ASAS = new Set(['fogo', 'fogo-negro', 'raio-gigante']);

/** How strong the fire of this blader is: whole when the main attack comes out, lower while the arena is theirs, and in the last chance. */
export function forcaDaAura(state, i, final = null) {
  if (final?.estourou) return final.slot === i ? 1 : 0;
  if (state.phase !== 'battle') return 0;
  const A = state.ambiente;
  if (A?.slot === i) return A.total - A.t < 3.5 ? 1 : 0.45;
  return state.beys[i].virada > 0 ? 0.8 : 0;
}

export class AuraDoBlader {
  constructor(cena, des) {
    const [e, ...cores] = TINTAS[des === 'raio-gigante' ? 'trevas' : des] ?? TINTAS.vento; // Brooklyn: black wings with a violet edge (GR ep. 42)
    this.u = { t: { value: 0 }, elem: { value: e }, c1: { value: new Color(cores[0]) }, c2: { value: new Color(cores[1]) }, c3: { value: new Color(cores[2]) } };
    this.grupo = new Group();
    this.grupo.visible = false;
    const mat = (f, asa) => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { ...this.u, forca: { value: 0 }, asa: { value: asa } }, vertexShader: VERT, fragmentShader: MATERIA + f });
    this.chama = new Mesh(new CylinderGeometry(0.46, 0.32, 1, 40, 10, true).translate(0, 0.5, 0), mat(CHAMA, 0));
    this.asas = COM_ASAS.has(des) ? [-1, 1].map((l) => Object.assign(new Mesh(new PlaneGeometry(1, 1).translate(0.5, 0.38, 0), mat(ASA, 1)), { lado: l })) : [];
    for (const m of [this.chama, ...this.asas]) { Object.assign(m, { frustumCulled: false, renderOrder: 5.5 }); this.grupo.add(m); }
    cena.add(this.grupo);
    this.k = 0;
  }

  mover(blader, quer, dt) {
    this.k += (quer - this.k) * (1 - Math.exp(-(quer > this.k ? 6 : 2.2) * dt));
    this.grupo.visible = this.k > 0.02 && blader.modelo.visible;
    if (!this.grupo.visible) return;
    this.u.t.value += dt;
    this.grupo.position.copy(blader.modelo.position);
    this.grupo.rotation.y = blader.modelo.rotation.y;
    const alto = blader.altura;
    this.chama.scale.set(alto / 1.6, alto * (0.75 + 0.95 * this.k), alto / 1.6);
    this.chama.material.uniforms.forca.value = this.k;
    for (const m of this.asas) {
      const abre = Math.max(0, this.k - 0.5) * 2; // only in the strong moments
      m.visible = abre > 0.03;
      m.position.set(m.lado * 0.06, alto * 0.5, -0.16);
      m.scale.set(m.lado * alto * 0.95, alto * 0.95, 1);
      m.rotation.y = m.lado * 0.3;
      m.material.uniforms.forca.value = abre;
    }
  }

  dispose() { this.grupo.removeFromParent(); for (const m of [this.chama, ...this.asas]) { m.geometry.dispose(); m.material.dispose(); } }
}
