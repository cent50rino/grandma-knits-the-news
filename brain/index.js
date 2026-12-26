// Grandma's brain: a tiny, locked door in front of Workers AI and her shop window.
// Only the Fly.io Sprites connector holds the key (sent as "Authorization: Bearer ...").
const MODELS = ["@cf/openai/gpt-oss-120b", "@cf/openai/gpt-oss-20b"];

const same = async (a, b) => {
  const h = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = [await h(a), await h(b)];
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
};

export default {
  async fetch(req, env) {
    const key = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!env.BRAIN_KEY || !(await same(key, env.BRAIN_KEY))) return Response.json({ error: "Grandma only talks to family." }, { status: 401 });
    const { pathname } = new URL(req.url);
    if (pathname === "/health") return Response.json({ ok: true });
    if (pathname === "/v1/window" && req.method === "POST") {
      // Hang today's sweater in the shop window, so people can see it while grandma's computer sleeps.
      const s = await req.json().catch(() => null), text = JSON.stringify(s);
      if (!s || !/^news-[\w-]{4,60}$/.test(s.id) || !/^\d{4}-\d\d-\d\d$/.test(s.day) || text.length > 200000) return Response.json({ error: "bad sweater" }, { status: 400 });
      await env.DB.prepare("INSERT OR REPLACE INTO sweaters (day, id, body) VALUES (?, ?, ?)").bind(s.day, s.id, text).run();
      return Response.json({ ok: true, id: s.id });
    }
    if (pathname !== "/v1/chat" || req.method !== "POST") return Response.json({ error: "not found" }, { status: 404 });
    let body;
    try { body = await req.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
    if (!Array.isArray(body.messages) || JSON.stringify(body.messages).length > 60000) return Response.json({ error: "bad messages" }, { status: 400 });
    const model = MODELS.includes(body.model) ? body.model : MODELS[0];
    try {
      const out = await env.AI.run(model, { messages: body.messages, max_tokens: Math.min(body.max_tokens || 1500, 4000), temperature: body.temperature ?? 0.9, ...(/^(low|medium|high)$/.test(body.effort) && { reasoning_effort: body.effort }) });
      const text = out.response ?? out.choices?.[0]?.message?.content ?? out.output?.filter((o) => o.type === "message").flatMap((o) => o.content.map((c) => c.text)).join("") ?? "";
      return Response.json({ model, text: typeof text === "string" ? text : JSON.stringify(text), usage: out.usage });
    } catch (e) {
      return Response.json({ error: String(e.message || e).slice(0, 300) }, { status: 502 });
    }
  },
};
