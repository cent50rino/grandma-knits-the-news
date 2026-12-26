// Turns grandma's design (a small JSON object) into real knitting: every pixel is one V-shaped stitch.
const FONT = {A:"01110100011000111111100011000110001",B:"11110100011000111110100011000111110",C:"01111100001000010000100001000001111",D:"11110100011000110001100011000111110",E:"11111100001000011110100001000011111",F:"11111100001000011110100001000010000",G:"01111100001000010011100011000101111",H:"10001100011000111111100011000110001",I:"11111001000010000100001000010011111",J:"00111000100001000010000101001001100",K:"10001100101010011000101001001010001",L:"10000100001000010000100001000011111",M:"10001110111010110101100011000110001",N:"10001110011010110011100011000110001",O:"01110100011000110001100011000101110",P:"11110100011000111110100001000010000",Q:"01110100011000110001101011001001101",R:"11110100011000111110101001001010001",S:"01111100001000001110000010000111110",T:"11111001000010000100001000010000100",U:"10001100011000110001100011000101110",V:"10001100011000110001100010101000100",W:"10001100011000110101101011101110001",X:"10001100010101000100010101000110001",Y:"10001100010101000100001000010000100",Z:"11111000010001000100010001000011111",0:"01110100011001110101110011000101110",1:"00100011000010000100001000010001110",2:"01110100010000100110010001000011111",3:"11110000010000101110000010000111110",4:"00010001100101010010111110001000010",5:"11111100001111000001000011000101110",6:"01110100001000011110100011000101110",7:"11111000010001000100010000100001000",8:"01110100011000101110100011000101110",9:"01110100011000101111000010000101110","!":"00100001000010000100001000000000100","?":"01110100010000100110001000000000100","&":"01100100101010001000101011001001101","'":"00100001000100000000000000000000000",".":"00000000000000000000000000110001100","-":"00000000000000011111000000000000000"};
const BANDS = {
  zigzag: ["1000010000","1100110001","0111101011","0011000110"], trees: ["0001000","0011100","0111110","0011100","0111110","1111111","0001000"],
  hearts: ["0110110","1111111","1111111","0111110","0011100","0001000","0000000"], checkers: ["111000","111000","000111","000111"],
  snowflakes: ["00010000","10010010","01010100","00111000","11111110","00111000","01010100","10010010"].map((r) => r.slice(0, 8)), candy: ["111000","011100","001110","000111","100011","110001"],
  diamonds: ["00010000","00111000","01111100","11111110","01111100","00111000","00010000"], dots: ["0110","1111","0110","0000"],
  reindeer: ["1010000000","0110000000","1110000010","0111111110","0011111100","0010000100","0010000100"], greek: ["11111110","10000010","10111010","10001010","11111010"],
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const rgb = (a) => `rgb(${a.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join()})`;
const lum = (c) => { const [r, g, b] = hex(c).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function rng(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const BW = 92, BH = 104, SW = 27, SH = 84, CW = 5.2, CH = 4.7;          // stitches
const BODY = { x: 196, y: 92 }, W = 870, H = 650, TILT = 17;                       // canvas units

async function pictures(art, n) {
  return Promise.all(art.map(async ({ svg }) => {
    const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg", '<svg width="360" height="360"')); await img.decode();
    const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, n, n); const p = g.getImageData(0, 0, n, n).data, out = [];
    for (let i = 0; i < n * n; i++) out.push(p[i * 4 + 3] > 120 ? "#" + [0, 1, 2].map((k) => Math.round(p[i * 4 + k] / 17) * 17).map((v) => v.toString(16).padStart(2, "0")).join("") : null);
    return out;
  }));
}

export async function chart(s) {
  const { base, trim, accents } = s.colors, r = rng(s.id), body = Array.from({ length: BH }, () => Array(BW).fill(base));
  const read = [...accents, trim, "#ffffff", "#111111"], ink = read.slice(0, -2).filter((c) => contrast(c, base) >= 2.6).sort((a, b) => contrast(b, base) - contrast(a, base))[0] || (contrast("#ffffff", base) > contrast("#111111", base) ? "#ffffff" : "#111111");
  const put = (x, y, c) => { if (y >= 0 && y < BH && x >= 0 && x < BW && c) body[y][x] = c; };
  const flick = accents.find((c) => c !== ink) || trim;
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) if ((x * 7 + y * 3) % 23 === 0) put(x, y, flick);
  const band = (name, y, fg, bg) => { const p = BANDS[name] || BANDS.zigzag, h = p.length; for (let i = -2; i < h + 2; i++) for (let x = 0; x < BW; x++) put(x, y + i, i === -2 || i === h + 1 ? fg : i < 0 || i >= h ? bg : p[i][x % p[0].length] === "1" ? fg : bg); return h + 4; };
  const pair = (i) => { const bg = [trim, accents[1], accents[2] || accents[0]][i % 3], fg = [...accents, base, trim, "#ffffff"].filter((c) => c !== bg).sort((a, b) => contrast(b, bg) - contrast(a, bg))[0]; return [fg, bg]; };
  let y = 12; y += band(s.bands[0], y, ...pair(0)) + 2;
  const big = await pictures(s.art, 25), top = y, gap = Math.floor((BW - 25 * big.length) / (big.length + 1)), eyes = [];
  // sit the pictures on whichever yarn makes them easiest to see
  const far = (a, b) => { const p = hex(a), q = hex(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, dots = big.flat().filter(Boolean);
  const panel = [...accents, trim, "#fff1cf", "#14213d", "#103d22"].map((c) => [c, dots.filter((d) => far(d, c) > 130).length / dots.length + (c === "#fff1cf" ? 0.02 : 0)]).sort((a, b) => b[1] - a[1])[0][0];
  for (let yy = top - 2; yy < top + 27; yy++) for (let x = 0; x < BW; x++) put(x, yy, yy === top - 2 || yy === top + 26 ? (x % 4 < 2 ? trim : accents[0]) : (x * 5 + yy * 3) % 31 === 0 ? (panel === "#fff1cf" ? "#f0c9a0" : "#ffffff") : panel);
  big.forEach((p, k) => { const x0 = gap + k * (25 + gap); for (let i = 0; i < 625; i++) { const x = i % 25, yy = (i / 25) | 0; if (p[i]) put(x0 + x, top + yy, p[i]); } eyes.push([x0 + 12.5, top + 11]); });
  y = top + 28;
  for (const line of s.slogan) {
    const wide = line.length * 6 - 1, sc = 1, x0 = Math.round((BW - wide * sc) / 2);
    for (let yy = -1; yy < 8; yy++) for (let x = 0; x < BW; x++) if (body[y + yy + 1]) body[y + yy + 1][x] = base;
    [...line].forEach((ch, k) => { const g = FONT[ch]; if (g) for (let i = 0; i < 35; i++) if (g[i] === "1") put(x0 + k * 6 + (i % 5), y + 1 + ((i / 5) | 0), ink); });
    y += 10;
  }
  y += 1; if (s.bands[1]) y += band(s.bands[1], y, ...pair(1)) + 1;
  if (s.bands[2] && y + 11 < BH - 8) y += band(s.bands[2], y, ...pair(2));
  for (; y < BH - 8; y++) for (let x = 0; x < BW; x++) if ((x + y) % 6 === 0) put(x, y, flick);
  for (let yy = BH - 8; yy < BH; yy++) for (let x = 0; x < BW; x++) put(x, yy, x % 4 < 2 ? trim : accents[0]);
  const sleeve = (name) => Array.from({ length: SH }, (_, yy) => Array.from({ length: SW }, (_, x) => {
    if (yy >= SH - 9) return x % 4 < 2 ? trim : accents[0];
    const [a, b, c] = [accents[0], accents[1], trim];
    switch (name) {
      case "stripes": return [base, a, c][((yy / 5) | 0) % 3];
      case "candycane": return ((yy + x) % 14 < 7) ? "#e8112d" : "#fff7ee";
      case "argyle": { const u = Math.abs((x % 13) - 6), v = Math.abs((yy % 18) - 9) / 1.5; return Math.abs(u + v - 6) < 0.6 ? c : u + v < 6 ? a : b; }
      case "polka": return ((x % 9) - 4) ** 2 + ((yy % 9) - 4) ** 2 < 8 ? a : b;
      case "zigzag": return [a, b, c, base][(((yy + Math.abs((x % 10) - 5)) / 4) | 0) % 4];
      case "leopard": { const d = Math.sin(x * 0.9 + Math.sin(yy * 0.5) * 2) + Math.cos(yy * 0.8 + x * 0.3); return d > 1.15 ? "#2b1608" : d > 0.75 ? "#8a4b12" : "#e9a63a"; }
      case "plaid": return x % 9 < 3 ? (yy % 9 < 3 ? c : a) : yy % 9 < 3 ? b : base;
      case "tinsel": return r() < 0.35 ? "#f7e27a" : r() < 0.5 ? a : "#c9ced6";
    }
    return base;
  }));
  return { body, sleeves: s.sleeves.map(sleeve), eyes, words: [top + 27, top + 29 + s.slogan.length * 10] };
}

const cache = new Map();
function stitch(color, k) {
  const id = color + k; let c = cache.get(id); if (c) return c;
  c = document.createElement("canvas"); c.width = Math.ceil((CW + 1) * k); c.height = Math.ceil((CH + 3.4) * k); const g = c.getContext("2d"); g.scale(k, k); g.translate(0.5, 0);
  const v = hex(color), w = CW, h = CH;
  g.fillStyle = rgb(v.map((x) => x * 0.55)); g.fillRect(-0.5, 0, w + 1, h + 1.4);
  for (const m of [1, -1]) {
    g.save(); g.translate(w / 2, 0); g.scale(m, 1); const gr = g.createLinearGradient(-w / 2, 0, 0, h); gr.addColorStop(0, rgb(v.map((x) => x * 1.06 + 22))); gr.addColorStop(0.55, rgb(v)); gr.addColorStop(1, rgb(v.map((x) => x * 0.72)));
    g.fillStyle = gr; g.beginPath(); g.moveTo(-w / 2, 0.2); g.quadraticCurveTo(-w / 2 + 1.9, -0.3, -0.1, h * 0.72); g.quadraticCurveTo(0.35, h + 1.6, -0.35, h + 2.4); g.quadraticCurveTo(-w / 2 - 0.1, h * 0.86, -w / 2, 0.2); g.fill(); g.restore();
  }
  if (cache.size > 900) cache.clear(); cache.set(id, c); return c;
}

export class Sweater {
  constructor(canvas, s, { scale = 2, still = false } = {}) { Object.assign(this, { c: canvas, s, k: scale, still }); canvas.width = W * scale; canvas.height = H * scale; this.g = canvas.getContext("2d"); this.look = [0, 0]; }
  async ready() { this.ch = await chart(this.s); this.layer(); return this; }
  // knit all stitches once onto hidden layers; the reveal only shows more rows of them
  layer() {
    const k = this.k, make = (grid) => { const w = grid[0].length, h = grid.length, c = document.createElement("canvas"); c.width = Math.ceil(w * CW * k); c.height = Math.ceil((h * CH + 2) * k); const g = c.getContext("2d"); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g.drawImage(stitch(grid[y][x], k), (x * CW - 0.5) * k, y * CH * k); return c; };
    this.b = make(this.ch.body); this.sl = this.ch.sleeves.map(make);
  }
  body() { const { x, y } = BODY, w = BW * CW, h = BH * CH, p = new Path2D(); p.moveTo(x + 150, y); p.quadraticCurveTo(x + w / 2, y + 74, x + w - 150, y); p.lineTo(x + w - 22, y + 24); p.quadraticCurveTo(x + w + 6, y + 40, x + w - 2, y + 130); p.lineTo(x + w - 2, y + h - 8); p.quadraticCurveTo(x + w / 2, y + h + 8, x + 2, y + h - 8); p.lineTo(x + 2, y + 130); p.quadraticCurveTo(x - 6, y + 40, x + 22, y + 24); p.closePath(); return p; }
  draw(t = 0, done = 1) {
    const g = this.g, k = this.k, w = BW * CW, h = BH * CH; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    const cut = (full) => full * (1 - Math.min(1, done));
    this.sl.forEach((im, i) => {
      const left = i === 0, sw = SW * CW, sh = SH * CH; g.save(); g.translate(left ? BODY.x + 30 : BODY.x + w - 30, BODY.y + 26); g.rotate(((left ? 1 : -1) * TILT + Math.sin(t / 900 + i * 2) * (this.still ? 0 : 0.7)) * Math.PI / 180); g.translate(left ? -sw * 0.72 : -sw * 0.28, 0);
      g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 14 * k; g.shadowOffsetY = 6 * k; const p = new Path2D(); p.moveTo(0, 8); p.quadraticCurveTo(sw / 2, -14, sw, 8); p.lineTo(sw - 12, sh - 44); p.lineTo(sw - 14, sh); p.quadraticCurveTo(sw / 2, sh + 7, 14, sh); p.lineTo(12, sh - 44); p.closePath();
      const y0 = cut(sh); if (y0 < sh) { g.save(); g.beginPath(); g.rect(-60, y0, sw + 120, sh - y0 + 40); g.clip(); g.fillStyle = "#222"; g.fill(p); g.shadowColor = "transparent"; g.clip(p); g.drawImage(im, 0, 0, sw, sh + 2); const f = g.createLinearGradient(0, 0, sw, 0); f.addColorStop(0, "rgba(0,0,0,.42)"); f.addColorStop(0.28, "rgba(255,255,255,.09)"); f.addColorStop(0.75, "rgba(0,0,0,.05)"); f.addColorStop(1, "rgba(0,0,0,.42)"); g.fillStyle = f; g.fillRect(0, -20, sw, sh + 40); g.restore(); }
      if (done >= 1) this.cuff(g, sw, sh, t, i); g.restore();
    });
    const p = this.body(), y0 = BODY.y + cut(h);
    if (done > 0) { g.save(); g.beginPath(); g.rect(0, y0, W, H); g.clip(); g.shadowColor = "rgba(0,0,0,.4)"; g.shadowBlur = 18 * k; g.shadowOffsetY = 8 * k; g.fillStyle = "#222"; g.fill(p); g.shadowColor = "transparent"; g.clip(p); g.drawImage(this.b, BODY.x, BODY.y, w, h + 2); const f = g.createLinearGradient(BODY.x, 0, BODY.x + w, 0); f.addColorStop(0, "rgba(0,0,0,.36)"); f.addColorStop(0.13, "rgba(255,255,255,.06)"); f.addColorStop(0.5, "rgba(255,255,255,.05)"); f.addColorStop(0.87, "rgba(0,0,0,.03)"); f.addColorStop(1, "rgba(0,0,0,.38)"); g.fillStyle = f; g.fillRect(BODY.x, BODY.y, w, h + 10); g.restore(); }
    if (done >= 1) { this.collar(g); this.glue(g, t); } else if (done > 0) this.needles(g, y0, t);
  }
  collar(g) { const x = BODY.x + BW * CW / 2, y = BODY.y, { trim, accents } = this.s.colors; g.save(); g.lineCap = "round"; for (let i = 0; i <= 46; i++) { const u = i / 46, px = x - 92 + u * 184, py = y - 4 + Math.sin(u * Math.PI) * 36, a = Math.atan2(Math.cos(u * Math.PI) * 36 * Math.PI, 184) + Math.PI / 2; g.strokeStyle = i % 2 ? trim : accents[0]; g.lineWidth = 5; g.beginPath(); g.moveTo(px - Math.cos(a) * 11, py - Math.sin(a) * 11); g.lineTo(px + Math.cos(a) * 11, py + Math.sin(a) * 11); g.stroke(); } g.restore(); }
  needles(g, y, t) { const x = BODY.x + BW * CW / 2, a = Math.sin(t / 70) * 0.09; for (const m of [1, -1]) { g.save(); g.translate(x + m * 40, y); g.rotate(m * (0.17 + a)); const q = g.createLinearGradient(0, -6, 0, 6); q.addColorStop(0, "#fff"); q.addColorStop(0.5, "#c9ced6"); q.addColorStop(1, "#6b7280"); g.fillStyle = q; g.beginPath(); g.roundRect(m > 0 ? -250 : -190, -5, 440, 10, 5); g.fill(); g.fillStyle = "#d9185b"; g.beginPath(); g.arc(m > 0 ? 194 : -194, 0, 13, 0, 7); g.fill(); g.restore(); } }
  has(n) { return this.s.decorations.includes(n); }
  pom(g, x, y, R, c, seed = 1) { const v = hex(c), r = rng(c + x + y + seed); g.save(); g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.arc(x + 1.5, y + 3, R * 0.98, 0, 7); g.fill(); g.lineWidth = 1.3; for (let i = 0; i < 130; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R * 0.8, l = R * 0.32, sh = 0.62 + r() * 0.6 - (Math.sin(a) * d) / R * 0.22; g.strokeStyle = rgb(v.map((q) => q * sh + 18)); g.beginPath(); g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.lineTo(x + Math.cos(a + 0.3) * (d + l), y + Math.sin(a + 0.3) * (d + l)); g.stroke(); } g.restore(); }
  tinsel(g, pts, t, cols) { const r = rng("tinsel" + pts.length + pts[0]); g.save(); g.lineWidth = 1.5; for (const [x, y] of pts) for (let i = 0; i < 7; i++) { const a = r() * 6.283, l = 7 + r() * 11, c = cols[(r() * cols.length) | 0], b = 0.75 + 0.5 * Math.abs(Math.sin(t / 260 + r() * 9)); g.strokeStyle = rgb(hex(c).map((q) => q * b + 25)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.restore(); }
  cuff(g, sw, sh, t, i) { const { accents, trim } = this.s.colors; if (this.has("tinsel")) this.tinsel(g, Array.from({ length: 15 }, (_, q) => [12 + q * (sw - 24) / 14, sh - 44]), t, ["#ffd84a", "#fff3b0", "#c98a12"]); if (this.has("pompoms")) this.pom(g, sw / 2, sh + 6, 17, i ? accents[1] : accents[2] || trim); if (this.has("patches") && !i) this.patch(g, sw / 2 - 24, sh * 0.42, "#7a4a24"); }
  patch(g, x, y, c) { g.save(); g.translate(x, y); g.rotate(-0.1); g.fillStyle = c; g.beginPath(); g.roundRect(0, 0, 50, 58, 14); g.fill(); g.strokeStyle = "#ffe9b0"; g.setLineDash([5, 4]); g.lineWidth = 2; g.beginPath(); g.roundRect(4, 4, 42, 50, 11); g.stroke(); g.restore(); }
  glue(g, t) {
    const { x, y } = BODY, w = BW * CW, h = BH * CH, { accents, trim } = this.s.colors, r = rng("glue" + this.s.id), pal = [...accents, trim, "#ffffff"];
    if (this.has("doily")) { g.save(); g.translate(x + w * 0.5, y + 52); g.fillStyle = "rgba(255,253,245,.93)"; g.strokeStyle = "rgba(0,0,0,.18)"; for (let i = 0; i < 26; i++) { const a = Math.PI * i / 25; g.beginPath(); g.arc(Math.cos(a) * 112, Math.sin(a) * 40 - 14, 9, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * 104, Math.sin(a) * 34 - 14, 2.6, 0, 7); g.stroke(); } g.restore(); }
    if (this.has("fringe")) for (let i = 0; i < 58; i++) { const px = x + 6 + i * (w - 12) / 57, l = 24 + r() * 10, s = Math.sin(t / 500 + i * 0.4) * 2.5; g.strokeStyle = pal[i % pal.length]; g.lineWidth = 3.4; g.lineCap = "round"; g.beginPath(); g.moveTo(px, y + h - 6); g.quadraticCurveTo(px + s, y + h + l / 2, px + s * 2, y + h + l); g.stroke(); }
    if (this.has("macaroni")) for (let i = 0; i < 24; i++) { const e = i % 2, px = e ? x + 14 + r() * 16 : x + w - 30 + r() * 16, py = y + 262 + i * 9.2; g.save(); g.translate(px, py); g.rotate(r() * 6.3); g.lineCap = "round"; g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 8.6; g.beginPath(); g.arc(0, 1.6, 7, 0.2, 2.9); g.stroke(); g.strokeStyle = "#f2b63c"; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 7, 0.2, 2.9); g.stroke(); g.strokeStyle = "#ffe08a"; g.lineWidth = 2; g.beginPath(); g.arc(0, -0.5, 7, 0.4, 2.7); g.stroke(); g.restore(); }
    if (this.has("sequins")) for (let i = 0; i < 70; i++) { const px = x + 16 + r() * (w - 32), py = y + 70 + r() * (h - 110), row = (py - y) / CH, b = Math.sin(t / 240 + i * 1.7); if (row > this.ch.words[0] && row < this.ch.words[1]) continue; g.fillStyle = b > 0.6 ? "#fff" : rgb(hex(pal[i % pal.length]).map((q) => q * (0.85 + b * 0.25) + 20)); g.beginPath(); g.arc(px, py, b > 0.85 ? 4.4 : 3.1, 0, 7); g.fill(); if (b > 0.88) { g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1; g.beginPath(); g.moveTo(px - 9, py); g.lineTo(px + 9, py); g.moveTo(px, py - 9); g.lineTo(px, py + 9); g.stroke(); } }
    if (this.has("candy_canes")) for (const m of [1, -1]) { g.save(); g.translate(x + w / 2 + m * 178, y + 92); g.scale(m, 1); g.rotate(0.2); g.lineCap = "round"; const path = () => { g.beginPath(); g.moveTo(0, 40); g.lineTo(0, 0); g.arc(12, 0, 12, Math.PI, 0); }; g.strokeStyle = "#fff"; g.lineWidth = 9; path(); g.stroke(); g.strokeStyle = "#e8112d"; g.setLineDash([6, 7]); g.lineCap = "butt"; path(); g.stroke(); g.restore(); }
    if (this.has("lights")) { const n = 17, P = Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [x + 8 + u * (w - 16), y + 66 + Math.abs(Math.sin(u * Math.PI * 4)) * 22]; }); g.strokeStyle = "#0d3b1e"; g.lineWidth = 3; g.beginPath(); P.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); const L = ["#ff2d2d", "#ffe600", "#22e05a", "#2aa9ff", "#ff4fd8"]; P.forEach(([a, b], i) => { const on = this.still || Math.sin(t / 260 + i * 2.1) > -0.2, c = L[i % 5]; g.save(); if (on) { g.shadowColor = c; g.shadowBlur = 22 * this.k; } g.fillStyle = on ? c : rgb(hex(c).map((q) => q * 0.35)); g.beginPath(); g.ellipse(a, b + 9, 5.5, 9, 0, 0, 7); g.fill(); g.restore(); g.fillStyle = "#0d3b1e"; g.fillRect(a - 3.5, b - 3, 7, 6); g.fillStyle = "rgba(255,255,255,.75)"; if (on) { g.beginPath(); g.ellipse(a - 1.8, b + 6, 1.5, 3, 0, 0, 7); g.fill(); } }); }
    if (this.has("ornaments")) [0.12, 0.88].forEach((u, i) => { const sw = Math.sin(t / 420 + i) * 5, px = x + w * u, py = y + 210; g.strokeStyle = "#caa53a"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py - 34); g.lineTo(px + sw, py); g.stroke(); const q = g.createRadialGradient(px + sw - 6, py + 6, 2, px + sw, py + 14, 19); q.addColorStop(0, "#fff"); q.addColorStop(0.25, accents[i]); q.addColorStop(1, rgb(hex(accents[i]).map((v) => v * 0.45))); g.fillStyle = q; g.beginPath(); g.arc(px + sw, py + 14, 17, 0, 7); g.fill(); });
    if (this.has("patches")) this.patch(g, x + 34, y + h - 116, "#b5562a");
    if (this.has("googly_eyes")) this.ch.eyes.forEach(([ex, ey], i) => { for (const m of [-1, 1]) { const px = x + ex * CW + m * 15, py = y + ey * CH - 10, R = 12.5 + (i === 1 ? 2 : 0), a = this.still ? 0.9 : Math.atan2(this.look[1] - py, this.look[0] - px); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.arc(px + 1, py + 2.5, R + 0.8, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(px, py, R, 0, 7); g.fill(); g.strokeStyle = "#999"; g.lineWidth = 1; g.stroke(); g.fillStyle = "#111"; g.beginPath(); g.arc(px + Math.cos(a) * R * 0.45, py + Math.sin(a) * R * 0.45, R * 0.5, 0, 7); g.fill(); } });
    if (this.has("red_nose")) { const [ex, ey] = this.ch.eyes[Math.min(1, this.ch.eyes.length - 1)], px = x + ex * CW, py = y + ey * CH + 14, on = this.still || Math.sin(t / 320) > -0.3; g.save(); if (on) { g.shadowColor = "#ff2020"; g.shadowBlur = 30 * this.k; } const q = g.createRadialGradient(px - 5, py - 6, 1, px, py, 15); q.addColorStop(0, "#ffd0d0"); q.addColorStop(0.3, on ? "#ff2222" : "#a01515"); q.addColorStop(1, "#7a0808"); g.fillStyle = q; g.beginPath(); g.arc(px, py, 14, 0, 7); g.fill(); g.restore(); }
    if (this.has("bells")) for (let i = 0; i < 7; i++) { const px = x + 38 + i * (w - 76) / 6, py = y + h + (this.has("fringe") ? 22 : 8), s = Math.sin(t / 300 + i) * 0.22; g.save(); g.translate(px, py - 10); g.rotate(s); const q = g.createRadialGradient(-4, 8, 1, 0, 12, 14); q.addColorStop(0, "#fffbe0"); q.addColorStop(0.4, "#f0bd2e"); q.addColorStop(1, "#7d5408"); g.fillStyle = q; g.beginPath(); g.arc(0, 12, 11.5, 0, 7); g.fill(); g.strokeStyle = "#4b3205"; g.lineWidth = 2; g.beginPath(); g.moveTo(-7, 15); g.lineTo(7, 15); g.moveTo(0, 15); g.lineTo(0, 22); g.stroke(); g.restore(); }
    if (this.has("tinsel")) this.tinsel(g, Array.from({ length: 36 }, (_, i) => [x + 8 + i * (w - 16) / 35, y + h - 40]), t, ["#ffd84a", "#fff3b0", "#e8112d", "#c98a12"]);
    if (this.has("pompoms")) { [[0.05, 0.47], [0.95, 0.47], [0.06, 0.93], [0.94, 0.93]].forEach(([u, v], i) => this.pom(g, x + w * u, y + h * v, 20, pal[i % accents.length])); }
    if (this.has("bow")) { g.save(); g.translate(x + w / 2, y + 40); const c = "#e8112d"; for (const m of [1, -1]) { g.save(); g.scale(m, 1); g.fillStyle = "#a90d22"; g.beginPath(); g.moveTo(3, 4); g.quadraticCurveTo(20, 40, 44, 58); g.lineTo(24, 60); g.lineTo(18, 70); g.quadraticCurveTo(4, 40, 0, 8); g.fill(); const q = g.createLinearGradient(0, -24, 0, 26); q.addColorStop(0, "#ff5a6e"); q.addColorStop(0.5, c); q.addColorStop(1, "#8f0a1c"); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(20, -40, 70, -38, 66, 0); g.bezierCurveTo(70, 34, 22, 32, 0, 6); g.fill(); g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(8, 1); g.quadraticCurveTo(30, -8, 48, -6); g.stroke(); g.restore(); } g.fillStyle = "#c50e27"; g.beginPath(); g.roundRect(-11, -11, 22, 26, 8); g.fill(); g.restore(); }
  }
}
