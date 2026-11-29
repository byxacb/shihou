import { NextResponse } from "next/server";
import { createIntent, riceConfig } from "@/lib/rice";
import { RICE_COOKIE, riceCookieValue } from "@/lib/rice-return";
import { randomToken, requestOrigin } from "@/lib/auth";
import { getRecipe } from "@/lib/market";
import { createOrder } from "@/lib/orders";

export async function POST(req) {
  const origin = requestOrigin(req);
  const cfg = riceConfig();
  if (!cfg.configured) {
    return NextResponse.redirect(`${origin}/?rice=off`, { status: 303 });
  }

  const url = new URL(req.url);
  const ref = (url.searchParams.get("ref") || "").slice(0, 40);
  // 金额只认服务端记录的商品价，绝不采信 URL 里带的 amount
  let amount = "10";
  if (ref) {
    const recipe = await getRecipe(ref);
    if (!recipe) return NextResponse.redirect(`${origin}/market?missing=1`, { status: 303 });
    const p = Math.round(Number(recipe.price) || 10);
    amount = String(Math.min(999, Math.max(1, p)));
  }
  const externalOrderId = `shihou-${Date.now()}-${randomToken().slice(0, 10)}`;

  try {
    const data = await createIntent({ externalOrderId, amount });
    const checkout = new URL(data.checkout_url);
    if (checkout.origin !== new URL(cfg.checkout).origin || !checkout.pathname.startsWith("/point-checkout/")) {
      throw new Error("unexpected checkout");
    }
    await createOrder({ ref, ext: externalOrderId, pid: data.id, amount });
    const res = NextResponse.redirect(checkout.href, { status: 303 });
    res.cookies.set(RICE_COOKIE, riceCookieValue({ ...data, ref }), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: new URL(req.url).protocol === "https:",
      maxAge: 1800,
    });
    res.headers.set("cache-control", "no-store");
    return res;
  } catch {
    return NextResponse.redirect(`${origin}/?rice=error`, { status: 303 });
  }
}
