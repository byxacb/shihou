import { NextResponse } from "next/server";
import {
  buildDay,
  buildAiDay,
  ingredients,
  isAnimalText,
  isBlockedName,
  refs,
  termFor,
  termPayload,
  partsFor,
  estimate,
  SLOT_LABEL,
} from "@/lib/food";
import { getWeather } from "@/lib/weather";
import { proposeDishes, proposeSwap } from "@/lib/deepseek";
import { candidatesFor, libraryDish, normalizeWant, recipeByName, toAiShape } from "@/lib/dishes";
import days from "@/data/days-2026.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HITS = new Map();
const LIMIT = 120;
const WINDOW = 60_000;
const MEDICAL = /治疗|降糖|降血糖|降脂|降血脂|降血压|降压|降尿酸|降胆固醇|排毒|祛湿|健脾|补肾|养肾|调理|补血|补钙|补铁|润肺|养胃|降火|增强免疫|提高免疫|增强抵抗力|消炎|抗炎|防癌|根治|防便秘|助消化|控糖|减肥/;
const FIVE = /葱|蒜|韭|薤|兴渠|洋葱/;
const SLOTS = ["breakfast", "lunch", "dinner"];
const byIngredient = new Map(ingredients.map((i) => [i.id, i]));

function limited(ip) {
  const now = Date.now();
  const recent = (HITS.get(ip) || []).filter((t) => now - t < WINDOW);
  if (recent.length >= LIMIT) return true;
  recent.push(now);
  HITS.set(ip, recent);
  if (HITS.size > 500) HITS.clear();
  return false;
}

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return false;
  return s >= "2026-01-01" && s <= "2026-12-31";
}

function overlayWeather(day, weather) {
  const tempLine = weather.now ? `现在 ${weather.now}℃ · ${weather.temp}` : weather.temp;
  const t = termFor(day.date);
  return {
    ...day,
    weather,
    term: {
      ...day.term,
      cultureHistory: t.cultureHistory || "",
      cultureCustoms: t.cultureCustoms || [],
      cultureRegional: t.cultureRegional || "",
      poetry: t.poetry || {},
    },
    reasoning: (day.reasoning || []).map((r, i) =>
      i === 0 ? { ...r, body: `${day.date} · ${tempLine} · 湿度 ${weather.humidity}%` } : r,
    ),
  };
}

function withSources(day) {
  return {
    ...day,
    sourceNames: (day.main?.refs || []).map((id) => refs[id]?.title).filter(Boolean),
    ai: null,
  };
}

function cleanDish(d, avoid, slot, date) {
  if (!d || typeof d.name !== "string" || d.name.length < 2 || d.name.length > 14) return null;
  if (!Array.isArray(d.ingredients) || d.ingredients.length < 2 || d.ingredients.length > 6) return null;
  if (!Array.isArray(d.steps) || d.steps.length < 2 || d.steps.length > 5) return null;
  const seen = new Set();
  const items = [];
  for (const raw of d.ingredients) {
    const x = typeof raw === "string" ? { name: raw, grams: 100 } : raw;
    const key = String(x?.id || x?.name || "");
    const ing = byIngredient.get(key) || ingredients.find((i) => i.name === key || i.name === String(x?.name || ""));
    if (!ing || !Number.isFinite(Number(x.grams))) return null;
    const grams = Math.round(Number(x.grams));
    if (grams < 5 || grams > 300 || seen.has(ing.id)) return null;
    if (isBlockedName(ing.name, avoid)) return null;
    seen.add(ing.id);
    items.push([ing.id, grams]);
  }
  const text = [d.name, ...d.steps.map(String), d.note || ""].join(" ");
  if (isAnimalText(text) || MEDICAL.test(text)) return null;
  if (avoid.includes("五辛") && FIVE.test(text)) return null;
  return {
    id: `ai-${date}-${slot}`,
    slot,
    name: d.name.trim(),
    items,
    steps: d.steps.map((s) => String(s).trim()).filter(Boolean).slice(0, 5),
    culture: typeof d.note === "string" ? d.note.trim().slice(0, 30) : "",
  };
}

async function generateDay(date, goal, avoid, want = "") {
  const weather = await getWeather(date);
  const term = termFor(date);
  const payloadTerm = { ...termPayload(term), dayIndex: Math.max(1, Math.floor((new Date(date + "T12:00:00+08:00") - new Date(term.start + "T00:00:00+08:00")) / 86400000) + 1) };
  const allowed = ingredients
    .filter((i) => !isBlockedName(i.name, avoid))
    .map((i) => ({ id: i.id, name: i.name }));

  const wishRaw = String(want || "").slice(0, 120);
  const wish = normalizeWant(want);
  const candidates = {
    breakfast: candidatesFor(wish, "breakfast"),
    lunch: candidatesFor(wish, "lunch"),
    dinner: candidatesFor(wish, "dinner"),
  };
  const raw = await proposeDishes({
    date,
    term: payloadTerm,
    weather,
    body: term.bodyModern,
    nutrition: { focus: term.nutritionFocus, explanation: term.nutritionNote },
    goal,
    avoid,
    want: wish,
    candidates,
    allowed,
  });

  const bySlot = new Map((raw || []).map((m) => [m?.slot, m]));
  const fromAi = SLOTS.map((slot, i) => cleanDish(bySlot.get(slot) || raw?.[i], avoid, slot, date));
  const usedAi = fromAi.some(Boolean);
  if (!usedAi) console.error("[recommend] ai gave nothing usable", JSON.stringify(raw || null).slice(0, 300));
  const filled = SLOTS.map((slot, i) => fromAi[i] || toAiShape(libraryDish(wish, slot))).filter(Boolean);
  if (filled.length === 3) {
    const attach = (day) => ({ ...day, meals: (day.meals || []).map((m) => ({ ...m, dish: { ...m.dish, recipe: recipeByName(m.dish?.name) || null } })) });
    return { ...attach(buildAiDay(date, { term, weather, meals: filled, goal })), wish: wish || "", wishRaw, aiUsed: usedAi };
  }
  return { ...buildDay(date, { goal, avoid, pick: 0, weather }), wish: wish || "", wishRaw, aiUsed: false };
}

