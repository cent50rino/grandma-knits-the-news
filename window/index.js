// Grandma's shop window: the same page, served while her Sprite sleeps.
const HER = "https://grandma-camkb.sprites.app";
export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === "/api/sweaters") {
      const { results } = await env.DB.prepare("SELECT body FROM sweaters ORDER BY day DESC LIMIT 24").all();
      return new Response(`{"sweaters":[${results.map((r) => r.body).join(",")}]}`, { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
    }
    if (pathname.startsWith("/api/")) return Response.json({ error: `Ask her at ${HER}` }, { status: 404 });
    return env.ASSETS.fetch(req);
  },
};
