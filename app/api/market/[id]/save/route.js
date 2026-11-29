import { NextResponse } from "next/server";
import { DEVICE_COOKIE, deviceCookieValue, deviceId, newDeviceId } from "@/lib/device";
import { toggle } from "@/lib/social";
import { getRecipe } from "@/lib/market";

export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const recipe = await getRecipe(id);
  if (!recipe) return NextResponse.json({ ok: false, reason: "missing" }, { status: 404 });

  let device = deviceId(req);
  let fresh = "";
  if (!device) {
    device = newDeviceId();
    fresh = device;
  }
  const result = await toggle("save", id, device);

  const res = NextResponse.json({ ok: true, on: result.on, count: result.count }, { headers: { "cache-control": "no-store" } });
  if (fresh) {
    res.cookies.set(DEVICE_COOKIE, deviceCookieValue(fresh), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: new URL(req.url).protocol === "https:",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}
