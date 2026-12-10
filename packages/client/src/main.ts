import { Application } from "pixi.js";
import { CONFIG } from "./config.ts";
import { DebugOverlay } from "./debug/overlay.ts";
import { installBridge } from "./debug/bridge.ts";
import { Keyboard } from "./input.ts";
import { LocalSession } from "./local-session.ts";
import { OnlineSession } from "./online-session.ts";
import { WorldView } from "./render/world-view.ts";
import { THEME } from "./render/theme.ts";
import type { Session } from "./session.ts";

const app = new Application();
await app.init({ resizeTo: window, background: THEME.background, antialias: true });
document.body.prepend(app.canvas);

const keyboard = new Keyboard();
let session: Session = CONFIG.server
  ? await OnlineSession.connect(CONFIG.server, CONFIG.seed, keyboard)
  : new LocalSession(CONFIG.seed, keyboard, CONFIG.paused);
let view = new WorldView(app, session.map);
const overlay = new DebugOverlay(CONFIG.debug);

function resetLocal(seed: number) {
  if (!(session instanceof LocalSession)) return;
  session.reset(seed);
  view.destroy();
  view = new WorldView(app, session.map);
}

installBridge(() => session, {
  setDebug: (on) => overlay.setVisible(on),
  reset: resetLocal,
});

addEventListener("keydown", (e) => {
  if (e.code === "Backquote") overlay.setVisible(!overlay.visible);
  if (!(session instanceof LocalSession)) return;
  if (e.code === "KeyP") session.paused = !session.paused;
  if (e.code === "Period" && session.paused) session.step(keyboard.take());
  if (e.code === "KeyR") resetLocal(session.map.seed);
  if (e.code === "KeyN") resetLocal((Math.random() * 1e9) | 0);
});

app.ticker.add((ticker) => {
  const dt = ticker.deltaMS;
  session.update(dt);
  const players = session.players();
  view.render(players, session.localId, dt, session instanceof LocalSession && session.paused);
  if (overlay.visible) view.drawDebug(players);
  else view.clearDebug();
  overlay.update(session, dt, session instanceof LocalSession ? { paused: session.paused } : {});
});
