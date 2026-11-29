const PLACE = "大理下关";

const NORMALS = {
  1: { tmin: 3, tmax: 16, humidity: 50 },
  2: { tmin: 5, tmax: 18, humidity: 45 },
  3: { tmin: 8, tmax: 21, humidity: 45 },
  4: { tmin: 11, tmax: 24, humidity: 50 },
  5: { tmin: 15, tmax: 26, humidity: 60 },
  6: { tmin: 18, tmax: 28, humidity: 70 },
  7: { tmin: 18, tmax: 27, humidity: 75 },
  8: { tmin: 17, tmax: 26, humidity: 75 },
  9: { tmin: 16, tmax: 25, humidity: 70 },
  10: { tmin: 12, tmax: 23, humidity: 65 },
  11: { tmin: 7, tmax: 19, humidity: 55 },
  12: { tmin: 3, tmax: 16, humidity: 50 },
};

const todayISO = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());

export function fallbackWeather(dateISO) {
  const m = Number(dateISO.slice(5, 7)) || 11;
  const n = NORMALS[m] || NORMALS[11];
  return {
    place: PLACE,
    date: dateISO,
    tmin: n.tmin,
    tmax: n.tmax,
    temp: `${n.tmin}–${n.tmax}℃`,
    now: null,
    condition: "",
    humidity: n.humidity,
    precip: 0,
    wind: null,
    uv: null,
    source: "大理常年值",
    live: false,
  };
}

let cache = { at: 0, data: null };

async function fetchWttr() {
  if (Date.now() - cache.at < 10 * 60 * 1000 && cache.data) return cache.data;
  const url = "https://wttr.in/Dali?format=j1";
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`wttr ${res.status}`);
  const data = await res.json();
  if (!data?.current_condition?.[0] || !Array.isArray(data.weather)) throw new Error("wttr empty");
  cache = { at: Date.now(), data };
  return data;
}

function hourlyStats(day) {
  const hours = day.hourly || [];
  const humidity = hours.map((h) => Number(h.humidity)).filter(Number.isFinite);
  const precip = hours.map((h) => Number(h.precipMM)).filter(Number.isFinite);
  const wind = hours.map((h) => Number(h.windspeedKmph)).filter(Number.isFinite);
  const uv = hours.map((h) => Number(h.uvIndex)).filter(Number.isFinite);
  const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  const max = (xs) => (xs.length ? Math.max(...xs) : null);
  return {
    humidity: avg(humidity),
    precip: precip.length ? Math.round(precip.reduce((a, b) => a + b, 0) * 10) / 10 : 0,
    wind: max(wind),
    uv: max(uv),
  };
}

export async function getWeather(dateISO) {
  const today = todayISO();
  const dayOffset = Math.round((new Date(dateISO + "T12:00:00+08:00") - new Date(today + "T12:00:00+08:00")) / 86400000);
  if (dayOffset < 0 || dayOffset > 2) return fallbackWeather(dateISO);

  try {
    const data = await fetchWttr();
    const day = data.weather.find((x) => x.date === dateISO);
    if (!day) return fallbackWeather(dateISO);
    const current = data.current_condition[0];
    const stats = hourlyStats(day);
    const tmin = Math.round(Number(day.mintempC));
    const tmax = Math.round(Number(day.maxtempC));
    const isToday = dateISO === today;
    const now = isToday ? Math.round(Number(current.temp_C)) : null;
    const humidity = isToday ? Math.round(Number(current.humidity)) : (stats.humidity ?? 55);

    return {
      place: PLACE,
      date: dateISO,
      tmin,
      tmax,
      temp: `${tmin}–${tmax}℃`,
      now,
      condition: current.weatherDesc?.[0]?.value || "",
      humidity,
      precip: stats.precip,
      wind: stats.wind,
      uv: stats.uv,
      source: isToday ? "wttr.in 实时" : "wttr.in 预报",
      live: true,
      observedAt: isToday ? current.observation_time : null,
    };
  } catch {
    return fallbackWeather(dateISO);
  }
}
