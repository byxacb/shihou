import { NextResponse } from "next/server";
import { sessionFromRequest, xjdaoConfig } from "@/lib/auth";

export async function POST(req) {
  const cfg = xjdaoConfig(req);
  const user = sessionFromRequest(req);
  if (!user) return NextResponse.json({ ok: false, reason: "signed-out" }, { status: 401 });
  if (!user.writer) return NextResponse.json({ ok: false, reason: "no-scope" }, { status: 403 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "bad-request" }, { status: 400 });
  }

  const text = String(body?.text || "").trim().slice(0, 300);
  const url = String(body?.url || "").trim();
  const key = String(body?.key || "").trim();
  if (!text && !url) return NextResponse.json({ ok: false, reason: "empty" }, { status: 422 });
  if (url && !/^https:\/\//.test(url)) return NextResponse.json({ ok: false, reason: "bad-url" }, { status: 422 });
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(key)) return NextResponse.json({ ok: false, reason: "bad-key" }, { status: 400 });

  const payload = { text };
  if (url) payload.article = { url, title: "食候 · 今日三餐", description: text.slice(0, 120) };

  try {
    const res = await fetch(new URL("/v1/posts", cfg.api), {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
      headers: {
        authorization: `Bearer ${user.writer}`,
        "content-type": "application/json",
        "idempotency-key": key,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return NextResponse.json({ ok: false, reason: "upstream", status: res.status }, { status: 502 });
    const postUrl = typeof data?.post_url === "string" ? data.post_url : "";
    return NextResponse.json({ ok: true, postUrl, cid: data?.cid || null });
  } catch {
    return NextResponse.json({ ok: false, reason: "network" }, { status: 502 });
  }
}
