import fs from "node:fs/promises";
const days = JSON.parse(await fs.readFile("data/days-2026.json", "utf8"));
const keys = Object.keys(days).sort();
const recent = [];
let swaps = 0;

function fix(day, main) {
  day.main = { ...main, pick: 0 };
  day.alternatives = day.alternatives.map((a, i) => ({ ...a, pick: i + 1 }));
  day.note = main.note || "";
  const r = day.reasoning?.[4];
  if (r) {
    r.title = main.name;
    r.body = `按第 ${day.dayIndex} 天轮换，选 ${main.parts.map((p) => `${p.name}${p.grams}g`).slice(0, 3).join("、")}；${main.estimate.kcal} kcal。`;
  }
}

for (const date of keys) {
  const day = days[date];
  if (!day?.main) continue;
  const all = [day.main, ...(day.alternatives || [])];
  let choice = all.find((d) => !recent.includes(d.name));
  if (!choice) choice = day.main;
  if (choice !== day.main) {
    const rest = all.filter((d) => d !== choice);
    fix(day, choice);
    day.alternatives = rest.slice(0, 2).map((a, i) => ({ ...a, pick: i + 1 }));
    swaps++;
  }
  recent.push(day.main.name);
  if (recent.length > 3) recent.shift();
}

await fs.writeFile("data/days-2026.json", JSON.stringify(days, null, 2));
console.log("swaps", swaps, "days", keys.length);
