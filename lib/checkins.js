const KEY = "shihou.checkins.v1";

export function readCheckins() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : {};
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export function writeCheckins(map) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(map));
  } catch {}
}

export function addCheckin(dateISO, payload) {
  const map = readCheckins();
  map[dateISO] = { at: Date.now(), ...payload };
  writeCheckins(map);
  return map;
}

export function removeCheckin(dateISO) {
  const map = readCheckins();
  delete map[dateISO];
  writeCheckins(map);
  return map;
}

export function shiftISO(dateISO, days) {
  const d = new Date(dateISO + "T12:00:00+08:00");
  d.setDate(d.getDate() + days);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(d);
}

export function streakOf(map, todayISO) {
  let n = 0;
  let cursor = map[todayISO] ? todayISO : shiftISO(todayISO, -1);
  while (map[cursor]) {
    n += 1;
    cursor = shiftISO(cursor, -1);
    if (n > 4000) break;
  }
  return n;
}

export function monthKeys(map, year, month) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  return Object.keys(map).filter((k) => k.startsWith(prefix)).sort();
}

const CUSTOM_KEY = "shihou.custom.v1";

export function readCustom(dateISO) {
  if (typeof window === "undefined") return null;
  try {
    const all = JSON.parse(window.localStorage.getItem(CUSTOM_KEY) || "{}");
    const list = all?.[dateISO];
    return Array.isArray(list) && list.length ? list : null;
  } catch {
    return null;
  }
}

export function writeCustom(dateISO, items) {
  if (typeof window === "undefined") return;
  try {
    const all = JSON.parse(window.localStorage.getItem(CUSTOM_KEY) || "{}");
    all[dateISO] = items;
    window.localStorage.setItem(CUSTOM_KEY, JSON.stringify(all));
  } catch {}
}
