import fs from "node:fs/promises";
const days = JSON.parse(await fs.readFile("data/days-2026.json", "utf8"));
const keys = Object.keys(days).sort();
let swaps = 0;
const recent = [];

function rebuild(day) {
  const lunch = day.meals.find((m) => m.slot === "lunch");
  day.main = lunch.dish;
  day.alternatives = day.meals.filter((m) => m.slot !== "lunch").map((m) => m.dish);
  day.note = lunch.dish.note || "";
  const r = day.reasoning?.[4];
  if (r) {
    r.title = "早 / 午 / 晚";
    r.body = `${day.meals.map((m) => `${m.label}${m.dish.name}`).join("；")}；合计 ${day.dailyTotals.kcal} kcal。`;
  }
}

for (const date of keys) {
  const day = days[date];
  if (!day?.meals?.length) continue;
  let lunch = day.meals.find((m) => m.slot === "lunch");
  if (!lunch) continue;
  if (recent.includes(lunch.dish.name)) {
    const alt = day.meals.find((m) => m.slot !== "lunch" && !recent.includes(m.dish.name));
    if (alt) {
      const tmp = lunch.dish;
      lunch.dish = alt.dish;
      alt.dish = tmp;
      rebuild(day);
      swaps++;
    }
  }
  recent.push(day.meals.find((m) => m.slot === "lunch").dish.name);
  if (recent.length > 2) recent.shift();
}

await fs.writeFile("data/days-2026.json", JSON.stringify(days, null, 2));
console.log("swaps", swaps);
