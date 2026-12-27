// The place suffers too (D-233): the end of a duel knocks over a loose piece of the scenery (a rock, a block of ice, a
// vase) and it stays on the ground until the end of the match. The scenery comes joined by material, so each piece is found as an
// island of the mesh. Only the picture: no rule reads it.
import { BufferAttribute, Matrix4, Quaternion, Raycaster, Vector3 } from 'three';

// Materials that are a thing by themselves, not a floor, a wall or a crowd.
export const SOLTOS = /^amb_(rocha|pedra|gelo_bloco|cristal|caixa_v)$/;
export const QUEDA = { longe: 7.2, alto: [0.38, 4.8], largo: [0.3, 1.9], treme: 0.16, cai: 0.95, vai: 1.42 }; // m; s; rad

/** Splits a triangle list into islands: lists of vertices that touch each other. Vertices in the same place count as one. */
export function ilhas(posicoes, indice) {
  const n = posicoes.length / 3;
  const pai = new Int32Array(n).map((_, i) => i);
  const raiz = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
  const lugar = new Map();
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(posicoes[i * 3] * 500)},${Math.round(posicoes[i * 3 + 1] * 500)},${Math.round(posicoes[i * 3 + 2] * 500)}`;
    if (lugar.has(k)) pai[raiz(i)] = raiz(lugar.get(k)); else lugar.set(k, i);
  }
  const total = indice ? indice.length : n;
  for (let i = 0; i < total; i += 3) {
    const [a, b, c] = indice ? [indice[i], indice[i + 1], indice[i + 2]] : [i, i + 1, i + 2];
    pai[raiz(b)] = raiz(a); pai[raiz(c)] = raiz(a);
  }
  const grupos = new Map();
  for (let i = 0; i < n; i++) { const r = raiz(i); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(i); }
  return [...grupos.values()];
}

/** How far a piece has turned `t` seconds after the blow: it trembles, falls faster and faster and settles with a small bounce. */
export function tombo(t) {
  const { treme, cai, vai } = QUEDA;
  if (t < treme) return 0.035 * Math.sin(t * 90) * (t / treme);
  const k = (t - treme) / cai;
  if (k < 1) return vai * k ** 2.4;
  return vai * (1 - 0.07 * Math.max(0, Math.sin(Math.min(1, (k - 1) / 0.35) * Math.PI)));
}

const caixaDe = (p, lista) => {
  const c = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const i of lista) for (let e = 0; e < 3; e++) { const v = p[i * 3 + e]; if (v < c.min[e]) c.min[e] = v; if (v > c.max[e]) c.max[e] = v; }
  return c;
};

export class CenarioQueCai {
  constructor(arena, chao = 0) {
    this.arena = arena;
    this.pecas = [];
    this.caindo = [];
    arena.updateMatrixWorld(true);
    const partes = [];
    arena.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !/^amb_/.test(o.name)) return;
      const solto = SOLTOS.test(o.name);
      if (!solto && !/^amb_(musgo|neve|queda)$/.test(o.name)) return; // what may be standing on a piece goes with it
      const p = o.geometry.getAttribute('position');
      const v = new Vector3();
      const mundo = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(mundo, i * 3);
      for (const lista of ilhas(mundo, o.geometry.index?.array ?? null)) partes.push({ o, solto, mundo, lista, caixa: caixaDe(mundo, lista) });
    });
    for (const x of partes) {
      if (!x.solto) continue;
      const { min, max } = x.caixa;
      const [cx, cz] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
      const longe = Math.hypot(cx, cz);
      const alto = max[1] - min[1];
      const largo = Math.max(max[0] - min[0], max[2] - min[2]);
      if (longe > QUEDA.longe || alto < QUEDA.alto[0] || alto > QUEDA.alto[1] || largo < QUEDA.largo[0] || largo > QUEDA.largo[1] || min[1] > chao + 0.5) continue;
      const junto = partes.filter((y) => y !== x && y.caixa.min[0] > min[0] - 0.12 && y.caixa.max[0] < max[0] + 0.12 && y.caixa.min[2] > min[2] - 0.12 && y.caixa.max[2] < max[2] + 0.12 && y.caixa.min[1] > min[1] - 0.2);
      const borda = 0.42 * Math.min(max[0] - min[0], max[2] - min[2]);
      if (junto.some((y) => /queda/.test(y.o.name))) continue; // the waterfall came down with its rock, as a pane of glass (O-132)
      this.pecas.push({ nome: x.o.name, partes: [x, ...junto], alto, borda, base: Math.max(chao, min[1]), centro: new Vector3(cx, (min[1] + max[1]) / 2, cz) });
    }
  }

  // The two ways this piece can fall: to one side or the other of the picture (away from the lens nobody would see it), and always
  // further from the dish. `evitar`: who must not be under it. Returns [[room in meters, direction]].
  lados(p, evitar) {
    const fora = new Vector3(p.centro.x, 0, p.centro.z).normalize();
    return [1, -1].map((s) => {
      const dir = new Vector3(-fora.z * s, 0, fora.x * s).addScaledVector(fora, 0.3).normalize();
      let livre = 2;
      for (const k of [0.35, 0.7, 1]) {
        const [x, z] = [p.centro.x + dir.x * p.alto * k, p.centro.z + dir.z * p.alto * k];
        for (const o of this.pecas) if (o !== p && !o.caiu) livre = Math.min(livre, Math.hypot(o.centro.x - x, o.centro.z - z));
        for (const o of evitar) if (Math.hypot(o.x - x, o.z - z) < 0.75) livre = -1;
      }
      return [livre, dir];
    });
  }

  // Nothing of the scenery stands before it: a rock behind the others fell and nobody saw.
  // With `dir`, half way down: standing it was seen, but it fell behind its neighbour.
  aparece(p, lente, dir = null) {
    const alvo = dir ? p.centro.clone().addScaledVector(dir, 0.5 * p.alto).setY(p.base + 0.5 * p.alto) : p.centro.clone().setY(p.centro.y + 0.2 * p.alto);
    const longe = lente.distanceTo(alvo);
    const raio = new Raycaster(lente.clone(), alvo.sub(lente).normalize(), 0.05, longe);
    const bate = raio.intersectObject(this.arena, true).find((x) => x.object.visible);
    return !bate || bate.distance > longe - p.borda * 3;
  }

  // Whether somebody stands between the lens and the fall.
  naFrente(quem, lente, p, dir) {
    const [bx, bz] = [quem.x - lente.x, quem.z - lente.z];
    return [0, 0.5, 1].some((f) => {
      const [ax, az] = [p.centro.x + dir.x * f * p.alto - lente.x, p.centro.z + dir.z * f * p.alto - lente.z];
      const k = (ax * bx + az * bz) / (ax * ax + az * az);
      return k > 0 && k < 1.1 && Math.hypot(bx - ax * k, bz - az * k) < 0.45;
    });
  }

  // The best piece: tall, with room to fall and in sight. `tomada(p, dir)`: from where the shot of the fall is filmed; without it,
  // the piece has to be in the picture already. Returns it, or null when there is none.
  derrubar(camera, evitar = [], tomada = null) {
    const v = new Vector3();
    let melhor = [Infinity, null, null];
    for (const p of this.pecas) if (!p.caiu) for (const [livre, dir] of this.lados(p, evitar)) {
      if (livre < 0.35) continue; // it would go through its neighbour
      const lente = tomada ? tomada(p, dir) : camera.position;
      let custo; // how much the lens turns to film it, or how far from the middle it is
      if (tomada) custo = v.copy(lente).setY(0).angleTo(new Vector3(camera.position.x, 0, camera.position.z)) / 2;
      else {
        v.copy(p.centro).project(camera);
        if (v.z > 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 1.1) continue;
        custo = 0.5 * Math.abs(v.x);
      }
      if (tomada && evitar.some((o) => this.naFrente(o, lente, p, dir))) custo += 2; // a blader would cover the fall
      const nota = custo - 0.8 * Math.min(2.5, p.alto) - 0.4 * livre;
      if (nota >= melhor[0] || !this.aparece(p, lente) || (tomada && !this.aparece(p, lente, dir))) continue;
      melhor = [nota, p, dir];
    }
    const [, p, dir] = melhor;
    if (!p) return null;
    Object.assign(p, { caiu: true, dir, eixo: new Vector3(dir.z, 0, -dir.x), pe: new Vector3(p.centro.x + dir.x * p.borda, p.base, p.centro.z + dir.z * p.borda) });
    this.caindo.push({ p, t: 0 });
    p.partes = p.partes.filter((x) => !x.usada); // two neighbours may share a stone
    for (const x of p.partes) this.soltar(x);
    return p;
  }

  // The first time a mesh moves, its places become plain numbers: they came packed.
  soltar(x) {
    x.usada = true;
    const g = x.o.geometry;
    for (const nome of ['position', 'normal']) {
      const a = g.getAttribute(nome);
      if (!a || (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute)) continue;
      const s = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) { s[i * 3] = a.getX(i); s[i * 3 + 1] = a.getY(i); s[i * 3 + 2] = a.getZ(i); }
      g.setAttribute(nome, new BufferAttribute(s, 3));
    }
    const n = g.getAttribute('normal');
    x.normais = n ? x.lista.map((i) => new Vector3().fromBufferAttribute(n, i)) : null;
    x.o.frustumCulled = false;
  }

  // Returns the pieces that hit the ground in this frame.
  mover(dt, reduzido) {
    const bateu = [];
    this.caindo = this.caindo.filter((c) => {
      const antes = c.t;
      c.t = reduzido ? 9 : c.t + dt;
      const fim = QUEDA.treme + QUEDA.cai;
      if (antes < fim && c.t >= fim) bateu.push(c.p);
      const gira = new Quaternion().setFromAxisAngle(c.p.eixo, tombo(c.t));
      const v = new Vector3();
      for (const x of c.p.partes) {
        const volta = new Matrix4().copy(x.o.matrixWorld).invert();
        const semGiro = new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(x.o.matrixWorld));
        const local = semGiro.clone().invert().multiply(gira).multiply(semGiro);
        const [p, n] = [x.o.geometry.getAttribute('position'), x.o.geometry.getAttribute('normal')];
        x.lista.forEach((i, k) => {
          v.fromArray(x.mundo, i * 3).sub(c.p.pe).applyQuaternion(gira).add(c.p.pe).applyMatrix4(volta);
          p.setXYZ(i, v.x, v.y, v.z);
          if (x.normais) { v.copy(x.normais[k]).applyQuaternion(local); n.setXYZ(i, v.x, v.y, v.z); }
        });
        p.needsUpdate = true;
        if (n) n.needsUpdate = true;
      }
      return c.t < fim + 0.8;
    });
    return bateu;
  }
}
