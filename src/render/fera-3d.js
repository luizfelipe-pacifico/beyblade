// A bit beast on a canvas (D-095): solid or as a spirit, breathing and swaying, with its energy rising around it.
// It only draws what it is told; the screen decides (app/design-system/feras-3d).
import {
  AdditiveBlending, BackSide, Box3, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial,
  ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Points, Scene, ShaderMaterial, ShadowMaterial, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { criarPelo } from './pelo.js';
import { VISTAS_FERA } from '../content/feras-3d.js';

const DPR_MAX = 1.5;
const FAGULHAS = 160;

// The sway grows with the height, so the feet or the coil stay on the floor and the mane follows late.
const BALANCO = `
  vec3 mundoP=(modelMatrix*vec4(transformed,1.)).xyz;
  float alt=clamp(mundoP.y/2.,0.,1.2), longe=length(mundoP.xz);
  vec3 vai=vec3(sin(t*1.1-alt*1.6-longe*1.4),sin(t*2.2)*.25,cos(t*.9-alt*1.3-longe*1.2))*(.012+.035*alt*alt+.03*longe*alt)*mexe;
  transformed+=(inverse(mat3(modelMatrix))*vai);`;

export class Fera3D {
  constructor(canvas, aura) {
    this.canvas = canvas;
    this.u = { t: { value: 0 }, mexe: { value: 1 }, espirito: { value: 0 }, anime: { value: 0 }, aura: { value: new Color(aura) } };
    const r = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer = r;
    r.toneMapping = ACESFilmicToneMapping;
    r.toneMappingExposure = 0.95;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_MAX));
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(28, 1, 0.05, 40);
    this.controles = new OrbitControls(this.camera, canvas);
    Object.assign(this.controles, { enableDamping: true, enablePan: false, minDistance: 0.8, maxDistance: 9, autoRotateSpeed: 1.6 });
    const sol = new DirectionalLight('#fff0dc', 2.7);
    sol.position.set(-2.5, 4, 3.2);
    sol.castShadow = true;
    sol.shadow.mapSize.set(3072, 3072);
    Object.assign(sol.shadow.camera, { left: -2.7, right: 2.7, top: 2.9, bottom: -2.1, near: 0.5, far: 11 });
    sol.shadow.bias = -0.0008;
    sol.shadow.normalBias = 0.01;
    sol.shadow.radius = 5;
    this.recorte = new DirectionalLight(new Color(aura).lerp(new Color('#ffffff'), 0.45), 3.2);
    this.recorte.position.set(2.5, 2, -3.5);
    this.scene.add(sol, this.recorte, new HemisphereLight('#dfe9ff', '#3a3d4c', 0.5));
    const pmrem = new PMREMGenerator(r);
    this.ambiente = pmrem.fromScene(new RoomEnvironment(), 0.03);
    pmrem.dispose();
    this.scene.environment = this.ambiente.texture;
    this.scene.environmentIntensity = 0.42;
    const sombra = new Mesh(new CircleGeometry(2.4, 64), new ShadowMaterial({ opacity: 0.35 }));
    sombra.rotation.x = -Math.PI / 2;
    sombra.receiveShadow = true;
    this.brilhoChao = new Mesh(new CircleGeometry(1.5, 64), this.materialChao());
    this.brilhoChao.rotation.x = -Math.PI / 2;
    this.brilhoChao.position.y = 0.004;
    this.scene.add(sombra, this.brilhoChao, this.fagulhas());
    this.fera = new Group();
    this.scene.add(this.fera);
    this.estado = { aparencia: 'solida', animar: true, girar: false };
    this.quadro = this.quadro.bind(this);
  }

  materialChao() {
    return new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: this.u,
      vertexShader: 'varying vec2 p;void main(){p=position.xy/1.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float t,espirito;uniform vec3 aura;varying vec2 p;void main(){float r=length(p);float o=smoothstep(.06,.0,abs(r-.62-.05*sin(t*1.7)))+smoothstep(1.,.1,r)*.35;gl_FragColor=vec4(aura,o*(.22+.55*espirito));}',
    });
  }

  fagulhas() {
    const g = new BufferGeometry();
    const s = new Float32Array(FAGULHAS * 3).map((_, i) => Math.abs((Math.sin(i * 127.1) * 43758.5453) % 1));
    g.setAttribute('position', new BufferAttribute(s, 3));
    this.pontos = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: this.u,
      vertexShader: 'uniform float t;varying float v;void main(){float f=fract(position.y+t*(.10+.12*position.z));float a=position.x*6.283+t*.5+f*2.;float r=.45+.55*position.z;vec4 m=modelViewMatrix*vec4(cos(a)*r,f*2.2,sin(a)*r,1.);v=sin(f*3.1416);gl_PointSize=(3.+7.*position.x)*v*(5./-m.z);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform vec3 aura;uniform float espirito;varying float v;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(aura,vec3(1.),smoothstep(.5,0.,d)),smoothstep(1.,.1,d)*v*(.25+.65*espirito));}',
    }));
    this.pontos.frustumCulled = false;
    return this.pontos;
  }

  async carregar(url) {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    if (this.fim) return;
    this.triangulos = 0;
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false; // the sway leaves the original box
      this.triangulos += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
      for (const t of [o.material.map, o.material.normalMap, o.material.roughnessMap]) if (t) t.anisotropy = 8;
      if (o.material.alphaTest > 0) o.material.alphaToCoverage = true; // feather and hair edges, smoothed by the antialias
      this.preparar(o.material);
    });
    this.fera.add(gltf.scene);
    gltf.scene.updateMatrixWorld(true);
    const peles = [];
    gltf.scene.traverse((o) => { if (o.isMesh && o.geometry.getAttribute('_pelo')) peles.push(o); });
    this.pelos = peles.map((o) => { const p = criarPelo(o, (m, extra) => this.preparar(m, extra)); if (p) o.add(p); return p; }).filter(Boolean);
    this.contornar(gltf.scene);
    this.altura = new Box3().setFromObject(gltf.scene).max.y;
    this.rosto = null;
    gltf.scene.traverse((o) => { if (o.userData.rosto) this.rosto = new Vector3(...o.userData.rosto); });
    this.vista('tresquartos', true);
    this.ultimo = performance.now();
    this.quadro();
  }

  // Ink line of the anime: the same shape a little fatter, in dark blue, seen from inside.
  contornar(cena) {
    this.tinta = new MeshBasicMaterial({ color: '#0b0d1c', side: BackSide });
    this.tinta.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float t,mexe;attribute vec4 color;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>${BALANCO}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec2 fora=normalize((projectionMatrix*vec4(normalMatrix*normal,0.)).xy+1e-6);
          gl_Position.xy+=fora*.0042*color.a*min(gl_Position.w,3.6);
          gl_Position.z+=.0006*gl_Position.w; // behind thin claws and folds, so the line stays on the outside
`);
    };
    this.linhas = [];
    const malhas = [];
    cena.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !['boca', 'olhos'].includes(o.material.name)) malhas.push(o); });
    for (const o of malhas) {
      const l = new Mesh(o.geometry, this.tinta);
      l.frustumCulled = false;
      o.add(l);
      this.linhas.push(l);
    }
  }

  // `extra`: more shader, before the sway (the fur grows first, then moves with the body).
  preparar(m, extra) {
    m.customProgramCacheKey = () => (extra ? 'pelo' : 'fera');
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float t,mexe;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>${BALANCO}`);
      // Spirit: the shape stays readable (its own light inside) and the outline burns in the aura colour.
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float espirito,anime;uniform vec3 aura;\nvoid main() {')
        .replace('#include <opaque_fragment>', `float beira=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.2);
          // Two flat tones and a hard highlight, from the light the surface really gets (cast shadow included).
          float luz=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.004);
          float claro=smoothstep(.50,.54,luz);
          vec3 chapa=diffuseColor.rgb*mix(vec3(.46,.48,.66),vec3(1.12),claro)+smoothstep(.30,.34,dot(reflectedLight.directSpecular,vec3(.333)))*.35+totalEmissiveRadiance;
          outgoingLight=mix(outgoingLight,chapa,anime);
          outgoingLight+=aura*beira*(.05*(1.-anime)+1.5*espirito);
          outgoingLight=mix(outgoingLight,outgoingLight*.75+aura*.16,espirito);
          #include <opaque_fragment>`);
      extra?.(s);
    };
  }

  mudar(novo) {
    this.estado = { ...this.estado, ...novo };
    this.controles.autoRotate = this.estado.girar;
  }

  vista(nome, ja = false) {
    if (!this.altura) return;
    const { az, el, perto = 1 } = VISTAS_FERA[nome];
    const [a, e] = [MathUtils.degToRad(az), MathUtils.degToRad(el)];
    this.olhar = perto < 1 && this.rosto ? this.rosto.clone() : new Vector3(0, this.altura * (perto < 1 ? 0.82 : 0.5), 0);
    this.destino = new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(this.altura * 2.5 * perto).add(this.olhar);
    if (ja) {
      this.camera.position.copy(this.destino);
      this.controles.target.copy(this.olhar);
      this.destino = null;
    }
  }

  quadro(agora = performance.now()) {
    if (this.fim) return;
    this.id = requestAnimationFrame(this.quadro);
    const dt = Math.min(0.05, Math.max(0, (agora - this.ultimo) / 1000));
    this.ultimo = agora;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w && h && (this.w !== w || this.h !== h)) {
      [this.w, this.h] = [w, h];
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    const k = 1 - Math.exp(-6 * dt);
    this.u.t.value += dt;
    this.u.mexe.value += ((this.estado.animar ? 1 : 0) - this.u.mexe.value) * k;
    this.u.espirito.value += ((this.estado.aparencia === 'espirito' ? 1 : 0) - this.u.espirito.value) * k;
    this.u.anime.value = this.estado.aparencia === 'anime' ? 1 : 0;
    for (const l of this.linhas) l.visible = this.estado.aparencia === 'anime';
    for (const p of this.pelos) p.visible = this.estado.aparencia !== 'anime';
    if (this.destino) {
      this.camera.position.lerp(this.destino, k);
      this.controles.target.lerp(this.olhar, k);
      if (this.camera.position.distanceTo(this.destino) < 0.01) this.destino = null;
    }
    this.controles.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.fim = true;
    cancelAnimationFrame(this.id);
    this.controles.dispose();
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) { for (const v of Object.values(o.material)) v?.isTexture && v.dispose(); o.material.dispose(); }
    });
    this.ambiente.dispose();
    this.renderer.dispose();
  }
}
