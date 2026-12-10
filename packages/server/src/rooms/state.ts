import { schema, t, type SchemaType } from "@colyseus/schema";

// Network view of the sim. The sim itself (shared/) stays plain objects; mirror into here each tick.
export const NetPlayer = schema({
  x: t.number(),
  y: t.number(),
  vx: t.number(),
  vy: t.number(),
  inWater: t.boolean(),
}, "NetPlayer");
export type NetPlayer = SchemaType<typeof NetPlayer>;

export const SandboxState = schema({
  seed: t.number(),
  tick: t.number(),
  players: t.map(NetPlayer),
}, "SandboxState");
export type SandboxState = SchemaType<typeof SandboxState>;
