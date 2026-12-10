import { Rng } from "./rng.ts";
import { TUNING } from "./tuning.ts";

export interface Circle { x: number; y: number; r: number }
export type FloraKind = "datura" | "reed" | "cactus" | "pitcher" | "mushroom";
export interface Flora { x: number; y: number; kind: FloraKind; scale: number }

export interface GameMap {
  seed: number;
  width: number;
  height: number;
  /** Solid. Players are pushed out. */
  rocks: Circle[];
  /** Walkable, slows movement. */
  pools: Circle[];
  /** Decoration only. */
  flora: Flora[];
  spawn: { x: number; y: number };
}

const FLORA_KINDS: FloraKind[] = ["datura", "reed", "reed", "cactus", "pitcher", "mushroom"];

export function generateMap(seed: number): GameMap {
  const { width, height, rocks: rockCount, pools: poolCount, flora: floraCount, spawnClearRadius } = TUNING.map;
  const rng = new Rng(seed);
  const spawn = { x: width / 2, y: height / 2 };
  const clearOfSpawn = (x: number, y: number, r: number) =>
    Math.hypot(x - spawn.x, y - spawn.y) > spawnClearRadius + r;

  const pools: Circle[] = [];
  while (pools.length < poolCount) {
    const c = { x: rng.range(0, width), y: rng.range(0, height), r: rng.range(70, 220) };
    if (clearOfSpawn(c.x, c.y, c.r * 0.5)) pools.push(c);
  }

  const rocks: Circle[] = [];
  while (rocks.length < rockCount) {
    const c = { x: rng.range(0, width), y: rng.range(0, height), r: rng.range(18, 64) };
    if (clearOfSpawn(c.x, c.y, c.r)) rocks.push(c);
  }

  const flora: Flora[] = [];
  for (let i = 0; i < floraCount; i++) {
    const kind = FLORA_KINDS[rng.int(0, FLORA_KINDS.length)]!;
    flora.push({ x: rng.range(0, width), y: rng.range(0, height), kind, scale: rng.range(0.7, 1.4) });
  }

  return { seed, width, height, rocks, pools, flora, spawn };
}

export function inPool(map: GameMap, x: number, y: number): boolean {
  return map.pools.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 < p.r * p.r);
}
