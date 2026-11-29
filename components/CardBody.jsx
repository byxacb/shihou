"use client";

import { forwardRef, useEffect, useState } from "react";

const SLOT_LABEL = { breakfast: "早", lunch: "午", dinner: "晚" };

export function useCardImages(meals, enabled = true) {
  const [imgs, setImgs] = useState({});
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    Promise.all(
      (meals || []).map(async (m) => {
        if (m.dish?.image) return [m.slot, m.dish.image];
        if (m.photo) return [m.slot, m.photo];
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
  }, [enabled, meals]);
  return imgs;
}

const CardBody = forwardRef(function CardBody(
  { date, term, dayIndex, termLine, meals, totals, streak, total, handle, shareUrl, imgs, custom },
  ref
) {
  const termText = (termLine || "").trim();
  return (
    <article className="share-card" ref={ref}>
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
          {(meals || []).map((m) => (
            <div className="sc-meal" key={m.slot}>
              <div className="sc-shot">
                {imgs?.[m.slot] ? <img src={imgs[m.slot]} alt="" crossOrigin="anonymous" /> : <span className="sc-shot-empty" />}
                <span className="sc-slot">{SLOT_LABEL[m.slot] || "餐"}</span>
              </div>
              <div className="sc-dish">{m.dish?.name}</div>
              <div className="sc-kcal">{m.dish?.estimate?.kcal ? `${m.dish.estimate.kcal} kcal` : m.note || ""}</div>
            </div>
          ))}
        </div>

        {totals ? (
          <div className="sc-nutrients">
            <div><span>热量</span><strong>{Math.round(totals.kcal || 0)}</strong><small>kcal</small></div>
            <div><span>蛋白</span><strong>{Number(totals.protein || 0).toFixed(0)}</strong><small>g</small></div>
            <div><span>纤维</span><strong>{Number(totals.fiber || 0).toFixed(0)}</strong><small>g</small></div>
            <div><span>钙</span><strong>{Number(totals.calcium || 0).toFixed(0)}</strong><small>mg</small></div>
          </div>
        ) : null}

        <div className="fishtail-row sc-fishtail" aria-hidden="true">
          <svg viewBox="0 0 40 14" width="40" height="14"><path d="M0 1 L17 7 L0 13 Z" fill="currentColor" /><path d="M40 1 L23 7 L40 13 Z" fill="currentColor" /><path d="M20 0 L23 7 L20 14 L17 7 Z" fill="currentColor" /></svg>
        </div>

        <div className="sc-stats">
          <div><span>连续</span><strong>{streak}</strong><small>天</small></div>
          <div><span>累计</span><strong>{total}</strong><small>天</small></div>
          <div><span>{custom ? "自记" : "今日"}</span><strong>{Math.round(totals?.kcal || 0)}</strong><small>kcal</small></div>
        </div>

        <div className="sc-foot">
          <div className="sc-qr">
            {shareUrl ? <img src={`/api/qr?text=${encodeURIComponent(shareUrl)}`} alt="" width={104} height={104} /> : null}
            <span>扫码看这一天的食单</span>
          </div>
          <div className="sc-sign">
            {handle ? <span className="sc-handle">@{handle}</span> : null}
            <div className="sc-seal" aria-hidden="true">食候</div>
          </div>
        </div>

        <div className="sc-rule" aria-hidden="true" />
        <div className="sc-meta">大理　二十四番风候　·　{date.slice(5, 7)} 月 {date.slice(8, 10)} 日</div>
      </div>
    </article>
  );
});

export default CardBody;
