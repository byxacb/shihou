const DAY_MS = 86400000;

export function challengeConfig() {
  const appId = process.env.FAUCET_APP_ID || "";
  const key = process.env.FAUCET_APP_KEY || "";
  const days = Math.max(1, Number(process.env.CHALLENGE_DAYS || 7));
  const amount = Math.max(1, Number(process.env.CHALLENGE_AMOUNT || 10));
  return {
    appId,
    key,
    days,
    amount,
    api: process.env.RICE_API_BASE_URL || "https://xjdao.net",
    configured: Boolean(appId && key),
  };
}

export function isValidDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T00:00:00Z"));
}

export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
}

function shift(iso, days) {
  return new Date(Date.parse(iso + "T00:00:00Z") + days * DAY_MS).toISOString().slice(0, 10);
}

/** 以今天或昨天为终点，往前数连续打卡天数 */
export function currentRun(dates, today = todayISO()) {
  const set = new Set((Array.isArray(dates) ? dates : []).filter(isValidDate));
  let cursor = set.has(today) ? today : shift(today, -1);
  let n = 0;
  while (set.has(cursor) && n < 4000) {
    n += 1;
    cursor = shift(cursor, -1);
  }
  return n;
}

export async function claimReward(userId) {
  const cfg = challengeConfig();
  const res = await fetch(new URL(`/v1/faucet-apps/${encodeURIComponent(cfg.appId)}/claims`, cfg.api), {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: { authorization: `Bearer ${cfg.key}`, "content-type": "application/json" },
    body: JSON.stringify({ user_id: userId }),
  });
  const body = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data: body?.data || null, error: body?.error || null };
}
