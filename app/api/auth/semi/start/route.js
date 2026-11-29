import { NextResponse } from "next/server";
import { pkceChallenge, randomToken, requestOrigin, sign } from "@/lib/auth";

export const SEMI_ATTEMPT = "shihou_semi_attempt";

export function semiConfig(req) {
  const origin = requestOrigin(req);
  const frontend = process.env.SEMI_FRONTEND_URL || "https://www.semi.im";
  const issuer = process.env.SEMI_ISSUER || "https://api.semi.im";
  const clientId = process.env.SEMI_CLIENT_ID || "";
  const clientSecret = process.env.SEMI_CLIENT_SECRET || "";
  const redirectUri = process.env.SEMI_REDIRECT_URI || `${origin}/api/auth/semi/callback`;
  return {
    origin,
    frontend,
    issuer,
    clientId,
    clientSecret,
    redirectUri,
    scope: process.env.SEMI_SCOPE || "openid profile",
    configured: Boolean(clientId && clientSecret),
  };
}

export async function GET(req) {
  const cfg = semiConfig(req);
  if (!cfg.configured) {
    return NextResponse.json(
      { ok: false, reason: "semi-not-configured", hint: "在 https://www.semi.im/oauth/apps 注册应用" },
      { status: 503 }
    );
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
    code_challenge: pkceChallenge(verifier),
    code_challenge_method: "S256",
  }).toString();

  const res = NextResponse.redirect(target.href, { status: 303 });
  res.cookies.set(SEMI_ATTEMPT, sign(attempt), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: new URL(req.url).protocol === "https:",
    maxAge: 600,
  });
  res.headers.set("cache-control", "no-store");
  return res;
}
