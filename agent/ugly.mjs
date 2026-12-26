// The Ugly-O-Meter. Plain arithmetic, no AI: grandma cannot flatter herself.
export const BANDS = ["zigzag", "trees", "hearts", "checkers", "snowflakes", "candy", "diamonds", "dots", "reindeer", "greek"];
export const SLEEVES = ["stripes", "candycane", "argyle", "polka", "zigzag", "leopard", "plaid", "tinsel"];
export const DECOR = ["lights", "pompoms", "tinsel", "googly_eyes", "bells", "bow", "sequins", "red_nose", "patches", "fringe", "macaroni", "doily", "candy_canes", "ornaments"];

const hsl = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  const h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l };
};

export function measure(d) {
  const cs = [d.colors.base, d.colors.trim, ...d.colors.accents].map(hsl), n = cs.length;
  const loud = cs.reduce((t, c) => t + c.s * (1 - Math.abs(c.l - 0.5)), 0) / n;
  let clash = 0, pairs = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const gap = Math.abs(((cs[i].h - cs[j].h + 540) % 360) - 180);
    clash += gap > 40 ? Math.min(1, gap / 110) * Math.min(cs[i].s, cs[j].s) : 0; pairs++;
  }
  const parts = {
    loud_colors: Math.round(20 * Math.min(1, loud / 0.8)),
    clashing_colors: Math.round(25 * Math.min(1, clash / pairs / 0.75)),
    things_glued_on: Math.round(30 * Math.min(1, d.decorations.length / 7)),
    fighting_patterns: Math.round(15 * Math.min(1, new Set(d.bands).size / 3)),
    mismatched_sleeves: d.sleeves[0] === d.sleeves[1] ? 0 : 10,
  };
  return { score: Object.values(parts).reduce((a, b) => a + b, 0), parts };
}
