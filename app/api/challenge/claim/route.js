import { NextResponse } from "next/server";
import { challengeConfig, claimReward, currentRun } from "@/lib/challenge";
import { sessionFromRequest } from "@/lib/auth";

export async function POST(req) {
  const cfg = challengeConfig();
  const user = sessionFromRequest(req);

  if (!user) return NextResponse.json({ ok: false, reason: "signed-out" }, { status: 401 });
  if (user.demo) return NextResponse.json({ ok: false, reason: "demo" }, { status: 403 });
  if (user.provider !== "xjdao") return NextResponse.json({ ok: false, reason: "need-rice" }, { status: 403 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "bad-request" }, { status: 400 });
  }

  const run = currentRun(body?.dates);
  if (run < cfg.days) {
    return NextResponse.json({ ok: false, reason: "not-yet", need: cfg.days - run, run }, { status: 422 });
  }
  if (!cfg.configured) {
    return NextResponse.json({ ok: false, reason: "faucet-off", run }, { status: 503 });
  }

  const result = await claimReward(user.sub);
  if (result.ok) {
    return NextResponse.json({
      ok: true,
      amount: result.data?.amount ?? cfg.amount,
      transactionId: result.data?.transaction_id ?? null,
    });
  }
  if (result.status === 409) return NextResponse.json({ ok: false, reason: "budget-out" }, { status: 409 });
  if (result.status === 401) return NextResponse.json({ ok: false, reason: "faucet-key" }, { status: 502 });
  return NextResponse.json({ ok: false, reason: "upstream", status: result.status }, { status: 502 });
}
