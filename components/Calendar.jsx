"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import terms from "@/data/calendar.json";
import { Arrow, Leaf } from "@/components/Icons";
import { FishTail } from "@/components/Ornament";
import { LogoMark } from "@/components/Logo";
import Account from "@/components/Account";

const WEEK = ["一", "二", "三", "四", "五", "六", "日"];
const MONTHS = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
const WEEKDAY = ["日", "一", "二", "三", "四", "五", "六"];

function isoFromUTC(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function monthFromISO(iso) {
  const [y, m] = iso.split("-").map(Number);
  return { y, m: m - 1 };
}

function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
}

function termOn(iso) {
  return terms.find((t) => iso >= t.start && iso <= t.end) || null;
}

function termStartOn(iso) {
  return terms.find((t) => t.start === iso) || null;
}

function buildGrid(y, m) {
  const first = new Date(Date.UTC(y, m, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < lead; i++) {
    const d = new Date(Date.UTC(y, m, 1 - (lead - i)));
    cells.push({ iso: isoFromUTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), day: d.getUTCDate(), outside: true });
  }
  for (let d = 1; d <= days; d++) cells.push({ iso: isoFromUTC(y, m, d), day: d, outside: false });
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1];
    const d = new Date(last.iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + 1);
    cells.push({ iso: isoFromUTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), day: d.getUTCDate(), outside: true });
  }
  return cells;
}

function termDayRange(t, index) {
  const start = new Date(t.start + "T12:00:00+08:00");
  start.setDate(start.getDate() + index * 5);
  const end = new Date(start);
  end.setDate(end.getDate() + 4);
  const fmt = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
  return `${fmt(start)}–${fmt(end)}`;
}

function dayOfTerm(t, iso) {
  if (!t) return null;
  const n = Math.floor((new Date(iso + "T12:00:00+08:00") - new Date(t.start + "T00:00:00+08:00")) / 86400000) + 1;
  return Math.max(1, Math.min(15, n));
}

