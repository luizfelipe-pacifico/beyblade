// The skeleton of each bit beast (D-203): bones where the sculpture has its joints, and how much of each bone every vertex follows.
// Pure. Joints in the axes of the sculpture (Blender: x, y back, z up); `ossosDa` gives them in the axes of the model (y up, z ahead).
export const MAX_OSSOS = 40;

const graus = Math.PI / 180;
const osso = (n, p, a, b, r) => ({ n, p, a, b, r });
// A chain of bones through the points: nome1, nome2...
const fio = (nome, pai, pontos, r0, r1) => pontos.slice(1).map((b, i) => osso(`${nome}${i + 1}`, i ? `${nome}${i}` : pai, pontos[i], b, r0 + ((r1 - r0) * i) / Math.max(1, pontos.length - 2)));
// A limb of one side with one name per joint.
const membro = (nomes, pai, pontos, raios) => nomes.map((n, i) => osso(n, i ? nomes[i - 1] : pai, pontos[i], pontos[i + 1], raios[i]));
const lado = (x) => (x < 0 ? 'E' : 'D');
const pares = (f) => [-1, 1].flatMap(f);
// Head from its centre, how much it looks down (degrees) and its size: skull and lower jaw.
const cabeca = (pai, c, desce, e, { r = 0.13, bico = 0.24 } = {}) => {
  const [co, se] = [Math.cos(desce * graus), Math.sin(desce * graus)];
  const H = (f, u) => [c[0], c[1] - (co * f + se * u) * e, c[2] + (-se * f + co * u) * e];
  return [osso('cabeca', pai, H(-0.05, 0.02), H(bico, 0.03), r * e), osso('mandibula', 'cabeca', H(0.02, -0.07), H(bico * 0.92, -0.135), 0.042 * e)];
};
const PATA_F = ['bracoX', 'antebracoX', 'maoX'];
const PATA_T = ['coxaX', 'canelaX', 'tarsoX', 'peX'];
const PERNA = ['coxaX', 'canelaX', 'peX'];
const ASA = ['asa1X', 'asa2X', 'asa3X'];
const N = (nomes, x) => nomes.map((n) => n.replace('X', lado(x)));
const asas = (o, k, topo, pon, pai = 'peito', r = 0.09) => pares((x) => membro(N(ASA, x), pai, [o, k, topo, pon].map(([a, b, c]) => [x * a, b, c]), [r, r, r]));

const felino = ({ anca, meio, peito, nuca, cab, frente, tras, cauda, giro = 0.21, asa = null }) => [
  osso('raiz', null, anca, meio, giro), osso('peito', 'raiz', meio, peito, giro * 1.1), osso('pescoco', 'peito', peito, nuca, giro * 0.75), ...cab,
  ...pares((x) => membro(N(PATA_F, x), 'peito', frente(x), [0.14, 0.1, 0.12])), ...pares((x) => membro(N(PATA_T, x), 'raiz', tras(x), [0.16, 0.09, 0.055, 0.09])), ...(asa ? asas(...asa) : []), ...cauda,
];

const ave = ({ base, meio, alto, nuca, cab, asa, perna, cauda, rabo }) => [
  osso('raiz', null, base, meio, 0.16), osso('peito', 'raiz', meio, alto, 0.17), osso('pescoco', 'peito', alto, nuca, 0.09), ...cab,
  ...asas(...asa), ...pares((x) => membro(N(PERNA, x), 'raiz', perna.map(([a, b, c]) => [x * a, b, c]), [0.12, 0.05, 0.1])), ...fio('cauda', 'raiz', cauda, ...rabo),
];

