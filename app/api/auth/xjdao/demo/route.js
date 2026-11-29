import { NextResponse } from "next/server";
import { SESSION_COOKIE, setSessionCookie, sign, xjdaoConfig } from "@/lib/auth";

export async function POST(req) {
  const cfg = xjdaoConfig(req);
  const res = NextResponse.redirect(`${cfg.origin}/`, { status: 303 });
  setSessionCookie(
    res,
    req,
    sign({ sub: "demo-rice-account", handle: "演示账号", demo: true, exp: Date.now() + 2 * 60 * 60 * 1000 }),
    7200
  );
  res.headers.set("cache-control", "no-store");
  return res;
}
