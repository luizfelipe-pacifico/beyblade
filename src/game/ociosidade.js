// Tela inicial parada (D-247): depois de um minuto entra o vídeo da abertura, inteiro; acabou ou alguém apertou algo, volta para a
// tela por mais um minuto. Puro (sem DOM).
export const PARADA = 60; // s

export function criarOcioso(limite = PARADA) {
  let parado = 0;
  let video = false;
  return {
    get video() { return video; },
    // mexeu: tecla, clique, mouse ou controle neste passo. Devolve 'abre', 'fecha' ou null.
    passar(dt, mexeu) {
      if (video) {
        if (!mexeu) return null;
        video = false; parado = 0;
        return 'fecha';
      }
      parado = mexeu ? 0 : parado + dt;
      if (parado < limite) return null;
      video = true;
      return 'abre';
    },
    acabou() { video = false; parado = 0; },
  };
}
