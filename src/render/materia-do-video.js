// What makes the place of the beast videos look like a place (D-258): stone and ground with relief of their own, a sky that lights
// and shines on things, haze that drifts, dust of the impacts, and the finish of the film (contact shadow, glow, grain).
import {
  BufferAttribute, BufferGeometry, Color, DepthTexture, DoubleSide, HalfFloatType, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry,
  Points, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const acaso = (i, k = 0) => { const x = Math.sin(i * 73.3 + k * 191.9) * 43758.5453; return x - Math.floor(x); };
const RUIDO3 = `
  float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float f3(vec3 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*v3(p);p=p*2.07+11.3;a*=.5;}return s;}`;

/** A boulder with faces: a ball cut by planes, as stone breaks. */
export function pedraCortada(semente, cortes = 15) {
  const g = new SphereGeometry(0.5, 56, 40);
  const p = g.attributes.position;
  const v = new Vector3();
  const planos = Array.from({ length: cortes }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / cortes;
    const a = i * 2.39996 + semente;
    const r = Math.sqrt(1 - y * y);
    return [new Vector3(Math.cos(a) * r + (acaso(i, semente) - 0.5) * 0.7, y, Math.sin(a) * r + (acaso(i, semente + 1) - 0.5) * 0.7).normalize(), 0.3 + 0.14 * acaso(i, semente + 2)];
  });
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const [n, d] of planos) { const s = v.dot(n) - d; if (s > 0) v.addScaledVector(n, -s * 0.94); }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Stone: relief, cracks and layers read from the place in the world, so no two are alike. capa: what settles on top. */
export function materialDePedra({ cor = '#fff', capa = '#000', quanto = 0, camadas = 0, aspero = 0.9, molhado = 0, brilha = '#000' } = {}) {
  const m = new MeshStandardMaterial({ color: cor, roughness: aspero });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { capa: { value: new Color(capa) }, pd: { value: [quanto, camadas, molhado] }, brilha: { value: new Color(brilha) } });
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vM;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 mu=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mu=instanceMatrix*mu;
      #endif
      vM=(modelMatrix*mu).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vM;uniform vec3 capa,brilha,pd;${RUIDO3}
      float relevo(vec3 p){float c=smoothstep(.07,0.,abs(f3(p*.8+4.)-.47));float l=pd.y*(.5+.5*sin(p.y*7.+5.*f3(p*.5)));
        return f3(p*1.7)*.62+f3(p*7.)*.2+.3*l-.34*c;}
      float gRel;\nvoid main() {`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float e=.018;float b=relevo(vM);gRel=b;vec3 g=vec3(relevo(vM+vec3(e,0,0))-b,relevo(vM+vec3(0,e,0))-b,relevo(vM+vec3(0,0,e))-b)/e;
          vec3 nm=inverseTransformDirection(normal,viewMatrix);g-=dot(g,nm)*nm;float longe=smoothstep(26.,5.,length(vViewPosition));
          nm=normalize(nm-g*.36*longe);normal=normalize((viewMatrix*vec4(nm,0.)).xyz);
          float topo=pd.x*smoothstep(.35,.75,nm.y+.5*(f3(vM*3.)-.45));
          diffuseColor.rgb*=mix(.42,1.4,smoothstep(.15,.75,b));diffuseColor.rgb*=.86+.28*v3(vM*30.);
          diffuseColor.rgb=mix(diffuseColor.rgb,capa*(.75+.5*b),topo);
          roughnessFactor=mix(roughnessFactor,.28,pd.z*smoothstep(.2,.6,nm.y)*(1.-topo)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=brilha*smoothstep(.3,.1,gRel);');
    // The normal is needed by what comes before it: the emissive reads the relief of the pixel.
    s.fragmentShader = s.fragmentShader.replace('float gRel;', 'float gRel=1.;');
  };
  return m;
}

/** Small stones along the path: they give the size of the beast. */
export function pedrinhas(chao, material, n = 1100) {
  const g = new IcosahedronGeometry(0.5, 0);
  const malha = new InstancedMesh(g, material, n);
  const o = new Object3D();
  for (let i = 0; i < n; i++) {
    const x = (acaso(i, 1) - 0.5) * 2 * (1.2 + 8 * acaso(i, 2) ** 1.6);
    const z = 5 - 24 * acaso(i, 3);
    const e = 0.02 + 0.13 * acaso(i, 4) ** 4;
    o.position.set(x, chao(x, z) + e * 0.12, z);
    o.rotation.set(acaso(i, 5) * 6, acaso(i, 6) * 6, 0);
    o.scale.set(e * (0.7 + 0.8 * acaso(i, 7)), e * (0.5 + 0.4 * acaso(i, 8)), e);
    o.updateMatrix();
    malha.setMatrixAt(i, o.matrix);
  }
  malha.castShadow = malha.receiveShadow = true;
  malha.frustumCulled = false;
  return malha;
}

/** Low haze that drifts between the stones: soft planes that always face the lens. */
export function neblina(t, cor, chao, forca = 1, n = 26) {
  const g = new PlaneGeometry(1, 1);
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { t, cor: { value: new Color(cor) }, forca: { value: forca } },
    vertexShader: 'varying vec2 u;varying float s,l;void main(){u=uv;s=instanceMatrix[3].x*3.7+instanceMatrix[3].z;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);l=-c.z;c.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*c;}',
    fragmentShader: `uniform float t,forca;uniform vec3 cor;varying vec2 u;varying float s,l;${RUIDO3}
      void main(){vec2 q=u*2.-1.;float b=smoothstep(1.,.2,length(q));float n=f3(vec3(u*vec2(3.4,1.9)+s,t*.16)+vec3(t*.12,0.,0.));
        gl_FragColor=vec4(cor*(.8+.5*n),b*smoothstep(.32,.8,n)*.55*forca*smoothstep(1.6,6.,l));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const malha = new InstancedMesh(g, m, n);
  const o = new Object3D();
  for (let i = 0; i < n; i++) {
    const x = (acaso(i, 21) - 0.5) * 30;
    const z = -2 - 30 * acaso(i, 22);
    o.position.set(x, chao(x, z) + 0.55 + 0.9 * acaso(i, 23), z);
    o.scale.set(7 + 9 * acaso(i, 24), 1.6 + 2.4 * acaso(i, 25), 1);
    o.updateMatrix();
    malha.setMatrixAt(i, o.matrix);
  }
  malha.frustumCulled = false;
  malha.renderOrder = 1.5;
  return malha;
}

/**
 * What a heavy landing does to the ground: a ring of dust that rolls away, a cloud that stays, and stones thrown up.
 * mover(t): everything from the time since `quando`.
 */
export class Impacto {
  constructor(cena, { quando, onde: [x, y, z], cor, forca = 1, pedra }) {
    Object.assign(this, { quando, forca, y });
    const n = Math.round(420 * forca);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => acaso(i, 41)), 3));
    this.po = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, cor: { value: new Color(cor) }, onde: { value: new Vector3(x, y, z) }, forca: { value: forca } },
      vertexShader: `uniform float k,forca;uniform vec3 onde;varying float v,s;void main(){vec3 r=position;s=r.x*37.+r.y*91.;float a=r.x*6.2832;
        float rola=step(.42,r.z); // most of it runs on the floor, the rest climbs
        float d=forca*mix(.5+1.1*(1.-exp(-k*2.6))*r.y,.35+(3.1+1.7*r.y)*(1.-exp(-k*2.3)),rola);
        float h=forca*mix((1.5+1.5*r.y)*(1.-exp(-k*2.6)),(.1+.95*r.y*r.y)*(1.-exp(-k*4.))*(1.+.8*k)*(1.+.5*sin(a*7.+r.z*20.)),rola);
        vec3 p=onde+vec3(cos(a)*d,h,sin(a)*d);vec4 m=viewMatrix*vec4(p,1.);
        v=smoothstep(0.,.05,k)*exp(-k*mix(1.7,1.25,rola))*smoothstep(.35,1.6,-m.z);gl_PointSize=min(520.,forca*(300.+330.*r.y)*(.45+1.1*(1.-exp(-k*2.)))/-m.z);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform vec3 cor;uniform float k;varying float v,s;${RUIDO3}void main(){vec2 q=gl_PointCoord*2.-1.;float n=f3(vec3(q*1.7+s,k*.7+s));
        float a=smoothstep(1.,.15,length(q)+.75*(n-.45));float fino=f3(vec3(q*4.2-s,k*1.1));float luz=.16+.62*n+.4*fino-.34*q.y;a*=.55+.9*fino; // lumps lit from above, not one flat cloud
        
        gl_FragColor=vec4(cor*luz,a*smoothstep(1.,.6,length(q))*v*.42);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    Object.assign(this.po, { frustumCulled: false, renderOrder: 5, visible: false });
    this.lascas = new InstancedMesh(new IcosahedronGeometry(0.5, 0), pedra, Math.round(70 * forca));
    Object.assign(this.lascas, { castShadow: true, receiveShadow: true, frustumCulled: false, visible: false });
    this.onde = [x, y, z];
    cena.add(this.po, this.lascas);
  }

  /** 1 at the blow, gone in 0.7 s: shakes the lens. */
  tremor(t) { const k = t - this.quando; return k < 0 ? 0 : this.forca * Math.exp(-k * 4.6); }

  mover(t) {
    const k = t - this.quando;
    this.po.visible = this.lascas.visible = k > 0;
    if (k <= 0) return;
    this.po.material.uniforms.k.value = k;
    const o = (this.o ??= new Object3D());
    const [x, y, z] = this.onde;
    for (let i = 0; i < this.lascas.count; i++) {
      const a = acaso(i, 61) * Math.PI * 2;
      const sobe = (2.2 + 4.2 * acaso(i, 62)) * Math.sqrt(this.forca);
      const cai = (2 * sobe) / 9.8;
      const u = Math.min(k, cai);
      const d = 0.4 + (0.6 + 2.6 * acaso(i, 63)) * (u + 0.12 * Math.min(1, Math.max(0, k - cai) * 4));
      const e = (0.03 + 0.12 * acaso(i, 64) ** 3) * this.forca;
      o.position.set(x + Math.cos(a) * d, y + e * 0.2 + Math.max(0, sobe * u - 4.9 * u * u), z + Math.sin(a) * d);
      o.rotation.set(9 * u * acaso(i, 65), 7 * u, a);
      o.scale.set(e, e * 0.7, e * 1.2);
      o.updateMatrix();
      this.lascas.setMatrixAt(i, o.matrix);
    }
    this.lascas.instanceMatrix.needsUpdate = true;
  }
}

/** The finish of the film: shadow of contact from the depth, glow of what shines, vignette and grain. */
export class Revelacao {
  constructor(renderer, largura, altura) {
    this.renderer = renderer;
    this.alvo = new WebGLRenderTarget(largura, altura, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(largura, altura) });
    this.composer = new EffectComposer(renderer, new WebGLRenderTarget(largura, altura, { type: HalfFloatType }));
    this.contato = new ShaderPass(new ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, cena: { value: this.alvo.texture }, fundo: { value: this.alvo.depthTexture }, pi: { value: new Matrix4() }, pr: { value: new Matrix4() }, tam: { value: new Vector2(largura, altura) } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D cena,fundo;uniform mat4 pi,pr;uniform vec2 tam;varying vec2 u;
        vec3 onde(vec2 q){vec4 p=pi*vec4(vec3(q,texture2D(fundo,q).r)*2.-1.,1.);return p.xyz/p.w;}
        void main(){vec4 c=min(texture2D(cena,u),vec4(7.));float pico=max(c.r,max(c.g,c.b));if(pico>1.4)c.rgb*=(1.4+(pico-1.4)*.42)/pico; // a shoulder: the highlight keeps its colour
          vec3 p=onde(u);if(p.z<-60.){gl_FragColor=c;return;}
          vec2 e=1./tam;vec3 a=onde(u+vec2(e.x,0.))-p,b=p-onde(u-vec2(e.x,0.)),d=onde(u+vec2(0.,e.y))-p,f=p-onde(u-vec2(0.,e.y));
          vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(d.z)<abs(f.z)?d:f));
          float s=0.,g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.2832;
          for(int i=0;i<18;i++){float k=(float(i)+.5)/18.;float r=mix(.05,.42,k*k);float w=g+float(i)*2.39996;
            vec2 q=u+vec2(cos(w),sin(w))*r*vec2(pr[0][0],pr[1][1])*.5/-p.z;vec3 v=onde(q)-p;float l=length(v);
            s+=max(0.,dot(v/max(l,1e-4),n)-.12)*smoothstep(.75,.15,l);}
          float ao=clamp(1.-1.9*s/18.*exp(p.z*.05),.22,1.);gl_FragColor=vec4(c.rgb*ao,1.);}`,
    }));
    this.brilho = new UnrealBloomPass(new Vector2(largura, altura), 0.3, 0.6, 1.6);
    this.pelicula = new ShaderPass(new ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform float t;varying vec2 u;void main(){vec2 q=u-.5;vec3 c=texture2D(tDiffuse,u).rgb;
        float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,mix(.7,1.,smoothstep(.55,.95,l))); // colour only where it burns
        c*=mix(vec3(.93,.99,1.07),vec3(1.05,1.,.95),smoothstep(.1,.7,l));c=mix(c,c*c*(3.-2.*c),.5);c*=1.-.62*smoothstep(.32,.86,length(q*vec2(1.,.82)));
        c+=(fract(sin(dot(gl_FragCoord.xy+floor(t*24.)*17.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}`,
    }));
    for (const p of [this.contato, this.brilho, new OutputPass(), this.pelicula]) this.composer.addPass(p);
  }

  desenhar(cena, camera, t) {
    const r = this.renderer;
    r.setRenderTarget(this.alvo);
    r.render(cena, camera);
    r.setRenderTarget(null);
    this.contato.uniforms.pi.value.copy(camera.projectionMatrixInverse);
    this.contato.uniforms.pr.value.copy(camera.projectionMatrix);
    this.pelicula.uniforms.t.value = t;
    this.composer.render();
  }

  dispose() { this.alvo.depthTexture.dispose(); this.alvo.dispose(); this.composer.dispose(); this.brilho.dispose(); }
}
export { RUIDO3 };
