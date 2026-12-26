// Configurações do jogo (D-144): valem na hora, sem reiniciar, e ficam guardadas neste computador.
export const PADRAO = Object.freeze({ musica: 10, efeitos: 10, tremor: true, cinema: true, video: 'curto', vibracao: true, dicas: true });
export const VIDEOS = ['sempre', 'curto', 'nunca'];
const CHAVE = 'beyblade:ajustes';
const FAIXA = (v) => Number.isInteger(v) && v >= 0 && v <= 10;
const VALE = { musica: FAIXA, efeitos: FAIXA, video: (v) => VIDEOS.includes(v) };

// Só entra o que existe e tem valor válido: um arquivo estragado volta ao padrão, campo por campo.
export const limpar = (cru) => Object.fromEntries(Object.entries(PADRAO).map(([k, v]) => {
  const x = cru?.[k];
  return [k, (VALE[k] ?? ((y) => typeof y === typeof v))(x) ? x : v];
}));

let atuais = null;
const ouvintes = new Set();

export function ajustes() {
  if (atuais) return atuais;
  try {
    atuais = limpar(JSON.parse(globalThis.localStorage?.getItem(CHAVE) ?? '{}'));
  } catch {
    atuais = { ...PADRAO };
  }
  return atuais;
}

export function mudarAjustes(mudanca) {
  atuais = limpar({ ...ajustes(), ...mudanca });
  try {
    globalThis.localStorage?.setItem(CHAVE, JSON.stringify(atuais));
  } catch { /* sem armazenamento, vale só nesta sessão */ }
  for (const f of ouvintes) f(atuais);
  return atuais;
}

export function aoMudarAjustes(f) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

export const efeitos = () => ajustes().efeitos / 10;
