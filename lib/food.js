import food from "@/data/food.json";

export const terms = food.terms;
export const ingredients = food.ingredients;
export const recipes = food.recipes;
export const refs = food.refs;

const byId = new Map(ingredients.map((i) => [i.id, i]));
const MONTH = (iso) => Number(iso.slice(5, 7));
const GOAL_LABEL = { calcium: "钙", iron: "铁", fiber: "膳食纤维", protein: "植物蛋白", lowfat: "低脂" };
export const SLOT_LABEL = { breakfast: "早餐", lunch: "午餐", dinner: "晚餐" };
const SLOT_ORDER = ["breakfast", "lunch", "dinner"];
const GAP_LABEL = {
  water: "水分",
  potassium: "钾",
  betaCarotene: "β-胡萝卜素",
  vc: "维生素 C",
  fiber: "膳食纤维",
  calcium: "钙",
  iron: "铁",
  protein: "植物蛋白",
};

const ANIMAL = /蚝油|鸡精|骨汤|猪油|火腿|乳扇|虾皮|鱼露|肉|鱼|蛋|奶|乳|蜂蜜|明胶|动物油/;
const START_AT = {
  lichun: "04:02", yushui: "23:52", jingzhe: "21:59", chunfen: "22:46", qingming: "02:40",
  guyu: "12:00", lixia: "12:00", xiaoman: "12:00", mangzhong: "23:48", xiazhi: "16:25",
  xiaoshu: "09:57", dashu: "03:13", liqiu: "19:43", chushu: "06:00", bailu: "20:00",
  qiufen: "12:00", hanlu: "12:00", shuangjiang: "12:00", lidong: "17:51", xiaoxue: "15:23",
  daxue: "10:52", dongzhi: "04:49", xiaohan: "22:10", dahan: "15:30",
};
const FIVE_SPICE = /葱|蒜|韭|薤|兴渠|洋葱/;

function blockedBy(name, avoid) {
  const n = String(name);
  return avoid.some((a) => {
    if (a === "花生") return /花生/.test(n);
    if (a === "坚果") return /核桃|腰果|杏仁|松子|榛子|开心果|板栗|栗子|坚果/.test(n);
    if (a === "大豆") return /豆腐|豆干|豆浆|豆奶|黄豆|毛豆|豆皮|腐竹|豆豉|豆泡|素鸡|酱油|大豆/.test(n);
    if (a === "五辛") return FIVE_SPICE.test(n);
    if (a === "蛋奶") return /蛋|奶|乳|黄油|酥油|奶酪|芝士|起司|炼乳|酸奶/.test(n);
    if (a === "麸质") return /面|麦|麸|面包|饺皮|面筋|酱油/.test(n);
    if (a === "蚕豆病") return /蚕豆/.test(n);
    return n.includes(a);
  });
}

function recipeText(r) {
  return [r.name, ...(r.steps || [])].join(" ");
}

function recipeBlocked(r, avoid) {
  const names = (r.items || []).map(([id]) => byId.get(id)?.name || id);
  const tags = (r.items || []).flatMap(([id]) => byId.get(id)?.allergens || []);
  if (names.some((n) => blockedBy(n, avoid))) return true;
  if (tags.some((t) => avoid.includes(t))) return true;
  const text = recipeText(r);
  if (avoid.includes("五辛") && FIVE_SPICE.test(text)) return true;
  if (avoid.includes("蛋奶") && /蛋|奶|乳|黄油|酥油|奶酪|芝士|起司|炼乳|酸奶/.test(text)) return true;
  if (avoid.includes("蚕豆病") && /蚕豆/.test(text)) return true;
  return false;
}

export function termFor(dateISO) {
  const exact = terms.find((t) => dateISO >= t.start && dateISO <= t.end);
  if (exact) {
    const at = START_AT[exact.id];
    if (at && dateISO === exact.start) {
      const [h, m] = at.split(":").map(Number);
      if (12 * 60 < h * 60 + m) {
        const i = terms.indexOf(exact);
        return terms[(i - 1 + terms.length) % terms.length];
      }
    }
    return exact;
  }
  const target = new Date(dateISO + "T12:00:00+08:00").getTime();
  return terms.reduce((best, t) => {
    const d = Math.abs(new Date(t.start + "T12:00:00+08:00").getTime() - target);
    const bd = Math.abs(new Date(best.start + "T12:00:00+08:00").getTime() - target);
    return d < bd ? t : best;
  }, terms[0]);
}

