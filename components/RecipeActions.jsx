"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RecipeActions({ id, liked, saved, likes, saves, mine }) {
  const router = useRouter();
  const [state, setState] = useState({ liked, saved, likes, saves });
  const [gone, setGone] = useState(false);

  async function hit(kind) {
    const res = await fetch(`/api/market/${id}/${kind}`, { method: "POST" });
    const j = await res.json();
    if (!j.ok) return;
    setState((s) => ({
      ...s,
      [kind === "like" ? "liked" : "saved"]: j.on,
      [kind === "like" ? "likes" : "saves"]: j.count,
    }));
  }

  async function remove() {
    if (!window.confirm("删掉这道菜？删了就找不回来了。")) return;
    const res = await fetch(`/api/market/${id}`, { method: "DELETE" });
    const j = await res.json();
    if (j.ok) {
      setGone(true);
      router.push("/market");
    } else {
      alert(j.reason === "not-owner" ? "这道菜不是你发的" : "没删掉");
    }
  }

  if (gone) return null;

  return (
    <div className="recipe-actions">
      <button type="button" className={state.liked ? "ra-btn is-on" : "ra-btn"} onClick={() => hit("like")}>
        <svg viewBox="0 0 24 24" width="15" height="15" fill={state.liked ? "currentColor" : "none"} aria-hidden="true">
          <path d="M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 4.65-7 9-7 9Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        {state.liked ? "已喜欢" : "喜欢"} {state.likes || 0}
      </button>
      <button type="button" className={state.saved ? "ra-btn is-on" : "ra-btn"} onClick={() => hit("save")}>
        <svg viewBox="0 0 24 24" width="15" height="15" fill={state.saved ? "currentColor" : "none"} aria-hidden="true">
          <path d="M6 4h12v16l-6-4-6 4V4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        {state.saved ? "已收藏" : "收藏"} {state.saves || 0}
      </button>
      {mine ? (
        <button type="button" className="ra-btn ra-del" onClick={remove}>
          删除这道菜
        </button>
      ) : null}
    </div>
  );
}
