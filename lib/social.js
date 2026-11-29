import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const FILE = path.join(process.cwd(), "data", "social.json");
let queue = Promise.resolve();

async function load() {
  try {
    const raw = await readFile(FILE, "utf8");
    const d = JSON.parse(raw);
    return { likes: d?.likes || {}, saves: d?.saves || {} };
  } catch {
    return { likes: {}, saves: {} };
  }
}

async function save(data) {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(data, null, 1), "utf8");
}

function serial(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export async function toggle(kind, recipeId, device) {
  return serial(async () => {
    const data = await load();
    const map = kind === "like" ? data.likes : data.saves;
    const list = new Set(map[recipeId] || []);
    const on = list.has(device);
    if (on) list.delete(device);
    else list.add(device);
    map[recipeId] = [...list];
    await save(data);
    return { on: !on, count: map[recipeId].length };
  });
}

export async function stats(recipeId) {
  const data = await load();
  return {
    likes: (data.likes[recipeId] || []).length,
    saves: (data.saves[recipeId] || []).length,
  };
}

export async function allStats() {
  const data = await load();
  const out = {};
  const ids = new Set([...Object.keys(data.likes), ...Object.keys(data.saves)]);
  for (const id of ids) {
    out[id] = { likes: (data.likes[id] || []).length, saves: (data.saves[id] || []).length };
  }
  return out;
}

export async function mine(kind, device) {
  const data = await load();
  const map = kind === "like" ? data.likes : data.saves;
  return Object.entries(map).filter(([, list]) => list.includes(device)).map(([id]) => id);
}
