import fs from "node:fs/promises";

const base = process.env.APP_BASE || "http://127.0.0.1:3100";
const token = process.env.PRECOMPUTE_TOKEN || "";
let days = {};
try { days = JSON.parse(await fs.readFile("data/days-2026.json", "utf8")); } catch {}

const dates = [];
for (let d = new Date(Date.UTC(2026, 0, 1)); d <= new Date(Date.UTC(2026, 11, 31)); d.setUTCDate(d.getUTCDate() + 1)) {
  dates.push(d.toISOString().slice(0, 10));
}
const todo = dates.filter((d) => days[d]?.meals?.length !== 3);
console.log("todo", todo.length, "existing", Object.keys(days).length);

async function one(date) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${base}/api/recommend?date=${date}&pick=0&generate=1`, {
        headers: token ? { "x-precompute-token": token } : {},
        signal: AbortSignal.timeout(45000),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      if (!data.main) throw new Error("no main");
      days[date] = data;
      return true;
    } catch (e) {
      if (attempt === 2) {
        console.error("\nfailed", date, e.message);
        return false;
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

let done = 0;
for (let i = 0; i < todo.length; i += 16) {
  const batch = todo.slice(i, i + 16);
  await Promise.all(batch.map(one));
  done += batch.length;
  await fs.writeFile("data/days-2026.json", JSON.stringify(days, null, 2));
  process.stdout.write(`\r${done}/${todo.length} saved ${Object.keys(days).length}`);
}
console.log("\ndone", Object.keys(days).length);
