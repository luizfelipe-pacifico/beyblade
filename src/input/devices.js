// Com o que cada jogador joga (D-135): automático, teclado ou DualShock 4. Puro, para testar sem navegador.
export const APARELHOS = {
  auto: { nome: 'Automático', dica: 'Usa o controle da vez, se houver, e também o teclado' },
  teclado: { nome: 'Teclado', dica: 'Só o teclado; o controle fica livre para o outro jogador' },
  controle: { nome: 'DualShock 4', dica: 'Só o controle; sem controle ligado, o teclado continua valendo' },
};
const CHAVE = 'beyblade:aparelhos';
const valido = (v) => (Object.hasOwn(APARELHOS, v ?? '') ? v : 'auto');

export function lerAparelhos(guarda = globalThis.localStorage) {
  try {
    const v = JSON.parse(guarda?.getItem(CHAVE) ?? '[]');
    return [valido(v[0]), valido(v[1])];
  } catch {
    return ['auto', 'auto'];
  }
}

export function gravarAparelhos(escolha, guarda = globalThis.localStorage) {
  try {
    guarda?.setItem(CHAVE, JSON.stringify(escolha.map(valido)));
  } catch { /* sem armazenamento, vale só nesta tela */ }
}

export const proximoAparelho = (atual) => { const l = Object.keys(APARELHOS); return l[(l.indexOf(valido(atual)) + 1) % l.length]; };

// Que porta de controle fica com cada jogador (null = nenhuma). Porta 1 = P1 e porta 2 = P2; se um joga no
// teclado, o outro continua com o seu ou, sem ele, fica com o primeiro controle ligado.
export function distribuirControles(escolha, ligados) {
  const [a, b] = escolha.map(valido);
  const primeiro = ligados.findIndex(Boolean);
  const livre = primeiro < 0 ? null : primeiro;
  const da = (porta) => (ligados[porta] ? porta : null);
  if (a === 'teclado' && b === 'teclado') return [null, null];
  if (a === 'teclado') return [null, da(1) ?? livre];
  if (b === 'teclado') return [da(0) ?? livre, null];
  return [da(0), da(1)];
}

// O teclado vale para quem não escolheu o controle, ou escolheu e está sem ele.
export const usaTeclado = (aparelho, porta) => valido(aparelho) !== 'controle' || porta === null;

// O aparelho das dicas na tela (D-265): o último que mexeu. Controle recém-ligado já conta; sem controle, é o teclado.
const mexeu = (f) => Boolean(f) && (Math.hypot(f.move.x, f.move.y) > 0.3 || Object.values(f.held).some(Boolean));
export function emUso(antes, pad, teclas, jaLigado) {
  if (!pad) return 'teclado';
  if (!jaLigado || mexeu(pad)) return 'controle';
  return teclas.some(mexeu) ? 'teclado' : antes;
}

// O que a dica mostra: só o botão ou a tecla de quem joga. `teclas` é [do P1, do P2]; sozinho, só conta o P1.
export function dicaDe(aparelhos, sozinho, pad, teclas) {
  const quem = sozinho ? [0] : [0, 1];
  const tecla = quem.filter((i) => aparelhos?.[i] !== 'controle').map((i) => teclas[i]).join(' / ');
  return { pad: quem.some((i) => aparelhos?.[i] === 'controle') ? pad : null, tecla: tecla || null };
}
