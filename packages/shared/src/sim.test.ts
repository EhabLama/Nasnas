import { describe, expect, it } from "vitest";
import { generateMap } from "./map.ts";
import { hashWorld, runReplay } from "./replay.ts";
import type { Replay } from "./replay.ts";
import { Rng } from "./rng.ts";
import { addPlayer, createWorld, stepWorld } from "./sim.ts";
import type { Input } from "./sim.ts";
import { TUNING } from "./tuning.ts";

function randomReplay(seed: number, ticks: number): Replay {
  const rng = new Rng(seed + 1);
  const ids = ["a", "b", "c"];
  const frames: Record<string, Input>[] = [];
  for (let t = 0; t < ticks; t++) {
    const frame: Record<string, Input> = {};
    for (const id of ids) frame[id] = { mx: rng.int(-1, 2), my: rng.int(-1, 2), dash: rng.next() < 0.05 };
    frames.push(frame);
  }
  return { seed, playerIds: ids, frames };
}

describe("map", () => {
  it("is the same for the same seed", () => {
    expect(generateMap(42)).toEqual(generateMap(42));
    expect(generateMap(42)).not.toEqual(generateMap(43));
  });

  it("keeps the spawn clear of rocks", () => {
    const map = generateMap(7);
    for (const r of map.rocks) {
      expect(Math.hypot(r.x - map.spawn.x, r.y - map.spawn.y)).toBeGreaterThan(TUNING.map.spawnClearRadius);
    }
  });
});

describe("sim", () => {
  it("is deterministic: same replay, same hash", () => {
    const replay = randomReplay(123, 600);
    expect(hashWorld(runReplay(replay))).toBe(hashWorld(runReplay(replay)));
  });

  it("moves a player toward input and caps speed", () => {
    const map = generateMap(1);
    const world = createWorld(1);
    const p = addPlayer(world, map, "p");
    const x0 = p.x;
    for (let i = 0; i < 60; i++) stepWorld(world, map, { p: { mx: 1, my: 0, dash: false } });
    expect(p.x).toBeGreaterThan(x0 + 100);
    expect(Math.hypot(p.vx, p.vy)).toBeLessThanOrEqual(TUNING.player.maxSpeed + 1e-6);
  });

  it("dash is faster than running and has a cooldown", () => {
    const map = generateMap(1);
    const world = createWorld(1);
    const p = addPlayer(world, map, "p");
    stepWorld(world, map, { p: { mx: 1, my: 0, dash: true } });
    expect(p.vx).toBeGreaterThan(TUNING.player.maxSpeed);
    expect(p.dashCooldown).toBe(TUNING.player.dashCooldownTicks);
  });

  it("never leaves a player inside a rock or outside the map", () => {
    const replay = randomReplay(9, 2000);
    const map = generateMap(replay.seed);
    const r = TUNING.player.radius;
    for (const tick of [500, 1000, 2000]) {
      const world = runReplay(replay, tick);
      for (const p of Object.values(world.players)) {
        expect(p.x).toBeGreaterThanOrEqual(r);
        expect(p.y).toBeLessThanOrEqual(map.height - r);
        for (const rock of map.rocks) {
          expect(Math.hypot(p.x - rock.x, p.y - rock.y)).toBeGreaterThan(rock.r + r - 0.5);
        }
      }
    }
  });
});