const DRANZER = {
  rosto: [0, -0.16, 1.8],
  ossos: ave({
    base: [0, 0.24, 0.74], meio: [0, 0.01, 1.08], alto: [0, 0.02, 1.42], nuca: [0, -0.04, 1.78], cab: cabeca('pescoco', [0, -0.08, 1.82], 14, 1, { bico: 0.28 }),
    asa: [[0.13, 0.05, 1.34], [0.4, 0.2, 1.4], [0.56, 0.12, 1.86], [0.66, 0.08, 2.02]], perna: [[0.11, 0.04, 0.9], [0.2, -0.12, 0.6], [0.2, 0.06, 0.3], [0.22, -0.1, 0.05]],
    cauda: [[0, 0.32, 0.68], [0.32, 0.52, 0.52], [0.78, 0.6, 0.74], [0.9, 0.6, 1.3], [0.52, 0.56, 1.82], [-0.06, 0.52, 2], [-0.7, 0.46, 1.6]], rabo: [0.09, 0.09],
  }),
};

export const ESQUELETOS = {
  driger: { rosto: [0, -0.86, 0.8], ossos: felino({
    asa: [[0.365, -0.21, 1.07], [0.465, -0.17, 1.29], [0.53, -0.09, 1.53], [0.72, 0.09, 2.05], 'peito', 0.06], // the great gold blades of the shoulders (O-62)
    anca: [0, 0.7, 0.82], meio: [0, 0.12, 0.88], peito: [0, -0.44, 0.9], nuca: [0, -0.74, 0.85], cab: cabeca('pescoco', [0, -0.78, 0.84], 12, 1.32),
    frente: (x) => (x < 0 ? [[-0.19, -0.2, 0.86], [-0.29, -0.34, 0.56], [-0.35, -0.62, 0.28], [-0.37, -0.88, 0.08]] : [[0.19, -0.18, 0.86], [0.28, -0.06, 0.54], [0.3, -0.2, 0.27], [0.31, -0.4, 0.08]]),
    tras: (x) => { const d = -0.1 * x; return [[x * 0.15, 0.62 + d * 0.3, 0.8], [x * 0.24, 0.42 + d, 0.5], [x * 0.27, 0.74 + d, 0.32], [x * 0.28, 0.68 + d, 0.15], [x * 0.29, 0.5 + d, 0.06]]; },
    cauda: fio('cauda', 'raiz', [[0, 0.82, 0.78], [0.05, 1.02, 0.82], [0.16, 1.18, 1], [0.24, 1.18, 1.28], [0.16, 1.08, 1.52], [-0.1, 0.92, 1.5]], 0.07, 0.05),
  }) },
  galeon: { rosto: [0, -0.9, 0.92], ossos: felino({
    anca: [0, 0.72, 0.92], meio: [0, 0.14, 0.95], peito: [0, -0.46, 0.96], nuca: [0, -0.74, 0.93], cab: cabeca('pescoco', [0, -0.8, 0.94], 10, 1.38),
    frente: (x) => (x < 0 ? [[-0.19, -0.22, 0.9], [-0.29, -0.32, 0.58], [-0.34, -0.56, 0.29], [-0.36, -0.82, 0.08]] : [[0.19, -0.2, 0.9], [0.29, -0.1, 0.57], [0.32, -0.26, 0.28], [0.33, -0.48, 0.08]]),
    tras: (x) => { const d = 0.1 * x; return [[x * 0.15, 0.64 + d * 0.3, 0.86], [x * 0.24, 0.42 + d, 0.54], [x * 0.26, 0.76 + d, 0.33], [x * 0.27, 0.7 + d, 0.15], [x * 0.28, 0.52 + d, 0.06]]; },
    cauda: fio('cauda', 'raiz', [[0, 0.86, 0.88], [0.1, 1.06, 0.96], [0.3, 1.24, 0.86], [0.48, 1.28, 0.6], [0.62, 1.16, 0.38], [0.8, 0.98, 0.32]], 0.05, 0.035),
  }) },
  wolborg: { rosto: [0, -0.78, 1.62], ossos: felino({
    asa: [[0.13, -0.06, 1.2], [0.27, 0.07, 1.37], [0.46, 0.25, 1.61], [0.79, 0.56, 2.02], 'peito', 0.06],
    giro: 0.19, anca: [0, 0.62, 0.96], meio: [0, 0.08, 0.97], peito: [0, -0.36, 1.12], nuca: [0, -0.58, 1.48], cab: cabeca('pescoco', [0, -0.66, 1.62], -16, 1.12, { bico: 0.34 }),
    frente: (x) => (x < 0 ? [[-0.16, -0.22, 0.98], [-0.22, -0.24, 0.7], [-0.23, -0.52, 0.62], [-0.23, -0.62, 0.42]] : [[0.16, -0.2, 0.98], [0.22, -0.12, 0.66], [0.23, -0.2, 0.34], [0.24, -0.33, 0.07]]),
    tras: (x) => { const d = -0.1 * x + 0.02; return [[x * 0.12, 0.6 + d * 0.3, 0.92], [x * 0.18, 0.42 + d, 0.6], [x * 0.2, 0.74 + d, 0.36], [x * 0.21, 0.69 + d, 0.16], [x * 0.22, 0.54 + d, 0.06]]; },
    cauda: fio('cauda', 'raiz', [[0, 0.76, 0.92], [-0.06, 0.98, 0.74], [-0.22, 1.18, 0.68], [-0.42, 1.26, 0.84], [-0.52, 1.1, 1.18]], 0.1, 0.08),
  }) },
  zeus: { rosto: [0, -0.52, 2], ossos: [
    osso('raiz', null, [0, 0.8, 1.05], [0, 0.2, 1.01], 0.21), osso('garupa', 'raiz', [0, 0.2, 1.01], [0, -0.2, 1.03], 0.21),
    osso('peito', 'garupa', [0, -0.24, 1.1], [0, -0.27, 1.5], 0.2), osso('ombros', 'peito', [0, -0.27, 1.5], [0, -0.26, 1.7], 0.24), osso('pescoco', 'ombros', [0, -0.26, 1.73], [0, -0.3, 1.88], 0.1),
    ...cabeca('pescoco', [0, -0.34, 1.98], 6, 1.06),
    ...pares((x) => membro(N(['ombroX', 'punhoX'], x), 'ombros', x < 0 ? [[-0.29, -0.25, 1.57], [-0.46, -0.2, 1.33], [-0.55, -0.56, 1.06]] : [[0.29, -0.25, 1.57], [0.46, -0.2, 1.33], [0.57, -0.6, 1.36]], [0.09, 0.07])),
    ...pares((x) => membro(N(PATA_F, x), 'garupa', x < 0 ? [[-0.15, -0.16, 1], [-0.2, -0.38, 0.84], [-0.21, -0.61, 0.72], [-0.21, -0.5, 0.38]] : [[0.15, -0.14, 0.98], [0.19, -0.22, 0.66], [0.2, -0.24, 0.36], [0.2, -0.28, 0.05]], [0.11, 0.06, 0.06])),
    ...pares((x) => { const d = 0.03 + 0.09 * x; return membro(N(PATA_T, x), 'raiz', [[x * 0.12, 0.78 + d * 0.3, 1], [x * 0.18, 0.68 + d, 0.76], [x * 0.19, 0.9 + d, 0.5], [x * 0.19, 0.87 + d, 0.28], [x * 0.2, 0.78 + d, 0.05]], [0.15, 0.08, 0.055, 0.06]); }),
    ...asas([0.13, -0.1, 1.56], [0.44, 0.14, 1.8], [0.82, 0.16, 2.28], [1.12, 0.02, 2.12], 'ombros', 0.07),
    ...fio('cauda', 'raiz', [[0, 0.9, 1.06], [0, 1.08, 0.92], [0, 1.16, 0.6], [0, 1.16, 0.3]], 0.1, 0.1),
  ] },
  dragoon: { rosto: [0, -0.2, 1.86], ossos: [
    osso('raiz', null, [0, 0.08, 0.46], [0, 0, 0.74], 0.2), osso('ventre', 'raiz', [0, 0, 0.74], [0, 0.02, 0.98], 0.18), osso('peito', 'ventre', [0, 0.02, 0.98], [0, 0.06, 1.24], 0.14),
    osso('pescoco', 'peito', [0, 0.07, 1.28], [0, 0.09, 1.5], 0.1), osso('nuca', 'pescoco', [0, 0.09, 1.5], [0, -0.03, 1.74], 0.095), ...cabeca('nuca', [0, -0.07, 1.765], 32, 0.95, { bico: 0.34 }),
    ...pares((x) => membro(N(PATA_F, x), 'peito', x < 0 ? [[-0.15, 0.03, 1.16], [-0.43, 0.06, 0.98], [-0.62, -0.2, 1.1], [-0.82, -0.5, 1.3]] : [[0.15, 0.03, 1.16], [0.43, 0.08, 1.02], [0.6, -0.14, 1.26], [0.76, -0.42, 1.55]], [0.09, 0.1, 0.13])),
    ...pares((x) => membro(N(PERNA, x), 'raiz', [[x * 0.13, 0.03, 0.49], [x * 0.47, -0.22, 0.43], [x * 0.56, -0.04, 0.19], [x * 0.66, -0.34, 0.05]], [0.14, 0.09, 0.09])),
    ...fio('cauda', 'raiz', [[0.18, 0.24, 0.38], [0.52, 0.36, 0.5], [0.74, 0.4, 0.88], [0.7, 0.42, 1.28], [0.4, 0.43, 1.62], [-0.05, 0.44, 1.74], [-0.46, 0.45, 1.58], [-0.68, 0.45, 1.24], [-0.5, 0.4, 0.62]], 0.14, 0.05),
  ] },
  'gaia-dragoon': { rosto: [0, -0.36, 1.8], ossos: [
    osso('raiz', null, [0, 0.12, 0.44], [0, 0.02, 0.72], 0.2), osso('ventre', 'raiz', [0, 0.02, 0.72], [0, 0, 0.96], 0.18), osso('peito', 'ventre', [0, 0, 0.96], [0, 0.03, 1.22], 0.16),
    osso('pescoco', 'peito', [0, 0.05, 1.28], [0, 0.08, 1.5], 0.11), osso('nuca', 'pescoco', [0, 0.08, 1.5], [0, -0.04, 1.74], 0.09), ...cabeca('nuca', [0, -0.12, 1.8], 6, 1.1, { bico: 0.38 }),
    ...pares((x) => membro(N(PATA_F, x), 'peito', [[x * 0.15, -0.02, 1.24], [x * 0.37, 0.02, 1.1], [x * 0.5, -0.24, x > 0 ? 1.24 : 1.14], [x * 0.55, -0.48, x > 0 ? 1.4 : 1.2]], [0.08, 0.07, 0.1])),
    ...pares((x) => membro(N(PERNA, x), 'raiz', [[x * 0.16, 0.08, 0.54], [x * 0.45, -0.2, 0.52], [x * 0.46, -0.06, 0.25], [x * 0.56, -0.36, 0.05]], [0.15, 0.08, 0.09])),
    ...asas([0.12, 0.14, 1.26], [0.4, 0.34, 1.6], [0.62, 0.28, 2.12], [1.18, 0.22, 1.1], 'peito', 0.08),
    ...fio('cauda', 'raiz', [[0.16, 0.36, 0.36], [0.4, 0.62, 0.42], [0.46, 0.78, 0.7], [0.34, 0.8, 1.02], [0.36, 0.74, 1.34], [0.46, 0.66, 1.62], [0.36, 0.52, 2.02]], 0.15, 0.04),
  ] },
  draciel: { rosto: [0, -0.58, 1.2], ossos: [
    osso('raiz', null, [0, 0.04, 0.4], [0, 0.02, 0.74], 0.38), osso('peito', 'raiz', [0, 0.02, 0.74], [0, 0.06, 1.2], 0.38), osso('pescoco', 'peito', [0, -0.12, 1.1], [0, -0.42, 1.15], 0.15),
    osso('cabeca', 'pescoco', [0, -0.42, 1.18], [0, -0.72, 1.12], 0.14), osso('mandibula', 'cabeca', [0, -0.48, 1.06], [0, -0.7, 1.02], 0.06),
    ...pares((x) => membro(N(PATA_F, x), 'peito', x < 0 ? [[-0.4, -0.04, 1.1], [-0.72, -0.06, 0.9], [-0.74, -0.34, 0.66], [-0.76, -0.66, 0.44]] : [[0.4, -0.04, 1.12], [0.76, -0.1, 1.1], [0.76, -0.42, 1.34], [0.74, -0.7, 1.62]], [0.14, 0.15, 0.13])),
    ...pares((x) => membro(N(PERNA, x), 'raiz', [[x * 0.24, 0.02, 0.48], [x * 0.42, -0.14, 0.38], [x * 0.49, -0.06, 0.19], [x * 0.56, -0.36, 0.06]], [0.2, 0.17, 0.13])),
    ...fio('cauda', 'raiz', [[0, 0.3, 0.5], [0.18, 0.54, 0.4], [0.48, 0.7, 0.42], [0.76, 0.7, 0.64], [0.9, 0.6, 0.94], [0.8, 0.44, 1.42]], 0.16, 0.07),
  ] },
  griffolyon: { rosto: [0, -0.26, 1.8], ossos: [
    osso('raiz', null, [0, 0.22, 0.78], [0, 0, 1.08], 0.15), osso('peito', 'raiz', [0, 0, 1.08], [0, 0, 1.42], 0.17), osso('pescoco', 'peito', [0, 0, 1.45], [0, -0.1, 1.7], 0.1), ...cabeca('pescoco', [0, -0.16, 1.78], 10, 1.32),
    ...pares((x) => membro(N(PATA_F, x), 'peito', x > 0 ? [[0.17, -0.03, 1.32], [0.36, -0.1, 1.08], [0.24, -0.46, 1.22], [0.25, -0.56, 1.42]] : [[-0.17, -0.03, 1.32], [-0.4, -0.08, 1.04], [-0.54, -0.36, 0.88], [-0.6, -0.58, 0.8]], [0.1, 0.06, 0.12])),
    ...pares((x) => { const d = -0.05 * x; return membro(N(PATA_T, x), 'raiz', [[x * 0.12, 0.2, 0.82], [x * 0.21, -0.06 + d, 0.58], [x * 0.23, 0.2 + d, 0.32], [x * 0.24, 0.14 + d, 0.15], [x * 0.25, -0.05 + d, 0.06]], [0.13, 0.08, 0.055, 0.09]); }),
    ...asas([0.13, 0.12, 1.36], [0.42, 0.3, 1.62], [0.74, 0.26, 2.1], [1, 0.14, 1.98], 'peito', 0.06),
    ...fio('cauda', 'raiz', [[0, 0.32, 0.76], [-0.1, 0.52, 0.64], [-0.34, 0.66, 0.48], [-0.6, 0.56, 0.46], [-0.72, 0.36, 0.62], [-0.7, 0.22, 0.82]], 0.05, 0.03),
  ] },
  falborg: { rosto: [0, -0.36, 1.66], ossos: ave({
    base: [0, 0.26, 0.82], meio: [0, 0.02, 1.08], alto: [0, -0.1, 1.4], nuca: [0, -0.2, 1.62], cab: cabeca('pescoco', [0, -0.28, 1.68], 16, 1.42),
    asa: [[0.16, -0.02, 1.36], [0.46, 0.16, 1.62], [0.8, 0.08, 1.94], [1.02, -0.04, 1.86]], perna: [[0.13, 0.02, 0.92], [0.21, -0.13, 0.64], [0.21, 0.03, 0.32], [0.23, -0.14, 0.05]],
    cauda: [[0, 0.36, 0.74], [0, 0.6, 0.66], [0, 0.86, 0.58]], rabo: [0.12, 0.14],
  }) },
  dranzer: DRANZER,
  'black-dranzer': DRANZER,
  // The drawing of the project, the one that goes to the repository.
  'dragoon-projeto': { rosto: null, ossos: [
    osso('raiz', null, [-0.14, 0.2, 0.2], [0.08, 0.18, 0.5], 0.2), osso('ventre', 'raiz', [0.1, 0.18, 0.5], [0.07, 0.03, 0.8], 0.16), osso('peito', 'ventre', [0.07, 0.03, 0.8], [0, 0, 1.2], 0.17),
    osso('pescoco', 'peito', [-0.02, 0.02, 1.26], [-0.02, 0.02, 1.46], 0.1), osso('nuca', 'pescoco', [-0.02, 0.02, 1.46], [0, -0.06, 1.64], 0.09), osso('cabeca', 'nuca', [0, -0.12, 1.7], [0, -0.42, 1.67], 0.1), osso('mandibula', 'cabeca', [0, -0.1, 1.63], [0, -0.37, 1.525], 0.045),
    ...pares((x) => membro(N(PATA_F, x), 'peito', x < 0 ? [[-0.155, -0.02, 1.13], [-0.4, 0.02, 0.9], [-0.52, -0.25, 1.04], [-0.6, -0.5, 1.14]] : [[0.155, -0.02, 1.13], [0.4, 0.04, 0.9], [0.55, -0.2, 1.08], [0.66, -0.42, 1.22]], [0.08, 0.06, 0.1])),
    ...fio('cauda', 'raiz', [[-0.36, 0.04, 0.17], [-0.16, -0.22, 0.14], [0.24, -0.16, 0.135], [0.6, 0.16, 0.3], [0.8, 0.34, 0.66], [0.86, 0.4, 1.04], [0.6, 0.42, 1.36]], 0.14, 0.05),
  ] },
};

