// Face proportions in the terms of drawing (thirds, five eyes, eye line), read from the .glb itself (D-117).
// A reviewer sees "short chin" and cannot say how much; here each distance is a share of another one.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Vector3 } from 'three';

// `canone`: Loomis head (3.5 units: 0.5 crown, then three equal thirds) and the rule of the five eyes.
// `folga`: how far from the target still reads as the same face.
export const MEDIDAS = {
  linha_dos_olhos: { nome: 'Linha dos olhos (do topo do crânio ao queixo)', canone: 0.5, folga: 0.06 },
  nariz: { nome: 'Nariz (dos olhos ao queixo)', canone: 0.43, folga: 0.06 },
  boca: { nome: 'Boca (dos olhos ao queixo)', canone: 0.62, folga: 0.05 },
  tercos: { nome: 'Terço do meio / terço de baixo (sobrancelha, nariz, queixo)', canone: 1, folga: 0.25 },
  altura: { nome: 'Olhos ao queixo / largura do rosto', canone: 0.7, folga: 0.05 },
  olho: { nome: 'Largura de um olho / largura do rosto', canone: 0.2, folga: 0.04 },
  entre_olhos: { nome: 'Espaço entre os olhos / largura de um olho', canone: 1, folga: 0.15 },
  largura_boca: { nome: 'Largura da boca / largura do rosto', canone: 0.38, folga: 0.05 },
  maxilar: { nome: 'Rosto na altura da boca / largura do rosto', canone: 0.75, folga: 0.06 },
  queixo: { nome: 'Rosto entre a boca e o queixo / largura do rosto', canone: 0.5, folga: 0.07 },
};

const daCabeca = (osso) => osso === 'head' || osso.startsWith('face_');
const extremos = (vs, eixo) => vs.reduce(([a, b], v) => [Math.min(a, v[eixo]), Math.max(b, v[eixo])], [Infinity, -Infinity]);

// The body in widths of the face: it is what the art shows, whatever the size of the picture.
export const MEDIDAS_CORPO = {
  corpo: { nome: 'Queixo ao chão / largura do rosto', folga: 0.35 },
  ombros: { nome: 'Ombros / largura do rosto', folga: 0.2 },
  cintura: { nome: 'Cintura / peito', folga: 0.06 },
  pernas: { nome: 'Quadril ao chão / queixo ao chão', folga: 0.04 },
};

/** Triangles of the whole model at rest and its joints: { partes: [{ material, tri }], juntas: { osso: Vector3 } }. */
export async function lerModelo(arquivo) {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const raiz = (await io.read(arquivo)).getRoot();
  const partes = [];
  const lugares = {};
  for (const no of raiz.listNodes().filter((n) => n.getMesh() && n.getSkin())) {
    const juntas = no.getSkin().listJoints();
    for (const j of juntas) lugares[j.getName()] = new Vector3().setFromMatrixPosition(new Matrix4().fromArray(j.getWorldMatrix()));
    const inversas = no.getSkin().getInverseBindMatrices();
    const matrizes = juntas.map((j, i) => new Matrix4().fromArray(j.getWorldMatrix()).multiply(new Matrix4().fromArray(inversas.getElement(i, []))));
    for (const p of no.getMesh().listPrimitives()) {
      const [pos, ju, pe] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map((a) => p.getAttribute(a));
      const pontos = Array.from({ length: pos.getCount() }, (_, i) => {
        const v = new Vector3(...pos.getElement(i, []));
        const [j, w] = [ju.getElement(i, []), pe.getElement(i, [])];
        const r = new Vector3();
        j.forEach((k, n) => w[n] && r.addScaledVector(v.clone().applyMatrix4(matrizes[k]), w[n]));
        return Object.assign(r, { osso: juntas[j[w.indexOf(Math.max(...w))]].getName() });
      });
      const ind = p.getIndices()?.getArray() ?? pontos.map((_, i) => i);
      const material = p.getMaterial().getName();
      for (let i = 0; i < ind.length; i += 3) {
        const tri = [pontos[ind[i]], pontos[ind[i + 1]], pontos[ind[i + 2]]];
        partes.push({ material, tri });
      }
    }
  }
  return { partes, juntas: lugares };
}

export const cabecaDe = ({ partes }) => partes.filter(({ tri }) => tri.every((v) => daCabeca(v.osso)));
export const cabecaDoModelo = async (arquivo) => cabecaDe(await lerModelo(arquivo));

