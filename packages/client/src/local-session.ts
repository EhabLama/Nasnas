import {
  DT, IDLE, addPlayer, createWorld, generateMap, stepWorld,
  type GameMap, type Input, type Replay, type World,
} from "@nasnas/shared";
import type { Keyboard } from "./input.ts";
import type { Session, ViewPlayer } from "./session.ts";

const MAX_CATCHUP_TICKS = 5;

/** Runs the shared sim in the browser at a fixed tick, rendering between ticks with interpolation. */
export class LocalSession implements Session {
  readonly mode = "local";
  readonly localId = "local";
  map!: GameMap;
  world!: World;
  replay!: Replay;
  paused: boolean;
  /** When set, used instead of the keyboard (debug bridge / QA). */
  inputOverride: Input | null = null;
  private acc = 0;
  private prev = new Map<string, { x: number; y: number }>();

  constructor(seed: number, private keyboard: Keyboard, paused = false) {
    this.paused = paused;
    this.reset(seed);
  }

  reset(seed: number): void {
    this.map = generateMap(seed);
    this.world = createWorld(seed);
    addPlayer(this.world, this.map, this.localId);
    this.replay = { seed, playerIds: [this.localId], frames: [] };
    this.acc = 0;
    this.snapshotPrev();
  }

  tick(): number { return this.world.tick; }

  update(dtMs: number): void {
    if (this.paused) return;
    this.acc = Math.min(this.acc + dtMs / 1000, DT * MAX_CATCHUP_TICKS);
    while (this.acc >= DT) {
      this.step(this.inputOverride ?? this.keyboard.take());
      this.acc -= DT;
    }
  }

  /** One fixed tick. Every tick is recorded, so any session can be replayed exactly. */
  step(input: Input = IDLE): void {
    this.snapshotPrev();
    const frame = { [this.localId]: { ...input } };
    this.replay.frames.push(frame);
    stepWorld(this.world, this.map, frame);
  }

  players(): ViewPlayer[] {
    const alpha = this.paused ? 1 : this.acc / DT;
    return Object.values(this.world.players).map((p) => {
      const prev = this.prev.get(p.id) ?? p;
      return {
        id: p.id,
        x: prev.x + (p.x - prev.x) * alpha,
        y: prev.y + (p.y - prev.y) * alpha,
        vx: p.vx, vy: p.vy, inWater: p.inWater, dashing: p.dashTicks > 0,
      };
    });
  }

  private snapshotPrev(): void {
    this.prev.clear();
    for (const p of Object.values(this.world.players)) this.prev.set(p.id, { x: p.x, y: p.y });
  }
}