/** Bones in the axes of the model. `rosto`: where the model says its face is, which tells how much the exporter moved it. */
export function ossosDa(fera, rosto = null, { projeto = false } = {}) {
  const e = ESQUELETOS[projeto ? `${fera}-projeto` : fera] ?? ESQUELETOS[fera];
  if (!e) return null;
  const muda = ([x, y, z]) => [x, z, -y];
  const base = e.rosto ? muda(e.rosto) : null;
  const d = base && rosto ? rosto.map((v, i) => v - base[i]) : [0, 0, 0];
  const lista = e.ossos.map((o) => ({ ...o, a: muda(o.a).map((v, i) => v + d[i]), b: muda(o.b).map((v, i) => v + d[i]) }));
  const indice = new Map(lista.map((o, i) => [o.n, i]));
  return lista.map((o) => ({ ...o, pai: o.p === null ? -1 : indice.get(o.p) }));
}

// How far a point is from a bone, counted in thicknesses of that bone.
export function perto(o, x, y, z) {
  const [ax, ay, az] = o.a;
  const [ux, uy, uz] = [o.b[0] - ax, o.b[1] - ay, o.b[2] - az];
  const k = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz || 1)));
  return Math.hypot(x - ax - ux * k, y - ay - uy * k, z - az - uz * k) / o.r;
}

