// input.js — keyboard plus pointer steering, with edge-triggered presses
// (jump/dash/pause/restart) kept separate from held keys.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // consumed once per frame by the game loop
    this.pointer = { active: false, x: 0, y: 0 };
    this.onFirstGesture = null;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.keys.add(event.key.toLowerCase());
        this.pressed.add(event.key.toLowerCase());
      }
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.active = true;
      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
      if (this.onFirstGesture) this.onFirstGesture();
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!this.pointer.active) return;
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
    });
    window.addEventListener('pointerup', () => {
      this.pointer.active = false;
    });
  }

  held(...names) {
    return names.some((n) => this.keys.has(n));
  }

  // True once for the frame after the key went down.
  wasPressed(...names) {
    return names.some((n) => this.pressed.has(n));
  }

  endFrame() {
    this.pressed.clear();
  }

  get left() {
    return this.held('arrowleft', 'a');
  }

  get right() {
    return this.held('arrowright', 'd');
  }

  get up() {
    return this.held('arrowup', 'w');
  }

  get down() {
    return this.held('arrowdown', 's');
  }

  get dash() {
    return this.wasPressed(' ', 'shift');
  }

  get restart() {
    return this.wasPressed('r', 'enter');
  }

  get pause() {
    return this.wasPressed('p', 'escape');
  }

  get mute() {
    return this.wasPressed('m');
  }
}
