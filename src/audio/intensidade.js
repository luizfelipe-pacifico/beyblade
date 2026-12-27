// Quando a música das feras toma o lugar do tema (D-239): na invocação, no duelo, no modo supremo e na fusão enorme. Puro.
export const INTENSIDADE = { fera: 16, sobra: 3, minimo: 8 }; // s depois da invocação; s depois da cena acabar; o menos que dura: entrar e sair toda hora parece defeito

export function criarIntensidade() {
  let resta = 0;
  return {
    // `eventos` do tick; `dt` em s. Devolve se ela deve estar tocando.
    passar(state, eventos, dt) {
      if (state.phase !== 'battle') { resta = 0; return false; }
      const antes = resta;
      resta = Math.max(0, resta - dt);
      if (eventos.some((e) => e.type === 'fera')) resta = Math.max(resta, INTENSIDADE.fera);
      if (state.duelo || state.suprema || state.fusao?.enorme) resta = Math.max(resta, antes > 0 ? INTENSIDADE.sobra : INTENSIDADE.minimo);
      return resta > 0;
    },
  };
}

// Volume de cada canal: uma música por vez, e no vídeo de entrada só o toque da fera.
export const alvos = ({ intensa, video, abafada = 1 }) => ({ tema: video || intensa ? 0 : abafada, feras: intensa && !video ? abafada : 0 });

// Um passo do volume até o alvo, sempre entre 0 e 1: fora disso o navegador lança erro e a música parava no meio da troca.
export const perseguir = (v, alvo, passo) => { const p = Math.max(0, passo); return Math.min(1, Math.max(0, v < alvo ? Math.min(alvo, v + p) : Math.max(alvo, v - p))); };
