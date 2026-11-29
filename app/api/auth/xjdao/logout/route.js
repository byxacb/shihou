import { NextResponse } from "next/server";
import { SESSION_COOKIE, clearCookie, xjdaoConfig } from "@/lib/auth";

export async function POST(req) {
  const cfg = xjdaoConfig(req);
  const res = NextResponse.redirect(`${cfg.origin}/`, { status: 303 });
  clearCookie(res, req, SESSION_COOKIE);
  res.headers.set("cache-control", "no-store");
  return res;
}
