"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { uploadPhoto } from "@/lib/imageClient";

const PRICE_HINT = [10, 30, 50];

export default function MarketClient({ signedIn, initial }) {
  const [tab, setTab] = useState("all");
  const [list, setList] = useState(initial || []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", ingredients: "", steps: "", photo: "", price: 10 });
  const [free, setFree] = useState(false);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const fileRef = useRef(null);

  const load = useCallback(async (which) => {
    try {
      const res = await fetch("/api/market?scope=" + which, { cache: "no-store" });
      const j = await res.json();
      setList(j.recipes || []);
    } catch {
      setList([]);
    }
  }, []);

  useEffect(() => {
    fetch("/api/pay/reconcile", { method: "POST" })
      .then(() => load(tab))
      .catch(() => load(tab));
  }, [load, tab]);

  async function pick(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) return setNote("选一张图片文件");
    if (file.size > 12 * 1024 * 1024) return setNote("这张太大了，换一张");
    setBusy("photo");
    setNote("");
    try {
      const res = await uploadPhoto(file);
      if (res.ok) setForm((f) => ({ ...f, photo: res.url }));
      else if (res.reason === "too-big") setNote("压完还是太大，换一张");
      else setNote("图片没传上去：" + res.reason);
    } catch {
      setNote("上传失败，再试一次");
    } finally {
      setBusy("");
    }
  }

  async function submit() {
    if (busy) return;
    setBusy("post");
    setNote("");
    try {
      const body = { ...form, price: free ? 0 : form.price };
      const res = await fetch("/api/market", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = await res.json();
      if (j.ok) {
        setOpen(false);
        setForm({ name: "", ingredients: "", steps: "", photo: "", price: 10 });
        setFree(false);
        setNote("已发布");
        setTab("mine");
        load("mine");
      } else if (j.reason === "name") setNote("菜名最多 16 字");
      else if (j.reason === "slow-down") setNote("发太快了，等几分钟再发");
      else setNote("没发出去：" + (j.reason || "未知"));
    } catch {
      setNote("网络没通");
    } finally {
      setBusy("");
    }
  }

  async function hit(e, id, kind) {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch(`/api/market/${id}/${kind}`, { method: "POST" });
      const j = await res.json();
      if (!j.ok) return;
      setList((prev) => prev.map((r) => (r.id === id ? { ...r, [kind === "like" ? "liked" : "saved"]: j.on, [kind === "like" ? "likes" : "saves"]: j.count } : r)));
      if (tab === "saved") load("saved");
    } catch {}
  }

  async function remove(e, id) {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("删掉这道菜？删了就找不回来了。")) return;
    const res = await fetch(`/api/market/${id}`, { method: "DELETE" });
    const j = await res.json();
    if (j.ok) setList((prev) => prev.filter((r) => r.id !== id));
    else setNote(j.reason === "not-owner" ? "这道菜不是你发的" : "没删掉");
  }

  return (
    <div className="market">
      <div className="market-tabs" role="tablist">
        {[
          ["all", "大广场"],
          ["mine", "我的作品"],
          ["saved", "我的收藏"],
        ].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "market-tab is-on" : "market-tab"} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
        <button type="button" className="market-publish" onClick={() => setOpen((v) => !v)}>
          {open ? "收起" : "发布我的创意菜"}
        </button>
      </div>

      {open ? (
        <div className="market-form">
          <label className="mf-row">
            <span>菜名</span>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} maxLength={16} placeholder="给它取个名字" />
          </label>
          <div className="mf-row">
            <span>成品照</span>
            <button type="button" className="mf-shot" onClick={() => fileRef.current?.click()}>
              {form.photo ? <img src={form.photo} alt="" /> : <em>{busy === "photo" ? "上传中" : "选一张"}</em>}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </div>
          <label className="mf-row">
            <span>食材</span>
            <input value={form.ingredients} onChange={(e) => setForm((f) => ({ ...f, ingredients: e.target.value }))} maxLength={200} placeholder="北豆腐 200g、儿菜 150g、小米辣 2 个" />
          </label>
          <label className="mf-row mf-col">
            <span>做法</span>
            <textarea value={form.steps} onChange={(e) => setForm((f) => ({ ...f, steps: e.target.value }))} maxLength={600} rows={5} placeholder="一步一步写，别人照着能做出来" />
          </label>
          <div className="mf-row">
            <span>标价</span>
            <div className="mf-prices">
              <button type="button" className={free ? "mf-price is-on" : "mf-price"} onClick={() => setFree(true)}>
                免费公开
              </button>
              <button type="button" className={!free ? "mf-price is-on" : "mf-price"} onClick={() => setFree(false)}>
                稻米解锁
              </button>
              {!free ? (
                <>
                  <input
                    type="number"
                    className="mf-price-input"
                    value={form.price}
                    min={1}
                    max={999}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    aria-label="标价，稻米"
                  />
                  <span className="mf-price-unit">稻米</span>
                </>
              ) : null}
            </div>
          </div>
          <div className="mf-actions">
            <button type="button" className="mf-submit" onClick={submit} disabled={busy === "post"}>
              {busy === "post" ? "发布中" : "发布到广场"}
            </button>
            {note ? <span className="mf-note">{note}</span> : null}
          </div>
        </div>
      ) : null}

      <div className="market-grid">
        {list.map((r) => (
          <a className="market-card" key={r.id} href={`/market/${r.id}`}>
            <div className="market-shot">
              <img src={r.photo} alt="" />
              <span className="market-price">{r.price === 0 ? "免费" : `${r.price} 稻米`}</span>
              {r.mine ? (
                <button type="button" className="market-del" onClick={(e) => remove(e, r.id)} aria-label="删除">
                  ×
                </button>
              ) : null}
            </div>
            <div className="market-name">{r.name}</div>
            <div className="market-author">@{r.author}</div>
            <div className="market-stats">
              <button type="button" className={r.liked ? "ms-btn is-on" : "ms-btn"} onClick={(e) => hit(e, r.id, "like")} aria-label="喜欢">
                <svg viewBox="0 0 24 24" width="13" height="13" fill={r.liked ? "currentColor" : "none"} aria-hidden="true">
                  <path d="M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 4.65-7 9-7 9Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
                {r.likes || 0}
              </button>
              <button type="button" className={r.saved ? "ms-btn is-on" : "ms-btn"} onClick={(e) => hit(e, r.id, "save")} aria-label="收藏">
                <svg viewBox="0 0 24 24" width="13" height="13" fill={r.saved ? "currentColor" : "none"} aria-hidden="true">
                  <path d="M6 4h12v16l-6-4-6 4V4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
                {r.saves || 0}
              </button>
              <span className="ms-views">{r.views || 0} 看过</span>
            </div>
          </a>
        ))}
        {list.length === 0 ? <p className="market-empty">{tab === "mine" ? "你还没发过菜。" : tab === "saved" ? "还没有收藏。" : "还没有人发布，第一道归你。"}</p> : null}
      </div>
    </div>
  );
}
