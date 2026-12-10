# Debugging and QA

## QA CLI (use it before every commit that changes something visible)

```sh
npm run qa -- --steps "right:60,dash+down:1,wait:30" --seed 7 --out .qa-out/shot.png
```

Boots its own Vite server (or `--url`), loads the game paused, runs the steps deterministically, then saves a screenshot and prints JSON: state, hash, replay check, console errors. Exits 1 on a page error or a replay mismatch. Read the screenshot.

Steps: `up down left right dash wait`, combine with `+`, hold for N ticks with `:N`.
First run on a new machine: `npx playwright install chromium`.

## In the browser

- `/?debug` or the backquote key: overlay with fps, tick, position, velocity, colliders.
- Local mode keys: `P` pause, `.` step one tick, `R` reset, `N` new seed.
- `window.__nasnas` in devtools: `state()`, `run(input, ticks)`, `pause()`, `resume()`, `teleport(x, y)`, `reset(seed)`, `replay()`, `verifyReplay()`, `errors`. Source: `client/src/debug/bridge.ts`.

`teleport` is not recorded, so `verifyReplay` fails after it. That's expected.

Add new debug hooks to the bridge, not ad hoc globals.
