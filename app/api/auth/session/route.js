import { NextResponse } from "next/server";
import { sessionFromRequest, xjdaoConfig } from "@/lib/auth";
import { challengeConfig } from "@/lib/challenge";
import { semiConfig } from "@/app/api/auth/semi/start/route";

export async function GET(req) {
  const cfg = xjdaoConfig(req);
  const user = sessionFromRequest(req);
  const challenge = challengeConfig();
  const semi = semiConfig(req);
  return NextResponse.json(
    {
      signedIn: Boolean(user),
      canPost: Boolean(user?.writer),
      user: user ? { sub: user.sub, handle: user.handle, demo: user.demo } : null,
      configured: cfg.configured,
      challenge: { days: challenge.days, amount: challenge.amount, ready: challenge.configured },
      loginUrl: cfg.configured ? "/api/auth/xjdao/start" : semi.configured ? "/api/auth/semi/start" : "/api/auth/xjdao/start",
      loginLabel: cfg.configured ? "稻米登录" : semi.configured ? "乡建登录" : "稻米登录",
      semi: { ready: semi.configured },
    },
    { headers: { "cache-control": "no-store" } }
  );
}
