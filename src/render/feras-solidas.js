// The bit beasts in the flesh: the duel (D-204) and the supreme mode (D-205). In both the spirit turns solid, stands on the dish and
// is as large as the picture allows. Only reads state.duelo and state.suprema of the simulation.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { alturaDoPiso, FORMA_ARENA, MM } from '../content/arenas-3d.js';
import { ladoComLugar, sobreABorda } from '../game/camera-batalha.js';
import { DUELO } from '../sim/duelo.js';
import { SUPREMA } from '../sim/suprema.js';
import { ALTO, CeuDoDuelo } from './ceu-do-duelo.js';
import { encenar, lugarNaCena } from './coreografia.js';
import { GOLPES_DA_FERA, poseDoGolpe } from './golpe-da-fera.js';
import { NO_CEU, roteiroDoCeu } from './roteiro-do-ceu.js';
import { DEITADAS } from './voo-do-dragao.js';

const NO_DUELO = 0.84; // m: how tall each one is in the duel
const SUPREMO = 1.05; // m: and in the supreme mode
const AFASTA = 0.5; // m from the middle to each beast
const LENTE = 2; // m from the middle to the lens in the duel
const suave = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
const volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class FerasSolidas {
  // `piso(r)`: the floor of the place, with its rock (D-263).
  constructor(cena, altura, reduzido, piso = alturaDoPiso) {
    this.piso = (x, z) => piso(Math.min(FORMA_ARENA.raio, Math.hypot(x, z)));
    Object.assign(this, { cenaToda: cena, cena: null, altura, reduzido, duelo: 0, suprema: 0, eixo: 0 });
    this.marca = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, side: DoubleSide }));
    this.marca.geometry.setAttribute('position', new BufferAttribute(new Float32Array(8 * 65 * 3), 3));
    // From the outside in: dark edge, white ring, dark edge, and the red that fills it. One of them shows on any floor (O-66).
    const cores = [['#14060a', 0.85], ['#ffffff', 0.95], ['#14060a', 0.6], ['#ff2a1f', 0.5]];
    const tinta = new Float32Array(8 * 65 * 4);
    cores.forEach(([c, a], anel) => { const { r, g, b } = new Color(c); for (let j = 0; j < 130; j++) tinta.set([r, g, b, a], (anel * 130 + j) * 4); });
    this.marca.geometry.setAttribute('color', new BufferAttribute(tinta, 4));
    const indice = [];
    for (const anel of [0, 2, 4, 6]) for (let k = 0; k < 64; k++) { const a = anel * 65 + k; indice.push(a, a + 1, a + 65, a + 1, a + 66, a + 65); }
    this.marca.geometry.setIndex(indice);
    Object.assign(this.marca, { visible: false, frustumCulled: false, renderOrder: 9.5 });
    cena.add(this.marca);
  }

  get ativa() { return this.duelo > 0.02 || this.suprema > 0.02; }

  passar(state, dt) {
    const luta = state.phase === 'battle';
    const d = luta ? state.duelo : null;
    if (d && !this.havia) this.eixo = this.livre ? ladoComLugar(-d.ang, this.livre, LENTE + 0.35) : -d.ang; // the beasts face each other on one line, and the camera sees it from the side
    this.havia = Boolean(d);
    const vai = (de, liga) => (this.reduzido ? Number(liga) : liga ? Math.min(1, de + dt / 0.45) : Math.max(0, de - dt / 0.6));
    this.duelo = vai(this.duelo, d);
    this.suprema = vai(this.suprema, luta && state.suprema);
    if (d) this.meio = { x: d.x * MM, z: d.y * MM };
    this.tempo = (this.tempo ?? 0) + dt;
    this.soco = Math.max(0, (this.soco ?? 0) - dt * 3.2);
    const S = luta ? state.suprema : null;
    this.marcar(S, dt);
    this.cena = d?.etapa === 'ceu' && !this.reduzido ? roteiroDoCeu(d.t, { vence: d.vence, feras: this.donos.map((f) => f?.fera), aparou: d.defendeu === true, domina: d.domina }) : null;
    if (!this.cena) { this.ceu?.apagar(); return; }
    this.ceu ??= new CeuDoDuelo(this.cenaToda);
    const fera = this.donos[d.vence];
    this.ceu.mover(d.t, { vence: d.vence, curto: d.curto, cor: fera?.u.aura.value ?? '#fff', piso: (x, z) => { const p = this.noMundo([x, 0, z], 'arena'); return p.y - this.altura; }, lugar: this.cena.lugar, meio: this.meio, altura: this.altura, eixo: this.eixo }, this.cena.feras.map((f) => f.p));
  }

  // From the set of the script to the world.
  noMundo([x, y, z], lugar) {
    const [c, s] = [Math.cos(this.eixo), Math.sin(this.eixo)];
    const v = new Vector3(x * c + z * s, y, -x * s + z * c);
    if (lugar === 'ceu') { v.y += this.altura + ALTO; return v; }
    v.x += this.meio.x;
    v.z += this.meio.z;
    v.y += this.altura + this.piso(v.x, v.z);
    return v;
  }

  // The end of the duel (D-255): the script says everything.
  noCeu(d, i, e) {
    const { grupo, altura, porte } = e.f;
    const f = this.cena?.feras[i] ?? { p: [(i ? 1 : -1) * 0.5, 0, 0], olha: i ? -Math.PI / 2 : Math.PI / 2, inclina: 0, rola: 0, voa: 0, passo: 0, corre: 0, golpe: null, k: 0, deita: 0.55, guarda: d.defendeu ? 1 : 0, rugido: d.vence === i ? 0.8 : 0, apanha: d.vence === i ? 0 : 0.6 }; // less motion: they stay face to face
    const lugar = this.cena?.lugar ?? 'arena';
    const alto = lugar === 'ceu' ? NO_CEU : NO_DUELO * (1 + (d.vence === i && d.t > 1 ? 0.25 : 0)) * (1 - (f.some ?? 0));
    grupo.scale.setScalar(Math.max(0.001, alto / (porte ?? altura)));
    grupo.rotation.order = 'YXZ';
    grupo.rotation.set(f.inclina, f.olha + this.eixo, f.rola);
    grupo.position.copy(this.noMundo(f.p, lugar));
    if (lugar === 'ceu') grupo.position.sub(new Vector3(0, alto / 2, 0).applyEuler(grupo.rotation));
    e.guarda = f.guarda;
    e.apanha = f.apanha;
    e.fase = d.t * 13;
    return { deita: lugar === 'ceu' ? 1 : 0.55, rugido: f.rugido, golpe: f.golpe, k: f.k, mao: 1, voa: f.voa, guarda: f.guarda, apanha: f.apanha, corre: f.corre, passo: f.passo, fase: e.fase, olha: 0 };
  }

  /** The lens of the script, exactly: a cut is a cut. */
  lente(camera, olhar) {
    const { de, para, fov } = this.cena.lente;
    camera.position.copy(this.noMundo(de, this.cena.lugar));
    olhar.copy(this.noMundo(para, this.cena.lugar));
    camera.fov = fov;
  }

  // The lens jumps ahead on the contact and comes back.
  socar(forca) { if (!this.reduzido) this.soco = forca; }

  // Where the blow will fall: a ring of the size of the hit, and another one that closes on it until the moment.
  marcar(S) {
    const m = this.marca;
    m.visible = Boolean(S && (S.etapa === 'arma' || S.etapa === 'bate' || S.etapa === 'desce'));
    if (!m.visible) return;
    const desce = S.etapa === 'desce';
    const [cx, cz] = desce ? [S.x * MM, S.y * MM] : [S.alvo.x * MM, S.alvo.y * MM];
    const R = (desce ? SUPREMA.onda : SUPREMA.raio) * MM;
    const k = desce ? S.e / SUPREMA.desce : S.etapa === 'bate' ? 1 : S.e / SUPREMA.arma;
    const p = m.geometry.getAttribute('position');
    [R * 1.0, R * 1.05, R * 0.9, R, R * 0.86, R * 0.9, 0, R * 0.86 * Math.min(1, k)].forEach((r, i) => {
      for (let j = 0; j <= 64; j++) {
        const a = (j / 64) * Math.PI * 2;
        const [x, z] = [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
        p.setXYZ(i * 65 + j, x, this.altura + this.piso(x, z) + 0.012, z);
      }
    });
    p.needsUpdate = true;
    m.material.opacity = 0.7 + 0.3 * k;
  }

  // Puts one beast where it belongs. Returns the gesture, or null when it goes on as a spirit over its bey.
  mover(state, i, e, dt) {
    const S = state.phase === 'battle' ? state.suprema : null;
    const d = state.phase === 'battle' ? state.duelo : null;
    const quer = Number(Boolean(d) || S?.slot === i);
    e.solida = this.reduzido ? quer : Math.max(0, Math.min(1, (e.solida ?? 0) + (quer ? dt / 0.35 : -dt / 0.4)));
    e.f.solidificar?.(e.solida);
    e.luva = Math.max(0, (e.luva ?? 0) - dt * 2);
    if (d?.etapa === 'ceu') return this.noCeu(d, i, e);
    if (e.f.grupo.rotation.z) e.f.grupo.rotation.z = 0;
    if (d) return this.noDuelo(d, i, e, dt);
    if (S?.slot === i) return this.naSuprema(S, e, dt);
    e.tipoAgora = null;
    return null;
  }

  noDuelo(d, i, e, dt) {
    const { grupo, altura, fera } = e.f;
    const s = i ? 1 : -1;
    const [ux, uz] = [Math.cos(this.eixo), -Math.sin(this.eixo)]; // from the middle to the second one
    const lista = GOLPES_DA_FERA[e.nome ?? fera] ?? ['bote'];
    const cena = d.etapa === 'mostra' ? encenar(d.fez, d.ponto, d.t / DUELO.mostra) : null;
    const eu = cena?.[i];
    if (cena && d.troca !== e.trocaVista) { e.trocaVista = d.troca; e.vez = (e.vez ?? i) + 1; }
    const tipo = eu?.golpe > 0 && eu.golpe < 1 ? lista[(e.vez ?? 0) % lista.length] : null;
    const pose = poseDoGolpe(tipo ?? 'soco', tipo ? eu.golpe : 0);
    const entra = d.etapa === 'entra' ? 1 - suave(d.t / DUELO.entra) : 0;
    const corpoDe = (f) => (DEITADAS.has(f?.fera) ? 0.2 : 0) + Math.max(AFASTA, Math.min(0.72, 0.16 + ((f?.focinho ?? 0) * NO_DUELO) / (f?.porte ?? altura))); // the muzzles meet, and do not cross
    const onde = (j, f, g) => lugarNaCena(cena, j, [corpoDe(f) + 0.35 * entra, corpoDe(g) + 0.35 * entra], this.eixo).map((v, n) => v + (n ? this.meio.z : this.meio.x));
    const [x, z] = onde(i, e.f, this.donos?.[1 - i]);
    const [ox, oz] = onde(1 - i, this.donos?.[1 - i], e.f);
    const segue = eu?.segue ?? 1;
    const olho = Math.atan2(-s * ux, -s * uz);
    const giro = olho + volta(Math.atan2(ox - x, oz - z) - olho) * segue;
    const treme = this.reduzido ? 0 : (eu?.treme ?? 0) * 0.012 * Math.sin(this.tempo * 71 + i * 2);
    this.pousar(grupo, x + treme * ux, this.piso(x, z) + this.altura + pose.sobe + 0.2 * (eu?.cai ?? 0), z + treme * uz, giro + pose.gira, pose.inclina - 1.1 * (eu?.cai ?? 0), dt, 26);
    grupo.scale.setScalar(NO_DUELO / (e.f.porte ?? altura));
    e.guarda = (e.guarda ?? 0) + ((eu ? eu.guarda : d.etapa === 'escolhe' ? 0.35 : 0) - (e.guarda ?? 0)) * (1 - Math.exp(-14 * dt));
    e.apanha = eu?.apanha ?? Math.max(0, (e.apanha ?? 0) - dt * 2.2);
    const corre = Math.min(1, Math.abs((eu?.arco ?? 0) - (e.arcoAntes ?? 0)) / Math.max(1e-3, dt) / 2.5);
    e.arcoAntes = eu?.arco ?? 0;
    e.anda = (e.anda ?? 0) + (Math.max(entra > 0.05 ? 0.8 : 0, corre, 0.7 * (eu?.treme ?? 0)) - (e.anda ?? 0)) * (1 - Math.exp(-14 * dt));
    e.fase = (e.fase ?? 0) + dt * (4 + 8 * e.anda);
    return { deita: 0.55, rugido: d.etapa === 'entra' ? suave(d.t / 0.3) : Math.max(0, 0.7 * pose.avanca, 0.8 * (eu?.treme ?? 0)), golpe: tipo, k: tipo ? eu.golpe : 0, mao: e.vez % 2 ? 1 : -1, voa: pose.abre, guarda: e.guarda, apanha: e.apanha, corre: e.anda * 0.6, passo: e.anda, fase: e.fase, olha: 0 };
  }

  naSuprema(S, e, dt) {
    const { grupo, altura, fera } = e.f;
    const lista = GOLPES_DA_FERA[e.nome ?? fera] ?? ['bote'];
    const [x, z] = [S.x * MM, S.y * MM];
    const desce = S.etapa === 'desce' ? 1 - suave(S.e / SUPREMA.desce) : 0;
    if (S.golpes !== e.golpesVistos && S.etapa === 'arma') { e.golpesVistos = S.golpes; e.vez = (e.vez ?? 0) + 1; }
    const tipo = S.salta ? (lista.includes('bote') ? 'bote' : lista.includes('rasante') ? 'rasante' : lista[0]) : lista[(e.vez ?? 0) % lista.length];
    // The blow lands exactly when the simulation says: the pose is at 0.34 on the hit.
    const k = S.etapa === 'arma' ? 0.16 * (S.e / SUPREMA.arma) : S.etapa === 'bate' ? 0.16 + 0.18 * (S.e / SUPREMA.bate) : S.etapa === 'volta' ? 0.34 + 0.66 * Math.min(1, S.e / SUPREMA.volta) : 0;
    const pose = poseDoGolpe(tipo, k);
    const salto = S.salta && S.etapa === 'bate' ? 0.3 * Math.sin((Math.PI * S.e) / SUPREMA.bate) : 0;
    e.apanha = S.tonta > 0 ? 0.8 : Math.max(0, (e.apanha ?? 0) - dt * 2.6);
    this.pousar(grupo, x, this.altura + this.piso(x, z) + 1.9 * desce + pose.sobe + salto, z, Math.PI / 2 - S.ang + pose.gira, pose.inclina * 0.8, dt);
    grupo.scale.setScalar(SUPREMO / (e.f.porte ?? altura));
    e.corre = (e.corre ?? 0) + (S.corre - (e.corre ?? 0)) * (1 - Math.exp(-7 * dt));
    e.fase = (e.fase ?? 0) + dt * (4 + 7 * e.corre);
    const ruge = S.etapa === 'desce' ? suave((S.e - 0.5) / 0.3) : S.etapa === 'caca' && S.t > S.total - 0.6 ? 1 : 0;
    return { rugido: Math.max(ruge, 0.8 * pose.avanca, 0), golpe: k ? tipo : null, k, mao: (e.vez ?? 0) % 2 ? 1 : -1, voa: Math.max(desce, salto * 3, pose.abre), guarda: 0, apanha: e.apanha, corre: e.corre, passo: e.corre, fase: e.fase, olha: 0 };
  }

  pousar(grupo, x, y, z, giro, inclina, dt, firme = 16) {
    const k = this.reduzido ? 1 : 1 - Math.exp(-firme * dt);
    grupo.rotation.order = 'YXZ';
    grupo.position.lerp(new Vector3(x, y, z), k);
    grupo.rotation.y += volta(giro - grupo.rotation.y) * k;
    grupo.rotation.x += (inclina - grupo.rotation.x) * k;
  }

  // The lens: from the side in the duel, with both whole; behind and above in the supreme mode, where the player goes on driving.
  filmar(camera, olhar, q, state) {
    if (this.duelo > 0 && this.meio) {
      const w = suave(this.duelo);
      const [nx, nz] = [Math.sin(this.eixo), Math.cos(this.eixo)]; // from this side the beast of the player 1 is always on the left, as its name
      // All or nothing (D-223): the lens closes in while they choose, and opens for the jump (O-120).
      this.tudo = (this.tudo ?? 0) + (Number(Boolean(state.duelo?.tudo) && state.duelo.etapa === 'escolhe') - (this.tudo ?? 0)) * (this.reduzido ? 0 : 0.045);
      const longe = LENTE - 0.42 * this.tudo;
      camera.position.lerp(new Vector3(this.meio.x + nx * longe, this.altura + 1.02 - 0.2 * this.tudo, this.meio.z + nz * longe), w); // over the tall rim of the shop (O-114)
      olhar.lerp(new Vector3(this.meio.x, this.altura + 0.3, this.meio.z), w); // a little low: the panel of the choice is under them
      // On the way in and out it goes over the rim: at the height of the beys the whole picture was the wall.
      camera.position.y = Math.max(camera.position.y, this.altura + sobreABorda(Math.hypot(camera.position.x, camera.position.z) / FORMA_ARENA.raio));
      q.fov += (45 - 5 * (this.soco ?? 0) ** 2 - q.fov) * w;
    }
    const S = state.suprema;
    if (S) this.alvo = { x: S.x * MM, z: S.y * MM };
    if (this.suprema > 0 && this.alvo && !this.duelo) {
      const w = suave(this.suprema);
      const dir = new Vector3(camera.position.x - olhar.x, 0, camera.position.z - olhar.z).normalize();
      const o = state.beys[S ? 1 - S.slot : 0];
      this.centro ??= new Vector3();
      this.centro.lerp(new Vector3((this.alvo.x + o.x * MM) * 0.4, 0, (this.alvo.z + o.y * MM) * 0.4), 0.06);
      camera.position.lerp(new Vector3(this.centro.x * 0.5 + dir.x * 2.5, this.altura + 1.55, this.centro.z * 0.5 + dir.z * 2.5), w);
      olhar.lerp(new Vector3(this.centro.x, this.altura + 0.3, this.centro.z), w);
      q.fov += (50 - q.fov) * w;
    }
    return Math.max(this.duelo, this.suprema);
  }

  dispose() {
    this.ceu?.dispose();
    this.marca.removeFromParent();
    this.marca.geometry.dispose();
    this.marca.material.dispose();
  }
}
