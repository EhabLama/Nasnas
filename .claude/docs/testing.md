# Testing

`npm test` (Vitest) and `npm run typecheck`. Tests sit beside the code as `*.test.ts`.

- Sim: test behaviour through `stepWorld` / `runReplay`, and keep the determinism test green.
- Server: boot the real room with `@colyseus/testing` (see `SandboxRoom.test.ts`).
- Bugs: reproduce first (a replay or QA steps), then fix, then keep the repro as a test.
- Visual: `npm run qa` (see qa-cli.md). No pixel snapshot tests yet.
- Performance tests: later, not now.
