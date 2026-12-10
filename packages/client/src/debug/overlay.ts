import type { Session } from "../session.ts";

/** Text HUD for debugging. Toggle with ` (backquote). */
export class DebugOverlay {
  private el = document.createElement("pre");
  private fps = 60;

  constructor(public visible: boolean) {
    Object.assign(this.el.style, {
      position: "fixed", top: "8px", left: "8px", margin: "0", padding: "8px 10px",
      font: "12px/1.4 ui-monospace, monospace", color: "#d8f0c8", background: "rgba(0,0,0,0.6)",
      pointerEvents: "none", whiteSpace: "pre", zIndex: "10",
    });
    this.el.dataset.testid = "debug-overlay";
    document.body.appendChild(this.el);
    this.setVisible(visible);
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.el.style.display = v ? "block" : "none";
  }

  update(session: Session, dtMs: number, extra: Record<string, string | number | boolean>): void {
    this.fps += (1000 / Math.max(dtMs, 1) - this.fps) * 0.05;
    if (!this.visible) return;
    const me = session.players().find((p) => p.id === session.localId);
    const lines = [
      `fps    ${this.fps.toFixed(0)}`,
      `mode   ${session.mode}   seed ${session.map.seed}   tick ${session.tick()}`,
      `pos    ${me ? `${me.x.toFixed(1)}, ${me.y.toFixed(1)}` : "-"}`,
      `vel    ${me ? `${me.vx.toFixed(1)}, ${me.vy.toFixed(1)}  |${Math.hypot(me.vx, me.vy).toFixed(0)}|` : "-"}`,
      `water  ${me?.inWater ?? "-"}   dash ${me?.dashing ?? "-"}`,
      `players ${session.players().length}`,
      ...Object.entries(extra).map(([k, v]) => `${k.padEnd(6)} ${v}`),
      "",
      session.mode === "local" ? "` debug  P pause  . step  R reset  N new seed" : "` debug",
    ];
    this.el.textContent = lines.join("\n");
  }
}
