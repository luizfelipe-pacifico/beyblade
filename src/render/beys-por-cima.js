// The beys are never lost under the beasts (D-244). Nothing is taken away: with the beasts and the powers already drawn, the beys are
// drawn once more over them, only where the dish does not cover them. A ring in the colour of each player says which one is which, with a
// size it never goes under, however far the lens is.
import { AlwaysDepth, Color, DoubleSide, EqualStencilFunc, LessEqualDepth, Mesh, MeshBasicMaterial, PlaneGeometry, ReplaceStencilOp, ShaderMaterial, Vector3 } from 'three';

export const POR_CIMA = {
  aro: 1.75, // times the radius of the bey
  minimo: 0.034, // of the half height of the picture: the smallest ring
  cresce: 0.4, de: 1.3, ate: 2.8, // the bey itself is drawn up to 40% larger, from 1.3 to 2.8 m of the lens
};
export const CORES_DOS_JOGADORES = ['#ff5a4f', '#4fa8ff']; // the same of the bars of life
const suave = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

/** How much larger the bey is drawn from this far (m). Next to the lens it is itself. */
export const tamanhoDaBey = (longe) => 1 + POR_CIMA.cresce * suave((longe - POR_CIMA.de) / (POR_CIMA.ate - POR_CIMA.de));
/** Radius of the ring, in meters: `meia` is half of the height of the picture at that distance. */
export const raioDoAro = (r, meia) => Math.max(r * POR_CIMA.aro, meia * POR_CIMA.minimo);

export class BeysPorCima {
  constructor(scene) {
    this.scene = scene;
    this.pecas = [];
    // Where a bey is seen, what came over it in depth no longer counts.
    this.limpa = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      transparent: true, colorWrite: false, depthWrite: true, depthFunc: AlwaysDepth, stencilWrite: true, stencilRef: 1, stencilFunc: EqualStencilFunc,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    }));
    Object.assign(this.limpa, { frustumCulled: false, renderOrder: 41 });
    scene.add(this.limpa);
    this.aros = CORES_DOS_JOGADORES.map((cor) => {
      const o = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, side: DoubleSide, uniforms: { cor: { value: new Color(cor) }, v: { value: 0 }, fino: { value: 0.02 } },
        vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        // A dark breath behind the bey, a bright line in the colour of the player and a dark one around it: it reads on any light.
        fragmentShader: `uniform vec3 cor;uniform float v,fino;varying vec2 p;void main(){float r=length(p);
          float escuro=.5*smoothstep(.86,.3,r);float linha=smoothstep(fino*2.2,fino,abs(r-.84));float volta=.75*smoothstep(fino*4.5,fino*2.,abs(r-.84));
          float a=max(max(escuro,volta),linha);gl_FragColor=vec4(mix(vec3(.01,.015,.04),mix(cor,vec3(1.),.25),linha),a*v);
          #include <colorspace_fragment>
        }`,
      }));
      Object.assign(o, { frustumCulled: false, renderOrder: 40, visible: false });
      scene.add(o);
      return o;
    });
  }

  vestir(corpos) {
    this.pecas = [];
    this.corpos = corpos;
    for (const { giro } of corpos) {
      const malhas = [];
      giro.traverse((o) => { if (o.isMesh) malhas.push(o); });
      for (const o of malhas) {
        const marca = new Mesh(o.geometry, new MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthFunc: LessEqualDepth, side: o.material.side, stencilWrite: true, stencilRef: 1, stencilZPass: ReplaceStencilOp }));
        marca.renderOrder = -5; // after everything solid, before everything that shines
        const m = o.material.clone();
        Object.assign(m, { transparent: true, stencilWrite: true, stencilRef: 1, stencilFunc: EqualStencilFunc });
        const copia = new Mesh(o.geometry, m);
        copia.renderOrder = 42;
        copia.onBeforeRender = () => { m.emissiveIntensity = o.material.emissiveIntensity; };
        for (const x of [marca, copia]) { x.frustumCulled = false; x.userData.porCima = true; o.add(x); this.pecas.push(x); }
      }
    }
    this.ligar(this.ligado ?? false);
  }

  ligar(sim) {
    if (sim === this.ligado && this.pecas[0]?.visible === sim) return;
    this.ligado = sim;
    for (const x of this.pecas) x.visible = sim;
    this.limpa.visible = sim;
  }

  /** beys: [{ pos, normal, r (m), ativa }]; quanto: 0 to 1, how much the rings show. */
  mover(camera, beys, quanto) {
    this.v = quanto;
    beys.forEach((b, i) => {
      const o = this.aros[i];
      o.visible = quanto > 0.02 && b.ativa;
      if (!o.visible) return;
      const longe = camera.position.distanceTo(b.pos);
      const r = raioDoAro(b.r, longe * Math.tan((camera.fov * Math.PI) / 360));
      o.position.copy(b.pos).addScaledVector(b.normal, 0.012);
      o.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), b.normal.clone().lerp(camera.position.clone().sub(b.pos).normalize(), 0.45).normalize()); // half on the floor, half to the lens
      o.scale.setScalar(r);
      o.material.uniforms.v.value = quanto;
      o.material.uniforms.fino.value = Math.min(0.1, 0.035 * Math.max(1, (longe * Math.tan((camera.fov * Math.PI) / 360) * 0.05) / r)); // from far the line gets thicker, or it vanished
    });
  }

  dispose() {
    for (const x of [this.limpa, ...this.aros]) { x.removeFromParent(); x.geometry.dispose(); x.material.dispose(); }
    for (const x of this.pecas) x.material.dispose();
  }
}

// The window of the beys: while the lens is far, showing the whole beasts, a small picture stays with the two on the floor.
export const JANELA = { largura: 0.21, altura: 0.23, direita: 0.018, topo: 0.4, longe: 2.05, fov: 34 };

/** Opens when the bey is far from the lens, and closes a little closer, so it does not blink on the limit. */
export const passarJanela = (j, longe, dt) => {
  const quer = longe > (j > 0.5 ? JANELA.longe - 0.3 : JANELA.longe);
  return Math.min(1, Math.max(0, j + (quer ? dt / 0.18 : -dt / 0.18)));
};

/** Where its camera stays: above and in front, close enough for the two to fill it. */
export function lenteDaJanela(a, b, az, aspecto) {
  const meio = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const lado = Math.abs(dx * Math.cos(az) - dz * Math.sin(az));
  const fundo = Math.abs(dx * Math.sin(az) + dz * Math.cos(az));
  const meia = Math.tan((JANELA.fov * Math.PI) / 360);
  const d = Math.max(0.42, (lado / 2 + 0.13) / (meia * aspecto), (fundo * 0.86 * 0.5 + 0.11) / meia);
  return { de: { x: meio.x + Math.sin(az) * d * 0.5, y: d * 0.866, z: meio.z + Math.cos(az) * d * 0.5 }, para: meio };
}
