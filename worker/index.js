const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-CineForge-Access",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.APP_ORIGIN || "https://kyeriics.github.io";
    if (origin !== allowedOrigin) return json({ error: "Origin not allowed." }, 403, {});
    const headers = corsHeaders(allowedOrigin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") return json({ error: "Use POST for AI requests." }, 405, headers);
    if (!env.OPENAI_API_KEY || !env.CINEFORGE_ACCESS_CODE) {
      return json({ error: "The AI gateway is not fully configured. Add its server-side secrets." }, 503, headers);
    }
    if (request.headers.get("x-cineforge-access") !== env.CINEFORGE_ACCESS_CODE) {
      return json({ error: "The private access code is incorrect." }, 401, headers);
    }

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Request body must be valid JSON." }, 400, headers); }

    if (typeof body.prompt !== "string" || !body.prompt.trim()) {
      return json({ error: "A non-empty prompt is required." }, 400, headers);
    }
    if (body.prompt.length > 24000) {
      return json({ error: "This request is too large. Shorten the project context or instructions." }, 413, headers);
    }

    try {
      const upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6-luna",
          instructions: "You are CineForge's private story development assistant. Produce original, useful writing for film and television development. Respect the user's fictional canon and follow their requested format. Do not claim to have changed or saved anything in their project.",
          input: body.prompt,
          max_output_tokens: 3000,
          store: false
        })
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        const message = data?.error?.message || "The AI provider rejected the request.";
        return json({ error: message }, upstream.status >= 500 ? 502 : upstream.status, headers);
      }
      let text = data.output_text || "";
      if (!text && Array.isArray(data.output)) {
        text = data.output.flatMap(item => item.content || [])
          .filter(item => item.type === "output_text")
          .map(item => item.text || "").join("\n");
      }
      if (!text.trim()) return json({ error: "The AI provider returned no text. Try a different instruction." }, 502, headers);
      return json({ text, model: env.OPENAI_MODEL || "gpt-6-luna" }, 200, headers);
    } catch (error) {
      return json({ error: "Could not reach the AI provider. Try again shortly." }, 502, headers);
    }
  }
};
