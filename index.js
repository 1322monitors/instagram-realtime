// Real-time Instagram monitor over WebSocket (Node 18+).
// Prints posts, Reels, carousels and Stories from the public accounts on your
// 1322 tracked list. See README for setup.
//
//   IG_WS_URL and IG_WS_KEY   ws_url and ws_key from GET https://1322.io/v1/dashboard
//   or only IG_WS_URL, with the complete URL from Copy URL on the Workspace
//   page of your dashboard (it already has the key in it).
//
// The WebSocket takes ws_key. The API key is for REST and is refused here.
import WebSocket from "ws";
import { pathToFileURL } from "node:url";

const seen = new Set(); // post keys already printed, oldest first
const SEEN_MAX = 10000;

// The final WebSocket URL: ws_url plus ?key=<ws_key>, or null if a value is missing.
export function wsUrl(env = process.env) {
  const base = env.IG_WS_URL || "";
  if (/[?&]key=./.test(base)) return base; // a Copy URL value already has the key
  if (!base || !env.IG_WS_KEY) return null;
  return `${base}?key=${encodeURIComponent(env.IG_WS_KEY)}`;
}

// One line for an InstagramPost, or null for messages this example ignores.
// There is no type field: post_type is "post", "reel", "story" or "carousel".
export function describe(post) {
  if (post.platform !== "instagram") return null;
  const media = Array.isArray(post.media) ? post.media.length : 0;
  // These fields appear only when the post has that context.
  const badges = [
    post.is_collab && "collab",
    post.is_paid_partnership && "paid partnership",
    post.is_pinned && "pinned",
    post.location?.name && `at ${post.location.name}`,
  ].filter(Boolean);
  const extra = badges.length ? ` [${badges.join(", ")}]` : "";
  return `[${post.timestamp ?? ""}] ${post.post_type ?? "post"} @${post.username ?? "?"} (${media} media)${extra}: ${post.text ?? ""}`;
}

export function handle(raw) {
  let post;
  try { post = JSON.parse(raw.toString()); } catch { return; }
  if (!post || typeof post !== "object" || Array.isArray(post)) return;
  const line = describe(post);
  if (!line) return;
  if (post.key) { // the post ID: dedupe on it
    if (seen.has(post.key)) return;
    seen.add(post.key);
    if (seen.size > SEEN_MAX) seen.delete(seen.values().next().value);
  }
  console.log(line);
}

// Events are not queued while disconnected: reconnect with a capped backoff.
let backoff = 1000;

function connect(url) {
  const ws = new WebSocket(url);
  ws.on("open", () => { backoff = 1000; console.log("connected to instagram feed"); });
  ws.on("message", (raw) => handle(raw));
  ws.on("error", (err) => console.error("ws error:", err.message));
  ws.on("close", () => {
    console.log(`disconnected; reconnecting in ${backoff / 1000}s`);
    setTimeout(() => connect(url), backoff);
    backoff = Math.min(backoff * 2, 30000);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = wsUrl();
  if (!url) {
    console.error("set IG_WS_URL and IG_WS_KEY (see README)");
    process.exit(1);
  }
  connect(url);
}
