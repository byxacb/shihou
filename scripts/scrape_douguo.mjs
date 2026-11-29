#!/usr/bin/env node
/**
 * 豆果菜谱抓取（在能访问 douguo.com 的网络里跑）
 *   node scripts/scrape_douguo.mjs --pages 3 --out data/recipes-web.json
 * 只取菜名、主料、辅料、做法要点；不下载图片。1.2 秒一次请求。
 */
import { writeFile, readFile } from "node:fs/promises";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const args = process.argv.slice(2);
const arg = (k, d) => {
  const i = args.indexOf("--" + k);
  return i >= 0 ? args[i + 1] : d;
};
const CATS = (arg("cats", "素食,凉菜,热菜,主食,汤,早餐")).split(",");
const PAGES = Number(arg("pages", "3"));
const OUT = arg("out", "data/recipes-web.json");
const DELAY = Number(arg("delay", "1200"));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml", "accept-language": "zh-CN,zh;q=0.9" },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(res.status + " " + url);
  return res.text();
}

function decode(s) {
  return s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).trim();
}

function stripTags(html) {
  return decode(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
}

function dishLinks(html) {
  const out = [];
  const re = /href="(\/caipu\/[0-9]{5,})"[^>]*>([\s\S]{0,120}?)<\/(?:a|span)>/g;
  let m;
  while ((m = re.exec(html))) {
    const name = stripTags(m[2]).slice(0, 20);
    if (name && !out.some((x) => x.url === "https://www.douguo.com" + m[1])) out.push({ url: "https://www.douguo.com" + m[1], name });
  }
  return out;
}

function parseRecipe(html) {
  const title = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  const name = title ? stripTags(title).replace(/的做法$/, "").replace(/怎么做好吃$/, "") : "";
  const mats = [];
  const block = (html.match(/主料([\s\S]{0,1200}?)(辅料|做法|步骤)/) || [])[1] || "";
  const reMat = /<a[^>]*>([^<]{1,10})<\/a>[\s\S]{0,80}?<span[^>]*>([^<]{1,12})<\/span>/g;
  let m;
  while ((m = reMat.exec(block))) mats.push({ name: stripTags(m[1]), amount: stripTags(m[2]) });
  const steps = [];
  const reStep = /<p>\s*([^<]{6,200}?)<\/p>/g;
  while ((m = reStep.exec(html))) {
    const t = stripTags(m[1]);
    if (/^\d+[.、]/.test(t) || t.length > 8) steps.push(t.replace(/^\d+[.、]\s*/, ""));
    if (steps.length >= 8) break;
  }
  return { name, materials: mats, steps };
}

const seen = new Set();
const dishes = [];
for (const cat of CATS) {
  for (let p = 1; p <= PAGES; p++) {
    const url = `https://www.douguo.com/caipu/${encodeURIComponent(cat)}${p > 1 ? "/" + p : ""}`;
    let html;
    try {
      html = await get(url);
    } catch (e) {
      console.error("list fail", cat, p, e.message);
      continue;
    }
    const links = dishLinks(html).slice(0, 24);
    console.log(cat, "page", p, "→", links.length, "dishes");
    for (const link of links) {
      if (seen.has(link.url)) continue;
      seen.add(link.url);
      await sleep(DELAY);
      try {
        const detail = parseRecipe(await get(link.url));
        if (!detail.name || detail.materials.length < 2) continue;
        const blob = detail.name + detail.materials.map((x) => x.name).join(" ");
        if (/猪|牛|羊|鸡|鸭|鹅|鱼|虾|蟹|肉|火腿|蛋|奶|骨|肠|肚/.test(blob)) continue;
        dishes.push({
          id: "web-" + dishes.length,
          name: detail.name,
          slot: /汤|粥|羹/.test(detail.name) ? "dinner" : /粥|饼|面|饭|包/.test(detail.name) ? "breakfast" : "lunch",
          ingredients: detail.materials.map((x) => x.name),
          seasonings: [],
          steps: detail.steps,
          source: "douguo",
          url: link.url,
        });
        console.log("  +", detail.name);
      } catch (e) {
        console.error("  !", link.name, e.message);
      }
    }
  }
}

await writeFile(OUT, JSON.stringify({ source: "douguo.com", count: dishes.length, dishes }, null, 1), "utf8");
console.log("saved", dishes.length, "→", OUT);
