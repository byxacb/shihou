"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Arrow, Bowl, Cloud, Gap, Leaf, Pulse, Refresh, Sun } from "@/components/Icons";
import calendarTerms from "@/data/calendar.json";
import DishImage from "@/components/DishImage";
import TermNote from "@/components/TermNote";
import { LogoMark } from "@/components/Logo";
import SplitText from "@/components/SplitText";
import Snow from "@/components/Snow";
import Account from "@/components/Account";
import WishBox from "@/components/WishBox";
import { commonName } from "@/lib/alias";
import { readCheckins } from "@/lib/checkins";
import Checkin from "@/components/Checkin";
import ShareCard from "@/components/ShareCard";
import { CloudRule, CornerMark, FishTail, MountainMark } from "@/components/Ornament";

const TERMS = ["立春", "雨水", "惊蛰", "春分", "清明", "谷雨", "立夏", "小满", "芒种", "夏至", "小暑", "大暑", "立秋", "处暑", "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪", "冬至", "小寒", "大寒"];

const SLOT_TIME = { breakfast: "07:00", lunch: "12:30", dinner: "18:30" };

const CHAIN_ICONS = [
  <Sun key="sun" size={18} />,
  <Cloud key="cloud" size={18} />,
  <Pulse key="pulse" size={18} />,
  <Gap key="gap" size={18} />,
  <Bowl key="bowl" size={18} />,
];

function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
}

function SeasonRuler({ active, day }) {
  const pos = ((TERMS.indexOf(active) + 0.5) / TERMS.length) * 100;
  return (
    <div className="season" aria-label={`节气 ${active}，第 ${day} 天`}>
      <div className="season-line" style={{ "--pos": `${pos}%` }}>
        {TERMS.map((t) => (
          <span key={t} className={t === active ? "season-tick active" : "season-tick"}>
            <i />
          </span>
        ))}
      </div>
      <div className="season-labels">
        <span>立春</span>
        <span className="season-now" style={{ left: `${pos}%` }}>{active} 第 {day} 天</span>
        <span>大寒</span>
      </div>
    </div>
  );
}

function addDays(iso, n) {
  const d = new Date(iso + "T12:00:00+08:00");
  d.setDate(d.getDate() + n);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(d);
}

