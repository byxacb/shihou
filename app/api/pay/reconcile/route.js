import { NextResponse } from "next/server";
import { fetchIntent, riceConfig } from "@/lib/rice";
import { pendingOrders, updateOrder } from "@/lib/orders";
import { OWNED_COOKIE, ownedCookieValue, ownedIds } from "@/lib/owned";
import { requestOrigin } from "@/lib/auth";

/** 后台对账：把挂着没交付的订单挨个查一遍，成功了就补交付。 */
export async function POST(req) {
  const cfg = riceConfig();
  const pending = await pendingOrders(60_000);
  const done = [];
  for (const order of pending.slice(0, 10)) {
    try {
      const data = await fetchIntent(order.pid);
      const matched =
        data &&
        data.id === order.pid &&
        data.external_order_id === order.ext &&
        data.point_id === cfg.pointId &&
        data.amount === order.amount;
      const paid = matched && data.status === "succeeded" && typeof data.transaction_id === "string" && data.transaction_id.length > 0;
      if (paid) {
        await updateOrder(order.pid, { status: "succeeded", transactionId: data.transaction_id, fulfilled: true });
        done.push({ pid: order.pid, ref: order.ref });
      } else if (data?.status && data.status !== "pending") {
        await updateOrder(order.pid, { status: data.status });
      }
    } catch {
      // 查不到就下次再说
    }
  }

  const res = NextResponse.json({ ok: true, checked: pending.length, delivered: done.length }, { headers: { "cache-control": "no-store" } });
  if (done.length) {
    const ids = ownedIds(req);
    for (const d of done) if (d.ref && !ids.includes(d.ref)) ids.push(d.ref);
    res.cookies.set(OWNED_COOKIE, ownedCookieValue(ids), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: requestOrigin(req).startsWith("https:"),
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}
