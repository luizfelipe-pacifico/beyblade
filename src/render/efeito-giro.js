// Spin effects of the 3D bey (D-088): torn wind spiral, sparks where the tip scratches the floor, blur of
// the ring and light. Everything is a function of time, so a stopped frame is always the same frame.
import {
  AdditiveBlending, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Mesh, MeshBasicMaterial,
  Object3D, OctahedronGeometry, PlaneGeometry, PointLight, RingGeometry, ShaderMaterial, Vector3,
} from 'three';

export const FAISCAS_GIRO = 90;
const GRAVIDADE = 22; // cm/s²: far below the real one, so the spark hangs as in the drawing

const acaso = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Spark `i` at time `t` (s), in cm from the contact point. They leave along the spin (left spin: +y turn)
// and are born again each cycle. `null` while it waits.
export function faiscaGiro(i, t, forca = 1) {
  const vida = 0.25 + 0.45 * acaso(i, 0);
  const ciclo = vida + 0.5 * acaso(i, 5);
  const n = Math.floor(t / ciclo + acaso(i, 6));
  const u = (t / ciclo + acaso(i, 6) - n) * ciclo;
  if (t < 0 || u >= vida) return null;
  const s = i + n * 17.3;
  const a = acaso(s, 1) * Math.PI * 2;
  const v = (3 + 13 * acaso(s, 2) ** 2) * forca;
  const vy = (2 + 9 * acaso(s, 3)) * forca;
  const freio = (1 - Math.exp(-2.5 * u)) / 2.5;
  const r = 0.17;
  const dir = [Math.cos(a) * 0.45 - Math.sin(a), Math.sin(a) * 0.45 + Math.cos(a)];
  const y = vy * freio - (GRAVIDADE * u * u) / 2;
  return {
    pos: [Math.cos(a) * r + dir[0] * v * freio, Math.abs(y), -(Math.sin(a) * r + dir[1] * v * freio)],
    dir: [dir[0] * v, y < 0 ? 0 : vy - GRAVIDADE * u, -dir[1] * v],
    brilho: 1 - u / vida,
  };
}

const RUIDO = `
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
`;
const VERT = 'varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}';

// Torn strokes that climb the funnel: long along the turn, with sharp ends, two flat tones and a white rim.
function vento({ claro, medio, escuro }, faixas, sobe) {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { t: { value: 0 }, forca: { value: 1 }, a: { value: new Color(claro) }, b: { value: new Color(medio) }, c: { value: new Color(escuro) } },
    vertexShader: VERT,
    fragmentShader: `${RUIDO}
      uniform float t,forca;uniform vec3 a,b,c;varying vec2 vUv;varying vec3 vN,vV;
      float camada(float x,float y){float s=0.;y-=x*${sobe.toFixed(2)}+t*.35;for(int k=0;k<2;k++){float f=float(k);s+=n(vec2(x*(4.+f*7.),y*(${faixas.toFixed(1)}+f*11.)))*(k==0?.66:.34);}return s;}
      void main(){
        float x=fract(vUv.x-t*1.7);
        // The end of the turn melts into its start, height included: no seam.
        float s=mix(camada(x,vUv.y),camada(x-1.,vUv.y),smoothstep(.7,1.,x));
        float d=smoothstep(.52,.56,s), miolo=smoothstep(.6,.64,s), fio=d-smoothstep(.56,.585,s);
        vec3 cor=mix(c,mix(b,a,miolo),smoothstep(.55,.6,s));cor=mix(cor,vec3(1.),fio*.85);
        float borda=smoothstep(0.,.3,vUv.y)*(1.-smoothstep(.55,1.,vUv.y));
        float raso=smoothstep(.02,.35,abs(dot(normalize(vN),vV)));
        float alfa=d*borda*raso*.5*forca; if(alfa<.01) discard;
        gl_FragColor=vec4(cor,alfa);
        #include <colorspace_fragment>
      }`,
  });
}