function WeekStrip({ date, onChange, reduce }) {
  const days = [-2, -1, 0, 1, 2, 3, 4].map((n) => addDays(date, n));
  return (
    <div className="week-strip" role="group" aria-label="切换日期">
      {days.map((iso) => {
        const d = new Date(iso + "T12:00:00+08:00");
        const wd = ["日", "一", "二", "三", "四", "五", "六"][d.getDay()];
        const active = iso === date;
        const today = iso === todayISO();
        const term = calendarTerms.find((t) => t.start === iso);
        return (
          <motion.button
            key={iso}
            type="button"
            className={["week-day", active ? "active" : "", today ? "today" : ""].join(" ")}
            onClick={() => onChange(iso)}
            whileTap={reduce ? undefined : { scale: 0.95 }}
            aria-pressed={active}
          >
            <span className="week-wd">周{wd}</span>
            <span className="week-num">{d.getDate()}</span>
            <span className="week-term">{term ? term.name : " "}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="skeleton-wrap" aria-label="正在配餐">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton-grid">
        <div className="skeleton skeleton-image" />
        <div>
          <div className="skeleton skeleton-line lg" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line short" />
        </div>
      </div>
    </div>
  );
}

export default function Today({ initialDate = "" }) {
  const [date, setDate] = useState(() => (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate) ? initialDate : todayISO()));
  const [goal, setGoal] = useState("");
  const [avoid, setAvoid] = useState([]);
  const [pick, setPick] = useState(0);
  const [slot, setSlot] = useState("lunch");
  const [mealOverrides, setMealOverrides] = useState({});
  const [swapping, setSwapping] = useState(false);
  const [swapError, setSwapError] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [seal, setSeal] = useState({ key: 0, char: "食" });
  const [shareOpen, setShareOpen] = useState(false);
  const [want, setWant] = useState("");
  const heroRef = useRef(null);
  const swapped = useRef(false);
  const reduce = useReducedMotion();

  const query = useMemo(() => {
    const p = new URLSearchParams({ date, goal, pick: String(pick) });
    if (want) p.set("want", want);
    if (avoid.length) p.set("avoid", avoid.join(","));
    return p.toString();
  }, [date, goal, avoid, pick, want]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      fetch(`/api/recommend?${query}`, { signal: ctrl.signal, cache: "no-store" })
        .then((r) => {
          if (r.status === 429) throw new Error("rate");
          if (!r.ok) throw new Error("http");
          return r.json();
        })
        .then((j) => setData(j))
        .catch((e) => {
          if (e.name !== "AbortError") {
            setData(null);
            setError(e.message === "rate" ? "操作有点快，停一下再试。" : "今天的推荐没有加载出来。");
          }
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setLoading(false);
        });
    }, 220);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, retry]);

  function goCheckin() {
    const map = readCheckins();
    if (map[date]) {
      setShareOpen(true);
      return;
    }
    const el = document.getElementById("checkin");
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("is-flash");
    setTimeout(() => el.classList.remove("is-flash"), 1600);
  }

  function changeDate(v) {
    if (!v) return;
    setPick(0);
    setMealOverrides({});
    setDate(v);
  }

  const baseMeals = data?.meals?.length
    ? data.meals
    : data?.main
      ? [{ slot: "lunch", label: "午餐", dish: data.main }]
      : [];
  const meals = baseMeals.map((m) => (mealOverrides[m.slot] ? { ...m, dish: mealOverrides[m.slot] } : m));
  const activeMeal = meals.find((m) => m.slot === slot) || meals[0];
  const main = activeMeal?.dish || data?.main;
  const mealChar = { breakfast: "早", lunch: "午", dinner: "晚" }[activeMeal?.slot] || "食";

  async function swapMeal() {
    if (!activeMeal || swapping) return;
    setSwapping(true);
    setSwapError("");
    try {
      const others = meals.filter((m) => m.slot !== activeMeal.slot).map((m) => m.dish.name);
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          slot: activeMeal.slot,
          goal,
          avoid,
          current: activeMeal.dish.name,
          others,
        }),
      });
      const j = await res.json();
      if (!res.ok || !j.dish) throw new Error("swap");
      swapped.current = true;
      setMealOverrides((prev) => ({ ...prev, [activeMeal.slot]: j.dish }));
    } catch {
      setSwapError("这一餐没换成，再点一次。");
    } finally {
      setSwapping(false);
    }
  }

  useEffect(() => {
    if (!main) return;
    const isSwap = swapped.current;
    swapped.current = false;
    setSeal((s) => ({ key: s.key + 1, char: isSwap ? "换" : mealChar }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [main?.id]);

  const dailyTotals = meals.reduce((acc, m) => {
    acc.kcal += Number(m.dish?.estimate?.kcal || 0);
    acc.protein += Number(m.dish?.estimate?.protein || 0);
    acc.fiber += Number(m.dish?.estimate?.fiber || 0);
    acc.calcium += Number(m.dish?.estimate?.calcium || 0);
    return acc;
  }, { kcal: 0, protein: 0, fiber: 0, calcium: 0 });
  const reasoning = (data?.reasoning || []).map((r, i) => {
    if (i !== 4 || meals.length !== 3) return r;
    return { ...r, body: `${meals.map((m) => `${m.label}${m.dish.name}`).join("；")}；合计 ${Math.round(dailyTotals.kcal)} kcal。` };
  });
  const nutrition = main?.estimate;
  const sourceNames = data?.sourceNames || [];
  const allergens = [...new Set((main?.parts || []).flatMap((p) => p.allergens || []))];
  const hasFava = (main?.parts || []).some((p) => /蚕豆/.test(p.name));
  const houName = data?.term?.hou?.[Math.min(2, Math.floor(((data?.dayIndex || 1) - 1) / 5))] || data?.term?.name;

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="/" aria-label="食候首页">
          <LogoMark size={40} />
          <span>
            <strong>食候</strong>
            <small>大理节气食养</small>
          </span>
        </a>
        <nav className="topnav" aria-label="主导航">
          <Link href="/" className="current" aria-current="page">今天</Link>
          <Link href={`/calendar?date=${date}`}>日历</Link>
          <Link href="/market">广场</Link>
        </nav>
        <div className="topbar-right">
          <span className="topbar-date">{data ? data.date : "今天"}</span>
          
          <span>{data ? data.weather.place : "大理下关"}</span>
          <span className="topbar-weather">{data ? `${data.weather.now ? `现在 ${data.weather.now}℃` : data.weather.temp}` : ""}</span>
        </div>
          <Account />
      </header>

      <div className="band-fret" aria-hidden="true" />

      <main aria-busy={loading}>
        <motion.section
          className="intro"
          data-watermark={data?.term.name || "小雪"}
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <MountainMark />
          <Snow count={16} />
          <div className="intro-row">
            <h1><SplitText text="今天三餐" stagger={0.06} duration={0.7} /></h1>
            <button type="button" className="cta-checkin" onClick={goCheckin}>
              <span className="cta-dot" aria-hidden="true" />
              打卡
            </button>
            <div className="intro-meta" data-term={data ? data.term.name : ""}>
              <span>{data ? data.date : todayISO()}</span>
              <span>{data ? `${data.term.name}第 ${data.dayIndex} 天` : "按节气配餐"}</span>
            </div>
          </div>
          <p className="intro-note">
            {data ? data.term.line : "当季食材，三餐搭配，数字可查。"}
          </p>
          <SeasonRuler active={data?.term.name || "小雪"} day={data?.dayIndex || 1} />
          <WishBox
            value={want}
            busy={loading}
            onApply={(t) => { setPick(0); setMealOverrides({}); setWant(t); }}
            onClear={() => setWant("")}
          />
          {want && data?.wish ? (
            <p className="wish-note">
              <span>按「<strong>{data.wishRaw || data.wish}</strong>」配的</span>
              {data.aiUsed === false ? <span className="wish-miss">模型没接上，按菜库里最贴近的配的</span> : null}
            </p>
          ) : null}
          <WeekStrip date={date} onChange={changeDate} reduce={reduce} />
        </motion.section>

        <CloudRule />

        <div className="sr-only" role="status" aria-live="polite">
          {loading ? "正在配餐" : main ? `今天推荐${main.name}` : ""}
        </div>
        {loading && !data ? <Skeleton /> : null}
        {error ? (
          <div className="error-card" role="alert">
            <h2>未成</h2>
            <p>{error}</p>
            <button type="button" className="btn" onClick={() => setRetry((r) => r + 1)}>再试一次</button>
          </div>
        ) : null}

        {!loading && !main && !error ? (
          <div className="empty-card">
            <h2>今天没有可组合的菜。</h2>
            <p>{data?.emptyReason || "试试减少一个忌口，或换一天。"}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn" onClick={() => setRetry((r) => r + 1)}>再试一次</button>
            </div>
          </div>
        ) : null}

        {main ? (
          <>
            <section className="meal-stage plate" aria-label="三餐时光轨与食单">
              <span className="plate-ear" aria-hidden="true">三餐</span>
              <span className="plate-folio" aria-hidden="true">二</span>
              {/* 三餐时光轨 */}
              <motion.nav
                className="meal-rail"
                aria-label="三餐"
                initial={reduce ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.14 }}
              >
                {meals.map((m) => (
                  <motion.button
                    key={m.slot}
                    type="button"
                    className={m.slot === activeMeal?.slot ? "meal-rail-item active" : "meal-rail-item"}
                    aria-pressed={m.slot === activeMeal?.slot}
                    onClick={() => { setSlot(m.slot); setSwapError(""); }}
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                  >
                    <span className="meal-rail-slot">{m.label} {SLOT_TIME[m.slot]}</span>
                    <strong className="meal-rail-name">{m.dish.name}</strong>
                    <span className="meal-rail-kcal">{m.dish.estimate.kcal} kcal</span>
                  </motion.button>
                ))}
                <div className="meal-rail-total">
                  <span>全天</span>
                  <strong>{Math.round(dailyTotals.kcal)} kcal</strong>
                  <small>蛋白 {dailyTotals.protein.toFixed(1)}g · 纤维 {dailyTotals.fiber.toFixed(1)}g</small>
                </div>
              </motion.nav>

              {/* 主图 + 食单纸（上桌 + 叠压） */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.section
                  key={main.id}
                  ref={heroRef}
                  className={`hero ${loading ? "is-loading" : ""}`}
                  initial={reduce ? false : { opacity: 0, y: 26, rotateX: -16 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -16, rotateX: 10 }}
                  transition={{ duration: 0.42, ease: [0.2, 0.8, 0.2, 1] }}
                  style={{ transformPerspective: 1500 }}
                >
                  <motion.figure
                    className="dish-visual"
                    initial={reduce ? false : { y: 12 }}
                    animate={{ y: -4 }}
                    transition={{ duration: 0.32, delay: 0.08, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <DishImage dish={main} alt={`${main.name}，${main.parts.map((p) => p.name).join("、")}`} eager />
                    <CornerMark turn="tl" /><CornerMark turn="tr" /><CornerMark turn="br" /><CornerMark turn="bl" />
                    <figcaption>
                      <span className="fig-kicker">{activeMeal?.label || "今日一菜"}</span>
                      <strong>{main.name}</strong>
                      <span className="fig-meta">{main.parts.map((p) => p.name).slice(0, 3).join("、")}</span>
                    </figcaption>
                  </motion.figure>

                  <article className="dish-copy">
                    <span className="sheet-band" aria-hidden="true" />
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={seal.key}
                        className="dish-stamp"
                        aria-hidden="true"
                        initial={reduce ? false : { opacity: 0, scale: 1.45, rotate: -14 }}
                        animate={{ opacity: 1, scale: 1, rotate: -6 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {seal.char}
                      </motion.span>
                    </AnimatePresence>
                    <div className="dish-head">
                      <div>
                        <h2><SplitText key={main.id} text={main.name} stagger={0.032} duration={0.52} y={12} /></h2>
                      </div>
                      <div className="dish-actions">
                        <span className="meal-badge">{activeMeal?.label || "午餐"}</span>
                        <motion.button
                          type="button"
                          className="swap-btn"
                          onClick={swapMeal}
                          disabled={swapping}
                          whileTap={reduce ? undefined : { scale: 0.95 }}
                        >
                          <Refresh size={13} /> {swapping ? "换餐中" : "换一下"}
                        </motion.button>
                      </div>
                    </div>

                    <p className="dish-culture">{main.culture}</p>
                    {swapError ? <p className="swap-error" role="alert">{swapError}</p> : null}

                    <div className="tags">
                      <span className={main.seasonal ? "tag tag-green" : "tag tag-warn"}>{main.seasonal ? "当季" : "跨季"}</span>
                      <span className={main.vegan ? "tag" : "tag tag-warn"}>{main.vegan ? "全素" : "素食待核"}</span>
                      <span className="tag">{main.steps.length} 步</span>
                      {hasFava ? <span className="tag tag-warn">含蚕豆 · G6PD 忌</span> : null}
                      {nutrition.iron > 15 ? <span className="tag tag-warn">铁估算高</span> : null}
                      {""}{data.blockedCount > 0 ? <span className="tag tag-quiet">已过滤 {data.blockedCount} 道</span> : null}
                      {main.recipe ? <span className="tag tag-green">有谱</span> : null}
                    </div>

                    <div className="nutrition" aria-label="每餐营养估算">
                      <div><span>热量</span><strong>{nutrition.kcal}</strong><small>kcal</small></div>
                      <div><span>蛋白</span><strong>{nutrition.protein}</strong><small>g</small></div>
                      <div><span>纤维</span><strong>{nutrition.fiber}</strong><small>g</small></div>
                      <div><span>钙</span><strong>{nutrition.calcium}</strong><small>mg</small></div>
                    </div>

                    {main.recipe?.seasonings?.length ? (
                      <div className="seasonings">
                        <span className="section-label">调料</span>
                        <p>{main.recipe.seasonings.join("、")}</p>
                      </div>
                    ) : null}

                    <div className="ingredients">
                      <div className="section-label">食材</div>
                      <div className="ingredient-list">
                        {main.parts.map((p) => (
                          <div key={p.id} className="ingredient-row">
                            <span className="name">{p.name}{commonName(p.name) ? <em className="alias">{commonName(p.name)}</em> : null}</span>
                            <span className="grams">{p.grams}g</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="steps-block">
                      <div className="steps-head">
                        <span className="section-label">做法</span>
                        <span className="steps-count">{main.steps.length} 步</span>
                      </div>
                      <ol>
                        {main.steps.map((s, i) => (
                          <li key={s}>
                            <span className="step-index">{String(i + 1).padStart(2, "0")}</span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="dish-notes">
                      <div><span>过敏 / 禁忌</span><strong>{allergens.length ? allergens.join("、") : "未收录，请核对配料"}</strong></div>
                      <div><span>时令</span><strong>{houName}</strong></div>
                    </div>

                    <div className="dish-foot">
                      <span className="dish-safety">孕期、哺乳、慢病或服药：请先咨询医师或注册营养师。</span>
                    </div>
                  </article>
                </motion.section>
              </AnimatePresence>
            </section>

            <div className="fishtail-row"><FishTail /></div>

{/* 五步判断 · 墨线节点 */}
            <motion.section
              key={`chain-${main.id}`}
              className="chain plate"
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
            >
              <span className="plate-ear" aria-hidden="true">判断</span><span className="plate-folio" aria-hidden="true">三</span>
              <div className="chain-head">
                <h3>从天气到这一餐</h3>
                <span className="chain-meta">{data.term.name} · {data.date}</span>
              </div>
              <div className="chain-rail">
                <div className="chain-grid">
                  {reasoning.map((r, i) => (
                    <motion.div
                      className={i === reasoning.length - 1 ? "chain-item current" : "chain-item"}
                      key={r.n}
                      initial={reduce ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: 0.12 + i * 0.07 }}
                    >
                      <div className="chain-top">
                        <span className="chain-icon">{CHAIN_ICONS[i]}</span>
                        <span className="chain-num">{r.n}</span>
                        <span className="chain-label">{r.label}</span>
                      </div>
                      <div className="chain-body">
                        <strong>{r.title}</strong>
                        <p>{r.body}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

            </motion.section>

            <section className="celadon-band">
            <div className="close-stage">
              <TermNote term={data.term} hou={houName} />
              <aside className="casebook" aria-label="今日案语与数据说明">
                <div className="casebook-head">
                  <span className="kicker">今日案语</span>
                  <span>{data.term.name} 第 {data.dayIndex} 天</span>
                </div>
                <p className="casebook-note">
                  {data.ai?.note || `今日补${reasoning[3]?.title || "当季蔬食"}；早午晚合计 ${Math.round(dailyTotals.kcal)} kcal，蛋白 ${dailyTotals.protein.toFixed(0)} g、纤维 ${dailyTotals.fiber.toFixed(0)} g。`}
                </p>
              </aside>
            </div>
            </section>

            <ShareCard
              open={shareOpen}
              onClose={() => setShareOpen(false)}
              date={date}
              term={data.term.name}
              dayIndex={data.dayIndex}
              meals={meals}
              termLine={data.term.line}
              totals={dailyTotals}
            />

            <Checkin
              date={date}
              meals={meals}
              kcal={dailyTotals.kcal}
              onShare={() => setShareOpen(true)}
            />

            <footer className="note">
              <form method="post" action="/api/pay/start" className="tip-form">
                <button type="submit" className="tip-btn">支持食候 · 10 稻米</button>
              </form>
              <span>食候　大理　2026</span>
            </footer>
          </>
        ) : null}
      </main>
    </div>
  );
}

function shift(dateISO, days) {
  const d = new Date(dateISO + "T12:00:00+08:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