export function dayIndexFor(dateISO, term) {
  const a = new Date(term.start + "T00:00:00+08:00").getTime();
  const b = new Date(dateISO + "T12:00:00+08:00").getTime();
  return Math.max(1, Math.floor((b - a) / 86400000) + 1);
}

export function estimate(recipe) {
  const total = { kcal: 0, protein: 0, fat: 0, carb: 0, fiber: 0, calcium: 0, iron: 0, vc: 0, potassium: 0, betaCarotene: 0 };
  for (const [id, grams] of recipe.items) {
    const ing = byId.get(id);
    if (!ing) continue;
    const f = grams / 100;
    for (const k of Object.keys(total)) total[k] += (ing.per100g?.[k] || 0) * f;
  }
  const out = {};
  for (const [k, v] of Object.entries(total)) out[k] = k === "kcal" ? Math.round(v) : Math.round(v * 10) / 10;
  return out;
}

export function isBlockedName(name, avoid) {
  return blockedBy(name, avoid);
}

export function isAnimalText(text) {
  return ANIMAL.test(String(text || ""));
}

export function totalsFor(dishes) {
  const keys = ["kcal", "protein", "fiber", "calcium", "iron"];
  const out = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const d of dishes) {
    for (const k of keys) out[k] += Number(d?.estimate?.[k] || 0);
  }
  for (const k of keys) out[k] = Math.round(out[k] * 10) / 10;
  return out;
}

export function partsFor(recipe) {
  return recipe.items
    .map(([id, grams]) => {
      const ing = byId.get(id);
      if (!ing) return null;
      return {
        id,
        name: ing.name,
        grams,
        note: ing.note || "",
        allergens: ing.allergens || [],
        per100g: ing.per100g,
      };
    })
    .filter(Boolean);
}

function seasonalInfo(recipe, month) {
  const items = partsFor(recipe);
  const seasonal = items.filter((i) => (byId.get(i.id)?.season || []).includes(month)).length;
  const ratio = items.length ? seasonal / items.length : 0;
  return { items, seasonal, ratio, isSeasonal: ratio >= 0.5 };
}

function goalScore(est, goal) {
  if (!goal) return 0;
  if (goal === "calcium") return Math.min(est.calcium, 400) / 100;
  if (goal === "iron") return Math.min(est.iron, 12) / 3;
  if (goal === "fiber") return Math.min(est.fiber, 12) / 4;
  if (goal === "protein") return Math.min(est.protein, 30) / 10;
  if (goal === "lowfat") return Math.max(0, 8 - est.fat / 3);
  return 0;
}

function weatherBias(recipe, weather) {
  if (!weather) return 0;
  const soup = /汤|羹|粥|炖/.test(recipe.name);
  const cold = Number(weather.tmin) <= 8;
  const dry = Number(weather.humidity) < 45;
  const hot = Number(weather.tmax) >= 26;
  if ((cold || dry) && soup) return 2;
  if (hot && /凉|拌|瓜/.test(recipe.name)) return 1;
  return 0;
}

function score(recipe, term, month, goal, weather) {
  const info = seasonalInfo(recipe, month);
  const local = info.items.filter((i) => byId.get(i.id)?.local).length;
  const termMatch = recipe.term === term.id ? 2 : 0;
  const strategyMatch = info.items.filter((i) => (term.strategy || []).includes(i.name)).length;
  return (info.isSeasonal ? 20 : 0) + info.ratio * 10 + local * 2 + termMatch + strategyMatch * 3 + goalScore(estimate(recipe), goal) * 0.6 + info.seasonal + weatherBias(recipe, weather);
}

function firstSentence(text) {
  const s = String(text || "").trim();
  if (!s) return "";
  const i = s.indexOf("。");
  return i >= 0 ? s.slice(0, i + 1) : s;
}

