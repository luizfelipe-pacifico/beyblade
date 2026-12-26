'use client';

import { distribuirControles, lerAparelhos, usaTeclado } from './devices';
import { DEFAULT_DEADZONE, KEYBOARD, makeFrame, readKeys, readPad } from './frame';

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
    this.prev = [{}, {}];
    this.devices = ['teclado', 'teclado'];
    this.onKeyDown = (e) => {
      if (isTyping(e.target)) return;
      if (SCROLL_KEYS.has(e.code)) e.preventDefault();
      this.keys.add(e.code);
    };
    this.onKeyUp = (e) => this.keys.delete(e.code);
    // Tecla segura durante um Alt+Tab ficaria "apertada" para sempre.
    this.onBlur = () => this.keys.clear();
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  poll() {
    const pads = [...(navigator.getGamepads?.() ?? [])];
    this.portas = distribuirControles(this.aparelhos, pads.map(Boolean));
    return [0, 1].map((slot) => {
      const porta = this.portas[slot];
      const pad = porta === null ? null : readPad(pads[porta], this.deadzone);
      this.devices[slot] = pad ? 'controle' : 'teclado';
      const teclas = usaTeclado(this.aparelhos[slot], porta) ? KEYBOARD.filter((_, k) => k === slot || (this.sozinho && slot === 0)) : [];
      const frame = makeFrame([pad, ...teclas.map((mapa) => readKeys(this.keys, mapa))], this.prev[slot]);
      this.prev[slot] = frame.held;
      return frame;
    });
  }

  rumble(slot, strong, weak = strong, duration = 120) {
    const pad = (navigator.getGamepads?.() ?? [])[this.portas[slot] ?? -1];
    pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {});
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
