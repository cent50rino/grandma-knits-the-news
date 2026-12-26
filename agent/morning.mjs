// The morning job. A Sprites automation runs this once a day; the Sprite wakes, knits and goes back to sleep.
import { rm } from "node:fs/promises";
import { knit, diary, hangInWindow, HOME } from "./grandma.mjs";
const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
const done = (await diary("news")).find((s) => s.day === today);
const s = done && !process.argv.includes("--again") ? done : await knit({ onStep: (t) => console.log("-", t) });
if (done && s !== done) await rm(HOME + done.id + ".json"); // one sweater a day
await hangInWindow(s).then(() => console.log("hung in the window:", s.id), (e) => { console.error("window:", e.message); process.exitCode = 1; });
