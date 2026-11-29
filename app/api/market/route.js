import { NextResponse } from "next/server";
import { addRecipe, readMarket, publicRecipe } from "@/lib/market";
import { sessionFromRequest } from "@/lib/auth";
import { ownedIds } from "@/lib/owned";
import { DEVICE_COOKIE, deviceCookieValue, deviceId, newDeviceId } from "@/lib/device";
import { allStats, mine } from "@/lib/social";

const HITS = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (HITS.get(ip) || []).filter((t) => now - t < 600_000);
  if (list.length >= 5) return true;
  list.push(now);
  HITS.set(ip, list);
  if (HITS.size > 500) HITS.clear();
  return false;
}

export async function GET(req) {
  const url = new URL(req.url);
  const scope = url.searchParams.get("scope") || "all";
  const recipes = await readMarket();
  const owned = ownedIds(req);
  const device = deviceId(req);
  const stats = await allStats();
  const savedIds = device ? new Set(await mine("save", device)) : new Set();
  const likedIds = device ? new Set(await mine("like", device)) : new Set();

  let list = recipes.map((r) =>
    publicRecipe(r, {
      unlocked: owned.includes(r.id),
      device,
      likes: stats[r.id]?.likes || 0,
      saves: stats[r.id]?.saves || 0,
      liked: likedIds.has(r.id),
      saved: savedIds.has(r.id),
    })
  );

  if (scope === "mine") list = list.filter((r) => r.mine);
  if (scope === "saved") list = list.filter((r) => r.saved);

  return NextResponse.json({ count: list.length, recipes: list }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(ip)) return NextResponse.json({ ok: false, reason: "slow-down" }, { status: 429 });
  const user = sessionFromRequest(req);

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "bad-request" }, { status: 400 });
  }

  const name = String(body?.name || "").trim();
  if (name.length > 16) return NextResponse.json({ ok: false, reason: "name" }, { status: 422 });

  let device = deviceId(req);
  let setCookie = false;
  if (!device) {
    device = newDeviceId();
    setCookie = true;
  }

  const recipe = await addRecipe({
    name,
    ingredients: body?.ingredients,
    steps: body?.steps,
    photo: body?.photo,
    price: body?.price,
    author: user?.handle || "游客",
    authorSub: user?.sub || "guest",
    device,
  });

  const res = NextResponse.json({ ok: true, id: recipe.id }, { headers: { "cache-control": "no-store" } });
  if (setCookie) {
    res.cookies.set(DEVICE_COOKIE, deviceCookieValue(device), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: new URL(req.url).protocol === "https:",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}
