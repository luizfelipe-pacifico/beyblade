// The rails and the whirlwinds of a stadium (D-259), laid on the curve of the dish. Reads state.extras; the rules are in src/sim/extras.js.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, RingGeometry, ShaderMaterial } from 'three';
import { MM } from '../content/arenas-3d.js';
import { ARENA_RADIUS as R } from '../sim/constants.js';

const COR = '#8fe6ff';
const RUIDO = 'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}';

export class Extras3D {
  constructor(cena, extras, chao) {
    this.grupo = new Group();
    this.t = { value: 0 };
    this.trilhos = (extras?.trilhos ?? []).map((T) => this.trilho(T, chao));
    this.ciclones = (extras?.ciclones ?? []).map((c) => this.ciclone(c, chao));
    cena.add(this.grupo);
  }

  // Two low steel bars with teeth, and a line of light between them that runs when someone is on it.
  trilho(T, chao) {
    const passos = 90;
    const total = T.ate - T.de;
    const faixa = (de, ate, alto, dentes) => { // a strip with a top and two sides, in r from `de` to `ate`
      const pos = [];
      const uv = [];
      const idx = [];
      for (let i = 0; i <= passos; i++) {
        const u = i / passos;
        const a = T.de + total * u;
        const ponta = Math.min(1, Math.min(u, 1 - u) * 16); // it comes out of the floor
        const dente = dentes && i % 2 ? 0.55 : 1;
        for (const [r, h] of [[de, 0], [de, alto], [ate, alto * dente], [ate, 0]]) {
          const [x, z] = [Math.cos(a) * r * R * MM, Math.sin(a) * r * R * MM];
          pos.push(x, chao(x, z) + 0.002 + h * ponta, z);
          uv.push(u, (r - de) / (ate - de));
        }
        if (i) for (let k = 0; k < 3; k++) { const q = (i - 1) * 4 + k; idx.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); }
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const aco = new MeshStandardMaterial({ color: '#aeb6c2', metalness: 0.85, roughness: 0.32, side: DoubleSide });
    for (const [a, b, dentes] of [[T.r - 0.036, T.r - 0.024, true], [T.r + 0.024, T.r + 0.036, false]]) {
      const m = new Mesh(faixa(a, b, 0.011, dentes), aco);
      m.castShadow = m.receiveShadow = true;
      this.grupo.add(m);
    }
    const u = { t: this.t, cor: { value: new Color(COR) }, uso: { value: 0 }, lado: { value: 1 }, onde: { value: 0 } };
    const luz = new Mesh(faixa(T.r - 0.022, T.r + 0.022, 0.0012, false), new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: u,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // Quiet steel until it is used: dark bed, thin arrows at both ends saying where to get in.
      fragmentShader: `uniform float t,uso,lado,onde;uniform vec3 cor;varying vec2 u;void main(){float v=abs(u.y-.5)*2.;
        float x=u.x*34.;float seta=smoothstep(.16,.06,abs(fract((x-t*(uso>.5?lado*16.:0.)) + (uso>.5?lado:sign(u.x-.5)*-1.)*v*.42)-.5));
        float pontas=smoothstep(.26,.0,min(u.x,1.-u.x));float rastro=uso*smoothstep(.3,.0,(onde-u.x)*lado)*step(0.,(onde-u.x)*lado);
        float b=seta*max(mix(.10+.5*pontas,.35,uso),rastro);vec3 c=mix(vec3(.02,.03,.05),mix(cor,vec3(1.),rastro*.7),clamp(b+rastro*.4,0.,1.));
        gl_FragColor=vec4(c,.82*smoothstep(1.,.93,v));
        #include <colorspace_fragment>
      }`,
    }));
    luz.renderOrder = 2.2;
    this.grupo.add(luz);
    return { T, u, total };
  }

  ciclone(c, chao) {
    const [x, z, r] = [c.x * R * MM, c.y * R * MM, c.r * R * MM];
    const g = new RingGeometry(0.001, 1, 56, 6);
    const p = g.attributes.position;
    const plano = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const [a, b] = [p.getX(i), p.getY(i)];
      plano.set([a, b], i * 2);
      p.setXYZ(i, x + a * r, chao(x + a * r, z + b * r) + 0.005, z + b * r);
    }
    g.setAttribute('plano', new BufferAttribute(plano, 2));
    const u = { t: this.t, pronto: { value: 1 }, joga: { value: 0 }, cor: { value: new Color('#f3e4c8') } };
    const mat = (vertexShader, fragmentShader, mais) => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: u, vertexShader, fragmentShader, ...mais });
    const piso = new Mesh(g, mat('attribute vec2 plano;varying vec2 p;void main(){p=plano;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `uniform float t,pronto,joga;uniform vec3 cor;varying vec2 p;${RUIDO}
      void main(){float r=length(p),a=atan(p.y,p.x);float g=a*3.+7.*log(r+.12)-t*(2.+4.*pronto);float braco=smoothstep(.2,1.,sin(g)*.5+.5)*(.6+.5*n(vec2(a*4.+t,r*8.)));
        float aro=smoothstep(.05,.015,abs(r-.93));float cheio=step(fract(a/6.28318+.5),pronto); // the rim fills while it rests
        float b=braco*smoothstep(.95,.5,r)*mix(.18,.8,pronto)+aro*mix(.25,1.,cheio)+joga*smoothstep(1.,.3,r);
        gl_FragColor=vec4(mix(vec3(.17,.11,.055),cor,clamp(b,0.,1.)),clamp(.42*smoothstep(1.,.9,r)+b*.7,0.,.95));
        #include <colorspace_fragment>
      }`));
    piso.renderOrder = 2.2;
    const funil = new Mesh(new CylinderGeometry(1, 0.35, 1, 40, 12, true).translate(0, 0.5, 0), mat('varying vec2 u;uniform float t;void main(){u=uv;vec3 q=position;q.x+=.14*sin(t*3.+u.y*5.)*u.y;q.z+=.14*cos(t*2.6+u.y*5.)*u.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}', `uniform float t,pronto,joga;uniform vec3 cor;varying vec2 u;${RUIDO}
      void main(){float a=u.x*6.28318+u.y*3.-t*5.;float f=n(vec2(sin(a)*3.+u.y*5.,cos(a)*3.-t))*.6+n(vec2(sin(a)*9.,cos(a)*9.+u.y*14.-t*3.))*.4;
        gl_FragColor=vec4(cor,smoothstep(.42,.85,f)*smoothstep(1.,.3,u.y)*smoothstep(0.,.08,u.y)*(.05+.3*pronto+.8*joga));
        #include <colorspace_fragment>
      }`, { blending: AdditiveBlending }));
    funil.position.set(x, chao(x, z), z);
    funil.scale.set(r * 0.72, 0.13, r * 0.72);
    funil.renderOrder = 6;
    for (const m of [piso, funil]) { m.frustumCulled = false; this.grupo.add(m); }
    return { u, funil };
  }

  mover(state, dt) {
    this.t.value += dt;
    const E = state.extras;
    if (!E) return;
    this.trilhos.forEach(({ T, u, total }) => {
      const b = state.beys.find((x) => x.trilho?.T === T || (x.trilho && x.trilho.T.de === T.de));
      u.uso.value += ((b ? 1 : 0) - u.uso.value) * (1 - Math.exp(-dt * (b ? 30 : 4)));
      if (!b) return;
      u.lado.value = b.trilho.lado;
      const a = Math.atan2(b.y, b.x) - T.de;
      u.onde.value = (((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / total;
    });
    this.ciclones.forEach(({ u, funil }, i) => {
      const { falta } = E.ciclones[i];
      if (falta > (this.antes?.[i] ?? 0) + 1) u.joga.value = 1;
      u.joga.value = Math.max(0, u.joga.value - dt * 2.2);
      u.pronto.value = falta > 0 ? 0.9 * (1 - falta / 7) : 1;
      funil.scale.y = 0.13 + 0.3 * u.joga.value;
    });
    this.antes = E.ciclones.map((c) => c.falta);
  }

  dispose() {
    this.grupo.removeFromParent();
    this.grupo.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  }
}
