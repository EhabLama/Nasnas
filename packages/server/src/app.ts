import { defineRoom, defineServer } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { ROOM_NAME } from "@nasnas/shared";
import { SandboxRoom } from "./rooms/SandboxRoom.ts";

export const server = defineServer({
  transport: new WebSocketTransport(),
  rooms: { [ROOM_NAME]: defineRoom(SandboxRoom) },
});
