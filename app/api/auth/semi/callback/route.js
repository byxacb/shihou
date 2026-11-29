import { NextResponse } from "next/server";
import { SESSION_COOKIE, sign, unsign } from "@/lib/auth";
import { semiConfig, SEMI_ATTEMPT } from "../start/route";

export async function GET(req) {
  const cfg = semiConfig(req);
  const url = new URL(req.url);
  const attempt = unsign(req.cookies.get(SEMI_ATTEMPT)?.value);
  const clear = (res) => {
    res.cookies.set(SEMI_ATTEMPT, "", { path: "/", maxAge: 0 });
  };

  if (!attempt || !attempt.state) {
    const res = NextResponse.redirect(`${cfg.origin}/?login=expired`, { status: 303 });
    return res;
  }
  if (url.searchParams.getAll("state").length !== 1 || url.searchParams.get("state") !== attempt.state) {
    const res = NextResponse.redirect(`${cfg.origin}/?login=state`, { status: 303 });
    clear(res);
    return res;
  }
  const code = url.searchParams.get("code");
  if (url.searchParams.has("error") || !code) {
    const res = NextResponse.redirect(`${cfg.origin}/?login=denied`, { status: 303 });
    clear(res);
    return res;
  }

  let sub = "";
  let handle = "";
  try {
    const tokenRes = await fetch(new URL("/oauth/token", cfg.issuer), {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        code,
        code_verifier: attempt.verifier,
        redirect_uri: cfg.redirectUri,
      }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!tokenRes.ok) throw new Error("token");
    const token = await tokenRes.json();
    if (!token?.access_token) throw new Error("token");

    const infoRes = await fetch(new URL("/oauth/userinfo", cfg.issuer), {
      headers: { authorization: `Bearer ${token.access_token}` },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!infoRes.ok) throw new Error("userinfo");
    const info = await infoRes.json();
    sub = typeof info?.sub === "string" ? info.sub.trim() : "";
    handle = typeof info?.name === "string" ? info.name.trim() : typeof info?.preferred_username === "string" ? info.preferred_username : "";
    if (!sub) throw new Error("sub");
  } catch {
    const res = NextResponse.redirect(`${cfg.origin}/?login=failed`, { status: 303 });
    clear(res);
    return res;
  }

  const res = NextResponse.redirect(`${cfg.origin}/`, { status: 303 });
  clear(res);
  res.cookies.set(
    SESSION_COOKIE,
    sign({ sub, handle, provider: "semi", demo: false, exp: Date.now() + 60 * 60 * 1000 }),
    { httpOnly: true, sameSite: "lax", path: "/", secure: new URL(req.url).protocol === "https:", maxAge: 3600 }
  );
  res.headers.set("cache-control", "no-store");
  return res;
}