// What the eye keeps of a fast ring: its colours smeared by radius, with arcs of light.
function borrao() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { t: { value: 0 }, forca: { value: 1 }, prata: { value: new Color('#e9eef4') } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${RUIDO}
      uniform float t,forca;uniform vec3 prata;varying vec2 vP;
      void main(){float r=length(vP),g=atan(vP.y,vP.x)/6.28318;
        float raia=n(vec2(r*16.,3.)),arco=n(vec2(r*22.,floor(r*9.)))*pow(.5+.5*sin(6.28318*(g*2.+t*1.3+raia)),6.);
        vec3 cor=mix(prata,vec3(.72,.05,.05),smoothstep(1.2,1.3,r)*(1.-smoothstep(1.5,1.6,r))*.8);
        cor=mix(cor,vec3(.1,.45,.12),smoothstep(1.5,1.6,r)*(1.-smoothstep(1.8,1.95,r))*.65);
        cor=cor*(.75+raia*.35)+arco*.7;
        float alfa=smoothstep(.82,1.,r)*(1.-smoothstep(2.05,2.24,r))*(.5+arco*.4)*forca;
        gl_FragColor=vec4(cor,alfa);
        #include <colorspace_fragment>
      }`,
  });
}

export class EfeitoGiro {
  constructor(cores) {
    this.grupo = new Group();
    this.quem = { vento: true, faiscas: true, luzes: true };
    // Three open funnels, one inside the other, wide at the top.
    this.ventos = [[2.7, 4.6, 3.4, 7, 0.5], [3.1, 6.2, 5.2, 9, 0.35], [2.5, 3.3, 1.6, 5, 0.25]].map(([r0, r1, alt, faixas, sobe]) => {
      const m = new Mesh(new CylinderGeometry(r1, r0, alt, 72, 1, true), vento(cores, faixas, sobe));
      m.position.y = alt / 2 + 0.1;
      m.renderOrder = 3;
      this.grupo.add(m);
      return m;
    });
    // Wind that skims the floor.
    this.rasteiro = new Mesh(new RingGeometry(1.2, 6.4, 96, 1), vento(cores, 6, 0.8));
    this.rasteiro.geometry.attributes.uv.array.forEach((_, i, uv) => { // polar map: turn × radius
      if (i % 2) return;
      const p = this.rasteiro.geometry.attributes.position.array;
      const [x, y] = [p[(i / 2) * 3], p[(i / 2) * 3 + 1]];
      const passo = Math.floor(i / 2) % 97;
      uv[i] = passo / 96;
      uv[i + 1] = (Math.hypot(x, y) - 1.2) / 5.2;
    });
    this.rasteiro.rotation.x = -Math.PI / 2;
    this.rasteiro.position.y = 0.03;
    this.borrao = new Mesh(new RingGeometry(0.82, 2.24, 96, 8), borrao());
    this.borrao.rotation.x = -Math.PI / 2;
    this.borrao.position.y = 2.66;
    this.faiscas = new InstancedMesh(new OctahedronGeometry(1, 0), new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }), FAISCAS_GIRO);
    this.faiscas.instanceMatrix.setUsage(DynamicDrawUsage);
    this.faiscas.frustumCulled = false;
    this.brasa = new PointLight('#ffb45a', 0, 9, 1.6);
    this.brasa.position.y = 0.35;
    this.frio = new PointLight(cores.medio, 0, 16, 1.4);
    this.frio.position.set(0, 5, 0);
    this.clarao = new Mesh(new PlaneGeometry(9, 9), new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { forca: { value: 0 }, cor: { value: new Color(cores.medio) } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float forca;uniform vec3 cor;varying vec2 vUv;void main(){float d=length(vUv-.5)*2.;float q=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(cor*.55*q+vec3(1.,.62,.25)*pow(max(0.,1.-d*5.),2.)*.9,1.)*forca;}',
    }));
    this.clarao.rotation.x = -Math.PI / 2;
    this.clarao.position.y = 0.02;
    this.grupo.add(this.rasteiro, this.borrao, this.faiscas, this.brasa, this.frio, this.clarao);
    this.alvo = new Object3D();
    this.cor = new Color();
    this.frente = new Vector3();
  }

  // `forca`: 0–1, how fast it spins.
  desenhar(t, forca) {
    this.grupo.visible = forca > 0.02;
    if (!this.grupo.visible) return;
    const { vento: v, faiscas: f, luzes: l } = this.quem;
    for (const m of [...this.ventos, this.rasteiro]) {
      m.visible = v;
      m.material.uniforms.t.value = t;
      m.material.uniforms.forca.value = forca ** 2;
    }
    this.rasteiro.material.uniforms.forca.value *= 0.7;
    this.borrao.material.uniforms.t.value = t;
    this.borrao.material.uniforms.forca.value = forca ** 2 * 0.95;
    this.faiscas.visible = f;
    let brilho = 0;
    for (let i = 0; i < FAISCAS_GIRO; i++) {
      const q = faiscaGiro(i, t, forca);
      this.alvo.scale.setScalar(0);
      if (q) {
        this.alvo.position.set(...q.pos);
        this.frente.set(...q.dir);
        const rapido = this.frente.length();
        this.alvo.lookAt(this.frente.add(this.alvo.position));
        const g = 0.022 * (0.5 + q.brilho);
        this.alvo.scale.set(g, g, g + rapido * 0.022 * q.brilho);
        // White hot, then yellow, then ember.
        this.cor.setRGB(3.2 * q.brilho + 0.5, 2.6 * q.brilho ** 1.6 + 0.08, 1.9 * q.brilho ** 4);
        this.faiscas.setColorAt(i, this.cor);
        brilho += q.brilho;
      }
      this.alvo.updateMatrix();
      this.faiscas.setMatrixAt(i, this.alvo.matrix);
    }
    this.faiscas.instanceMatrix.needsUpdate = true;
    if (this.faiscas.instanceColor) this.faiscas.instanceColor.needsUpdate = true;
    this.brasa.intensity = f && l ? (brilho / FAISCAS_GIRO) * 130 * forca : 0;
    this.frio.intensity = l ? 60 * forca : 0;
    this.clarao.visible = l;
    this.clarao.material.uniforms.forca.value = forca * (0.85 + 0.15 * Math.sin(t * 31));
  }

  dispose() {
    this.grupo.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    this.faiscas.dispose();
  }
}
