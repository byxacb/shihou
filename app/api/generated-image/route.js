import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const hash = searchParams.get("hash") || "";
  if (!/^[a-f0-9]{20}$/.test(hash)) return new Response("not found", { status: 404 });
  const file = path.join(process.cwd(), "public", "images", "generated", `${hash}.jpg`);
  try {
    const buf = await fs.readFile(file);
    return new Response(buf, {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("not found", { status: 404 });
  }
}
