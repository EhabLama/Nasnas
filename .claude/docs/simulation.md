# Simulation

`packages/shared/src/sim.ts`. Same inputs, same seed => same state, on client and server.

- Fixed tick (`TUNING.tickRate`). Never use real time inside the sim.
- Randomness only via `Rng` with state stored in the world. Never `Math.random`.
- Iterate players in sorted id order.
- All state is plain data, so it can be hashed (`hashWorld`) and replayed (`runReplay`).
- Rendering never writes to sim state. Interpolate in the client instead.
- New gameplay numbers go in `tuning.ts`.

A replay is `{ seed, playerIds, frames }`. If a bug can be reproduced, it can be saved as a replay and turned into a test.
