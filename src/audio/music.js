'use client';

import { ajustes, aoMudarAjustes } from '@/game/ajustes';
import { ligarNaMesa } from './mesa';
import { alvos, perseguir } from './intensidade';
import { musicaDe, MUSICAS } from '@/content/musicas';
import { contextoDaMusica, INSTRUMENTAL, proximaMusica, RESERVA_DA_LUTA, sorteiaMusica, TRILHA_DAS_FERAS } from './playlist';

// Música de fundo (D-246): na luta, as músicas do anime em ordem sorteada; nas outras telas, o instrumental próprio. As do anime
// são do usuário, em public/audio/musica/ (fora do git, D-030); sem elas, a batalha usa a trilha própria (D-239).
// Dois canais, um de cada vez: o tema e a música das feras em campo. O volume de cada um persegue o alvo dele.

const canal = { tema: null, feras: null };
const estado = { intensa: false, video: false, abafada: 1 };
const PASSO = { tema: 0.9, feras: 0.5 }; // s para ir do silêncio ao cheio
const cheio = { tema: 0.35, feras: 0.42 };
if (typeof window !== 'undefined' && window.location.search.includes('auto=1')) window.__musica = { canal, estado }; // para conferir o que está tocando
let contextoAtual = null;
let ouvidas = []; // sobra de uma luta para a outra: a próxima partida não repete as mesmas
const quemOuve = new Set();
let naoVista = null; // começou com a tela ainda carregando: o vinil mostra assim que ela abrir
// Avisa a tela que uma música começou (o vinil, D-246). Devolve como parar de ouvir.
export function aoTrocarMusica(fn) {
  quemOuve.add(fn);
  if (naoVista) { fn(naoVista); naoVista = null; }
  return () => quemOuve.delete(fn);
}

let falhas = 0;
let raf = 0;
let antes = 0;

// Sem gesto do usuário o navegador recusa tocar (no Electron é liberado): tenta de novo no primeiro clique ou tecla. Sem isso, a
// batalha aberta direto pelo endereço ficava muda até o fim.
let esperando = false;
function tocar(audio) {
  audio.play().catch((e) => {
    if (e.name !== 'NotAllowedError' || esperando) return;
    esperando = true;
    const denovo = () => {
      esperando = false;
      for (const t of ['pointerdown', 'keydown']) window.removeEventListener(t, denovo);
      for (const a of Object.values(canal)) if (a && !a.dataset.calada) tocar(a);
    };
    for (const t of ['pointerdown', 'keydown']) window.addEventListener(t, denovo);
  });
}

const alvoDe = (nome) => alvos(estado)[nome] * cheio[nome] * (canal[nome]?.ganho ?? 1) * (ajustes().musica / 10);
function mover(agora) {
  const dt = Math.max(0, Math.min(0.1, (agora - antes) / 1000)); // o relógio do quadro pode vir antes do now(): sem o zero, o volume passava do limite e a troca parava
  antes = agora;
  let andando = false;
  for (const [nome, a] of Object.entries(canal)) {
    if (!a) continue;
    const quer = alvoDe(nome);
    const passo = (cheio[nome] * dt) / PASSO[nome];
    const v = perseguir(a.volume, quer, passo);
    a.volume = v;
    // Calada de vez, pausa: o tema volta de onde parou.
    if (!v && !quer && !a.paused) { a.pause(); a.dataset.calada = '1'; }
    if (v !== quer) andando = true;
  }
  raf = andando ? requestAnimationFrame(mover) : 0;
}
function acertar() {
  for (const [nome, a] of Object.entries(canal)) if (a && alvoDe(nome) > 0 && a.dataset.calada) { delete a.dataset.calada; tocar(a); }
  if (!raf) { antes = performance.now(); raf = requestAnimationFrame(mover); }
}

function abrir(url, opcoes) {
  return ligarNaMesa(Object.assign(new Audio(url), { volume: 0, preload: 'auto', ...opcoes }));
}

