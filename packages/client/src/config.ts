// Everything a URL can change. Example: /?seed=7&debug=1&server=ws://localhost:2567
const params = new URLSearchParams(location.search);

export const CONFIG = {
  seed: Number(params.get("seed") ?? 1),
  debug: params.has("debug"),
  /** Start paused; the sim only advances via window.__nasnas. Used by the QA CLI. */
  paused: params.has("paused"),
  /** Set to join a Colyseus room instead of running the sim locally. */
  server: params.get("server"),
};
