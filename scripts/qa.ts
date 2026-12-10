// The QA CLI: the agent's eyes. Boots the client, drives it deterministically, prints state, saves a screenshot.
// Usage: npm run qa -- [--steps "right:60,dash+down:1,wait:30"] [--seed 7] [--out .qa-out/shot.png] [--url http://...]
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { createServer, type ViteDevServer } from "vite";

const { values: args } = parseArgs({
  options: {
    steps: { type: "string", default: "" },
    seed: { type: "string", default: "1" },
    out: { type: "string", default: ".qa-out/shot.png" },
    url: { type: "string" },
    debug: { type: "boolean", default: true },
    width: { type: "string", default: "1280" },
    height: { type: "string", default: "720" },
  },
});

type Input = { mx: number; my: number; dash: boolean };
const DIRS: Record<string, Partial<Input>> = {
  up: { my: -1 }, down: { my: 1 }, left: { mx: -1 }, right: { mx: 1 }, dash: { dash: true }, wait: {},
};

/** "right+down:30" -> hold right+down for 30 ticks. A step without :n lasts 1 tick. */
function parseSteps(spec: string): { input: Input; ticks: number }[] {
  return spec.split(",").map((s) => s.trim()).filter(Boolean).map((step) => {
    const [keys = "", n] = step.split(":");
    const input: Input = { mx: 0, my: 0, dash: false };
    for (const k of keys.split("+")) {
      const d = DIRS[k];
      if (!d) throw new Error(`unknown step "${k}" (use ${Object.keys(DIRS).join(", ")})`);
      Object.assign(input, { mx: input.mx + (d.mx ?? 0), my: input.my + (d.my ?? 0), dash: input.dash || !!d.dash });
    }
    return { input, ticks: n ? Number(n) : 1 };
  });
}

let vite: ViteDevServer | undefined;
let base = args.url;
if (!base) {
  vite = await createServer({ root: resolve(import.meta.dirname, "../packages/client"), logLevel: "error", server: { port: 0 } });
  await vite.listen();
  base = vite.resolvedUrls!.local[0]!;
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: Number(args.width), height: Number(args.height) } });
  const console_: string[] = [];
  page.on("console", (m) => { if (m.text().includes("GL Driver Message")) return; if (m.type() === "error" || m.type() === "warning") console_.push(`${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => console_.push(`pageerror: ${e.message}`));

  const url = new URL(base);
  url.searchParams.set("seed", args.seed!);
  url.searchParams.set("paused", "");
  if (args.debug) url.searchParams.set("debug", "");
  await page.goto(url.toString());
  await page.waitForFunction(() => "__nasnas" in window, null, { timeout: 15000 });

  for (const { input, ticks } of parseSteps(args.steps!)) {
    await page.evaluate(([i, n]) => (window as any).__nasnas.run(i, n), [input, ticks] as const);
  }
  await page.waitForTimeout(100); // let a couple of frames render the final state

  const out = resolve(args.out!);
  mkdirSync(dirname(out), { recursive: true });
  await page.screenshot({ path: out });
  const state = await page.evaluate(() => (window as any).__nasnas.state());
  const replay = await page.evaluate(() => (window as any).__nasnas.verifyReplay());
  const { players: _omit, ...summary } = state;
  console.log(JSON.stringify({ screenshot: out, replay, console: console_, ...summary }, null, 2));
  if (console_.some((l) => l.startsWith("error") || l.startsWith("pageerror")) || !replay.ok) process.exitCode = 1;
} finally {
  await browser.close();
  await vite?.close();
}
