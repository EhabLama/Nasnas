import { IDLE, TUNING, hashWorld, runReplay, type Input, type Replay } from "@nasnas/shared";
import type { LocalSession } from "../local-session.ts";
import type { Session } from "../session.ts";

/**
 * window.__nasnas: the handle agents, the QA CLI and you (in devtools) use to inspect and drive the game.
 * Deterministic control (step/run/replay) works in local mode only.
 */
export interface DebugBridge {
  state(): unknown;
  tuning: typeof TUNING;
  pause(): void;
  resume(): void;
  /** Advance n ticks with a fixed input, synchronously. Pauses real-time first. */
  run(input?: Partial<Input>, ticks?: number): unknown;
  teleport(x: number, y: number): void;
  reset(seed?: number): void;
  /** Everything since the last reset: seed + per-tick inputs. */
  replay(): Replay;
  /** Rebuild state from a replay and check it matches. */
  verifyReplay(replay?: Replay): { ok: boolean; expected: string; actual: string };
  setDebug(on: boolean): void;
  errors: string[];
}

export function installBridge(
  getSession: () => Session,
  hooks: { setDebug(on: boolean): void; reset(seed: number): void },
): DebugBridge {
  const errors: string[] = [];
  addEventListener("error", (e) => errors.push(String(e.message)));
  addEventListener("unhandledrejection", (e) => errors.push(String(e.reason)));

  const local = (): LocalSession => {
    const s = getSession();
    if (s.mode !== "local") throw new Error("only available in local mode");
    return s as LocalSession;
  };

  const bridge: DebugBridge = {
    tuning: TUNING,
    errors,
    state() {
      const s = getSession();
      const base = { mode: s.mode, seed: s.map.seed, tick: s.tick(), localId: s.localId, errors };
      if (s.mode !== "local") return { ...base, players: s.players() };
      const l = s as LocalSession;
      return { ...base, paused: l.paused, hash: hashWorld(l.world), me: l.world.players[l.localId], players: l.world.players };
    },
    pause() { local().paused = true; },
    resume() { local().paused = false; },
    run(input = {}, ticks = 1) {
      const l = local();
      l.paused = true;
      const full: Input = { ...IDLE, ...input };
      for (let i = 0; i < ticks; i++) l.step(i === 0 ? full : { ...full, dash: false });
      return bridge.state();
    },
    teleport(x, y) {
      const p = local().world.players[local().localId]!;
      p.x = x; p.y = y; p.vx = 0; p.vy = 0;
    },
    reset(seed) { hooks.reset(seed ?? getSession().map.seed); },
    replay() { return structuredClone(local().replay); },
    verifyReplay(replay) {
      const l = local();
      const r = replay ?? l.replay;
      const expected = hashWorld(l.world);
      const actual = hashWorld(runReplay(r));
      return { ok: expected === actual, expected, actual };
    },
    setDebug(on) { hooks.setDebug(on); },
  };
  (window as unknown as { __nasnas: DebugBridge }).__nasnas = bridge;
  return bridge;
}
