import { Room, type Client } from "@colyseus/core";
import {
  IDLE, MSG, TUNING, addPlayer, createWorld, generateMap, removePlayer, stepWorld,
  type GameMap, type Input, type World,
} from "@nasnas/shared";
import { NetPlayer, SandboxState } from "./state.ts";

export interface SandboxOptions { seed?: number }

/** Authoritative room: runs the shared sim at TUNING.tickRate and mirrors it into schema state. */
export class SandboxRoom extends Room<{ state: SandboxState }> {
  maxClients = 64;
  state = new SandboxState();
  private map!: GameMap;
  private world!: World;
  private latestInput: Record<string, Input> = {};

  onCreate(options: SandboxOptions = {}) {
    const seed = options.seed ?? 1;
    this.map = generateMap(seed);
    this.world = createWorld(seed);
    this.state.seed = seed;

    this.onMessage(MSG.input, (client: Client, input: Partial<Input>) => {
      this.latestInput[client.sessionId] = {
        mx: Number(input.mx) || 0,
        my: Number(input.my) || 0,
        dash: Boolean(input.dash),
      };
    });

    this.setSimulationInterval(() => this.tick(), 1000 / TUNING.tickRate);
  }

  onJoin(client: Client) {
    const p = addPlayer(this.world, this.map, client.sessionId);
    this.state.players.set(client.sessionId, new NetPlayer({ x: p.x, y: p.y, vx: 0, vy: 0, inWater: false }));
    this.latestInput[client.sessionId] = { ...IDLE };
  }

  onLeave(client: Client) {
    removePlayer(this.world, client.sessionId);
    this.state.players.delete(client.sessionId);
    delete this.latestInput[client.sessionId];
  }

  private tick() {
    stepWorld(this.world, this.map, this.latestInput);
    // Dash is a one-shot press: consume it so a held message doesn't re-trigger.
    for (const input of Object.values(this.latestInput)) input.dash = false;
    this.state.tick = this.world.tick;
    for (const [id, p] of Object.entries(this.world.players)) {
      const net = this.state.players.get(id);
      if (!net) continue;
      net.x = p.x; net.y = p.y; net.vx = p.vx; net.vy = p.vy; net.inWater = p.inWater;
    }
  }
}
