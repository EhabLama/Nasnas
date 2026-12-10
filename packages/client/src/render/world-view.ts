import { Container, Graphics, type Application } from "pixi.js";
import { Rng, TUNING, type Flora, type GameMap } from "@nasnas/shared";
import type { ViewPlayer } from "../session.ts";
import { THEME } from "./theme.ts";

/**
 * Three-quarter top-down: flat ground layer, then one y-sorted layer for everything that stands up
 * (rocks, flora, players), so things lower on screen draw in front.
 */
export class WorldView {
  readonly root = new Container();
  readonly ground = new Container();
  readonly standing = new Container({ sortableChildren: true });
  readonly debugLayer = new Graphics();
  private playerViews = new Map<string, Graphics>();
  private cam = { x: 0, y: 0 };

  constructor(private app: Application, readonly map: GameMap) {
    this.root.addChild(this.ground, this.standing, this.debugLayer);
    app.stage.addChild(this.root);
    this.drawGround();
    for (const rock of map.rocks) this.standing.addChild(rockView(rock.x, rock.y, rock.r));
    for (const f of map.flora) this.standing.addChild(floraView(f));
    this.cam = { ...map.spawn };
  }

  destroy(): void {
    this.app.stage.removeChild(this.root);
    this.root.destroy({ children: true });
  }

  /** snapCamera: jump straight to the player (used while paused so QA shots are framed the same). */
  render(players: ViewPlayer[], localId: string, dtMs: number, snapCamera = false): void {
    const seen = new Set<string>();
    for (const p of players) {
      seen.add(p.id);
      let g = this.playerViews.get(p.id);
      if (!g) {
        g = playerView(p.id === localId);
        this.playerViews.set(p.id, g);
        this.standing.addChild(g);
      }
      g.position.set(p.x, p.y);
      g.zIndex = p.y;
      g.alpha = p.dashing ? 0.6 : 1;
      g.scale.y = p.inWater ? 0.85 : 1; // sink a little in water
    }
    for (const [id, g] of this.playerViews) {
      if (!seen.has(id)) { g.destroy(); this.playerViews.delete(id); }
    }

    const me = players.find((p) => p.id === localId);
    if (me) {
      const k = snapCamera ? 1 : Math.min(1, THEME.camera.followRate * (dtMs / 1000));
      this.cam.x += (me.x - this.cam.x) * k;
      this.cam.y += (me.y - this.cam.y) * k;
    }
    this.root.pivot.set(Math.round(this.cam.x), Math.round(this.cam.y));
    this.root.position.set(Math.round(this.app.screen.width / 2), Math.round(this.app.screen.height / 2));
  }

  /** Collider + velocity overlay, redrawn every frame while debug is on. */
  drawDebug(players: ViewPlayer[]): void {
    const g = this.debugLayer.clear();
    const c = THEME.debug;
    for (const pool of this.map.pools) g.circle(pool.x, pool.y, pool.r).stroke({ width: 1, color: c.pool, alpha: 0.6 });
    for (const rock of this.map.rocks) g.circle(rock.x, rock.y, rock.r).stroke({ width: 1, color: c.collider });
    for (const p of players) {
      g.circle(p.x, p.y, TUNING.player.radius).stroke({ width: 1, color: c.collider });
      g.moveTo(p.x, p.y).lineTo(p.x + p.vx * 0.25, p.y + p.vy * 0.25).stroke({ width: 2, color: c.velocity });
    }
    g.rect(0, 0, this.map.width, this.map.height).stroke({ width: 2, color: c.collider, alpha: 0.5 });
  }

  clearDebug(): void { this.debugLayer.clear(); }

  private drawGround(): void {
    const { map } = this;
    const g = new Graphics();
    g.rect(0, 0, map.width, map.height).fill(THEME.ground);
    const rng = new Rng(map.seed + 99);
    for (let i = 0; i < 260; i++) {
      g.ellipse(rng.range(0, map.width), rng.range(0, map.height), rng.range(40, 180), rng.range(20, 90))
        .fill({ color: rng.next() < 0.5 ? THEME.groundPatch : THEME.mud, alpha: 0.6 });
    }
    for (const p of map.pools) {
      g.circle(p.x, p.y, p.r + 6).fill({ color: THEME.poolEdge, alpha: 0.7 });
      g.circle(p.x, p.y, p.r).fill(THEME.pool);
    }
    this.ground.addChild(g);
  }
}

function rockView(x: number, y: number, r: number): Graphics {
  const g = new Graphics();
  g.ellipse(0, r * 0.15, r * 1.05, r * 0.6).fill({ color: THEME.shadow, alpha: 0.35 });
  g.ellipse(0, -r * 0.2, r, r * 0.75).fill(THEME.rock);
  g.ellipse(-r * 0.15, -r * 0.4, r * 0.6, r * 0.4).fill(THEME.rockTop);
  g.position.set(x, y);
  g.zIndex = y;
  return g;
}

function floraView(f: Flora): Graphics {
  const colors = THEME.flora[f.kind];
  const s = f.scale;
  const g = new Graphics();
  switch (f.kind) {
    case "reed":
      for (const dx of [-4, 0, 4]) g.moveTo(dx * s, 0).lineTo(dx * 1.6 * s, -26 * s).stroke({ width: 2, color: colors.stem });
      g.ellipse(0, -28 * s, 2.5 * s, 6 * s).fill(colors.head);
      break;
    case "datura":
      g.moveTo(0, 0).lineTo(0, -14 * s).stroke({ width: 2, color: colors.stem });
      g.poly([0, -14 * s, -7 * s, -24 * s, 7 * s, -24 * s]).fill(colors.head);
      break;
    case "cactus":
      g.roundRect(-4 * s, -24 * s, 8 * s, 24 * s, 4 * s).fill(colors.stem);
      g.circle(0, -25 * s, 2.5 * s).fill(colors.head);
      break;
    case "pitcher":
      g.roundRect(-5 * s, -18 * s, 10 * s, 18 * s, 5 * s).fill(colors.head);
      g.ellipse(0, -18 * s, 5 * s, 2 * s).fill(colors.stem);
      break;
    case "mushroom":
      g.rect(-1.5 * s, -8 * s, 3 * s, 8 * s).fill(colors.stem);
      g.ellipse(0, -9 * s, 6 * s, 3.5 * s).fill(colors.head);
      break;
  }
  g.position.set(f.x, f.y);
  g.zIndex = f.y;
  return g;
}

function playerView(isSelf: boolean): Graphics {
  const r = TUNING.player.radius;
  const c = THEME.player;
  const g = new Graphics();
  g.ellipse(0, 0, r * 1.2, r * 0.55).stroke({ width: 2, color: isSelf ? c.ringSelf : c.ringOther });
  g.ellipse(0, 0, r, r * 0.45).fill({ color: THEME.shadow, alpha: 0.4 });
  g.roundRect(-r * 0.6, -r * 2.4, r * 1.2, r * 2.2, r * 0.5).fill(c.body);
  g.circle(0, -r * 2.7, r * 0.55).fill(c.head);
  return g;
}
