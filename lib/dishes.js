import recipes from "@/data/recipes.json";

import days from "@/data/days-2026.json";
export { commonName } from "@/lib/alias";

export const RECIPES = recipes.dishes || [];
const RECIPE_SET = new Set(RECIPES.map((d) => d.name));

export function recipeByName(name) {
  const n = String(name || "");
  const exact = RECIPES.find((d) => d.name === n);
  if (exact) return exact;
  // 「地三鲜盖小米饭」也要认得出「地三鲜」
  return RECIPES.find((d) => n.startsWith(d.name) || n.includes(d.name)) || null;
}

const POOL = { breakfast: new Set(), lunch: new Set(), dinner: new Set() };
for (const day of Object.values(days || {})) {
  for (const meal of day?.meals || []) {
    const name = meal?.dish?.name;
    if (name && POOL[meal.slot]) POOL[meal.slot].add(name);
  }
}

export const SLOT_POOL = {
  breakfast: Array.from(POOL.breakfast),
  lunch: Array.from(POOL.lunch),
  dinner: Array.from(POOL.dinner),
};

/** 地方叫法 → 食材库名 */
const ALIAS = [
  ["土豆", "洋芋"],
  ["马铃薯", "洋芋"],
  ["西红柿", "番茄"],
  ["青椒", "辣椒"],
  ["柿子椒", "辣椒"],
  ["青菜", "小白菜"],
  ["包菜", "卷心菜"],
  ["花菜", "菜花"],
  ["豆角", "四季豆"],
  ["泡菜", "酸腌菜"],
  ["酸菜", "酸腌菜"],
  ["毛豆", "青豆"],
  ["西兰花", "花椰菜"],
  ["筒骨", "玉米"],
];

export function normalizeWant(text) {
  let out = String(text || "");
  for (const [from, to] of ALIAS) out = out.split(from).join(to);
  return out;
}

const STOP = /[，,。、；;：:\s]|想吃|来点|一点|一些|今天|有点|想吃点|拌饭|下饭/g;

function keywords(want) {
  return String(want || "")
    .split(STOP)
    .map((s) => s.trim())
    .filter((s) => s.length >= 1 && s.length <= 6);
}

/** 从既有的 365 天菜库里挑与这句话最贴近的候选，按匹配数排序 */
export function candidatesFor(want, slot, limit = 10) {
  const pool = SLOT_POOL[slot] || [];
  const words = keywords(want);
  if (!words.length) return pool.slice(0, limit);
  const scored = pool.map((name) => {
    let score = 0;
    for (const w of words) if (name.includes(w)) score += 2;
    return { name, score };
  });
  scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "zh"));
  const hit = scored.filter((x) => x.score > 0).map((x) => x.name);
  const fromRecipes = RECIPES.filter((d) => d.slot === slot && words.some((w) => d.name.includes(w))).map((d) => d.name);
  const classic = (CLASSICS[slot] || []).filter((name) => words.some((w) => name.includes(w)));
  const merged = [...new Set([...fromRecipes, ...classic, ...hit])];
  return (merged.length ? merged : pool).slice(0, limit);
}


const INDEX = { breakfast: new Map(), lunch: new Map(), dinner: new Map() };
for (const day of Object.values(days || {})) {
  for (const meal of day?.meals || []) {
    const name = meal?.dish?.name;
    if (name && INDEX[meal.slot] && !INDEX[meal.slot].has(name)) INDEX[meal.slot].set(name, meal.dish);
  }
}

/** 从自家 365 天菜库里按这句话挑一道完整的菜（真实存在，带食材与做法） */
export function libraryDish(want, slot) {
  const names = candidatesFor(want, slot, 6);
  for (const name of names) {
    const dish = INDEX[slot]?.get(name);
    if (dish) return dish;
  }
  return null;
}

/** 把库里的菜转成大模型那套结构，好和 AI 生成的菜拼在一起 */
export function toAiShape(dish) {
  if (!dish) return null;
  return {
    name: dish.name,
    items: (dish.parts || []).map((p) => [p.id, p.grams]),
    steps: (dish.steps || []).slice(0, 5),
    culture: dish.culture || "",
  };
}

/** 真实存在的家常菜／地方菜（素食或可做素版），用来压住模型"生造菜名"的倾向 */
export const CLASSICS = {
  breakfast: [
    "小米南瓜粥", "山药小米粥", "红豆薏米粥", "紫米粥", "燕麦粥", "豆浆", "豆腐脑",
    "葱油饼", "素包子", "花卷", "蒸红薯", "蒸玉米", "杂粮煎饼", "素馄饨", "素煎饺",
    "藕粉", "糍粑", "饵块", "米线", "烧饵块",
  ],
  lunch: [
    "麻婆豆腐", "宫保豆腐", "鱼香茄子", "地三鲜", "干煸四季豆", "虎皮青椒", "酸辣土豆丝",
    "醋溜白菜", "红烧茄子", "香菇油菜", "家常豆腐", "回锅豆腐", "茄子煲", "干锅花菜",
    "罗汉斋", "素什锦", "芹菜香干", "木耳炒山药", "素炒三丝", "番茄豆腐",
    "青椒土豆丝", "豆角焖面", "上海青炒年糕", "韭菜炒豆干",
  ],
  dinner: [
    "冬瓜汤", "番茄豆腐汤", "白菜豆腐汤", "萝卜丝汤", "酸辣汤", "菌菇汤", "豆芽汤",
    "丝瓜汤", "莲藕汤", "海带豆腐汤", "玉米胡萝卜汤", "番茄土豆汤", "紫菜汤",
    "山药胡萝卜汤", "菠菜豆腐汤", "菌菇豆腐煲", "冬瓜丸子汤", "南瓜浓汤",
  ],
};

import extraNames from "@/data/dish-names.json";

for (const slot of ["breakfast", "lunch", "dinner"]) {
  const extra = extraNames[slot] || [];
  for (const name of extra) {
    if (!CLASSICS[slot].includes(name)) CLASSICS[slot].push(name);
  }
}

const CLASSIC_SET = {
  breakfast: new Set(CLASSICS.breakfast),
  lunch: new Set(CLASSICS.lunch),
  dinner: new Set(CLASSICS.dinner),
};

export function isClassic(name, slot) {
  return Boolean(CLASSIC_SET[slot]?.has(name));
}