export function reasoningFor(term, weather, main, dateISO) {
  const focus = (term.nutritionFocus || []).slice(0, 3).join("、") || "当季蔬菜";
  const key = (term.keyWeather || []).slice(0, 2).join(" · ") || term.line;
  const body = firstSentence((term.bodyModern || [])[0]) || "温差与干燥带来体感变化。";
  const nutrition = term.nutritionNote
    ? term.nutritionNote.split("。").map((x) => x.trim()).filter(Boolean).slice(0, 2).join("。") + "。"
    : "按当季食材配齐蔬菜、豆制品与主食。";
  return [
    { n: "01", label: "日期", title: `${term.name}第 ${main.dayIndex} 天`, body: `${dateISO} · ${weather.temp} · 湿度 ${weather.humidity}%` },
    { n: "02", label: "气候", title: key, body: `常年：${firstSentence(term.daliClimate) || body}` },
    { n: "03", label: "身体", title: (term.body || []).join(" · ") || "温差与干燥", body },
    { n: "04", label: "缺口", title: focus, body: nutrition },
    { n: "05", label: "这一餐", title: main.name, body: `按第 ${main.dayIndex} 天轮换，选 ${main.parts.map((p) => `${p.name}${p.grams}g`).slice(0, 3).join("、")}；${main.estimate.kcal} kcal。` },
  ];
}

export function whyFor(term, weather, main, goal) {
  const names = main.parts.map((p) => p.name).slice(0, 3).join("、");
  const mode = goal ? `按${GOAL_LABEL[goal]}目标` : "按当季";
  return [
    main.culture || `${term.name}前后，选当季食材。`,
    `${mode}，选 ${names}；${main.steps.length} 步。`,
    `单菜约 ${main.estimate.kcal} kcal；配一份主食或汤再算一餐。`,
  ];
}

export function buildDay(dateISO, { goal = "", avoid = [], pick = 0, weather } = {}) {
  const term = termFor(dateISO);
  const month = MONTH(dateISO);
  const dayIndex = dayIndexFor(dateISO, term);

  const safe = recipes.filter((r) => !recipeBlocked(r, avoid));
  const safeSeasonal = safe.filter((r) => seasonalInfo(r, month).isSeasonal);
  const pool = safeSeasonal.length >= 3 ? safeSeasonal : safe;

  if (!pool.length) {
    return {
      date: dateISO,
      term: { id: term.id, name: term.name, index: terms.indexOf(term) + 1, hou: term.hou, line: term.line, strategy: term.strategy || [], body: term.body || [], daliClimate: term.daliClimate || "", keyWeather: term.keyWeather || [], bodyModern: term.bodyModern || [], riskGroups: term.riskGroups || [], nutritionFocus: term.nutritionFocus || [], nutritionNote: term.nutritionNote || "", start: term.start, end: term.end },
      dayIndex,
      pick: 0,
      weather,
      main: null,
      alternatives: [],
      blocked: true,
      blockedCount: recipes.length,
      emptyReason: "全部菜都含你选的忌口食材。",
      disclaimer: "营养值为按《中国食物成分表（第 6 版）》口径的估算，因品种、产地、烹饪而异；不构成医疗、营养或诊疗建议。",
    };
  }

  const ranked = pool
    .map((r) => ({ r, s: score(r, term, month, goal, weather) }))
    .sort((a, b) => b.s - a.s);

  const n = Math.min(3, ranked.length);
  const daily = (dayIndex + 1) % n;
  const start = ((daily + Math.floor(Number(pick) || 0)) % n + n) % n;
  const mainRecipe = ranked[start].r;
  const alts = Array.from({ length: Math.min(2, n - 1) }, (_, k) => ranked[(start + k + 1) % n].r);

  const make = (r, idx) => {
    const parts = partsFor(r);
    const est = estimate(r);
    const { isSeasonal } = seasonalInfo(r, month);
    const base = {
      id: r.id,
      name: r.name,
      term: r.term,
      culture: r.culture,
      steps: r.steps,
      refs: r.refs,
      parts,
      estimate: est,
      dayIndex,
      pick: idx,
      seasonal: isSeasonal,
      vegan: !ANIMAL.test(recipeText(r)),
      image: imageFor(r.id),
    };
    return { ...base, why: whyFor(term, weather, base, goal) };
  };

  const main = make(mainRecipe, 0);
  const alternatives = alts.map((r, i) => make(r, i + 1));
  const breakfast = alternatives[0] || main;
  const dinner = alternatives[1] || alternatives[0] || main;
  const meals = [
    { slot: "breakfast", label: "早餐", dish: breakfast },
    { slot: "lunch", label: "午餐", dish: main },
    { slot: "dinner", label: "晚餐", dish: dinner },
  ];

  return {
    date: dateISO,
    term: { id: term.id, name: term.name, index: terms.indexOf(term) + 1, hou: term.hou, line: term.line, strategy: term.strategy || [], body: term.body || [], daliClimate: term.daliClimate || "", keyWeather: term.keyWeather || [], bodyModern: term.bodyModern || [], riskGroups: term.riskGroups || [], nutritionFocus: term.nutritionFocus || [], nutritionNote: term.nutritionNote || "", start: term.start, end: term.end },
    dayIndex,
    pick: start,
    weather,
    main,
    alternatives,
    meals,
    dailyTotals: totalsFor(meals.map((m) => m.dish)),
    reasoning: reasoningForMeals(term, weather, meals, dateISO),
    note: String(main.culture || "").split("。")[0].slice(0, 18),
    blocked: safe.length < recipes.length,
    blockedCount: recipes.length - safe.length,
    emptyReason: "",
    disclaimer: "营养值为按《中国食物成分表（第 6 版）》口径的估算，因品种、产地、烹饪而异；不构成医疗、营养或诊疗建议。",
  };
}