/** Only the piece that holds the chin: an ear is another piece, and its lobe comes down to the height of the mouth. */
function pecaDoQueixo(tris) {
  const dono = new Map();
  const achar = (k) => { while (dono.get(k) !== k) { dono.set(k, dono.get(dono.get(k))); k = dono.get(k); } return k; };
  const chave = (v) => `${Math.round(v.x * 5e3)},${Math.round(v.y * 5e3)},${Math.round(v.z * 5e3)}`;
  let baixo = null;
  for (const { tri } of tris) {
    const ks = tri.map(chave);
    for (const k of ks) if (!dono.has(k)) dono.set(k, k);
    for (const k of ks.slice(1)) dono.set(achar(k), achar(ks[0]));
    for (const v of tri) if (!baixo || v.y < baixo.y) baixo = v;
  }
  const peca = achar(chave(baixo));
  return tris.filter(({ tri }) => achar(chave(tri[0])) === peca);
}

/** Half-open slice of the skin at a height: the widest |x| times two. */
function largura(tris, y) {
  let maior = 0;
  for (const { tri } of tris) {
    for (let i = 0; i < 3; i++) {
      const [a, b] = [tri[i], tri[(i + 1) % 3]];
      if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) maior = Math.max(maior, Math.abs(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y)));
    }
  }
  return maior * 2;
}

export function medirRosto(partes) {
  const de = (...m) => partes.filter((p) => m.includes(p.material));
  const vs = (tris) => tris.flatMap((p) => p.tri);
  const pele = de('pele', 'pele_sombra');
  const iris = vs(de('olho'));
  if (!iris.length) throw new Error('modelo sem olho separado');
  const [meio, fim] = extremos(iris, 'y');
  const olhos = (meio + fim) / 2;
  // A mark on the forehead may be drawn in the same color as the lips (the scar of Daichi).
  const labios = vs(de('boca').filter((p) => p.tri.every((v) => v.y < olhos)));
  if (!labios.length) throw new Error('modelo sem boca separada');
  const queixo = extremos(vs(pele), 'y')[0];
  const topo = extremos(vs(de('raspado', 'pele')), 'y')[1];
  const boca = extremos(labios, 'y').reduce((a, b) => a + b) / 2;
  const rosto = largura(de('raspado'), olhos + 0.02 * (topo - queixo)); // the scalp ends at the face: the ears stay out
// The nose is the one drawn on the face, as in the drawing: the tip of the relief sits higher.
  const risco = vs(de('pele_sombra')).filter((v) => Math.abs(v.x) < rosto * 0.09 && v.y < olhos && v.y > boca + (olhos - boca) * 0.1);
  if (!risco.length) throw new Error('modelo sem o traço do nariz');
  const nariz = extremos(risco, 'y').reduce((a, b) => a + b) / 2;
  const riscos = vs(de('raspado', 'sobrancelha')).filter((v) => v.osso.startsWith('face_sobrancelha')); // empty: `rosto.sobrancelha: false`
  const sobrancelha = extremos(riscos, 'y').reduce((a, b) => a + b) / 2;
  const [dentro, fora] = extremos(vs(de('contorno', 'palpebra', 'olho')).filter((v) => v.x > 0 && Math.abs(v.y - olhos) < (fim - meio) * 0.75), 'x');
  const canto = extremos(labios, 'x');
  const face = pecaDoQueixo(de('pele'));
  const desce = olhos - queixo;
  return {
    linha_dos_olhos: (topo - olhos) / (topo - queixo),
    nariz: (olhos - nariz) / desce,
    boca: (olhos - boca) / desce,
    ...(riscos.length && { tercos: (sobrancelha - nariz) / (nariz - queixo) }),
    altura: desce / rosto,
    olho: (fora - dentro) / rosto,
    entre_olhos: (2 * dentro) / (fora - dentro),
    largura_boca: (canto[1] - canto[0]) / rosto,
    maxilar: largura(face, boca) / rosto,
    queixo: largura(face, (boca + queixo) / 2) / rosto,
  };
}

/** Depth (z) of the triangles crossed by the line of sight at (x, y), seen from the front. */
function cortes(tris, x, y) {
  const saida = [];
  for (const { tri: [p, q, s] } of tris) {
    const d = (q.x - p.x) * (s.y - p.y) - (s.x - p.x) * (q.y - p.y);
    if (Math.abs(d) < 1e-12) continue;
    const i = ((x - p.x) * (s.y - p.y) - (s.x - p.x) * (y - p.y)) / d;
    const j = ((q.x - p.x) * (y - p.y) - (x - p.x) * (q.y - p.y)) / d;
    if (i >= 0 && j >= 0 && i + j <= 1) saida.push(p.z + (q.z - p.z) * i + (s.z - p.z) * j);
  }
  return saida;
}

