import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const ATTEMPT_COOKIE = "shihou_xj_attempt";
export const SESSION_COOKIE = "shihou_xj_session";

const FALLBACK_SECRET = "shihou-local-dev-secret";

export function authSecret() {
  return process.env.AUTH_SECRET || process.env.XJDAO_CLIENT_SECRET || FALLBACK_SECRET;
}

export function randomToken() {
  return randomBytes(32).toString("base64url");
}

export function pkceChallenge(verifier) {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", authSecret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function unsign(value) {
  if (typeof value !== "string") return null;
  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const [body, mac] = parts;
  const expected = createHmac("sha256", authSecret()).update(body).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!data || typeof data !== "object") return null;
    if (typeof data.exp === "number" && data.exp <= Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}


export function requestOrigin(req) {
  const proto = req.headers.get("x-forwarded-proto") || new URL(req.url).protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) return proto + "://" + host;
  return new URL(req.url).origin;
}
export function isSecure(req) {
  const proto = req.headers.get("x-forwarded-proto") || new URL(req.url).protocol.replace(":", "");
  return proto === "https";
}

export function sessionFromRequest(req) {
  const raw = req.cookies?.get?.(SESSION_COOKIE)?.value;
  const data = unsign(raw);
  if (!data || typeof data.sub !== "string" || !data.sub) return null;
  return {
    sub: data.sub,
    handle: typeof data.handle === "string" ? data.handle : "",
    demo: Boolean(data.demo),
    provider: typeof data.provider === "string" ? data.provider : "xjdao",
    writer: typeof data.writer === "string" ? data.writer : "",
    expires: data.exp,
  };
}

function baseCookie(req) {
  return { httpOnly: true, sameSite: "lax", path: "/", secure: isSecure(req) };
}

export function setAttemptCookie(res, req, value, maxAge = 600) {
  res.cookies.set(ATTEMPT_COOKIE, value, { ...baseCookie(req), maxAge });
}

export function setSessionCookie(res, req, value, maxAge = 3600) {
  res.cookies.set(SESSION_COOKIE, value, { ...baseCookie(req), maxAge });
}

export function clearCookie(res, req, name) {
  res.cookies.set(name, "", { ...baseCookie(req), maxAge: 0 });
}

export function xjdaoConfig(req) {
  const origin = requestOrigin(req);
  const frontend = process.env.XJDAO_FRONTEND_ORIGIN || "https://xjdao.net";
  const api = process.env.XJDAO_API_ORIGIN || "https://xjdao.net";
  const clientId = process.env.XJDAO_CLIENT_ID || "";
  const clientSecret = process.env.XJDAO_CLIENT_SECRET || "";
  const redirectUri = process.env.XJDAO_REDIRECT_URI || `${origin}/api/auth/xjdao/callback`;
  return {
    origin,
    frontend,
    api,
    clientId,
    clientSecret,
    redirectUri,
    scope: process.env.XJDAO_SCOPE || "identity profile",
    configured: Boolean(clientId && clientSecret),
  };
}
