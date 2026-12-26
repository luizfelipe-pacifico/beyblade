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

/** Triangles of the head at rest, by material: [{ material, pontos: [Vector3 x3], ossos }]. */
export async function cabecaDoModelo(arquivo) {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const raiz = (await io.read(arquivo)).getRoot();
  const partes = [];
  for (const no of raiz.listNodes().filter((n) => n.getMesh() && n.getSkin())) {
    const juntas = no.getSkin().listJoints();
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
        if (tri.every((v) => daCabeca(v.osso))) partes.push({ material, tri });
      }
    }
  }
  return partes;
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
  const sobrancelha = extremos(vs(de('raspado')).filter((v) => v.osso.startsWith('face_sobrancelha')), 'y').reduce((a, b) => a + b) / 2;
  const [dentro, fora] = extremos(vs(de('contorno', 'palpebra', 'olho')).filter((v) => v.x > 0 && Math.abs(v.y - olhos) < (fim - meio) * 0.75), 'x');
  const canto = extremos(labios, 'x');
  const desce = olhos - queixo;
  return {
    linha_dos_olhos: (topo - olhos) / (topo - queixo),
    nariz: (olhos - nariz) / desce,
    boca: (olhos - boca) / desce,
    tercos: (sobrancelha - nariz) / (nariz - queixo),
    altura: desce / rosto,
    olho: (fora - dentro) / rosto,
    entre_olhos: (2 * dentro) / (fora - dentro),
    largura_boca: (canto[1] - canto[0]) / rosto,
    maxilar: largura(pele, boca) / rosto,
    queixo: largura(pele, (boca + queixo) / 2) / rosto,
  };
}

/** Against the drawing of the character when it was measured, against the canon otherwise. */
export function compararRosto(medidas, referencia = {}) {
  return Object.entries(MEDIDAS).map(([chave, { nome, canone, folga }]) => {
    const alvo = referencia[chave] ?? canone;
    const difere = medidas[chave] - alvo;
    // The canon is the average person: the anime draws bigger eyes on purpose, so it only informs.
    return { chave, nome, valor: medidas[chave], alvo, canone, difere, doAnime: chave in referencia, destoa: chave in referencia && Math.abs(difere) > folga };
  });
}
