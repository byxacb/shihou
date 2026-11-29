import { NextResponse } from "next/server";
import { bumpView, getRecipe, publicRecipe, removeRecipe } from "@/lib/market";
import { ownedIds } from "@/lib/owned";
import { deviceId } from "@/lib/device";
import { mine, stats } from "@/lib/social";

export async function GET(req, ctx) {
  const { id } = await ctx.params;
  const recipe = await getRecipe(id);
  if (!recipe) return NextResponse.json({ ok: false, reason: "missing" }, { status: 404 });

  const device = deviceId(req);
  const owned = ownedIds(req);
  const s = await stats(id);
  const liked = device ? (await mine("like", device)).includes(id) : false;
  const saved = device ? (await mine("save", device)).includes(id) : false;
  const views = await bumpView(id);

  return NextResponse.json(
    { ok: true, recipe: { ...publicRecipe(recipe, { unlocked: owned.includes(id), device, likes: s.likes, saves: s.saves, liked, saved }), views } },
    { headers: { "cache-control": "no-store" } }
  );
}

export async function DELETE(req, ctx) {
  const { id } = await ctx.params;
  const device = deviceId(req);
  const result = await removeRecipe(id, device);
  if (!result.ok) return NextResponse.json({ ok: false, reason: result.reason }, { status: result.reason === "missing" ? 404 : 403 });
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
