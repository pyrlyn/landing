// Zero-dependency local mock newsletter subscribe endpoint for PYRLYN_ENV=local.
// Usage: node scripts/mock-subscribe.mjs (PORT=8787 default)
// Test cases:
//   - Any valid email -> 202 { ok: true }
//   - error@example.com or 500@example.com -> 500 { error: "..." }
//   - rate@example.com -> 429 { error: "..." }
//   - slow@example.com -> 1200ms delay, then 202
import http from "node:http";
import { isValidEmail } from "../src/lib/email.ts";

const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? "127.0.0.1";
if (!["127.0.0.1","localhost","::1"].includes(HOST)) throw Error("mock must bind loopback");

// Optional comma-separated list of additional origins, for a local preview served from another host.
const EXTRA_ORIGINS = new Set((process.env.MOCK_ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean));
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** @param {string} origin */
function allowedOrigin(origin) {
  if (EXTRA_ORIGINS.has(origin)) return true;
  try {
    const u = new URL(origin);
    return u.protocol === "http:" && LOCAL_HOSTS.has(u.hostname) && u.origin === origin;
  } catch {
    return false;
  }
}

/** @type {WeakMap<object, Record<string, string>>} */
const corsByResponse = new WeakMap();

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    ...corsByResponse.get(res),
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  /** @type {Record<string, string>} */
  const cors = { Vary: "Origin" };
  corsByResponse.set(res, cors);
  if (origin !== undefined) {
    if (!allowedOrigin(origin)) {
      sendJson(res, 403, { error: "origin not allowed." });
      return;
    }
    cors["Access-Control-Allow-Origin"] = origin;
    cors["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    cors["Access-Control-Allow-Headers"] = "Content-Type";
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    res.end();
    return;
  }

  if (req.method !== "POST" || (req.url !== "/subscribe" && req.url !== "/")) {
    sendJson(res, 404, { error: "not found" });
    return;
  }

  let raw = "";
  req.on("data", (chunk) => {
    raw += chunk;
    if (raw.length > 4096) req.destroy();
  });
  req.on("end", () => {
    let data;
    try {
      data = JSON.parse(raw || "{}");
    } catch {
      sendJson(res, 400, { error: "invalid json payload." });
      return;
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) { sendJson(res,400,{error:"invalid_request"}); return; }
    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    const token = typeof data.turnstileToken === "string" ? data.turnstileToken.trim() : "";

    if (!isValidEmail(email)) {
      sendJson(res, 400, { error: "enter a valid email address, such as you@example.com." });
      return;
    }
    if (!data || typeof data !== "object" || data.domain !== "pyrlyn.dev" || data.consent !== true || data.consent_version !== "newsletter-interest-v1" || data.website !== "" || Object.keys(data).some(key => !["email","domain","consent","consent_version","website","turnstileToken"].includes(key))) {
      sendJson(res, 400, { error: "invalid_request" }); return;
    }
    if (!token || !/^[\x21-\x7e]{1,2048}$/.test(token)) {
      sendJson(res, 400, { error: "security verification is required. please complete the check." });
      return;
    }

    if (email === "error@example.com" || email === "500@example.com") {
      setTimeout(() => sendJson(res, 500, { error: "subscription service is temporarily unavailable. please try again." }), 200);
      return;
    }
    if (email === "rate@example.com") {
      setTimeout(() => sendJson(res, 429, { error: "too many requests. please wait a moment and try again." }), 200);
      return;
    }
    const delay = email === "slow@example.com" ? 1200 : 250;
    setTimeout(() => {
      sendJson(res, 202, { ok: true });
    }, delay);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[mock-subscribe] listening on http://${HOST}:${PORT}/subscribe`);
});
