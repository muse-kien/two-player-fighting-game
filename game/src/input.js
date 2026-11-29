// Ember Clash — keyboard input.
// One job: turn raw key events into per-player intents, and expose the
// one-shot presses (attacks, fireball, menu keys) exactly once per press.
//
// Player 1: A/D move, W jump, S crouch/block, F light, G heavy, R fireball.
// Player 2: arrows move/jump/crouch, K light, L heavy, / fireball.
// Shared: Enter confirm, M mute, P or Escape pause, 1/2 pick a mode.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', fireball: 'KeyR',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
  light: 'KeyK', heavy: 'KeyL', fireball: 'Slash',
};

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // codes pressed since the last frame was consumed
    this.onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this.onKeyUp = (e) => this.down.delete(e.code);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  held(code) {
    return this.down.has(code);
  }

  // True once for the frame the key went down; call once per frame.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }

  intentsFor(keys) {
    return {
      left: this.held(keys.left),
      right: this.held(keys.right),
      jump: this.held(keys.jump),
      crouch: this.held(keys.crouch),
      light: this.wasPressed(keys.light),
      heavy: this.wasPressed(keys.heavy),
      fireball: this.wasPressed(keys.fireball),
    };
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
