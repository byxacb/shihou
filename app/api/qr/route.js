import QRCode from "qrcode";

export async function GET(req) {
  const url = new URL(req.url);
  const text = (url.searchParams.get("text") || "").slice(0, 512);
  if (!text) return new Response("missing text", { status: 400 });
  try {
    const svg = await QRCode.toString(text, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      color: { dark: "#1a241eff", light: "#00000000" },
    });
    return new Response(svg, {
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "cache-control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return new Response("bad code", { status: 400 });
  }
}
