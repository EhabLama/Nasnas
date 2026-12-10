import { DEFAULT_PORT } from "@nasnas/shared";
import { server } from "./app.ts";

const port = Number(process.env.PORT ?? DEFAULT_PORT);
await server.listen(port);
console.log(`nasnas server listening on ws://localhost:${port}`);