/** Layers of the head (D-122): skin, then brow, then hair. Share of the brow drawn over a lock that should cover it.
 * Takes the whole model: the loose locks have bones of their own and are not part of `cabecaDe`. */
export function sobrancelhaSobreCabelo(partes) {
  const sobrancelha = partes.filter(({ tri }) => tri.every((v) => v.osso.startsWith('face_sobrancelha')));
  const cabelo = partes.filter((p) => p.material.startsWith('cabelo'));
  const pele = partes.filter((p) => p.material === 'pele');
  let [total, sobre] = [0, 0];
  for (const { tri: [a, b, c] } of sobrancelha) {
    for (const [u, v] of [[0.33, 0.33], [0.1, 0.1], [0.8, 0.1], [0.1, 0.8]]) {
      const [x, y, z] = ['x', 'y', 'z'].map((e) => a[e] + (b[e] - a[e]) * u + (c[e] - a[e]) * v);
      total += 1;
      const mechas = cortes(cabelo, x, y);
      if (mechas.some((h) => h > z)) continue; // covered, as it should be
      const rosto = Math.max(-Infinity, ...cortes(pele, x, y));
      if (rosto < z && mechas.some((h) => h > rosto)) sobre += 1;
    }
  }
  return total ? sobre / total : 0;
}

/** Only for the bare body (`--corpo`): clothes hide the shoulder and the waist. */
export function medirCorpo({ partes, juntas }) {
  const cabeca = cabecaDe({ partes });
  const pele = vsDe(cabeca, 'pele');
  const queixo = extremos(pele, 'y')[0];
  const topo = extremos(pele.concat(vsDe(cabeca, 'raspado')), 'y')[1];
  const olhos = extremos(vsDe(cabeca, 'olho'), 'y').reduce((a, b) => a + b) / 2;
  const rosto = largura(cabeca.filter((p) => p.material === 'raspado'), olhos + 0.02 * (topo - queixo));
  const corpo = partes.filter((p) => p.material === 'pele');
  const chao = extremos(vsDe(corpo, 'pele'), 'y')[0];
  const [ombro, cotovelo] = [juntas.upperarm_l, juntas.lowerarm_l];
  const eixo = cotovelo.clone().sub(ombro);
  const deltoide = vsDe(corpo, 'pele').filter((v) => v.osso === 'upperarm_l').map((v) => new Vector3(v.x, v.y, v.z).sub(ombro))
    .map((d) => ({ t: d.dot(eixo) / eixo.lengthSq(), d })).filter(({ t }) => t > 0.1 && t < 0.35)
    .map(({ t, d }) => d.sub(eixo.clone().multiplyScalar(t)).length());
  const tronco = corpo.filter(({ tri }) => tri.every((v) => /^(spine|pelvis)/.test(v.osso)));
  const entre = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => largura(tronco, a + ((b - a) * i) / n)).filter((l) => l > rosto * 0.5);
  const [baixo, alto] = extremos(vsDe(tronco, 'pele'), 'y');
  const altura = queixo - chao;
  return {
    corpo: altura / rosto,
    ombros: (2 * (Math.abs(ombro.x) + deltoide.reduce((a, b) => a + b, 0) / deltoide.length)) / rosto,
    cintura: Math.min(...entre(baixo + 0.02, baixo + (alto - baixo) * 0.45)) / Math.max(...entre(baixo + (alto - baixo) * 0.45, baixo + (alto - baixo) * 0.8)),
    pernas: (juntas.thigh_l.y - chao) / altura,
  };
}
const vsDe = (partes, material) => partes.filter((p) => p.material === material).flatMap((p) => p.tri);

/** Against the drawing of the character when it was measured, against the canon otherwise. */
export function compararRosto(medidas, referencia = {}, regua = MEDIDAS) {
  return Object.entries(regua).filter(([chave]) => chave in medidas).map(([chave, { nome, canone, folga }]) => {
    const alvo = referencia[chave] ?? canone;
    const difere = medidas[chave] - alvo;
    // The canon is the average person: the anime draws bigger eyes on purpose, so it only informs.
    return { chave, nome, valor: medidas[chave], alvo, canone, difere, doAnime: chave in referencia, destoa: chave in referencia && Math.abs(difere) > folga };
  });
}
