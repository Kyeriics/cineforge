import http from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";

const HOST = "127.0.0.1";
const PORT = Number(process.env.CINEFORGE_AI_PORT || 8788);
const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const MODEL = process.env.OLLAMA_MODEL || "qwen3:8b";
const APP_ORIGIN = "https://kyeriics.github.io";
const token = randomBytes(24).toString("hex");

function send(res, status, body, origin = APP_ORIGIN) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": origin,
    "Vary": "Origin"
  });
  res.end(JSON.stringify(body));
}
function sameSecret(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && timingSafeEqual(left, right);
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || "";
  if (origin !== APP_ORIGIN) return send(res, 403, { error: "Origin not allowed." });
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": APP_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-CineForge-Access",
      "Access-Control-Max-Age": "600",
      "Vary": "Origin"
    });
    return res.end();
  }
  if (req.method !== "POST" || req.url !== "/generate") return send(res, 404, { error: "Use POST /generate." });
  if (!sameSecret(req.headers["x-cineforge-access"], token)) return send(res, 401, { error: "Local AI access code is incorrect." });

  let raw = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 50000) return send(res, 413, { error: "Prompt is too large." });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return send(res, 400, { error: "Request must be valid JSON." }); }
  if (typeof body.prompt !== "string" || !body.prompt.trim()) return send(res, 400, { error: "A prompt is required." });

  const generationController = new AbortController();
  res.on("close", () => { if (!res.writableEnded) generationController.abort(); });

  try {
    const upstream = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: typeof body.model === "string" && body.model.trim() ? body.model.trim() : MODEL,
        stream: false,
        think: false,
        messages: [
          { role: "system", content: "You are CineForge Intelligence, a dedicated creative partner for film and television. You are an expert screenwriter, story editor, showrunner, director and continuity supervisor. Treat supplied project canon as authoritative. Never silently contradict established facts. Clearly label assumptions and suggestions. Write vivid, specific, production-usable material. Follow requested format and length." },
          { role: "user", content: body.prompt }
        ],
        options: { temperature: 0.85, num_ctx: 8192, num_predict: Math.min(6000, Math.max(256, Number(body.maxTokens) || 2400)) }
      }),
      signal: generationController.signal
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return send(res, 502, { error: data.error || "Ollama could not complete the request. Check that it is running and the model is installed." });
    const text = data.message?.content || "";
    if (!text.trim()) return send(res, 502, { error: "The local model returned an empty response." });
    return send(res, 200, { text, model: data.model || MODEL, local: true });
  } catch (error) {
    if (generationController.signal.aborted) return;
    const message = error.name === "AbortError"
      ? "The request was stopped."
      : "Could not reach Ollama. Make sure Ollama is running on this PC.";
    return send(res, 502, { error: message });
  }
});

server.listen(PORT, HOST, () => {
  console.log("\nCineForge Intelligence local bridge is running.");
  console.log(`Endpoint: http://127.0.0.1:${PORT}/generate`);
  console.log(`Model: ${MODEL}`);
  console.log("Private access code (paste into CineForge Settings):");
  console.log(token + "\n");
  console.log("This bridge listens on this PC only; it is not exposed to your network.");
});
