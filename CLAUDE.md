# Nasnas

Multiplayer .io-style swamp brawler. Browser first, app later.

Index only. Read a doc when the task touches it. The code is the convention: match what's there.

## Docs

- [Architecture](.claude/docs/architecture.md): packages, stack, where code goes
- [Simulation](.claude/docs/simulation.md): the deterministic sim core and its rules
- [Debugging and QA](.claude/docs/qa-cli.md): overlay, `window.__nasnas`, `npm run qa` (your eyes)
- [Testing](.claude/docs/testing.md): what to test and how

## Rules

1. Game feel comes first. If a change makes moving feel worse, it's wrong.
2. Gameplay logic lives in `packages/shared` and stays deterministic. Server and client both run it.
3. No magic numbers: gameplay in `shared/src/tuning.ts`, visuals in `client/src/render/theme.ts`.
4. See it before you ship it: run `npm run qa` on anything visible, plus `npm test` and `npm run typecheck`.
5. Unclear requirement? Flag it, don't invent it. Drift from these rules gets fixed, not copied.
6. Branch and PR, never push to `main`. Small PRs, one goal each.
