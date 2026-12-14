// Keyboard and mouse input, reduced to the few verbs the game needs:
// press (down), release (up), and the keys the HUD names.
export class Input {
  constructor(canvas) {
    this.reel = false; // held: reeling in, or charging a cast
    this.pressed = false; // edge: went down this frame
    this.released = false; // edge: went up this frame
    this.key = null; // edge: a key pressed this frame
    this._down = false;

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!this._down) this.pressed = true;
      this._down = true;
      this.reel = true;
    });
    window.addEventListener('pointerup', () => {
      if (this._down) this.released = true;
      this._down = false;
      this.reel = false;
    });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!this._down) this.pressed = true;
        this._down = true;
        this.reel = true;
      } else {
        this.key = e.key.toLowerCase();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        if (this._down) this.released = true;
        this._down = false;
        this.reel = false;
      }
    });
    window.addEventListener('blur', () => {
      this._down = false;
      this.reel = false;
    });
  }

  /** Clear the one-frame edges after the world has read them. */
  endFrame() {
    this.pressed = false;
    this.released = false;
    this.key = null;
  }
}