export async function GET(req) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const precompute = req.headers.get("x-precompute-token");
  const bypass = precompute && precompute === process.env.PRECOMPUTE_TOKEN;
  if (!bypass && limited(ip)) {
    return NextResponse.json({ error: "请求太频繁，请稍后再试。" }, { status: 429, headers: { "Retry-After": "30" } });
  }

  const { searchParams } = new URL(req.url);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
  const date = validDate(searchParams.get("date")) ? searchParams.get("date") : today;
  const goal = ["calcium", "iron", "fiber", "protein", "lowfat"].includes(searchParams.get("goal") || "") ? searchParams.get("goal") : "";
  const avoid = (searchParams.get("avoid") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8);
  const pick = Math.max(0, Math.min(2, Math.floor(Number(searchParams.get("pick")) || 0)));
  const forceGenerate = searchParams.get("generate") === "1";
  const want = (searchParams.get("want") || "").trim().slice(0, 120);

  const preset = days[date];
  if (preset && preset.meals?.length === 3 && !forceGenerate && !goal && !avoid.length && pick === 0 && !want) {
    const weather = await getWeather(date);
    return NextResponse.json(withSources(overlayWeather(preset, weather)), { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
  }

  try {
    if (goal || avoid.length || pick > 0) {
      const weather = await getWeather(date);
      const day = buildDay(date, { goal, avoid, pick, weather });
      return NextResponse.json(withSources(day), { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
    }
    const day = await generateDay(date, goal, avoid, want);
    return NextResponse.json(withSources(day), { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (e) {
    console.error("[recommend] failed:", e?.message || e);
    return NextResponse.json({ error: "今天的推荐暂时不可用。" }, { status: 500 });
  }
}


function swapDish(clean, date, slot, term) {
  const recipe = {
    id: `ai-${date}-${slot}-swap`,
    name: clean.name,
    items: clean.items,
    steps: clean.steps,
    culture: clean.culture || "",
    refs: ["CFCT6", "DRI2023"],
  };
  const parts = partsFor(recipe);
  const est = estimate(recipe);
  const month = Number(date.slice(5, 7));
  const seasonal = parts.filter((p) => (ingredients.find((i) => i.id === p.id)?.season || []).includes(month)).length >= Math.max(1, Math.ceil(parts.length * 0.5));
  return {
    id: recipe.id,
    slot,
    label: SLOT_LABEL[slot] || "一餐",
    name: recipe.name,
    culture: recipe.culture,
    steps: recipe.steps,
    refs: recipe.refs,
    parts,
    estimate: est,
    dayIndex: Math.max(1, Math.floor((new Date(date + "T12:00:00+08:00") - new Date(term.start + "T00:00:00+08:00")) / 86400000) + 1),
    pick: 0,
    seasonal,
    vegan: true,
    image: null,
    note: String(recipe.culture || "").split("。")[0].slice(0, 18),
  };
}

export async function POST(req) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  if (limited(ip)) return NextResponse.json({ error: "请求太频繁，请稍后再试。" }, { status: 429, headers: { "Retry-After": "30" } });

  try {
    const body = await req.json();
    const date = validDate(body.date) ? body.date : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
    const slot = SLOTS.includes(body.slot) ? body.slot : "lunch";
    const goal = ["calcium", "iron", "fiber", "protein", "lowfat"].includes(body.goal) ? body.goal : "";
    const avoid = Array.isArray(body.avoid) ? body.avoid.map(String).slice(0, 8) : [];
    const current = String(body.current || "").slice(0, 20);
    const others = Array.isArray(body.others) ? body.others.map(String).slice(0, 4) : [];
    const weather = await getWeather(date);
    const term = termFor(date);
    const dayIndex = Math.max(1, Math.floor((new Date(date + "T12:00:00+08:00") - new Date(term.start + "T00:00:00+08:00")) / 86400000) + 1);
    const allowed = ingredients.filter((i) => !isBlockedName(i.name, avoid)).map((i) => ({ id: i.id, name: i.name }));

    const raw = await proposeSwap({
      date,
      term: { ...termPayload(term), dayIndex },
      weather,
      body: term.bodyModern,
      nutrition: { focus: term.nutritionFocus, explanation: term.nutritionNote },
      goal,
      avoid,
      allowed,
      slot,
      current,
      others,
    });
    const clean = raw ? cleanDish(raw, avoid, slot, date) : null;
    if (clean && clean.name !== current && !others.includes(clean.name)) {
      return NextResponse.json({ dish: swapDish(clean, date, slot, term), ai: true });
    }

    const fallback = buildDay(date, { goal, avoid, pick: 1, weather });
    const candidates = [fallback.main, ...(fallback.alternatives || [])].filter((d) => d && d.name !== current && !others.includes(d.name));
    const dish = candidates[0] || fallback.main;
    return NextResponse.json({ dish: { ...dish, slot, label: SLOT_LABEL[slot] || "一餐" }, ai: false });
  } catch (e) {
    console.error("[swap] failed:", e?.message || e);
    return NextResponse.json({ error: "这一餐暂时换不了。" }, { status: 500 });
  }
}
