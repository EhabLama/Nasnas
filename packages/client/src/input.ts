import type { Input } from "@nasnas/shared";

const KEYS = {
  up: ["KeyW", "ArrowUp"],
  down: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  dash: ["Space", "ShiftLeft", "ShiftRight"],
};

/** Keyboard -> Input. Dash is edge-triggered: one press = one dash request. */
export class Keyboard {
  private held = new Set<string>();
  private dashQueued = false;

  constructor() {
    addEventListener("keydown", (e) => {
      if (e.repeat) return;
      this.held.add(e.code);
      if (KEYS.dash.includes(e.code)) { this.dashQueued = true; e.preventDefault(); }
    });
    addEventListener("keyup", (e) => this.held.delete(e.code));
    addEventListener("blur", () => this.held.clear());
  }

  /** Read and consume this tick's input. */
  take(): Input {
    const on = (codes: string[]) => codes.some((c) => this.held.has(c));
    const input = {
      mx: (on(KEYS.right) ? 1 : 0) - (on(KEYS.left) ? 1 : 0),
      my: (on(KEYS.down) ? 1 : 0) - (on(KEYS.up) ? 1 : 0),
      dash: this.dashQueued,
    };
    this.dashQueued = false;
    return input;
  }
}
