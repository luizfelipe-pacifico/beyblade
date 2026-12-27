// What a hit leaves on the bey (D-256), as particles that the spin throws off: tongues of fire pulled by the turn, smoke, drops in a
// ring, chips of ice, dust and short arcs of lightning; and the metal, red while it is hot. One single draw call, in meters.
// Reads bey.residuo and bey.quente of the simulation; the randomness is only of the picture.
import { AddEquation, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial } from 'three';
import { MM } from '../content/arenas-3d.js';

const MAXIMO = 260;
const QUAL = { chama: 0, fumaca: 1, gota: 2, lasca: 3, po: 4, arco: 5, brasa: 6 };
const COR = {
  fogo: [1, 0.42, 0.08], 'fogo-negro': [0.62, 0.22, 1], agua: [0.62, 0.84, 1], gelo: [0.78, 0.95, 1], nevasca: [0.88, 0.96, 1], raio: [0.62, 1, 0.55], 'raio-negro': [0.7, 0.42, 1], terra: [0.62, 0.45, 0.28],
  vapor: [0.93, 0.95, 0.98], fumaca: [0.16, 0.15, 0.16], quente: [1, 0.2, 0.05], faisca: [1, 0.8, 0.45],
};
// by the residue: what leaves, how many per second, s of life, size (× radius), how much of the turn it takes, up (m/s), weight (m/s²)
const SOLTA = {
  fogo: { q: 'chama', n: 74, vida: [0.18, 0.34], tam: [0.8, 1.25], leva: 0.28, sobe: 0.26, peso: -0.5 },
  agua: { q: 'gota', n: 95, vida: [0.22, 0.42], tam: [0.1, 0.24], leva: 1, sobe: 0.24, peso: 2.4 },
  gelo: { q: 'lasca', n: 34, vida: [0.25, 0.5], tam: [0.14, 0.34], leva: 0.7, sobe: 0.3, peso: 2.4 },
  raio: { q: 'arco', n: 22, vida: [0.05, 0.09], tam: [1.5, 2.3], leva: 0, sobe: 0, peso: 0 },
  po: { q: 'po', n: 44, vida: [0.35, 0.7], tam: [0.5, 0.95], leva: 0.55, sobe: 0.12, peso: 0.3 },
};
// What each mixture throws at once: [kind, how many, colour, life, size, speed, up, weight].
const ESTOURO = {
  vapor: [['fumaca', 20, 'vapor', 0.9, 1.1, 0.3, 0.34, -0.1]],
  racha: [['lasca', 18, 'gelo', 0.5, 0.24, 0.85, 0.5, 2.4], ['fumaca', 10, 'vapor', 0.7, 0.9, 0.28, 0.25, -0.1]],
  choque: [['arco', 6, 'raio', 0.12, 2.6, 0, 0, 0], ['gota', 16, 'agua', 0.4, 0.16, 0.9, 0.5, 2.4]],
  congela: [['lasca', 14, 'gelo', 0.45, 0.2, 0.5, 0.4, 2.4], ['fumaca', 6, 'vapor', 0.7, 0.8, 0.18, 0.05, 0]],
  lama: [['gota', 18, 'terra', 0.45, 0.26, 0.6, 0.4, 2.6]],
  vidro: [['lasca', 16, 'faisca', 0.5, 0.16, 0.9, 0.5, 2.4]],
  plasma: [['arco', 5, 'raio', 0.12, 2.7, 0, 0, 0], ['chama', 12, 'fogo', 0.28, 1, 0.5, 0.3, -0.4]],
  atica: [['chama', 18, 'fogo', 0.34, 1.15, 0.65, 0.35, -0.5], ['brasa', 14, 'faisca', 0.6, 0.1, 0.9, 0.6, 0.6]],
  crosta: [['po', 10, 'terra', 0.6, 0.6, 0.35, 0.15, 0.3], ['lasca', 8, 'gelo', 0.4, 0.2, 0.5, 0.4, 2.4]],
  estilhaca: [['lasca', 24, 'gelo', 0.55, 0.26, 1.1, 0.6, 2.4], ['arco', 3, 'raio', 0.1, 2.2, 0, 0, 0]],
  sopra: [['fumaca', 8, 'vapor', 0.45, 0.8, 0.9, 0.1, 0]],
  nevasca: [['fumaca', 12, 'vapor', 0.7, 0.9, 0.7, 0.15, 0], ['lasca', 8, 'gelo', 0.4, 0.14, 0.9, 0.3, 1.5]],
  fagulha: [['brasa', 18, 'faisca', 0.5, 0.1, 1, 0.5, 1.2], ['po', 6, 'terra', 0.5, 0.5, 0.4, 0.1, 0.3]],
};
export { ESTOURO, SOLTA };
const entre = ([a, b]) => a + (b - a) * Math.random();

