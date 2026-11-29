#!/usr/bin/env node
/**
 * 把 data/market-seed.json 里的菜批量发布到广场（图片先放进 public/uploads/）
 *   node scripts/seed_market.mjs            # 打到 http://127.0.0.1:3100
 *   node scripts/seed_market.mjs https://你的域名
 */
import { readFile } from "node:fs/promises";

const base = (process.argv[2] || "http://127.0.0.1:3100").replace(/\/$/, "");
const seeds = JSON.parse(await readFile(new URL("../data/market-seed.json", import.meta.url), "utf8"));

let ok = 0;
for (const s of seeds) {
  const body = {
    name: s.name,
    ingredients: s.ingredients,
    steps: s.steps,
    photo: "/api/uploads/" + s.photo,
    price: s.price,
  };
  try {
    const res = await fetch(base + "/api/market", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await res.json();
    if (j.ok) {
      ok += 1;
      console.log("+", s.name, "→", j.id);
    } else {
      console.log("!", s.name, j.reason || res.status);
    }
  } catch (e) {
    console.log("!", s.name, e.message);
  }
  await new Promise((r) => setTimeout(r, 400));
}
console.log("done", ok, "/", seeds.length);
