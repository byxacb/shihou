"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { readCheckins, readCustom, streakOf } from "@/lib/checkins";

const SLOT_LABEL = { breakfast: "早", lunch: "午", dinner: "晚" };

function makeKey() {
  // 不用 crypto.randomUUID：老 Safari / 非安全上下文会让它抛错
  const t = Date.now().toString(36);
  let r = "";
  for (let i = 0; i < 10; i++) r += "0123456789abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 36)];
  return (t + r).slice(0, 32);
}

export default function ShareCard({ open, onClose, date, term, dayIndex, termLine, meals, totals }) {
  const cardRef = useRef(null);
  const reduce = useReducedMotion();
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [origin, setOrigin] = useState("");
  const [imgs, setImgs] = useState({});
  const [customMeals, setCustomMeals] = useState(null);
  const [stat, setStat] = useState({ streak: 0, total: 0, signedIn: false, canPost: false, handle: "" });

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!open) {
      setBusy("");
      setNote("");
      return;
    }
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
    const map = readCheckins();
    const custom = readCustom(date);
    setCustomMeals(custom ? custom.map((x) => ({ slot: x.slot, dish: { name: x.name }, photo: x.photo, note: x.note })) : null);
    setStat({ streak: streakOf(map, today), total: Object.keys(map).length, signedIn: false, canPost: false, handle: "" });
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) =>
        setStat((s) => ({
          ...s,
          signedIn: Boolean(j?.signedIn),
          canPost: Boolean(j?.canPost),
          handle: j?.user?.handle || "",
        }))
      )
      .catch(() => {});

    let alive = true;
    Promise.all(
      (readCustom(date) || meals || []).map(async (m) => {
        if (m.photo) return [m.slot, m.photo];
        if (m.dish?.image) return [m.slot, m.dish.image];
        try {
          const ingredients = (m.dish?.parts || []).map((p) => p.name).join("、");
          const res = await fetch(
            `/api/dish-image?id=${encodeURIComponent(m.dish.id)}&name=${encodeURIComponent(m.dish.name)}&ingredients=${encodeURIComponent(ingredients)}`
          );
          const json = await res.json();
          return [m.slot, json?.url || ""];
        } catch {
          return [m.slot, ""];
        }
      })
    ).then((pairs) => {
      if (alive) setImgs(Object.fromEntries(pairs.filter((p) => p[1])));
    });
    return () => {
      alive = false;
    };
  }, [open, meals, date]);

  const shareUrl = origin ? `${origin}/card/${date}` : "";
  const list = customMeals && customMeals.length ? customMeals : meals;
  const termText = (termLine || "").trim();

  const postText = useMemo(() => {
    const names = (list || []).map((m) => `${SLOT_LABEL[m.slot] || ""} ${m.dish?.name}`).join("；");
    return `${date} ${term ? `${term}第 ${dayIndex} 天` : ""}｜${termText}｜今日三餐：${names}。连续打卡 ${stat.streak} 天。`;
  }, [list, date, term, dayIndex, termText, stat.streak]);

  const save = useCallback(async () => {
    if (!cardRef.current || busy) return;
    setBusy("save");
    setNote("");
    try {
      const node = cardRef.current;
      await Promise.all(
        Array.from(node.querySelectorAll("img")).map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()))
      );
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#f3efe4",
        width: node.offsetWidth,
        height: node.scrollHeight,
        style: { transform: "none", margin: "0" },
      });
      const a = document.createElement("a");
      a.download = `食候-${date}.png`;
      a.href = dataUrl;
      a.click();
      setNote("图片已保存");
    } catch {
      setNote("导出失败，可以长按卡片保存");
    } finally {
      setBusy("");
    }
  }, [busy, date]);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setNote("链接已复制");
    } catch {
      setNote("复制失败，请手动复制地址栏");
    }
  }, [shareUrl]);

  const post = useCallback(async () => {
    if (busy) return;
    if (!stat.signedIn || !stat.canPost) {
      window.location.href = "/api/auth/xjdao/start";
      return;
    }
    setBusy("post");
    setNote("");
    try {
      const payload = JSON.stringify({ text: postText, url: shareUrl, key: makeKey() });
      let res = await fetch("/api/share", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: payload,
      });
      // 隧道偶尔 502，用同一个幂等键重试一次
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        await new Promise((r) => setTimeout(r, 1500));
        res = await fetch("/api/share", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: payload,
        });
      }
      const raw = await res.text();
      let j = null;
      try {
        j = JSON.parse(raw);
      } catch {
        j = null;
      }
      if (!j) {
        setNote("服务端返回 " + res.status + "：" + String(raw).replace(/\s+/g, " ").slice(0, 80));
        return;
      }
      if (j.ok) setNote(j.postUrl ? `已发布 ${j.postUrl}` : "已发布到乡建 DAO");
      else if (j.reason === "no-scope") setNote("这个账号没有发帖授权，重新登录时勾选发布权限");
      else if (j.reason === "signed-out") setNote("先登录稻米账号");
      else setNote("没有发出去：" + (j.reason || res.status));
    } catch (e) {
      setNote("网络没通：" + (e && e.message ? e.message : "请求被中断"));
    } finally {
      setBusy("");
    }
  }, [busy, stat.signedIn, stat.canPost, postText, shareUrl]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="share-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="share-panel"
            initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="今日食单分享卡"
          >
            <div className="share-stage">
              <article className="share-card" ref={cardRef}>
                <div className="sc-frame">
                  <div className="sc-head">
                    <span className="sc-brand">食候　苍洱食笺</span>
                    <span className="sc-term">{term}　第 {dayIndex} 天</span>
                  </div>

                  <div className="rule-cloud sc-cloud" aria-hidden="true">
                    <span className="rule-cloud-mark" />
                  </div>

                  <div className="sc-date">
                    <strong>{date.slice(0, 4)}</strong>
                    <span>{date.slice(5, 7)} / {date.slice(8, 10)}</span>
                  </div>

                  {termText ? <p className="sc-lead">{termText}</p> : null}

                  <div className="sc-meals">
                    {(list || []).map((m) => (
                      <div className="sc-meal" key={m.slot}>
                        <div className="sc-shot">
                          {imgs[m.slot] ? <img src={imgs[m.slot]} alt="" crossOrigin="anonymous" /> : <span className="sc-shot-empty" />}
                          <span className="sc-slot">{SLOT_LABEL[m.slot] || "餐"}</span>
                        </div>
                        <div className="sc-dish">{m.dish?.name}</div>
                        <div className="sc-kcal">{m.dish?.estimate?.kcal} kcal</div>
                      </div>
                    ))}
                  </div>

                  <div className="sc-nutrients" hidden={Boolean(customMeals)}>
                    <div><span>热量</span><strong>{Math.round(totals?.kcal || 0)}</strong><small>kcal</small></div>
                    <div><span>蛋白</span><strong>{Number(totals?.protein || 0).toFixed(0)}</strong><small>g</small></div>
                    <div><span>纤维</span><strong>{Number(totals?.fiber || 0).toFixed(0)}</strong><small>g</small></div>
                    <div><span>钙</span><strong>{Number(totals?.calcium || 0).toFixed(0)}</strong><small>mg</small></div>
                  </div>

                  <div className="fishtail-row sc-fishtail" aria-hidden="true">
                    <svg viewBox="0 0 40 14" width="40" height="14"><path d="M0 1 L17 7 L0 13 Z" fill="currentColor" /><path d="M40 1 L23 7 L40 13 Z" fill="currentColor" /><path d="M20 0 L23 7 L20 14 L17 7 Z" fill="currentColor" /></svg>
                  </div>

                  <div className="sc-stats">
                    <div><span>连续</span><strong>{stat.streak}</strong><small>天</small></div>
                    <div><span>累计</span><strong>{stat.total}</strong><small>天</small></div>
                    <div><span>今日</span><strong>{Math.round(totals?.kcal || 0)}</strong><small>kcal</small></div>
                  </div>

                  <div className="sc-foot">
                    <div className="sc-qr">
                      {shareUrl ? <img src={`/api/qr?text=${encodeURIComponent(shareUrl)}`} alt="" width={104} height={104} /> : null}
                      <span>扫码看这一天的食单</span>
                    </div>
                    <div className="sc-sign">
                      {stat.handle ? <span className="sc-handle">@{stat.handle}</span> : null}
                      <div className="sc-seal" aria-hidden="true">食候</div>
                    </div>
                  </div>

                  <div className="sc-rule" aria-hidden="true" />
                  <div className="sc-meta">大理　二十四番风候　·　{date.slice(5, 7)} 月 {date.slice(8, 10)} 日</div>
                </div>
              </article>
            </div>

            <div className="share-actions">
              <button type="button" className="share-btn primary" onClick={save} disabled={busy === "save"}>
                {busy === "save" ? "导出中" : "保存图片"}
              </button>
              <button type="button" className="share-btn" onClick={copy}>复制链接</button>
              <button type="button" className="share-btn seal" onClick={post} disabled={busy === "post"}>
                {busy === "post" ? "发送中" : !stat.signedIn ? "登录稻米后发布" : stat.canPost ? "发到乡建 DAO" : "重新授权发帖"}
              </button>
              <button type="button" className="share-close" onClick={onClose} aria-label="关闭">×</button>
            </div>
            {note ? <p className="share-note" role="status">{note}</p> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
