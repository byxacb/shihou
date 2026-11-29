import fs from "node:fs/promises";
const base = process.env.APP_BASE || "http://127.0.0.1:3100";
const days = JSON.parse(await fs.readFile("data/days-2026.json", "utf8"));
const dates = Object.keys(days).filter((d) => d >= "2026-11-29" && d <= "2026-12-07").sort();
let done = 0, failed = 0;

async function one(dish) {
  const ingredients = (dish.parts || []).map((p) => p.name).join("、");
  const url = `${base}/api/dish-image?id=${encodeURIComponent(dish.id)}&name=${encodeURIComponent(dish.name)}&ingredients=${encodeURIComponent(ingredients)}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(150000) });
      if (!res.ok) throw new Error(String(res.status));
      done++;
      return;
    } catch (e) {
      if (attempt === 2) { failed++; console.error("failed", dish.name, e.message); }
      else await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

const dishes = [];
for (const date of dates) for (const m of days[date].meals || []) dishes.push(m.dish);
for (let i = 0; i < dishes.length; i += 3) {
  await Promise.all(dishes.slice(i, i + 3).map(one));
  process.stdout.write(`\r${Math.min(i + 3, dishes.length)}/${dishes.length} done ${done} failed ${failed}`);
}
console.log("\nfinished", done, "failed", failed);
