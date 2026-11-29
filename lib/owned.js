import { sign, unsign } from "@/lib/auth";

export const OWNED_COOKIE = "shihou_owned";

export function ownedIds(req) {
  const data = unsign(req.cookies.get(OWNED_COOKIE)?.value);
  return Array.isArray(data?.ids) ? data.ids.filter((x) => typeof x === "string") : [];
}

export function ownedCookieValue(ids) {
  return sign({ ids: ids.slice(0, 100), exp: Date.now() + 30 * 24 * 60 * 60 * 1000 });
}
