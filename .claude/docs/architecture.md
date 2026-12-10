# Architecture

npm workspaces, TypeScript everywhere, no build step for shared code (imported as source).

- `packages/shared`: sim, map generation, tuning, protocol. Pure TS, no DOM, no Node APIs.
- `packages/client`: Vite + PixiJS v8. `local-session.ts` runs the sim in the browser, `online-session.ts` joins the server. The renderer only sees the `Session` interface.
- `packages/server`: Colyseus 0.18. `SandboxRoom` runs the shared sim and mirrors it into schema state.
- `scripts/qa.ts`: the QA CLI.

Planned, not built: Capacitor (mobile), Howler (audio), client prediction, chunked rooms for ~500 players.

## Run

- `npm run dev`: client only, local sim (http://localhost:5173)
- `npm run dev:server`, then open `/?server=ws://localhost:2567`: online
- URL flags: `seed=N`, `debug`, `paused`, `server=URL`