const familia = (n) => n.replace(/\d*[ED]?$/, '');
const SOLTAS = new Set(['cauda', 'asa']);

// The four bones a point follows and how much.
function quatro(ossos, x, y, z, so, destino, i4) {
  const melhores = [];
  for (let i = 0; i < ossos.length; i++) {
    if (so && familia(ossos[i].n) !== so) continue;
    const q = perto(ossos[i], x, y, z);
    melhores.push([1 / (q * q + 0.05) ** 3, i]);
  }
  melhores.sort((a, b) => b[0] - a[0]);
  const total = melhores.slice(0, 4).reduce((s, m) => s + m[0], 0) || 1;
  for (let k = 0; k < 4; k++) {
    destino.i[i4 + k] = melhores[k]?.[1] ?? 0;
    destino.w[i4 + k] = melhores[k] ? melhores[k][0] / total : 0;
  }
}

/**
 * Bones and weights of a mesh, four per vertex. The skin bends; each claw, horn or feather is one piece, held by its root.
 * @param {{ x: Float32Array, indice: ArrayLike<number> | null, material: string }} malha positions already in the space of the beast
 */
export function pesos(ossos, { x, indice, material }) {
  const n = x.length / 3;
  const r = { i: new Float32Array(n * 4), w: new Float32Array(n * 4) };
  if (material === 'pele') {
    for (let v = 0; v < n; v++) quatro(ossos, x[v * 3], x[v * 3 + 1], x[v * 3 + 2], null, r, v * 4);
    return r;
  }
  // Pieces: vertices joined by triangles or in the same place.
  const chefe = new Int32Array(n).map((_, i) => i);
  const acha = (i) => { while (chefe[i] !== i) { chefe[i] = chefe[chefe[i]]; i = chefe[i]; } return i; };
  const junta = (a, b) => { const [p, q] = [acha(a), acha(b)]; if (p !== q) chefe[p] = q; };
  const lugar = new Map();
  for (let v = 0; v < n; v++) {
    const c = `${Math.round(x[v * 3] * 2e4)},${Math.round(x[v * 3 + 1] * 2e4)},${Math.round(x[v * 3 + 2] * 2e4)}`;
    if (lugar.has(c)) junta(v, lugar.get(c)); else lugar.set(c, v);
  }
  if (indice) for (let t = 0; t < indice.length; t += 3) { junta(indice[t], indice[t + 1]); junta(indice[t], indice[t + 2]); }
  const raiz = new Map();
  for (let v = 0; v < n; v++) {
    const c = acha(v);
    const m = raiz.get(c) ?? raiz.set(c, { q: Infinity, v, o: 0 }).get(c);
    for (let i = 0; i < ossos.length; i++) { const q = perto(ossos[i], x[v * 3], x[v * 3 + 1], x[v * 3 + 2]); if (q < m.q) Object.assign(m, { q, v, o: i }); }
  }
  for (let v = 0; v < n; v++) {
    const m = raiz.get(acha(v));
    const f = familia(ossos[m.o].n);
    // The sail of the wing and the long plumes of the tail bend with their bones; a feather of the wing does not.
    const dobra = SOLTAS.has(f) && !(f === 'asa' && material !== 'asas' && material !== 'ouro');
    const p = dobra ? v : m.v;
    quatro(ossos, x[p * 3], x[p * 3 + 1], x[p * 3 + 2], dobra ? f : null, r, v * 4);
  }
  return r;
}