export default function CalendarPage({ initialDate = "" }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const today = todayISO();
  const start = monthFromISO(initialDate && initialDate >= "2026-01-01" && initialDate <= "2026-12-31" ? initialDate : today);
  const [month, setMonth] = useState(start);
  const [selected, setSelected] = useState(initialDate || today);
  const cells = useMemo(() => buildGrid(month.y, month.m), [month]);
  const selectedTerm = termOn(selected);
  const monthTerms = terms.filter((t) => t.start.startsWith(`${month.y}-${String(month.m + 1).padStart(2, "0")}`));

  function goMonth(delta) {
    const d = new Date(Date.UTC(month.y, month.m + delta, 1));
    setMonth({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  }

  function goToday() {
    const d = monthFromISO(today);
    setMonth(d);
    setSelected(today);
  }

  function pick(iso) {
    setSelected(iso);
  }

  function openDay() {
    if (selected < "2026-01-01" || selected > "2026-12-31") return;
    router.push(`/?date=${selected}`);
  }

  return (
    <div className="cal-page">
      <header className="cal-top">
        <Link href="/" className="brand">
          <LogoMark size={38} />
          <span><strong>食候</strong><small>大理节气食养</small></span>
        </Link>
        <div className="cal-top-actions">
          <span className="cal-kicker"><Leaf size={13} /> 2026 节气历</span>
          <Account compact />
          <Link href="/market" className="cal-back">广场</Link>
          <Link href="/" className="cal-back">回今天</Link>
        </div>
      </header>

      <div className="band-fret" aria-hidden="true" />

      <main className="cal-main">
        <aside className="cal-year-rail" aria-hidden="true">
          <div className="cal-year-vertical">二〇二六</div>
          <div className="cal-year-note">丙午年</div>
        </aside>

        <section className="cal-board">
          <div className="cal-head">
            <div>
              <div className="cal-title-wrap">
                <span className="cal-year">{month.y}</span>
                <h1 className="cal-title">{MONTHS[month.m]}</h1>
              </div>
            </div>
            <div className="cal-nav">
              <button type="button" onClick={() => goMonth(-1)} aria-label="上个月"><Arrow size={13} style={{ transform: "rotate(180deg)" }} /></button>
              <button type="button" className="cal-today" onClick={goToday}>今天</button>
              <button type="button" onClick={() => goMonth(1)} aria-label="下个月"><Arrow size={13} /></button>
            </div>
          </div>

          <div className="cal-week" aria-hidden="true">{WEEK.map((w) => <span key={w}>{w}</span>)}</div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${month.y}-${month.m}`}
              className="cal-grid"
              initial={reduce ? false : { opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: -18 }}
              transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            >
              {cells.map((c) => {
                const t = termStartOn(c.iso);
                const isToday = c.iso === today;
                const isSelected = c.iso === selected;
                const in2026 = c.iso >= "2026-01-01" && c.iso <= "2026-12-31";
                return (
                  <motion.button
                    key={c.iso}
                    type="button"
                    className={[
                      "cal-day",
                      c.outside ? "outside" : "",
                      isToday ? "today" : "",
                      isSelected ? "selected" : "",
                      t ? "term-day" : "",
                      !in2026 ? "disabled" : "",
                    ].join(" ")}
                    onClick={() => pick(c.iso)}
                    disabled={!in2026}
                    aria-pressed={isSelected}
                    whileHover={reduce || !in2026 ? undefined : { y: -2 }}
                    whileTap={reduce || !in2026 ? undefined : { scale: 0.96 }}
                    aria-label={`${c.iso}${t ? ` ${t.name}` : ""}${isToday ? " 今天" : ""}`}
                  >
                    <span className="cal-num">{c.day}</span>
                    {t ? <span className="cal-term">{t.name}</span> : null}
                    {isToday ? <span className="cal-dot" /> : null}
                  </motion.button>
                );
              })}
            </motion.div>
          </AnimatePresence>

          <div className="rule-fret cal-fret" aria-hidden="true" />

          <div className="cal-legend">
            <span><i className="legend-dot" /> 今天</span>
            <span><i className="legend-line" /> 交节</span>
            <span className="cal-hint">点日期预览，按「看这一天的食单」进入</span>
          </div>
        </section>

        <aside className="cal-side">
          <div className="cal-side-eyebrow">选中</div>
          <div className="cal-selected-date">{selected.slice(5).replace("-", " / ")}</div>
          <div className="cal-selected-year">{selected.slice(0, 4)} · 周{WEEKDAY[new Date(selected + "T12:00:00+08:00").getDay()]}</div>

          <div className="cal-side-card">
            <div className="cal-side-item">
              <div className="cal-side-label">节气</div>
              <div className="cal-side-value">{selectedTerm?.name || "—"}</div>
            </div>
            <div className="cal-side-item">
              <div className="cal-side-label">第几天</div>
              <div className="cal-side-value">{dayOfTerm(selectedTerm, selected) ? `${dayOfTerm(selectedTerm, selected)} 天` : "—"}</div>
            </div>
          </div>

          <div className="cal-month-terms">
            <div className="cal-side-label">本月交节</div>
            <div className="cal-term-list">
              {monthTerms.length ? monthTerms.map((t) => (
                <span key={t.id} className="cal-term-pill">{t.name}</span>
              )) : <span className="cal-muted">本月无交节</span>}
            </div>
          </div>

          <button type="button" className="cal-cta" onClick={openDay}>
            看这一天的食单 <Arrow size={14} />
          </button>
        </aside>

        {selectedTerm?.hou?.length ? (
          <section className="cal-hou" aria-label="三候">
            <div className="cal-hou-label">三候</div>
            <div className="cal-hou-grid">
              {selectedTerm.hou.map((h, i) => (
                <motion.div
                  key={h}
                  className="cal-hou-card"
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.06 }}
                >
                  <span className="cal-hou-index">0{i + 1}</span>
                  <strong>{h}</strong>
                  <span className="cal-hou-dates">{termDayRange(selectedTerm, i)}</span>
                </motion.div>
              ))}
            </div>
          </section>
        ) : null}

        <div className="fishtail-row cal-fishtail"><FishTail /></div>

        <section className="cal-next" aria-label="接下来三天">
          <div className="cal-next-label">接下来</div>
          <div className="cal-next-grid">
            {[0, 1, 2].map((offset) => {
              const d = new Date(selected + "T12:00:00+08:00");
              d.setDate(d.getDate() + offset + 1);
              const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(d);
              const t = termOn(iso);
              const wd = WEEKDAY[d.getDay()];
              const inRange = iso >= "2026-01-01" && iso <= "2026-12-31";
              return (
                <motion.button
                  key={iso}
                  type="button"
                  className={inRange ? "cal-next-card" : "cal-next-card disabled"}
                  disabled={!inRange}
                  onClick={() => { if (!inRange) return; pick(iso); }}
                  whileHover={reduce ? undefined : { y: -2 }}
                  whileTap={reduce ? undefined : { scale: 0.98 }}
                >
                  <span className="cal-next-date">{iso.slice(5).replace("-", "/")}</span>
                  <span className="cal-next-week">周{wd}</span>
                  <span className="cal-next-term">{t?.name || "—"}</span>
                  <span className="cal-next-arrow"><Arrow size={12} /></span>
                </motion.button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="cal-foot">
        <span>食候　苍洱食笺</span>
      </footer>
    </div>
  );
}
