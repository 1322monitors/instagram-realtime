// Offline checks: the final WebSocket URL and the frame handling. No 1322 key
// is needed; the connection test talks to a server on this machine.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { describe, wsUrl } from "./index.js";

test("ws_url plus ?key=<ws_key>, with the key once", () => {
  assert.equal(wsUrl({ IG_WS_URL: "wss://1322.io/ig_0a1b2c3d", IG_WS_KEY: "ws key" }), "wss://1322.io/ig_0a1b2c3d?key=ws%20key");
  const copied = "wss://1322.io/ig_0a1b2c3d?key=copied";
  assert.equal(wsUrl({ IG_WS_URL: copied }), copied);
  assert.equal(wsUrl({ IG_WS_URL: copied, IG_WS_KEY: "ws-key" }), copied);
});

test("missing values give no URL, and the API key is not used", () => {
  assert.equal(wsUrl({}), null);
  assert.equal(wsUrl({ API_KEY: "api-key" }), null);
  assert.equal(wsUrl({ IG_WS_URL: "wss://1322.io/ig_0a1b2c3d", API_KEY: "api-key" }), null);
});

test("connects to the path with the WS key and prints a post", async (t) => {
  const server = new WebSocketServer({ port: 0, host: "127.0.0.1" });
  await new Promise((resolve) => server.once("listening", resolve));
  const child = spawn(process.execPath, [fileURLToPath(new URL("./index.js", import.meta.url))], {
    env: { ...process.env, IG_WS_URL: `ws://127.0.0.1:${server.address().port}/ig_0a1b2c3d`, IG_WS_KEY: "ig-ws-key", API_KEY: "api-key" },
  });
  t.after(() => {
    child.kill();
    server.close();
  });

  const request = await new Promise((resolve) =>
    server.once("connection", (socket, req) => {
      socket.send(JSON.stringify({ platform: "instagram", key: "1", username: "examplebrand", post_type: "reel", text: "hello" }));
      resolve(req);
    })
  );
  assert.equal(request.url, "/ig_0a1b2c3d?key=ig-ws-key");
  assert.equal(request.headers["x-api-key"], undefined);
  assert.equal(request.headers.authorization, undefined);

  let out = "";
  for await (const chunk of child.stdout) {
    out += chunk;
    if (out.includes("hello")) break;
  }
  assert.match(out, /reel @examplebrand/);
});

test("ignores messages that are not Instagram posts", () => {
  assert.equal(describe({ platform: "other" }), null);
});
