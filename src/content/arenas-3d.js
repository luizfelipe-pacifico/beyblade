// 3D arenas (D-127): the grey prototype is the shape every scenario starts from.
export const ARENAS_3D = { prototipo: { nome: 'Protótipo' } };

// Shape in meters, the same as scripts/blender/arenas/prototipo.json (checked by the test).
export const FORMA_ARENA = { raio: 0.85, profundidade: 0.1785 };
export const alturaDoPiso = (r) => FORMA_ARENA.profundidade * (r / FORMA_ARENA.raio) ** 2;
export const inclinacaoDoPiso = (r) => Math.atan((2 * FORMA_ARENA.profundidade * r) / FORMA_ARENA.raio ** 2);

// Camera of each view, in meters: where it is and where it looks.
export const VISTAS_ARENA = {
  geral: { nome: '3/4', de: [0, 1.75, 2.6], para: [0, 0.03, 0.05] },
  cima: { nome: 'De cima', de: [0, 4, 0.001], para: [0, 0, 0] },
  batalha: { nome: 'Batalha (câmera do app)', de: [0.1, 0.32, 0.98], para: [0, 0.03, 0.05] },
  corte: { nome: 'Corte', de: [0, 0.35, 3.4], para: [0, 0.08, 0], corte: true },
};
