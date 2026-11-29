import fs from "node:fs/promises";
const base = process.env.APP_BASE || "http://127.0.0.1:3100";
const days = JSON.parse(await fs.readFile("data/days-2026.json", "utf8"));
const map = new Map();
for (const day of Object.values(days)) {
  for (const m of day.meals || []) {
    const d = m.dish;
    if (!d) continue;
    const ingredients = (d.parts || []).map((p) => p.name).join("、");
    map.set(`${d.name}|${ingredients}`, { id: d.id, name: d.name, ingredients });
  }
}
const jobs = [...map.values()];
console.log("unique dishes", jobs.length);
let done = 0, failed = 0;
async function one(job) {
  const url = `${base}/api/dish-image?id=${encodeURIComponent(job.id)}&name=${encodeURIComponent(job.name)}&ingredients=${encodeURIComponent(job.ingredients)}`;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(150000) });
      if (!res.ok) throw new Error(String(res.status));
      done++;
      return;
    } catch (e) {
      if (i === 2) { failed++; console.error("failed", job.name, e.message); }
      else await new Promise((r) => setTimeout(r, 1500));
    }
  }
}
for (let i = 0; i < jobs.length; i += 3) {
  await Promise.all(jobs.slice(i, i + 3).map(one));
  process.stdout.write(`\r${Math.min(i + 3, jobs.length)}/${jobs.length} done ${done} failed ${failed}`);
}
console.log("\nfinished", done, "failed", failed);
