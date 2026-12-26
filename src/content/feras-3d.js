// Bit beasts in 3D (D-095), and the glow of each one (pesquisa-bakuten/feras-bit).
export const FERAS_3D = {
  'black-dranzer': { nome: 'Black Dranzer', aura: '#9b3dff' },
  draciel: { nome: 'Draciel', aura: '#b58cff' },
  dragoon: { nome: 'Dragoon', aura: '#7fe9ff' },
  dranzer: { nome: 'Dranzer', aura: '#ff8a2a' },
  driger: { nome: 'Driger', aura: '#7cff6b' },
  falborg: { nome: 'Falborg', aura: '#8fe8ff' },
  'gaia-dragoon': { nome: 'Gaia Dragoon (Strata Dragoon)', aura: '#ffd24a' },
  galeon: { nome: 'Galeon', aura: '#a066ff' },
  griffolyon: { nome: 'Griffolyon', aura: '#c98bff' },
  wolborg: { nome: 'Wolborg', aura: '#9ff4ff' },
  zeus: { nome: 'Zeus', aura: '#5a6cff' },
};

// The sculptures faithful to the anime exist only on the user's PC, out of git (D-095), and win over the project's design.
export function pastasDasFeras(publicas, locais) {
  return Object.fromEntries(Object.keys(FERAS_3D).filter((f) => publicas?.includes(f) || locais?.includes(f)).map((f) => [f, locais?.includes(f) ? 'feras-local' : 'feras']));
}

export const VISTAS_FERA = {
  tresquartos: { nome: '3/4', az: -40, el: 8 },
  frente: { nome: 'Frente', az: 0, el: 6 },
  lado: { nome: 'Lado', az: -90, el: 6 },
  costas: { nome: 'Costas', az: 150, el: 14 },
  rosto: { nome: 'Rosto', az: -35, el: 4, perto: 0.36 },
};

// Solid (default): fur, scales, feathers and metal under studio light. Anime: two tones and an ink line. Spirit: how it leaves the bey in battle, lit by its own energy.
export const APARENCIAS_FERA = { solida: 'Realista', espirito: 'Espírito', anime: 'Anime' };
