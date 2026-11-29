import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX = 3.5 * 1024 * 1024;
const TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "bad-request" }, { status: 400 });
  }

  const dataUrl = String(body?.dataUrl || "");
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return NextResponse.json({ ok: false, reason: "type" }, { status: 415 });

  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > MAX) return NextResponse.json({ ok: false, reason: "too-big" }, { status: 413 });

  const ext = TYPES[match[1]];
  const name = `${Date.now().toString(36)}-${randomBytes(5).toString("hex")}.${ext}`;
  try {
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), bytes);
  } catch {
    return NextResponse.json({ ok: false, reason: "storage" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, url: `/api/uploads/${name}` }, { headers: { "cache-control": "no-store" } });
}
