import { NextResponse } from "next/server";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BASE = process.env.DOUBAO_BASE_URL || "https://ark.cn-beijing.volces.com/api/v3";
const MODEL = process.env.DOUBAO_IMAGE_MODEL || "doubao-seedream-4-0-20260415";
const DIR = path.join(process.cwd(), "public", "images", "generated");

function clean(s, n) {
  return String(s || "").replace(/[\u0000-\u001f]/g, " ").slice(0, n).trim();
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const id = clean(searchParams.get("id"), 60);
  const name = clean(searchParams.get("name"), 24);
  const ingredients = clean(searchParams.get("ingredients"), 80);
  if (!id || !name) return NextResponse.json({ error: "缺少菜名" }, { status: 400 });

  const hash = crypto.createHash("sha256").update(`${name}|${ingredients}`).digest("hex").slice(0, 20);
  const file = path.join(DIR, `${hash}.jpg`);
  try {
    await fs.access(file);
    return NextResponse.json({ url: `/api/generated-image?hash=${hash}`, cached: true });
  } catch {}

  const prompt = (
    "Food photo, Yunnan journal. Soft north window light, muted paper/celadon/walnut palette, aged wood, linen, " +
    "matte ceramic, no steam, no text, no hands, no people, no chopsticks, no bokeh. Vegan: no meat, fish, egg, dairy, honey, lard, bone broth, fish sauce, shrimp. " +
    `Subject: ${name}, ${ingredients}; hand-thrown bowl; 45 degree; 4:3; lower third; 40% negative space.`
  ).slice(0, 480);

  try {
    const res = await fetch(`${BASE}/images/generations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.DOUBAO_API_KEY}` },
      signal: AbortSignal.timeout(120000),
      body: JSON.stringify({ model: MODEL, prompt, response_format: "url", size: "1K", stream: false, watermark: false, output_format: "jpeg" }),
    });
    if (!res.ok) throw new Error(`ark ${res.status}`);
    const j = await res.json();
    const remote = j.data?.[0]?.url;
    if (!remote) throw new Error("no image url");
    const img = await fetch(remote, { signal: AbortSignal.timeout(120000) });
    if (!img.ok) throw new Error(`download ${img.status}`);
    const buf = Buffer.from(await img.arrayBuffer());
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(file, buf);
    return NextResponse.json({ url: `/api/generated-image?hash=${hash}`, cached: false });
  } catch (e) {
    console.error("[dish-image] failed:", e?.message || e);
    return NextResponse.json({ error: "图片生成失败" }, { status: 502 });
  }
}