function laco(url) {
  canal.tema = abrir(url, { loop: true });
  if (alvoDe('tema') > 0) tocar(canal.tema); else canal.tema.dataset.calada = '1';
  acertar();
}

function tocarFaixa(contexto) {
  if (!sorteiaMusica(contexto)) return laco(INSTRUMENTAL);
  const sorteio = proximaMusica(ouvidas);
  ouvidas = sorteio.ouvidas;
  const musica = musicaDe(sorteio.slug);
  const audio = abrir(musica.audio, { ganho: musica.ganho });
  canal.tema = audio;
  const minha = () => canal.tema === audio && contextoAtual === contexto;
  let anunciada = false; // voltar da pausa das feras não anuncia de novo
  audio.addEventListener('playing', () => { falhas = 0; if (!anunciada && minha()) { anunciada = true; if (!quemOuve.size) naoVista = musica; for (const fn of quemOuve) fn(musica); } });
  audio.addEventListener('ended', () => { if (minha()) tocarFaixa(contexto); });
  // Arquivo faltando: tenta a próxima, sem ficar em laço se nenhuma existir.
  audio.addEventListener('error', () => {
    if (!minha()) return undefined;
    return ++falhas < MUSICAS.length ? tocarFaixa(contexto) : laco(RESERVA_DA_LUTA);
  });
  if (alvoDe('tema') > 0) tocar(audio); else audio.dataset.calada = '1';
  return acertar();
}

function largar(audio) {
  if (!audio) return;
  const v0 = audio.volume;
  const t0 = performance.now();
  const passo = () => { const f = Math.max(0, Math.min(1, (performance.now() - t0) / 600)); audio.volume = v0 * (1 - f); if (f < 1) requestAnimationFrame(passo); else audio.pause(); };
  passo();
}

// contexto: batalha (ou decisiva) toca as músicas do anime; qualquer outro, o instrumental. Trocar entre dois do mesmo tipo não
// interrompe o que está tocando.
export function tocarMusica(pedido) {
  if (typeof window === 'undefined') return;
  const contexto = pedido && (sorteiaMusica(pedido) ? contextoDaMusica(pedido) : 'menus');
  if (contexto === contextoAtual) return;
  largar(canal.tema);
  if (contexto !== 'batalha') { largar(canal.feras); canal.feras = null; Object.assign(estado, { intensa: false, video: false }); }
  contextoAtual = contexto;
  canal.tema = null;
  falhas = 0;
  naoVista = null;
  estado.abafada = 1;
  if (contexto) tocarFaixa(contexto);
}

// O volume muda na hora em que o jogador mexe nele.
aoMudarAjustes(() => { for (const [nome, a] of Object.entries(canal)) if (a && !a.dataset.calada) a.volume = alvoDe(nome); });

function mudar(novo) {
  if (Object.entries(novo).every(([k, v]) => estado[k] === v)) return;
  const entrou = novo.intensa && !estado.intensa;
  Object.assign(estado, novo);
  if (estado.intensa && !canal.feras) { canal.feras = abrir(TRILHA_DAS_FERAS, { loop: true }); canal.feras.dataset.calada = '1'; }
  // Entra do começo, ou no ponto em que a versão calma estava; depois do vídeo, segue de onde parou.
  if (entrou && canal.feras.dataset.calada) canal.feras.currentTime = canal.tema?.loop ? canal.tema.currentTime : 0;
  acertar();
}
// Na última chance o mundo some: a música cai e sobra o coração (D-210).
export const abafarMusica = (sim) => mudar({ abafada: sim ? 0.22 : 1 });
// As feras em campo tomam o lugar do tema; no vídeo de entrada, as duas calam para o toque da fera (D-239).
export const musicaDasFeras = (intensa, video) => mudar({ intensa: Boolean(intensa), video: Boolean(video) });

export function pararMusica() {
  tocarMusica(null);
}
