import { Sweater } from "./sweater.js";
const $ = (id) => document.getElementById(id), SPRITE = "https://grandma-camkb.sprites.app", here = location.origin === SPRITE || location.hostname === "localhost" ? "" : SPRITE;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, wait = (ms) => new Promise((r) => setTimeout(r, ms));
document.querySelector(".bulbs").innerHTML = Array.from({ length: 34 }, (_, i) => `<i style="--c:${["#ff2d2d", "#ffe600", "#22e05a", "#2aa9ff", "#ff4fd8"][i % 5]};--d:-${(i * 0.37) % 1.6}s"></i>`).join("");

let now, started = 0, knitting = 0;
const KNIT = 5200;
async function show(s, { knit = true } = {}) {
  const sw = await new Sweater($("big"), s, { scale: Math.min(2, Math.max(1.3, devicePixelRatio || 1)), still: calm }).ready();
  now = sw; started = performance.now(); knitting = knit && !calm ? KNIT : 0;
  $("src").textContent = s.story ? s.story.source : "GRANDCHILD CAM"; $("headline").textContent = s.story ? s.story.title : s.about;
  $("link").hidden = !s.story; if (s.story && /^https?:/.test(s.story.link)) $("link").href = s.story.link;
  $("says").textContent = s.grandma_says; $("name").textContent = s.name; $("care").textContent = s.care_label;
  $("steps").replaceChildren(...s.steps.map((x) => Object.assign(document.createElement("li"), { textContent: x.t })));
  $("parts").replaceChildren(...Object.entries(s.ugly.parts).map(([k, v]) => { const li = document.createElement("li"); li.append(Object.assign(document.createElement("span"), { textContent: k.replace(/_/g, " ") }), Object.assign(document.createElement("b"), { textContent: v })); return li; }));
  $("needle").style.transform = "rotate(-90deg)"; $("score").textContent = "0";
  setTimeout(() => { $("needle").style.transform = `rotate(${s.ugly.score * 1.8 - 90}deg)`; $("score").textContent = s.ugly.score; }, knitting ? KNIT + 150 : 60);
  $("big").setAttribute("aria-label", `A very ugly sweater called ${s.name}. It says ${s.slogan.join(" ")}.`);
  if (knitting) { $("gran").classList.add("busy"); setTimeout(() => $("gran").classList.remove("busy"), KNIT); }
}
let last = 0;
(function frame(t) { requestAnimationFrame(frame); if (!now || t - last < 33 || document.hidden) return; last = t; const p = knitting ? Math.min(1, (performance.now() - started) / knitting) : 1; if (calm && now.drawn === 1) return; now.draw(calm ? 0 : t, p); now.drawn = p; })(0);
$("big").addEventListener("pointermove", (e) => { const b = e.target.getBoundingClientRect(); if (now) now.look = [(e.clientX - b.left) / b.width * 870, (e.clientY - b.top) / b.height * 650]; });

$("again").onclick = () => { if (!now) return; show(now.s); $("big").scrollIntoView({ behavior: "smooth", block: "center" }); };
$("save").onclick = async () => {
  if (!now) return; const c = document.createElement("canvas"); c.width = 1600; c.height = 1200; const g = c.getContext("2d"), a = document.createElement("canvas");
  (await new Sweater(a, now.s, { scale: 2, still: true }).ready()).draw(0, 1);
  g.fillStyle = "#c9a227"; g.fillRect(0, 0, 1600, 1200); g.fillStyle = "#c50e27"; g.fillRect(0, 0, 1600, 110); g.fillRect(0, 1130, 1600, 70); g.drawImage(a, 105, 112, 1390, 1018);
  g.textAlign = "center"; g.fillStyle = "#fff6dd"; g.font = "700 64px Xmas"; g.fillText(now.s.name, 800, 78, 1500); g.font = "700 34px Comic"; g.fillText("Grandma Knits the News · grandma.northbeam-studio.workers.dev", 800, 1176, 1500);
  c.toBlob((b) => { const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = "ugly-sweater.png"; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5e3); });
};
$("talk").onclick = () => { if (!now || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(now.s.grandma_says); u.pitch = 1.35; u.rate = 0.88; const v = speechSynthesis.getVoices().filter((x) => x.lang.startsWith("en")); u.voice = v.find((x) => /female|samantha|karen|moira|libby|zira/i.test(x.name)) || v[0] || null; speechSynthesis.speak(u); };

$("ask").onsubmit = async (e) => {
  e.preventDefault(); const b = $("ask").querySelector("button"), st = $("status"), say = (t) => { st.textContent = t; st.classList.add("loud"); };
  b.disabled = true; $("gran").classList.add("busy"); say("Waking Grandma up…");
  try {
    const r = await fetch(here + "/api/knit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ about: $("about").value }), signal: AbortSignal.timeout(30000) }), j = await r.json();
    if (!r.ok) throw new Error(j.error);
    for (let i = 0; i < 120; i++) {
      await wait(1500); const s = await (await fetch(here + "/api/job/" + j.job)).json(); if (s.error) throw new Error(s.error);
      if (s.steps.length) say(s.steps.at(-1));
      if (s.sweater) { say("Done. Look up, dear. The link in your address bar is yours to share."); history.replaceState(null, "", "#" + s.sweater.id); await show(s.sweater); $("big").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    }
    throw new Error("I fell asleep on it. Try me again.");
  } catch (x) { say(/fetch|network|timed|JSON|aborted/i.test(x.message) ? "Grandma is having a long nap. Her finished sweaters are still up on the wall." : x.message); }
  finally { b.disabled = false; $("gran").classList.remove("busy"); }
};

async function start() {
  await document.fonts.ready;
  const { sweaters } = await (await fetch("/api/sweaters")).json();
  const id = location.hash.slice(1), mine = id && (sweaters.find((s) => s.id === id) || await fetch(here + "/api/sweater/" + encodeURIComponent(id)).then((r) => r.ok ? r.json() : null).catch(() => null));
  if (mine || sweaters[0]) await show(mine || sweaters[0]); else $("says").textContent = "I have not knitted anything yet. Come back after breakfast.";
  for (const s of sweaters) {
    const b = document.createElement("button"), c = document.createElement("canvas"), n = document.createElement("span"), d = document.createElement("small"); b.type = "button"; n.textContent = s.name;
    d.textContent = new Date(s.day + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric" }) + ". Ugliness " + s.ugly.score; b.append(c, n, d); $("wall").append(b);
    b.onclick = () => { history.replaceState(null, "", "#" + s.id); show(s); $("big").scrollIntoView({ behavior: "smooth", block: "center" }); };
    (await new Sweater(c, s, { scale: 0.6, still: true }).ready()).draw(0, 1); await wait(0);
  }
}
start().catch((e) => { console.error(e); $("says").textContent = "I dropped my glasses. Reload the page, dear."; });
