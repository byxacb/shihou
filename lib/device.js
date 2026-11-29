import { sign, unsign } from "@/lib/auth";

export const DEVICE_COOKIE = "shihou_device";

export function deviceId(req) {
  const data = unsign(req.cookies.get(DEVICE_COOKIE)?.value);
  return typeof data?.id === "string" ? data.id : "";
}

export function newDeviceId() {
  return "d-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function deviceCookieValue(id) {
  return sign({ id, exp: Date.now() + 365 * 24 * 60 * 60 * 1000 });
}
