import { NextResponse } from "next/server";
import { fetchIntent, riceConfig } from "@/lib/rice";
import { OWNED_COOKIE, ownedCookieValue, ownedIds } from "@/lib/owned";
import { RICE_COOKIE } from "@/lib/rice-return";
import { requestOrigin, unsign } from "@/lib/auth";
import { updateOrder } from "@/lib/orders";

export async function POST(req) {
  const cfg = riceConfig();
  const local = unsign(req.cookies.get(RICE_COOKIE)?.value);
  if (!local?.pid) return NextResponse.json({ ok: false, reason: "no-order" }, { status: 404 });

  let data = null;
  try {
    data = await fetchIntent(local.pid);
  } catch {
    return NextResponse.json({ ok: false, reason: "network" }, { status: 502 });
  }

  const matched =
    data &&
    data.id === local.pid &&
    data.external_order_id === local.ext &&
    data.point_id === cfg.pointId &&
    data.amount === local.amt;
  const paid = matched && data.status === "succeeded" && typeof data.transaction_id === "string" && data.transaction_id.length > 0;
  if (!paid) return NextResponse.json({ ok: false, reason: "unpaid", status: data?.status || null }, { status: 409 });

  await updateOrder(data.id, { status: "succeeded", transactionId: data.transaction_id, fulfilled: true }).catch(() => {});
  const res = NextResponse.json({ ok: true, ref: local.ref || "", transactionId: data.transaction_id });
  if (local.ref) {
    const ids = ownedIds(req);
    if (!ids.includes(local.ref)) ids.push(local.ref);
    res.cookies.set(OWNED_COOKIE, ownedCookieValue(ids), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: requestOrigin(req).startsWith("https:"),
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  res.cookies.set(RICE_COOKIE, "", { path: "/", maxAge: 0 });
  res.headers.set("cache-control", "no-store");
  return res;
}
