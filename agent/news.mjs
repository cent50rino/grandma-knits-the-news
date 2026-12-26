// Grandma's newspapers. Sad or cruel stories never reach her needles.
const FEEDS = [
  ["BBC News", "https://feeds.bbci.co.uk/news/rss.xml"],
  ["BBC Science", "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml"],
  ["Sky News, strange", "https://feeds.skynews.com/feeds/rss/strange.xml"],
  ["NPR", "https://feeds.npr.org/1001/rss.xml"],
  ["CBC", "https://www.cbc.ca/webfeed/rss/rss-canada"],
  ["Hacker News", "https://hnrss.org/frontpage"],
];
const NO = /\b(kill\w*|dead\w*|death\w*|die[sd]?|dying|murder\w*|attack\w*|assault\w*|rape\w*|sex\w*|abus\w*|war|wars|missile\w*|bomb\w*|strike[sd]?|shoot\w*|shot|gun\w*|stab\w*|terror\w*|hostage\w*|victim\w*|cancer|suicid\w*|crash\w*|injur\w*|hurt|missing|jail\w*|prison\w*|arrest\w*|guilty|court|trial|lawsuit|sued|police|genocide|famine|flood\w*|earthquake\w*|explo\w*|fire|fires|wildfire\w*|drown\w*|immigra\w*|migrant\w*|refugee\w*|abortion|racis\w*|israel\w*|gaza|palestin\w*|ukrain\w*|russia\w*|putin|trump|vance|biden|epstein|boko|isis|troops|soldier\w*|military|disease|virus|outbreak|disaster\w*|storm\w*|scandal|fraud|theft|stolen|funeral|grief|tragedy|tragic|run over)\b/i;
const clean = (s = "") => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&(amp|quot|apos|lt|gt|nbsp);/g, (_, e) => ({ amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " })[e]).replace(/\s+/g, " ").trim();
const tag = (x, t) => clean(x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1]);

export async function headlines() {
  const got = await Promise.allSettled(FEEDS.map(async ([source, url]) => {
    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (knitting grandma)" }, signal: AbortSignal.timeout(12000) });
    const items = [...(await r.text()).matchAll(/<item[ >][\s\S]*?<\/item>/g)].slice(0, 25);
    return items.map(([x]) => ({ source, title: tag(x, "title"), link: tag(x, "link"), about: tag(x, "description").slice(0, 220) }));
  }));
  const all = got.flatMap((g) => (g.status === "fulfilled" ? g.value : [])).filter((h) => h.title && /^https?:\/\//.test(h.link));
  const kind = all.filter((h) => !NO.test(h.title + " " + (h.source === "Hacker News" ? "" : h.about)));
  const seen = new Set();
  return { read: all.length, skipped: all.length - kind.length, papers: got.filter((g) => g.status === "fulfilled" && g.value.length).length, list: kind.filter((h) => !seen.has(h.title) && seen.add(h.title)).slice(0, 70) };
}
