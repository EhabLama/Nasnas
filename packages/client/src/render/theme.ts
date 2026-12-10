// Placeholder look until the art direction is picked. All render colours and sizes live here.
export const THEME = {
  background: 0x0b0d0a,
  ground: 0x1a2117,
  groundPatch: 0x222b1d,
  mud: 0x15180f,
  pool: 0x16302e,
  poolEdge: 0x2a4a3f,
  rock: 0x3a3a36,
  rockTop: 0x4c4b45,
  shadow: 0x000000,
  flora: {
    datura: { stem: 0x3c5a2c, head: 0xe9e4d2 },
    reed: { stem: 0x4a5a2a, head: 0x6b6a3a },
    cactus: { stem: 0x3f6b45, head: 0xc76a8a },
    pitcher: { stem: 0x5b3a2a, head: 0x8a2f3a },
    mushroom: { stem: 0xb8a990, head: 0x9b6bd6 },
  },
  player: { body: 0x8a8f99, head: 0xc9b79c, ringSelf: 0xe0b23a, ringOther: 0xc8423a },
  camera: { followRate: 10 },
  debug: { collider: 0x40ff80, velocity: 0xffd040, pool: 0x40c0ff },
} as const;
