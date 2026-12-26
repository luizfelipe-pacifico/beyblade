// Real beys in 3D (D-088): parts from top to bottom, how far each one goes in the exploded view and the
// finishes. Units of the scene: centimeters (the model is in meters).
export const PECAS_BEY = {
  chip: { nome: 'Bit chip', sobe: 4.6 },
  anel: { nome: 'Anel de ataque', sobe: 3.0 },
  subanel: { nome: 'Anel secundário', sobe: 2.35 },
  disco: { nome: 'Disco de peso', sobe: 1.7 },
  suporte: { nome: 'Peça de suporte', sobe: 0.9 },
  motor: { nome: 'Engine Gear', sobe: 0 },
  nucleo: { nome: 'Spin Gear', sobe: 0 },
  base: { nome: 'Base', sobe: -2.5 },
  ponta: { nome: 'Ponta', sobe: -4 },
};

// Original art of the bit chips, only on the user's PC (D-092): /3d/chips/index.json says which bey uses which.
export const INDICE_CHIPS = '/3d/chips/index.json';
export const arteDoChip = (indice, bey) => (Object.hasOwn(indice ?? {}, bey) ? `/3d/chips/${indice[bey]}.webp` : null);

export const VISTAS_BEY = {
  tresquartos: { nome: '3/4', el: 34, az: 25 },
  topo: { nome: 'De cima', el: 89.5, az: 0 },
  lado: { nome: 'De lado', el: 3, az: 10 },
  fundo: { nome: 'De baixo', el: -48, az: 27 },
};

// Toy: molded plastic, as in the photos. Anime: silver paint, stronger colours, darker disk.
export const ACABAMENTOS_BEY = {
  brinquedo: { nome: 'Brinquedo', materiais: {} },
  anime: {
    nome: 'Anime',
    materiais: {
      plastico_branco: { color: '#ccd3db', metalness: 0.72, roughness: 0.27, envMapIntensity: 2 },
      plastico_azul: { color: '#4326cf', metalness: 0.4, roughness: 0.26, envMapIntensity: 1.4 },
      plastico_azul_claro: { color: '#2f86f0', metalness: 0.3, roughness: 0.28, envMapIntensity: 1.2 },
      plastico_vermelho: { color: '#c4161c', metalness: 0.45, roughness: 0.25, envMapIntensity: 1.3 },
      plastico_prata: { color: '#d3dae6', metalness: 0.85, roughness: 0.24, envMapIntensity: 2 },
      plastico_cinza: { color: '#9aa0a8', metalness: 0.4, roughness: 0.3, envMapIntensity: 1.3 },
      plastico_roxo: { color: '#8b288f', metalness: 0.37, roughness: 0.28, envMapIntensity: 1.4 },
      plastico_preto: { color: '#24233f', metalness: 0.35, roughness: 0.3, envMapIntensity: 1.4 },
      plastico_verde: { color: '#1f8f35', metalness: 0.4, roughness: 0.27, envMapIntensity: 1.4 },
      plastico_verde_agua: { color: '#17807e', metalness: 0.42, roughness: 0.26, envMapIntensity: 1.4 },
      plastico_verde_claro: { color: '#239c80', metalness: 0.35, roughness: 0.28, envMapIntensity: 1.3 },
      plastico_verde_escuro: { color: '#1c6a4c', metalness: 0.4, roughness: 0.28, envMapIntensity: 1.3 },
      plastico_lilas: { color: '#9c80cf', metalness: 0.4, roughness: 0.28, envMapIntensity: 1.4 },
      plastico_amarelo: { color: '#f0b81c', metalness: 0.3, roughness: 0.28, envMapIntensity: 1.2 },
      plastico_laranja: { color: '#f0931f', metalness: 0.15, roughness: 0.22, envMapIntensity: 1.2 },
      zamac: { color: '#b9c4d4', roughness: 0.3, envMapIntensity: 1.8 },
      ponta_metal: { color: '#aab4c2', roughness: 0.22, envMapIntensity: 2 },
    },
  },
};

// Colours read from the anime frames of the Galaxy Storm: pale blue, periwinkle and white.
export const VENTO_BEY = { claro: '#cfeaff', medio: '#8fb8f2', escuro: '#6a78cf' };