export function imageFor(id) {
  return `/images/dishes/${id}.jpg`;
}

export function termPayload(term) {
  return {
    id: term.id,
    name: term.name,
    index: terms.indexOf(term) + 1,
    hou: term.hou,
    line: term.line,
    strategy: term.strategy || [],
    body: term.body || [],
    daliClimate: term.daliClimate || "",
    keyWeather: term.keyWeather || [],
    bodyModern: term.bodyModern || [],
    riskGroups: term.riskGroups || [],
    nutritionFocus: term.nutritionFocus || [],
    nutritionNote: term.nutritionNote || "",
    cultureHistory: term.cultureHistory || "",
    cultureCustoms: term.cultureCustoms || [],
    cultureRegional: term.cultureRegional || "",
    poetry: term.poetry || {},
    start: term.start,
    end: term.end,
  };
}

export function reasoningForMeals(term, weather, meals, dateISO) {
  const base = reasoningFor(term, weather, meals.find((m) => m.slot === "lunch")?.dish || meals[0].dish, dateISO);
  const total = totalsFor(meals.map((m) => m.dish));
  const names = meals.map((m) => `${m.label}${m.dish.name}`).join("；");
  return base.slice(0, 4).concat([
    { n: "05", label: "三餐", title: "早 / 午 / 晚", body: `${names}；合计 ${total.kcal} kcal。` },
  ]);
}

export function buildAiDay(dateISO, { term, weather, meals, goal = "" }) {
  const month = MONTH(dateISO);
  const dayIndex = dayIndexFor(dateISO, term);
  const make = (d, idx) => {
    const recipe = {
      id: d.id || `ai-${dateISO}-${idx}`,
      name: d.name,
      items: d.items,
      steps: d.steps,
      culture: d.culture || "",
      refs: ["CFCT6", "DRI2023"],
    };
    const parts = partsFor(recipe);
    const est = estimate(recipe);
    const seasonal = parts.filter((p) => (byId.get(p.id)?.season || []).includes(month)).length >= Math.max(1, Math.ceil(parts.length * 0.5));
    const base = {
      id: recipe.id,
      name: recipe.name,
      term: term.id,
      culture: recipe.culture,
      steps: recipe.steps,
      refs: recipe.refs,
      parts,
      estimate: est,
      dayIndex,
      pick: idx,
      seasonal,
      vegan: true,
      image: null,
    };
    return { ...base, why: whyFor(term, weather, base, goal), note: String(base.culture || "").split("。")[0].slice(0, 18) };
  };

  const built = meals.map((m, i) => ({
    slot: SLOT_ORDER.includes(m.slot) ? m.slot : SLOT_ORDER[i] || "lunch",
    label: SLOT_LABEL[m.slot] || "一餐",
    dish: make(m, i),
  }));
  const lunch = built.find((m) => m.slot === "lunch")?.dish || built[0].dish;
  const alternatives = built.filter((m) => m.dish !== lunch).map((m) => m.dish);

  return {
    date: dateISO,
    term: termPayload(term),
    dayIndex,
    pick: 0,
    weather,
    main: lunch,
    alternatives,
    meals: built,
    dailyTotals: totalsFor(built.map((m) => m.dish)),
    reasoning: reasoningForMeals(term, weather, built, dateISO),
    note: lunch.note,
    blocked: false,
    blockedCount: 0,
    emptyReason: "",
    disclaimer: "营养值为按《中国食物成分表（第 6 版）》口径的估算，因品种、产地、烹饪而异；不构成医疗、营养或诊疗建议。",
  };
}
