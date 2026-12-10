import { Client, type Room } from "@colyseus/sdk";
import { MSG, ROOM_NAME, TUNING, generateMap, type GameMap, type Input } from "@nasnas/shared";
import type { Keyboard } from "./input.ts";
import type { Session, ViewPlayer } from "./session.ts";

interface NetPlayer { x: number; y: number; vx: number; vy: number; inWater: boolean }
interface NetState { seed: number; tick: number; players: Map<string, NetPlayer> }

const SMOOTHING = 20; // 1/s, how fast rendered positions catch up to server positions

/**
 * Joins the authoritative room. No client prediction yet: we render server state, smoothed.
 * Prediction + reconciliation is the next netcode step.
 */
export class OnlineSession implements Session {
  readonly mode = "online";
  private shown = new Map<string, ViewPlayer>();
  private lastSent = "";

  private constructor(private room: Room<any, NetState>, readonly map: GameMap, private keyboard: Keyboard) {}

  static async connect(url: string, seed: number, keyboard: Keyboard): Promise<OnlineSession> {
    const room = await new Client(url).joinOrCreate<NetState>(ROOM_NAME, { seed });
    await new Promise<void>((resolve) => room.onStateChange.once(() => resolve()));
    return new OnlineSession(room, generateMap(room.state.seed), keyboard);
  }

  get localId(): string { return this.room.sessionId; }
  tick(): number { return this.room.state.tick; }

  update(dtMs: number): void {
    const input: Input = this.keyboard.take();
    const key = JSON.stringify(input);
    if (key !== this.lastSent || input.dash) {
      this.room.send(MSG.input, input);
      this.lastSent = key;
    }

    const k = Math.min(1, SMOOTHING * (dtMs / 1000));
    const seen = new Set<string>();
    this.room.state.players.forEach((p, id) => {
      seen.add(id);
      const s = this.shown.get(id);
      const dashing = Math.hypot(p.vx, p.vy) > TUNING.player.maxSpeed * 1.1;
      if (!s || !Number.isFinite(s.x)) { this.shown.set(id, { id, x: p.x, y: p.y, vx: p.vx, vy: p.vy, inWater: p.inWater, dashing }); return; }
      s.x += (p.x - s.x) * k; s.y += (p.y - s.y) * k;
      s.vx = p.vx; s.vy = p.vy; s.inWater = p.inWater; s.dashing = dashing;
    });
    for (const id of this.shown.keys()) if (!seen.has(id)) this.shown.delete(id);
  }

  players(): ViewPlayer[] { return [...this.shown.values()]; }
}
