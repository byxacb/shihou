import { NextResponse } from "next/server";
import { ATTEMPT_COOKIE, pkceChallenge, randomToken, setAttemptCookie, sign, xjdaoConfig } from "@/lib/auth";

function escape(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function noticePage({ origin, redirectUri, message }) {
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>稻米登录 · 食候</title>
<style>
:root{--paper:#f3efe4;--paper-2:#fbf8ef;--ink:#1a241e;--pine:#1e3b2f;--seal:#a9553a;--mist:#5c6a61;--line:rgba(26,36,30,.16)}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3efe4;color:#1a241e;
font-family:"PingFang SC","Hiragino Sans GB","Noto Sans SC",system-ui,sans-serif;
background-image:radial-gradient(ellipse 900px 500px at 12% -4%,rgba(169,85,58,.05),transparent 60%),radial-gradient(ellipse 700px 600px at 88% 12%,rgba(143,169,155,.09),transparent 55%)}
.card{width:min(560px,calc(100% - 40px));background:#fbf8ef;border:1px solid rgba(26,36,30,.16);padding:40px 40px 34px;
clip-path:polygon(12px 0,100% 0,100% 100%,0 100%,0 12px);box-shadow:0 24px 60px -40px rgba(26,36,30,.4)}
h1{margin:0;font-family:Songti SC,"Noto Serif SC",serif;font-size:34px;font-weight:600;letter-spacing:-.02em}
p{margin:14px 0 0;color:#5c6a61;font-size:14px;line-height:1.9}
code{font-family:"SF Mono",Menlo,monospace;font-size:12px;background:rgba(26,36,30,.05);padding:2px 6px}
.row{display:flex;gap:10px;flex-wrap:wrap;margin-top:26px}
a.btn,button.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 20px;border:1px solid #a9553a;
background:transparent;color:#a9553a;font-size:13px;letter-spacing:.08em;text-decoration:none;cursor:pointer;
clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}
a.btn.primary,button.btn.primary{background:#a9553a;color:#fbf8ef}
a.btn.ghost{border-color:rgba(26,36,30,.2);color:#5c6a61}
.tag{display:inline-block;margin-bottom:14px;color:#a9553a;font-size:11px;letter-spacing:.2em}
</style></head>
<body><main class="card">
<span class="tag">稻米登录 · 待登记</span>
<h1>登录通道还没接通</h1>
<p>${escape(message)}</p>
<p>回调地址：<code>${escape(redirectUri)}</code></p>
<p>向 xjdao 管理员登记应用名、目标环境、这条 HTTPS 回调与 <code>identity profile</code> 权限，拿到 <code>client_id</code> 与 <code>client_secret</code> 填进 <code>.env.local</code>，这条通道即生效。</p>
<form method="post" action="${escape(origin)}/api/auth/xjdao/demo" class="row">
<button class="btn primary" type="submit">用演示身份进入</button>
<a class="btn ghost" href="${escape(origin)}/">返回首页</a>
</form>
</main></body></html>`;
  return new NextResponse(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

export async function GET(req) {
  const cfg = xjdaoConfig(req);
  if (!cfg.configured) {
    return noticePage({
      origin: cfg.origin,
      redirectUri: cfg.redirectUri,
      message: "本机没有配置 xjdao OAuth 客户端，真实稻米账号暂时无法授权。",
    });
  }

  const state = randomToken();
  const verifier = randomToken();
  const attempt = { state, verifier, exp: Date.now() + 10 * 60 * 1000 };

  const target = new URL("/oauth/authorize", cfg.frontend);
  target.search = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: "code",
    scope: cfg.scope,
    state,
    code_challenge_method: "S256",
    code_challenge: pkceChallenge(verifier),
  }).toString();

  const res = NextResponse.redirect(target.href, { status: 303 });
  setAttemptCookie(res, req, sign(attempt), 600);
  res.headers.set("cache-control", "no-store");
  return res;
}
