// 3D arenas: the grey base (D-127) and the scenarios of the anime around it (D-129; docs/jogo/ESBOCOS_CENARIOS_3D.md).
// The slugs of the scenarios are the ones of src/content/cenarios.js.
//
// luz: `sol` position, colour and strength; `ambiente` sky and ground colours and strength; `reflexo` of the room;
//      `alcance` half width of the shadow in meters (9), for a place whose walls shade its floor: the sun has to stay outside them;
//      `nevoa` colour and start/end in meters; `fundo` colour behind everything; `neve` falling flakes.
import { ESCALA_ARENA } from '../sim/constants.js';

const DIA = { sol: [-7, 11, 7], cor: '#fff4de', forca: 2.2, ambiente: ['#cfe6ff', '#9a927f', 1.05], reflexo: 0.3, nevoa: ['#cfe6f5', 40, 110], fundo: '#a9d6f2' };

export const ARENAS_3D = {
  prototipo: { nome: 'Base cinza' },
  'piscina-publica': { nome: 'Piscina pública', luz: { ...DIA, sol: [-5, 12, 5], forca: 1.9, ambiente: ['#d9ecff', '#b0a08c', 1.15], nevoa: null } },
  'parque-lago-cachoeira': { nome: 'Parque do lago', luz: DIA },
  'terraco-blade-sharks': { nome: 'Terraço dos Blade Sharks', luz: { ...DIA, sol: [6, 11, 7], forca: 2.2 } },
  'bb-shop': { nome: 'Prato da BB Shop', lugar: { de: [-2.6, 2, 5.5], para: [0.2, 0.95, -0.6] }, luz: { sol: [-2.5, 8, 4], cor: '#fffaf0', forca: 1.4, ambiente: ['#f4faff', '#b9c2c2', 1.3], reflexo: 0.35, nevoa: null, fundo: '#1a2430' } },
  'becos-hong-kong': { nome: 'Becos de Hong Kong', atras: { de: [3.6, 1.9, -2.4], para: [-0.9, 1.1, 0.6], fov: 62 }, lugar: { de: [-3.4, 1.9, 3.7], para: [0.9, 1.25, -0.5] }, luz: { sol: [9, 5.5, 1.2], cor: '#ffab66', forca: 2.6, ambiente: ['#d3c0d4', '#7c6864', 1.7], reflexo: 0.25, nevoa: ['#7a3a34', 14, 70], fundo: '#5a2a30' } },
  'torres-da-china': { nome: 'Topo das torres da China', atras: { de: [3.8, 2.1, -0.7], para: [-0.8, 0.8, 0.5], fov: 62 }, luz: { sol: [-7, 8, 3], cor: '#fff3d6', forca: 2.7, ambiente: ['#cfc4f0', '#6a5a50', 0.75], reflexo: 0.2, nevoa: null, fundo: '#15121f' } },
  'coliseu-de-enrique': { nome: 'Coliseu do Enrique', luz: { sol: [-19.5, 15.4, 8.3], alcance: 19, cor: '#ffdcaa', forca: 3.3, ambiente: ['#5f82c8', '#565a78', 0.62], reflexo: 0.2, nevoa: ['#e8d6b8', 30, 90], fundo: '#8fc0e6' } },
  'lago-baikal': { nome: 'Lago Baikal congelado', luz: { ...DIA, sol: [-8, 8, 4], cor: '#f2f7ff', forca: 1.9, ambiente: ['#cfe4fa', '#9fc0d6', 1.05], nevoa: ['#cfe4f2', 26, 85] } },
  'prato-de-gelo-final': { nome: 'Prato de gelo da final', atras: { de: [3.6, 2, -1.9], para: [-0.8, 0.9, 0.9], fov: 62 }, luz: { sol: [7, 8, 3], cor: '#dcebff', forca: 2.8, ambiente: ['#a9c6ea', '#2c4a58', 0.8], reflexo: 0.25, nevoa: null, fundo: '#070d14', neve: true } },
  'praia-de-treino': { nome: 'Praia de treino', luz: { ...DIA, forca: 2.3, ambiente: ['#c4e2ff', '#c49a68', 1] } },
  'estadio-bega': { nome: 'Estádio da BEGA', lugar: { de: [-2.6, 1.9, 7.4], para: [0.1, 2.3, -0.6], fov: 62 }, luz: { sol: [-7, 8, -3], cor: '#fffdf2', forca: 2.5, ambiente: ['#eceaff', '#a3b3ae', 0.75], reflexo: 0.35, nevoa: null, fundo: '#2b3336' } },
  'estadio-ayers-rock': { nome: 'Estádio Ayers Rock', lugar: { de: [-2.2, 2.5, 5.6], para: [0.1, 1.45, -0.6], fov: 60 }, luz: { sol: [-6, 9, 4], cor: '#fff3da', forca: 2.1, ambiente: ['#a8b8ea', '#4a4a80', 0.72], reflexo: 0.4, nevoa: null, fundo: '#1a1c3c' } },
  'arena-champions': { nome: 'Arena Champions', lugar: { de: [-2.6, 2.2, 7.4], para: [0.1, 2.1, -0.6], fov: 60 }, atras: { de: [3.6, 2, -2.2], para: [-0.8, 0.9, 0.9], fov: 62 }, luz: { sol: [-6, 9, 4], cor: '#f4faff', forca: 2.7, ambiente: ['#b4cef4', '#4a6a58', 0.8], reflexo: 0.4, nevoa: null, fundo: '#070b18' } },
};
// The place of a match (slug of src/content/cenarios.js) has a 3D scenario?
export const cenario3d = (slug) => typeof slug === 'string' && slug !== 'prototipo' && Object.hasOwn(ARENAS_3D, slug);
export const LUZ_BASE = { sol: [-1.6, 2.2, 1.1], cor: '#ffffff', forca: 2.2, ambiente: ['#ffffff', '#77797d', 0.5], reflexo: 0.45, nevoa: null, fundo: null };

