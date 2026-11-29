import { NextResponse } from "next/server";
import {
  ATTEMPT_COOKIE,
  SESSION_COOKIE,
  clearCookie,
  setSessionCookie,
  sign,
  unsign,
  xjdaoConfig,
} from "@/lib/auth";
import { handleRiceReturn } from "@/lib/rice-return";

function escape(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function fail(origin, message) {
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" /><title>登录未完成 · 食候</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3efe4;color:#1a241e;
font-family:"PingFang SC","Noto Sans SC",system-ui,sans-serif}
.card{width:min(520px,calc(100% - 40px));background:#fbf8ef;border:1px solid rgba(26,36,30,.16);padding:36px 38px 30px;
clip-path:polygon(12px 0,100% 0,100% 100%,0 100%,0 12px)}
h1{margin:0;font-family:Songti SC,serif;font-size:30px;letter-spacing:-.02em}
p{margin:14px 0 0;color:#5c6a61;font-size:14px;line-height:1.9}
a{display:inline-flex;margin-top:24px;min-height:44px;align-items:center;padding:0 20px;border:1px solid #a9553a;color:#a9553a;
font-size:13px;letter-spacing:.08em;text-decoration:none;clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}</style>
</head><body><main class="card"><h1>登录没有走完</h1><p>${escape(message)}</p>
<a href="${escape(origin)}/">回到今天三餐</a></main></body></html>`;
  return new NextResponse(html, { status: 400, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

export async function GET(req) {
  // 收款应用登记的返回地址正好也指向这里，先分流支付回跳
  if (new URL(req.url).searchParams.has("rice_order_id")) {
    return handleRiceReturn(req);
  }
  const cfg = xjdaoConfig(req);
  const url = new URL(req.url);
  const attempt = unsign(req.cookies.get(ATTEMPT_COOKIE)?.value);

  if (!attempt || !attempt.state || !attempt.verifier) return fail(cfg.origin, "授权请求已过期，请重新发起。");
  if (url.searchParams.getAll("state").length !== 1 || url.searchParams.get("state") !== attempt.state) {
    return fail(cfg.origin, "回调与发起记录对不上，本次登录作废。");
  }
  if (url.searchParams.has("error")) {
    const res = fail(cfg.origin, url.searchParams.get("error") === "access_denied" ? "你取消了授权。" : "授权没有完成。");
    clearCookie(res, req, ATTEMPT_COOKIE);
    return res;
  }
  const code = url.searchParams.get("code");
  if (!code) return fail(cfg.origin, "回调里没有授权码。");

  let sub = "";
  let handle = "";
  let writer = "";
  try {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      code,
      code_verifier: attempt.verifier,
      redirect_uri: cfg.redirectUri,
    });
    const tokenRes = await fetch(new URL("/api/oauth/token", cfg.api), {
      method: "POST",
      body,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!tokenRes.ok) throw new Error("token");
    const token = await tokenRes.json();
    if (token?.token_type !== "Bearer" || typeof token?.access_token !== "string" || !token.access_token) throw new Error("token");

    const infoRes = await fetch(new URL("/api/oauth/userinfo", cfg.api), {
      headers: { authorization: `Bearer ${token.access_token}` },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!infoRes.ok) throw new Error("userinfo");
    const info = await infoRes.json();
    sub = typeof info?.sub === "string" ? info.sub.trim() : Number.isSafeInteger(info?.sub) ? String(info.sub) : "";
    handle = typeof info?.handle === "string" ? info.handle.trim() : "";
    if (!sub) throw new Error("sub");
    const scopes = typeof token.scope === "string" ? token.scope.split(" ") : [];
    if (scopes.includes("posts:write")) writer = token.access_token;
  } catch {
    const res = fail(cfg.origin, "没能和稻米账号完成握手，请重新发起一次授权。");
    clearCookie(res, req, ATTEMPT_COOKIE);
    return res;
  }

  const res = NextResponse.redirect(`${cfg.origin}/`, { status: 303 });
  clearCookie(res, req, ATTEMPT_COOKIE);
  setSessionCookie(
    res,
    req,
    sign({ sub, handle, demo: false, provider: "xjdao", writer, exp: Date.now() + 60 * 60 * 1000 }),
    3600
  );
  res.headers.set("cache-control", "no-store");
  res.headers.set("referrer-policy", "no-referrer");
  return res;
}
