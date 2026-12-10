import { boot, type ColyseusTestServer } from "@colyseus/testing";
import { MSG, ROOM_NAME } from "@nasnas/shared";
import { afterAll, beforeAll, expect, it } from "vitest";
import { server } from "../app.ts";
import type { SandboxRoom } from "./SandboxRoom.ts";

let colyseus: ColyseusTestServer;
beforeAll(async () => { colyseus = await boot(server, 2599); });
afterAll(async () => { await colyseus.shutdown(); });

it("moves a joined player when it sends input", async () => {
  const room = await colyseus.createRoom<SandboxRoom>(ROOM_NAME, { seed: 5 });
  const client = await colyseus.connectTo(room);
  await room.waitForNextPatch();
  const start = room.state.players.get(client.sessionId)!.x;

  client.send(MSG.input, { mx: 1, my: 0, dash: false });
  for (let i = 0; i < 20; i++) await room.waitForNextSimulationTick();
  await room.waitForNextPatch();

  expect(room.state.players.get(client.sessionId)!.x).toBeGreaterThan(start + 20);
  expect(client.state.players.get(client.sessionId)!.x).toBeGreaterThan(start + 20);
});
