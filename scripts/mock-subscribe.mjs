// Zero-dependency local mock newsletter subscribe endpoint for PYRLYN_ENV=local.
// Usage: node scripts/mock-subscribe.mjs (PORT=8787 default)
// Test cases:
//   - Any valid email -> 200 { status: "pending_confirmation", email }
//   - error@example.com or 500@example.com -> 500 { error: "..." }
//   - rate@example.com -> 429 { error: "..." }
//   - slow@example.com -> 1200ms delay, then 200
import http from "node:http";

const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? "127.0.0.1";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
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
    if (raw.length > 16384) req.destroy();
  });
  req.on("end", () => {
    let data;
    try {
      data = JSON.parse(raw || "{}");
    } catch {
      sendJson(res, 400, { error: "invalid json payload." });
      return;
    }

    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    const token = typeof data.turnstileToken === "string" ? data.turnstileToken.trim() : "";

    if (!EMAIL_RE.test(email)) {
      sendJson(res, 400, { error: "enter a valid email address, such as you@example.com." });
      return;
    }
    if (!token) {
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
      console.log(`[mock-subscribe] accepted ${email} (source=${data.source ?? "unknown"})`);
      sendJson(res, 200, { status: "pending_confirmation", email });
    }, delay);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[mock-subscribe] listening on http://${HOST}:${PORT}/subscribe`);
});
