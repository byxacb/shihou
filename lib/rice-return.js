import { NextResponse } from "next/server";
import { fetchIntent, riceConfig } from "@/lib/rice";
import { sign, unsign, requestOrigin } from "@/lib/auth";
import { OWNED_COOKIE, ownedCookieValue, ownedIds } from "@/lib/owned";
import { updateOrder } from "@/lib/orders";

export const RICE_COOKIE = "shihou_rice";

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function page(origin, { ok, title, body, detail }) {
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" /><title>${escapeHtml(title)} · 食候</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3efe4;color:#1a241e;
font-family:"PingFang SC","Noto Sans SC",system-ui,sans-serif;
background-image:radial-gradient(ellipse 900px 500px at 12% -4%,rgba(169,85,58,.05),transparent 60%)}
.card{width:min(520px,calc(100% - 40px));background:#fbf8ef;border:1px solid rgba(26,36,30,.16);padding:38px 38px 30px;
clip-path:polygon(12px 0,100% 0,100% 100%,0 100%,0 12px);box-shadow:0 24px 60px -40px rgba(26,36,30,.4)}
.tag{display:inline-block;margin-bottom:12px;color:#a9553a;font-size:11px;letter-spacing:.2em}
h1{margin:0;font-family:Songti SC,"Noto Serif SC",serif;font-size:32px;letter-spacing:-.02em}
p{margin:14px 0 0;color:#5c6a61;font-size:14px;line-height:1.9}
code{font-family:"SF Mono",Menlo,monospace;font-size:12px;background:rgba(26,36,30,.05);padding:2px 6px}
a.btn{display:inline-flex;margin-top:26px;min-height:44px;align-items:center;padding:0 22px;border:1px solid #a9553a;
color:#a9553a;font-size:13px;letter-spacing:.08em;text-decoration:none;
clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}</style>
</head><body><main class="card"><span class="tag">${ok ? "稻米 · 已收" : "稻米 · 未完成"}</span>
<h1>${escapeHtml(title)}</h1><p>${body}</p>${detail ? `<p><code>${escapeHtml(detail)}</code></p>` : ""}
<a class="btn" href="${escapeHtml(origin)}/">回到今天三餐</a></main></body></html>`;
  return new NextResponse(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

export async function handleRiceReturn(req) {
  const cfg = riceConfig();
  const origin = requestOrigin(req);
  const url = new URL(req.url);
  const id = url.searchParams.get("rice_order_id");
  const local = unsign(req.cookies.get(RICE_COOKIE)?.value);

  if (!id) return page(origin, { ok: false, title: "没有收到支付单号", body: "回跳地址里缺少 rice_order_id，请从收银台重新点击返回。" });
  if (!local || !local.pid) return page(origin, { ok: false, title: "找不到这笔订单", body: "本地没有这笔支付的记录。换台设备或清过 cookie 都会这样。" });
  if (id !== local.pid) return page(origin, { ok: false, title: "单号对不上", body: "回跳的支付单号与本机记录不一致，这笔不算数。" });

  let data = null;
  try {
    data = await fetchIntent(id);
  } catch {
    return page(origin, { ok: false, title: "查单没有成功", body: "稍后刷新一次这个页面，支付不会丢。" });
  }

  const matched =
    data &&
    data.id === local.pid &&
    data.external_order_id === local.ext &&
    data.point_id === cfg.pointId &&
    data.amount === local.amt;
  const paid = matched && data.status === "succeeded" && typeof data.transaction_id === "string" && data.transaction_id.length > 0;

  if (!paid) {
    return page(origin, {
      ok: false,
      title: data?.status === "succeeded" ? "核对没通过" : "还没付款",
      body: "这笔订单还没有完成付款。回到收银台继续，或稍后刷新这里。",
      detail: data ? `status ${data.status} · amount ${data.amount}` : "",
    });
  }

  await updateOrder(data.id, { status: "succeeded", transactionId: data.transaction_id, fulfilled: true }).catch(() => {});

  if (local.ref) {
    const res = NextResponse.redirect(`${origin}/market/${encodeURIComponent(local.ref)}?paid=1`, { status: 303 });
    const ids = ownedIds(req);
    if (!ids.includes(local.ref)) ids.push(local.ref);
    res.cookies.set(OWNED_COOKIE, ownedCookieValue(ids), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: requestOrigin(req).startsWith("https:"),
      maxAge: 60 * 60 * 24 * 30,
    });
    res.cookies.set(RICE_COOKIE, "", { path: "/", maxAge: 0 });
    res.headers.set("cache-control", "no-store");
    return res;
  }
  const res = page(origin, {
    ok: true,
    title: `收到 ${data.amount} 稻米`,
    body: "食候记下这笔。谢谢你把乡建的积分留在乡建的应用里。",
    detail: data.transaction_id,
  });
  res.cookies.set(RICE_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}

export function riceCookieValue(data) {
  // data.ref：如果是为了解锁某个创意食谱，回跳时要用
  return sign({ pid: data.id, ext: data.external_order_id, amt: data.amount, ref: data.ref || "", exp: Date.now() + 30 * 60 * 1000 });
}