/** Matrices (column major, 16 per bone) of a pose: { osso: [rx, ry, rz, tx, ty, tz] }, each one turning on its own joint. */
export function matrizes(ossos, pose, destino = new Float32Array(MAX_OSSOS * 16)) {
  const m = destino;
  for (let i = 0; i < ossos.length; i++) {
    const [rx = 0, ry = 0, rz = 0, tx = 0, ty = 0, tz = 0] = pose[ossos[i].n] ?? [];
    const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    // Ry · Rx · Rz
    const l = [
      c * e + d * b * f, a * f, -d * e + c * b * f,
      -c * f + d * b * e, a * e, d * f + c * b * e,
      d * a, -b, c * a,
    ];
    const [jx, jy, jz] = ossos[i].a;
    const o = [jx + tx - (l[0] * jx + l[3] * jy + l[6] * jz), jy + ty - (l[1] * jx + l[4] * jy + l[7] * jz), jz + tz - (l[2] * jx + l[5] * jy + l[8] * jz)];
    const p = ossos[i].pai * 16;
    const s = i * 16;
    for (let k = 0; k < 4; k++) {
      const [x, y, z] = k < 3 ? [l[k * 3], l[k * 3 + 1], l[k * 3 + 2]] : o;
      const w = k < 3 ? 0 : 1;
      if (p < 0) { m[s + k * 4] = x; m[s + k * 4 + 1] = y; m[s + k * 4 + 2] = z; }
      else for (let q = 0; q < 3; q++) m[s + k * 4 + q] = m[p + q] * x + m[p + 4 + q] * y + m[p + 8 + q] * z + m[p + 12 + q] * w;
      m[s + k * 4 + 3] = w;
    }
  }
  return m;
}