export class Residuos3D {
  constructor(cena, chao) {
    this.chao = chao;
    this.soltas = Array.from({ length: MAXIMO }, () => ({ vida: 0 }));
    const base = new PlaneGeometry(2, 2);
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', base.getAttribute('position'));
    g.setIndex(base.getIndex());
    this.a = Object.fromEntries([['onde', 4], ['cor', 4], ['modo', 3]].map(([n, k]) => { const x = new InstancedBufferAttribute(new Float32Array((MAXIMO + 2) * k), k).setUsage(DynamicDrawUsage); g.setAttribute(n, x); return [n, x]; }));
    this.u = { t: { value: 0 } };
    // Premultiplied: what shines adds light, what is matter covers. One material for both.
    this.malha = new Mesh(g, new ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, toneMapped: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 onde,cor;attribute vec3 modo;varying vec2 p;varying vec4 c;varying vec3 m;
        void main(){p=position.xy;c=cor;m=modo;float s=sin(modo.z),k=cos(modo.z);vec2 q=mat2(k,s,-s,k)*position.xy;
          if(modo.x<.5)q.y*=1.35;vec4 v=modelViewMatrix*vec4(onde.xyz,1.);v.xy+=q*onde.w;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float t;varying vec2 p;varying vec4 c;varying vec3 m;
        float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
        float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){float r=length(p),k=m.y,a=0.,luz=0.;vec3 q=c.rgb;
          if(m.x<.5){ // fire: hot heart, torn edge
            float f=n(p*2.6+vec2(m.z*7.,-t*9.))*.6+n(p*5.4+vec2(0.,-t*15.))*.4;float o=smoothstep(.0,.5,1.-r-k*.5-f*.55);
            q=mix(c.rgb*vec3(.8,.5,.6),mix(c.rgb,vec3(1.,.9,.55),.6),smoothstep(.35,1.,o)*(1.-.6*k));a=o*c.a;luz=.72;
          }else if(m.x<1.5||(m.x>3.5&&m.x<4.5)){ // smoke, steam and dust
            float f=n(p*2.+vec2(m.z*9.,t*.8))*.6+n(p*4.6+m.z)*.4;a=smoothstep(.0,.6,1.-r-f*.5)*c.a;q*=.72+.4*f+.12*p.y;luz=1.;
          }else if(m.x<2.5){a=smoothstep(1.,.55,r)*c.a;q=mix(q*.62,vec3(1.),smoothstep(.5,.0,length(p-vec2(-.25,.3))));luz=.75;
          }else if(m.x<3.5){float d=abs(p.x)*1.7+abs(p.y);a=step(d,1.)*c.a;q*=.62+.5*step(0.,p.x+p.y*.3);luz=.9; // a chip, two faces
          }else if(m.x<5.5){ // an arc around the metal
            float an=atan(p.y,p.x);float z=.56+.17*(n(vec2(an*3.2,floor(t*30.)+m.z*5.))-.5)+.09*(n(vec2(an*11.,floor(t*30.)))-.5);float d=abs(r-z);
            float abre=smoothstep(.2,.55,n(vec2(an*1.3+m.z,m.z*3.)));a=(smoothstep(.055,.0,d)+.28*smoothstep(.2,.0,d))*abre*c.a;q=mix(q,vec3(1.),smoothstep(.045,.0,d)*.85);luz=.05;
          }else if(m.x<6.5){a=smoothstep(1.,.1,r)*c.a;luz=0.;
          }else{a=pow(max(0.,1.-r),1.6)*c.a;luz=.0;} // the heat of the metal
          if(a<.004)discard;gl_FragColor=vec4(q*a,a*luz);}` }));
    Object.assign(this.malha, { frustumCulled: false, renderOrder: 43 }); // over the bey that is drawn over the rest: the fire is on it
    cena.add(this.malha);
  }

  soltar(p, v, qual, cor, vida, tam, peso, alfa = 1, preso = -1) {
    const s = this.soltas.find((x) => x.vida <= 0);
    if (s) Object.assign(s, { p, v, qual: QUAL[qual], cor: COR[cor], vida, dura: vida, tam, peso, alfa, preso, giro: Math.random() * 6.28, gira: (Math.random() - 0.5) * (qual === 'lasca' ? 16 : 3) });
  }

  // From the rim, along the turn.
  daBeira(c, b, { q, vida, tam, leva, sobe, peso }, cor, forca = 1, alfa = 1) {
    const a = Math.random() * Math.PI * 2;
    const r = b.r * MM;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    const roda = (0.25 + 0.75 * b.spin) * leva * 0.85 * (b.dir ?? 1);
    const preso = q === 'arco';
    // The fire and the arcs go with the bey, and the wind of the run bends them; what is loose stays behind.
    const vai = preso || q === 'chama';
    const junto = vai ? -0.35 * Math.min(1, 0.45 / (Math.hypot(b.vx, b.vy) * MM + 0.01)) : 0.55; // the tongue stays near, however fast the bey runs
    const de = vai ? { x: 0, y: 0, z: 0 } : c;
    this.soltar([de.x + (preso ? 0 : x * r * 0.75), de.y + (preso ? 0 : r * 0.2), de.z + (preso ? 0 : z * r * 0.75)],
      [-z * roda + x * roda * 0.35 + b.vx * MM * junto, sobe * (0.6 + 0.8 * Math.random()), x * roda + z * roda * 0.35 + b.vy * MM * junto], q, cor, entre(vida), entre(tam) * r * (0.6 + 0.4 * forca), peso, alfa, vai ? b.slot : -1);
  }

  mover(state, centros, t, dt) {
    this.u.t.value = t;
    const luta = state.phase === 'battle';
    this.visto ??= -1;
    if (luta && state.tick !== this.visto) {
      this.visto = state.tick;
      for (const e of state.events) if (e.type === 'residuoMistura') this.estourar(e, state.beys[e.slot], centros[e.slot]);
    }
    let n = 0;
    const { onde: lugar, cor, modo } = this.a;
    const poe = (p, tam, c, a, qual, k, giro) => { if (n >= MAXIMO + 2) return; lugar.setXYZW(n, ...p, tam); cor.setXYZW(n, ...c, a); modo.setXYZ(n++, qual, k, giro); };
    state.beys.forEach((b, i) => {
      const c = centros[i];
      if (!luta || b.state !== 'active' || !c) return;
      const r = b.residuo;
      const quente = b.quente ?? 0;
      if (quente > 0.05) poe([c.x, c.y + 0.002, c.z], b.r * MM * 1.35, COR.quente, 0.9 * quente, 9, 0, 0);
      const cada = (nome, quantos, faz) => { this[nome] ??= [0, 0]; this[nome][i] += quantos * dt; while (this[nome][i] >= 1) { this[nome][i]--; faz(); } };
      if (r) { const S = SOLTA[r.tipo]; cada('sai', S.n * (0.35 + 0.65 * r.q), () => this.daBeira(c, b, S, r.el, r.q, r.tipo === 'fogo' ? 0.9 : 0.85)); }
      // The fire that goes out leaves smoke, in an open spiral.
      if ((r?.tipo === 'fogo' && r.q < 0.4) || (!r && quente > 0.35)) cada('fuma', 9, () => this.daBeira(c, b, { q: 'fumaca', vida: [0.7, 1.2], tam: [0.6, 1], leva: 0.22, sobe: 0.2, peso: -0.08 }, 'fumaca', 1, 0.34));
      if (r?.tipo === 'fogo') cada('voa', 12, () => this.daBeira(c, b, { q: 'brasa', vida: [0.3, 0.6], tam: [0.05, 0.11], leva: 0.9, sobe: 0.4, peso: 0.7 }, r.el === 'fogo' ? 'faisca' : r.el));
    });
    for (const s of this.soltas) {
      if (s.vida <= 0) continue;
      s.vida -= dt;
      if (s.vida <= 0) continue;
      const k = 1 - s.vida / s.dura;
      s.v[1] -= s.peso * dt;
      const freia = Math.exp(-(s.qual === QUAL.fumaca || s.qual === QUAL.po ? 3.2 : 0.8) * dt);
      s.v[0] *= freia; s.v[2] *= freia;
      for (let j = 0; j < 3; j++) s.p[j] += s.v[j] * dt;
      const c = s.preso < 0 ? null : centros[s.preso];
      const onde = c ? [c.x + s.p[0], c.y + s.p[1], c.z + s.p[2]] : s.p;
      const piso = c ? -9 : this.chao(s.p[0], s.p[2]) + 0.001;
      if (s.p[1] < piso) { s.p[1] = piso; s.v[1] = Math.abs(s.v[1]) * (s.qual === QUAL.lasca ? 0.4 : 0); }
      s.giro += s.gira * dt;
      const nuvem = s.qual === QUAL.fumaca || s.qual === QUAL.po;
      poe(onde, s.tam * (nuvem ? 0.5 + 1.1 * k : s.qual === QUAL.chama ? 1 - 0.45 * k : 1), s.cor, s.alfa * (nuvem ? Math.min(1, k * 8) * (1 - k) : Math.min(1, 2.2 * (1 - k))), s.qual, k, s.qual === QUAL.chama ? Math.sin(s.giro) * 0.5 : s.giro);
    }
    this.malha.geometry.instanceCount = n;
    for (const x of Object.values(this.a)) x.needsUpdate = true;
  }

  estourar(e, b, c) {
    if (!c) return;
    const r = b.r * MM;
    for (const [q, quantos, cor, vida, tam, vel, sobe, peso] of ESTOURO[e.nome] ?? []) for (let i = 0; i < quantos; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = vel * (0.4 + 0.8 * Math.random());
      this.soltar([c.x + Math.cos(a) * r * 0.7, c.y + r * 0.3, c.z + Math.sin(a) * r * 0.7], [Math.cos(a) * v + b.vx * MM * 0.7, sobe * (0.4 + Math.random()), Math.sin(a) * v + b.vy * MM * 0.7], q, cor, vida * (0.7 + 0.6 * Math.random()), tam * r * (0.7 + 0.6 * Math.random()), peso, q === 'fumaca' ? 0.6 : 0.95);
    }
  }

  dispose() {
    this.malha.removeFromParent();
    this.malha.geometry.dispose();
    this.malha.material.dispose();
  }
}
