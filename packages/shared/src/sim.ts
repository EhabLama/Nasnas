import type { GameMap } from "./map.ts";
import { inPool } from "./map.ts";
import { Rng } from "./rng.ts";
import { DT, TUNING } from "./tuning.ts";

/** One tick of intent from one player. mx/my are -1..1. */
export interface Input { mx: number; my: number; dash: boolean }
export const IDLE: Input = Object.freeze({ mx: 0, my: 0, dash: false });

export interface Player {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Last non-zero move direction (unit vector). */
  fx: number;
  fy: number;
  dashTicks: number;
  dashCooldown: number;
  inWater: boolean;
}

export interface World {
  tick: number;
  rng: number;
  players: Record<string, Player>;
}

export function createWorld(seed: number): World {
  return { tick: 0, rng: seed ^ 0x9e3779b9, players: {} };
}

export function addPlayer(world: World, map: GameMap, id: string): Player {
  const rng = new Rng(world.rng);
  const angle = rng.range(0, Math.PI * 2);
  const dist = rng.range(0, 80);
  world.rng = rng.state;
  const p: Player = {
    id,
    x: map.spawn.x + Math.cos(angle) * dist,
    y: map.spawn.y + Math.sin(angle) * dist,
    vx: 0, vy: 0, fx: 0, fy: 1,
    dashTicks: 0, dashCooldown: 0, inWater: false,
  };
  world.players[id] = p;
  return p;
}

export function removePlayer(world: World, id: string): void {
  delete world.players[id];
}

/** Advance the world one fixed tick. Deterministic: same world + map + inputs => same result. */
export function stepWorld(world: World, map: GameMap, inputs: Readonly<Record<string, Input>>): void {
  for (const id of Object.keys(world.players).sort()) {
    stepPlayer(world.players[id]!, map, inputs[id] ?? IDLE);
  }
  world.tick++;
}

function stepPlayer(p: Player, map: GameMap, input: Input): void {
  const T = TUNING.player;
  let mx = clamp(input.mx, -1, 1);
  let my = clamp(input.my, -1, 1);
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  if (len > 0.001) { p.fx = mx / Math.max(len, 1e-6); p.fy = my / Math.max(len, 1e-6); }

  if (p.dashCooldown > 0) p.dashCooldown--;
  if (input.dash && p.dashCooldown === 0 && p.dashTicks === 0) {
    p.dashTicks = T.dashTicks;
    p.dashCooldown = T.dashCooldownTicks;
    p.vx = p.fx * T.dashSpeed;
    p.vy = p.fy * T.dashSpeed;
  }

  p.inWater = inPool(map, p.x, p.y);
  if (p.dashTicks > 0) {
    p.dashTicks--;
  } else {
    const speed = T.maxSpeed * (p.inWater ? T.waterSpeedMul : 1);
    const rate = len > 0.001 ? T.accelRate : T.stopRate;
    const k = Math.min(1, rate * DT);
    p.vx += (mx * speed - p.vx) * k;
    p.vy += (my * speed - p.vy) * k;
  }

  p.x += p.vx * DT;
  p.y += p.vy * DT;
  collide(p, map);
}

function collide(p: Player, map: GameMap): void {
  const r = TUNING.player.radius;
  for (const rock of map.rocks) {
    const dx = p.x - rock.x;
    const dy = p.y - rock.y;
    const min = r + rock.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min) continue;
    const d = Math.sqrt(d2) || 1e-6;
    const nx = dx / d;
    const ny = dy / d;
    p.x = rock.x + nx * min;
    p.y = rock.y + ny * min;
    const vn = p.vx * nx + p.vy * ny;
    if (vn < 0) { p.vx -= vn * nx; p.vy -= vn * ny; } // slide along the rock
  }
  p.x = clamp(p.x, r, map.width - r);
  p.y = clamp(p.y, r, map.height - r);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
