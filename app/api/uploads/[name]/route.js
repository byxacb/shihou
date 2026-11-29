import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

const TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(req, ctx) {
  const { name } = await ctx.params;
  if (!/^[A-Za-z0-9._-]{4,80}$/.test(name) || name.includes("..")) {
    return new NextResponse("bad name", { status: 400 });
  }
  const ext = name.split(".").pop().toLowerCase();
  const type = TYPES[ext];
  if (!type) return new NextResponse("bad type", { status: 415 });

  try {
    const buf = await readFile(path.join(process.cwd(), "public", "uploads", name));
    return new NextResponse(buf, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=31536000, immutable",
        "content-length": String(buf.length),
      },
    });
  } catch {
    return new NextResponse("not found", { status: 404 });
  }
}
