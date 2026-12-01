/**
 * F16 Personal App Studio — Cloudflare Worker API
 * Deploy as a standalone Worker. Configure:
 *   AI binding: AI
 *   Secret: STUDIO_ACCESS_KEY
 */
const ALLOWED_ORIGINS = new Set([
  "https://4yt4rkrpm4-crypto.github.io"
]);
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_BODY_BYTES = 24_000;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 8_000;

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.has(origin);
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "null",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin)
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (!ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "F16 Studio AI", ready: Boolean(env.AI && env.STUDIO_ACCESS_KEY) }, 200, origin);
    }

    if (url.pathname !== "/api/chat" || request.method !== "POST") {
      return json({ error: "Not found" }, 404, origin);
    }

    if (!ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed" }, 403, origin);
    }

    const authorization = request.headers.get("Authorization") || "";
    const suppliedKey = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!env.STUDIO_ACCESS_KEY || suppliedKey.length < 20 || suppliedKey !== env.STUDIO_ACCESS_KEY) {
      return json({ error: "مفتاح الوصول غير صحيح." }, 401, origin);
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return json({ error: "حجم الطلب كبير." }, 413, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "صيغة الطلب غير صحيحة." }, 400, origin);
    }

    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > MAX_MESSAGES) {
      return json({ error: "عدد الرسائل غير صالح." }, 400, origin);
    }

    const messages = [];
    for (const item of body.messages) {
      if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
        return json({ error: "صيغة الرسائل غير صالحة." }, 400, origin);
      }
      const content = item.content.trim();
      if (!content || content.length > MAX_MESSAGE_CHARS) {
        return json({ error: "إحدى الرسائل فارغة أو طويلة جداً." }, 400, origin);
      }
      messages.push({ role: item.role, content });
    }

    try {
      const result = await env.AI.run(MODEL, {
        messages,
        max_tokens: 1200,
        temperature: 0.25
      });

      const responseText =
        result?.response ||
        result?.choices?.[0]?.message?.content ||
        result?.result?.response ||
        "";

      if (!responseText) {
        return json({ error: "وصل رد غير متوقع من نموذج الذكاء الاصطناعي." }, 502, origin);
      }
      return json({ ok: true, model: MODEL, reply: responseText }, 200, origin);
    } catch (error) {
      return json({
        error: "تعذر تشغيل نموذج الذكاء الاصطناعي حالياً.",
        detail: String(error?.message || error).slice(0, 240)
      }, 502, origin);
    }
  }
};
