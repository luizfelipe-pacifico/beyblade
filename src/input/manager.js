'use client';

import { ajustes } from '../game/ajustes.js';
import { distribuirControles, emUso, lerAparelhos, usaTeclado } from './devices.js';
import { ACTIONS, DEFAULT_DEADZONE, KEYBOARD, makeFrame, readKeys, readPad } from './frame.js';

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
const isTyping = (el) => el instanceof HTMLElement && Boolean(el.closest('input, textarea, select, [contenteditable="true"]'));

// Lê os dois jogadores a cada poll(). navigator.getGamepads() é chamado de novo a cada tick
// porque os objetos são snapshots; porta 1 = P1, porta 2 = P2 (CONTROLLERS.md).
export class InputManager {
  // sozinho: contra a CPU o P1 joga com qualquer um dos lados do teclado (WASD ou setas).
  constructor({ deadzone = DEFAULT_DEADZONE, sozinho = false } = {}) {
    this.deadzone = deadzone;
    this.sozinho = sozinho;
    this.aparelhos = lerAparelhos();
    this.portas = [null, null];
    this.keys = new Set();
    this.tocadas = new Set(); // apertadas desde a última leitura: um toque mais curto que um quadro também vale
    this.prev = [{}, {}];
    this.devices = ['teclado', 'teclado']; // o último que cada um usou: é o que as dicas da tela mostram (D-265)
    this.ligado = [false, false];
    this.onKeyDown = (e) => {
      if (isTyping(e.target)) return;
      if (SCROLL_KEYS.has(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (!e.repeat) this.tocadas.add(e.code);
    };
    this.onKeyUp = (e) => this.keys.delete(e.code);
    // Tecla segura durante um Alt+Tab ficaria "apertada" para sempre.
    this.onBlur = () => { this.keys.clear(); this.tocadas.clear(); };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  // Depois da pausa ou do vídeo, o botão que os fechou só volta a valer quando for solto: senão ele vira um golpe.
  soltarAntes() {
    this.presas = [new Set(ACTIONS), new Set(ACTIONS)];
  }

  poll() {
    this.prevMenu = null;
    const pads = [...(navigator.getGamepads?.() ?? [])];
    this.portas = distribuirControles(this.aparelhos, pads.map(Boolean));
    const teclasAgora = new Set([...this.keys, ...this.tocadas]);
    this.tocadas.clear();
    return [0, 1].map((slot) => {
      const porta = this.portas[slot];
      const pad = porta === null ? null : readPad(pads[porta], this.deadzone);
      const teclas = usaTeclado(this.aparelhos[slot], porta) ? KEYBOARD.filter((_, k) => k === slot || (this.sozinho && slot === 0)) : [];
      const lidas = teclas.map((mapa) => readKeys(teclasAgora, mapa));
      this.devices[slot] = emUso(this.devices[slot], pad, lidas, this.ligado[slot]);
      this.ligado[slot] = Boolean(pad);
      const frame = makeFrame([pad, ...lidas], this.prev[slot]);
      for (const a of this.presas?.[slot] ?? []) {
        if (frame.held[a]) frame.held[a] = frame.pressed[a] = false;
        else this.presas[slot].delete(a);
      }
      this.prev[slot] = frame.held;
      return frame;
    });
  }

  // Na pausa, qualquer controle ou teclado manda: quem acabou de trocar de aparelho não pode ficar sem saída.
  pollMenu() {
    const teclas = new Set([...this.keys, ...this.tocadas]);
    this.tocadas.clear();
    const pads = [...(navigator.getGamepads?.() ?? [])].map((p) => readPad(p, this.deadzone));
    const frame = makeFrame([...pads, ...KEYBOARD.map((mapa) => readKeys(teclas, mapa))], this.prevMenu ?? this.prev.reduce((a, b) => Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, a[k] || b[k]]))));
    this.prevMenu = frame.held;
    this.soltarAntes();
    return [frame];
  }

  rumble(slot, strong, weak = strong, duration = 120) {
    if (!ajustes().vibracao) return;
    const pad = (navigator.getGamepads?.() ?? [])[this.portas[slot] ?? -1];
    pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {});
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
