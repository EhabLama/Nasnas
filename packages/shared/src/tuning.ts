// Every gameplay number lives here. Rendering numbers live in client/src/render/theme.ts.
export const TUNING = {
  tickRate: 60,
  player: {
    radius: 14,
    maxSpeed: 260, // px/s
    accelRate: 12, // how fast velocity reaches the target while steering (1/s)
    stopRate: 7, // how fast velocity decays with no input (1/s). Lower = more slide.
    waterSpeedMul: 0.55,
    dashSpeed: 760,
    dashTicks: 9,
    dashCooldownTicks: 36,
  },
  map: {
    width: 4096,
    height: 4096,
    rocks: 90,
    pools: 28,
    flora: 900,
    spawnClearRadius: 220,
  },
} as const;

export const DT = 1 / TUNING.tickRate;
