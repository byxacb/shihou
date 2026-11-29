import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const FILE = path.join(process.cwd(), "data", "market.json");
let queue = Promise.resolve();

export async function readMarket() {
  try {
    const raw = await readFile(FILE, "utf8");
    const data = JSON.parse(raw);
    return Array.isArray(data?.recipes) ? data.recipes : [];
  } catch {
    return [];
  }
}

async function writeMarket(recipes) {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify({ recipes }, null, 1), "utf8");
}

function serial(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export async function addRecipe(input) {
  return serial(async () => {
    const recipes = await readMarket();
    const recipe = {
      id: "r-" + randomBytes(5).toString("hex"),
      name: String(input.name || "").trim().slice(0, 16) || "未命名",
      author: String(input.author || "").trim().slice(0, 20) || "游客",
      authorSub: String(input.authorSub || "").slice(0, 64),
      device: String(input.device || ""),
      photo: String(input.photo || ""),
      ingredients: String(input.ingredients || "").trim().slice(0, 200),
      steps: String(input.steps || "").trim().slice(0, 600),
      price: Math.min(999, Math.max(0, Math.round(Number(input.price) || 0))),
      views: 0,
      at: Date.now(),
    };
    recipes.unshift(recipe);
    await writeMarket(recipes.slice(0, 200));
    return recipe;
  });
}

export async function getRecipe(id) {
  const recipes = await readMarket();
  return recipes.find((r) => r.id === id) || null;
}

export async function removeRecipe(id, device) {
  return serial(async () => {
    const recipes = await readMarket();
    const target = recipes.find((r) => r.id === id);
    if (!target) return { ok: false, reason: "missing" };
    if (!device || target.device !== device) return { ok: false, reason: "not-owner" };
    await writeMarket(recipes.filter((r) => r.id !== id));
    return { ok: true };
  });
}

export async function bumpView(id) {
  return serial(async () => {
    const recipes = await readMarket();
    const i = recipes.findIndex((r) => r.id === id);
    if (i < 0) return 0;
    recipes[i].views = (recipes[i].views || 0) + 1;
    await writeMarket(recipes);
    return recipes[i].views;
  });
}

export function publicRecipe(r, { unlocked = false, device = "", likes = 0, saves = 0, liked = false, saved = false } = {}) {
  const free = Number(r.price) === 0;
  return {
    id: r.id,
    name: r.name,
    author: r.author,
    photo: r.photo,
    price: r.price,
    ingredients: r.ingredients,
    at: r.at,
    views: r.views || 0,
    likes,
    saves,
    liked,
    saved,
    mine: Boolean(device) && r.device === device,
    unlocked: unlocked || free,
    steps: unlocked || free ? r.steps : "",
  };
}
