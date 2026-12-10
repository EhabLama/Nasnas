import { generateMap } from "./map.ts";
import { addPlayer, createWorld, stepWorld } from "./sim.ts";
import type { Input, World } from "./sim.ts";

/** A replay is the seed, who joined, and every tick's inputs. Enough to rebuild any state. */
export interface Replay {
  seed: number;
  playerIds: string[];
  frames: Record<string, Input>[];
}

export function runReplay(replay: Replay, untilTick = replay.frames.length): World {
  const map = generateMap(replay.seed);
  const world = createWorld(replay.seed);
  for (const id of replay.playerIds) addPlayer(world, map, id);
  for (let i = 0; i < untilTick; i++) stepWorld(world, map, replay.frames[i] ?? {});
  return world;
}

/** FNV-1a over the world's numbers. Equal hashes => equal state. */
export function hashWorld(world: World): string {
  const buf = new DataView(new ArrayBuffer(8));
  let h = 0x811c9dc5;
  const mix = (n: number) => {
    buf.setFloat64(0, n);
    for (let i = 0; i < 8; i++) h = Math.imul(h ^ buf.getUint8(i), 0x01000193);
  };
  mix(world.tick);
  mix(world.rng);
  for (const id of Object.keys(world.players).sort()) {
    const p = world.players[id]!;
    for (const n of [p.x, p.y, p.vx, p.vy, p.fx, p.fy, p.dashTicks, p.dashCooldown]) mix(n);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
