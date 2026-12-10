import type { GameMap } from "@nasnas/shared";

/** What the renderer needs for one player this frame (already interpolated). */
export interface ViewPlayer {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  inWater: boolean;
  dashing: boolean;
}

/** A source of world state: the local sim, or a server room. The renderer only sees this. */
export interface Session {
  readonly mode: "local" | "online";
  readonly map: GameMap;
  readonly localId: string;
  tick(): number;
  /** Advance by real elapsed time. */
  update(dtMs: number): void;
  players(): ViewPlayer[];
}
