const DEFAULT_ORIGIN = "https://xjdao.net";

export function riceConfig() {
  const api = process.env.RICE_API_BASE_URL || DEFAULT_ORIGIN;
  const checkout = process.env.RICE_CHECKOUT_ORIGIN || DEFAULT_ORIGIN;
  const key = process.env.RICE_PAYMENT_KEY || "";
  const pointId = process.env.RICE_POINT_ID || "";
  const payee = process.env.RICE_PAYEE_ACCOUNT_ID || "";
  return { api, checkout, key, pointId, payee, configured: Boolean(key && pointId) };
}

async function call(path, init) {
  const cfg = riceConfig();
  const res = await fetch(new URL(path, cfg.api), {
    ...init,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: { authorization: `Bearer ${cfg.key}`, ...(init?.headers || {}) },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const reason = body?.error || `http ${res.status}`;
    throw new Error(reason);
  }
  return body?.data || null;
}

export async function createIntent({ externalOrderId, amount }) {
  return call("/v1/payment-intents", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ external_order_id: externalOrderId, amount: String(amount) }),
  });
}

export async function fetchIntent(id) {
  return call(`/v1/payment-intents/${encodeURIComponent(id)}`, { method: "GET" });
}