// Shape in meters, the same as scripts/blender/arenas/prototipo.json (checked by the test).
export const FORMA_ARENA = { raio: 0.85 * ESCALA_ARENA, profundidade: 0.1785 * ESCALA_ARENA };
export { ESCALA_ARENA };
export const MM = 0.001 * ESCALA_ARENA; // meters of one unit of the simulation (D-185)
export const alturaDoPiso = (r) => FORMA_ARENA.profundidade * (r / FORMA_ARENA.raio) ** 2;
// The rock in the middle of a place (D-263), `rocha` as in the rules: flat on top, a short slope, and the floor from its foot on.
export function alturaDaRocha(r, rocha) {
  if (!rocha) return 0;
  const u = Math.min(1, Math.max(0, (1 - r / (rocha.r * FORMA_ARENA.raio)) / 0.26));
  return rocha.alto * MM * u * u * (3 - 2 * u);
}
export const inclinacaoDoPiso = (r) => Math.atan((2 * FORMA_ARENA.profundidade * r) / FORMA_ARENA.raio ** 2);

// Marks every scenario has in the model: where each blader enters and where each one stands (D-129).
export const MARCAS = ['entrada_1', 'blader_1', 'entrada_2', 'blader_2'];

// Camera of each view, in meters from the bottom of the arena: where it is and where it looks.
// `lugar` and `atras` of an arena replace the camera of these views where something would be in front of it.
// `so`: 'base' or 'cenario' when the view only makes sense in one of them.
export const VISTAS_ARENA = {
  lugar: { nome: 'Cenário', de: [-2.4, 2.1, 6.4], para: [0.1, 1.05, -0.6], fov: 52, so: 'cenario' },
  geral: { nome: 'Arena', de: [0, 2.36, 3.5], para: [0, 0.03, 0.05] },
  blader1: { nome: 'Do blader 1', de: [-3.6, 1.8, 0.8], para: [0.6, 0.35, -0.1], so: 'cenario' },
  blader2: { nome: 'Do blader 2', de: [3.6, 1.8, 0.8], para: [-0.6, 0.35, -0.1], so: 'cenario' },
  batalha: { nome: 'Batalha (câmera do app)', de: [0.13, 0.43, 1.32], para: [0, 0.03, 0.05] },
  atras: { nome: 'Lado da câmera', de: [2.6, 2.1, -6], para: [-0.1, 1.05, 0.6], fov: 52, so: 'cenario' },
  cima: { nome: 'De cima', de: [0, 5.2, 0.001], para: [0, 0, 0] },
  corte: { nome: 'Corte', de: [0, 0.47, 4.6], para: [0, 0.08, 0], corte: true, so: 'base' },
};
export const vistaDa = (arena, id) => ({ ...VISTAS_ARENA[id], ...(['lugar', 'atras'].includes(id) ? ARENAS_3D[arena][id] : null) });
export const vistasDa = (arena) => Object.entries(VISTAS_ARENA).filter(([, v]) => !v.so || (v.so === 'base') === (arena === 'prototipo')).map(([id]) => id);
