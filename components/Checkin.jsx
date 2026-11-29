"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { addCheckin, monthKeys, readCheckins, readCustom, removeCheckin, streakOf, writeCustom } from "@/lib/checkins";
import CustomCheckin from "@/components/CustomCheckin";

const WEEK = ["一", "二", "三", "四", "五", "六", "日"];
const MONTHS = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];

function buildCells(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= days; d++) {
    cells.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export default function Checkin({ date, meals, kcal, onShare }) {
  const reduce = useReducedMotion();
  const [map, setMap] = useState({});
  const [ready, setReady] = useState(false);
  const [stamp, setStamp] = useState(0);
  const [me, setMe] = useState(null);
  const [goal, setGoal] = useState({ days: 7, amount: 10, ready: false });
  const [claim, setClaim] = useState({ state: "idle", msg: "" });
  const [customOpen, setCustomOpen] = useState(false);
  const [customItems, setCustomItems] = useState(null);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());

  useEffect(() => {
    setMap(readCheckins());
    setCustomItems(readCustom(date));
    setReady(true);
  }, []);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        setMe({ signedIn: Boolean(j?.signedIn), demo: Boolean(j?.user?.demo) });
        if (j?.challenge) setGoal(j.challenge);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const [year, month] = useMemo(() => {
    const [y, m] = date.split("-").map(Number);
    return [y, m - 1];
  }, [date]);

  const cells = useMemo(() => buildCells(year, month), [year, month]);
  const checked = Boolean(map[date]);
  const streak = ready ? streakOf(map, today) : 0;
  const total = Object.keys(map).length;
  const inMonth = monthKeys(map, year, month).length;
  const run = ready ? streakOf(map, today) : 0;
  const reached = run >= goal.days;

  function toggle() {
    if (!ready) return;
    if (checked) {
      setMap({ ...removeCheckin(date) });
    } else {
      setMap(
        addCheckin(date, {
          meals: (meals || []).map((m) => m?.dish?.name).filter(Boolean),
          kcal: kcal || 0,
        })
      );
      setStamp((s) => s + 1);
    }
  }

  async function handleClaim() {
    if (!me?.signedIn) {
      window.location.href = "/api/auth/xjdao/start";
      return;
    }
    if (me.demo) {
      setClaim({ state: "error", msg: "演示身份领不了" });
      return;
    }
    setClaim({ state: "sending", msg: "" });
    try {
      const res = await fetch("/api/challenge/claim", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dates: Object.keys(map) }),
      });
      const j = await res.json();
      if (j.ok) setClaim({ state: "done", msg: `${j.amount} 稻米` });
      else if (j.reason === "not-yet") setClaim({ state: "error", msg: `还差 ${j.need} 天` });
      else if (j.reason === "budget-out") setClaim({ state: "error", msg: "预算已用完" });
      else if (j.reason === "faucet-off") setClaim({ state: "error", msg: "奖励还没开通" });
      else if (j.reason === "need-rice") setClaim({ state: "error", msg: "需要稻米账号才能领" });
      else if (j.reason === "signed-out") { window.location.href = "/api/auth/xjdao/start"; }
      else setClaim({ state: "error", msg: "没领到，稍后再试" });
    } catch {
      setClaim({ state: "error", msg: "网络没通" });
    }
  }

  function saveCustom(items) {
    writeCustom(date, items);
    setCustomItems(items);
    setMap({ ...addCheckin(date, { custom: true, meals: items.map((x) => x.name) }) });
    setStamp((s) => s + 1);
  }

  return (
    <section className="checkin plate" id="checkin" aria-label="素食打卡">
      <span className="plate-ear" aria-hidden="true">打卡</span>
      <span className="plate-folio" aria-hidden="true">五</span>

      <div className="ck-side">
        <div className="ck-label">连续</div>
        <motion.div
          key={streak}
          className="ck-streak"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {streak}
        </motion.div>
        <div className="ck-unit">天</div>
        <div className="ck-sub">累计 {total} 天 · 本月 {inMonth} 天</div>
      </div>

      <div className="ck-board">
        <div className="ck-head">
          <div>
            <div className="ck-month">{year}　{MONTHS[month]}</div>
            <div className="ck-hint">吃了全素的一天，在格子里落一枚圈</div>
          </div>
          {checked ? (
            <div className="ck-actions">
              <button type="button" className="ck-btn is-on" onClick={onShare}>
                生成分享卡
              </button>
              <button type="button" className="ck-undo" onClick={toggle}>
                撤销打卡
              </button>
            </div>
          ) : (
            <button type="button" className="ck-btn" onClick={toggle}>
              打今天的卡
            </button>
          )}
        </div>

        <div className="ck-week" aria-hidden="true">
          {WEEK.map((w) => <span key={w}>{w}</span>)}
        </div>

        <div className="ck-grid">
          {cells.map((iso, i) => {
            if (!iso) return <span key={`e${i}`} className="ck-cell is-empty" aria-hidden="true" />;
            const on = Boolean(map[iso]);
            const isToday = iso === today;
            const isFuture = iso > today;
            const isPicked = iso === date;
            return (
              <span key={iso} className="ck-cell">
                <span
                  className={["ck-ring", on ? "is-on" : "", isToday ? "is-today" : "", isFuture ? "is-future" : "", isPicked ? "is-picked" : ""].join(" ")}
                  title={`${iso}${on ? " 已打卡" : ""}`}
                >
                  <b>{Number(iso.slice(8))}</b>
                </span>
              </span>
            );
          })}
        </div>

        <div className="ck-foot">
          <div className="ck-challenge">
            {claim.state === "done" ? (
              <span className="ck-claim-ok">已领 {claim.msg}</span>
            ) : reached ? (
              <button
                type="button"
                className="ck-claim"
                disabled={claim.state === "sending"}
                onClick={handleClaim}
              >
                {claim.state === "sending" ? "领取中" : me && me.signedIn ? `领取 ${goal.amount} 稻米` : "登录后领取"}
              </button>
            ) : (
              <span className="ck-note">连续 {goal.days} 天可领 {goal.amount} 稻米·还差 {goal.days - run} 天</span>
            )}
            {claim.msg && claim.state !== "done" ? <span className="ck-claim-msg">{claim.msg}</span> : null}
          </div>
          <div className="ck-foot-actions">
            <button type="button" className="ck-custom" onClick={() => setCustomOpen(true)}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                  <path d="M4 8.5h3l1.5-2h7L17 8.5h3v10H4v-10Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.4" />
                </svg>
                {customItems ? "改我记的三餐" : "自己记三餐"}
            </button>
            {checked ? null : (
              <button type="button" className="ck-share" onClick={onShare}>先看卡片</button>
            )}
          </div>
        </div>
      </div>

      {stamp ? (
        <motion.span
          key={stamp}
          className="ck-stamp"
          aria-hidden="true"
          initial={reduce ? false : { opacity: 0, scale: 1.6, rotate: -14 }}
          animate={{ opacity: 1, scale: 1, rotate: -8 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          已
        </motion.span>
      ) : null}
      <CustomCheckin
        open={customOpen}
        date={date}
        existing={customItems}
        onClose={() => setCustomOpen(false)}
        onSaved={saveCustom}
      />
    </section>
  );
}

