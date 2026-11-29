"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

function makeKey() {
  // 不用 crypto.randomUUID：老 Safari / 非安全上下文会让它抛错
  const t = Date.now().toString(36);
  let r = "";
  for (let i = 0; i < 10; i++) r += "0123456789abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 36)];
  return (t + r).slice(0, 32);
}

export default function RecipeCard({ recipe }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const cardRef = useRef(null);
  const reduce = useReducedMotion();
  const url = typeof window !== "undefined" ? `${window.location.origin}/market/${recipe.id}` : "";

  const postText = `食候创意素菜 ｜ ${recipe.name} ｜ @${recipe.author} ｜ 食材：${recipe.ingredients || "见详情"} ｜ 用 ${recipe.price} 稻米换做法`;

  const save = useCallback(async () => {
    if (!cardRef.current || busy) return;
    setBusy("save");
    setNote("");
    try {
      const node = cardRef.current;
      await Promise.all(Array.from(node.querySelectorAll("img")).map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true, backgroundColor: "#f3efe4", width: node.offsetWidth, height: node.scrollHeight });
      const a = document.createElement("a");
      a.download = `食候食谱-${recipe.name}.png`;
      a.href = dataUrl;
      a.click();
      setNote("图片已保存");
    } catch {
      setNote("导出失败，可以长按卡片保存");
    } finally {
      setBusy("");
    }
  }, [busy, recipe.name]);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url);
      setNote("链接已复制");
    } catch {
      setNote("复制失败");
    }
  }, [url]);

  const post = useCallback(async () => {
    if (busy) return;
    setBusy("post");
    setNote("");
    try {
      const payload = JSON.stringify({ text: postText, url: url, key: makeKey() });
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
      else if (j.reason === "signed-out") window.location.href = "/api/auth/xjdao/start";
      else setNote("没有发出去：" + (j.reason || res.status));
    } catch (e) {
      setNote("网络没通：" + (e && e.message ? e.message : "请求被中断"));
    } finally {
      setBusy("");
    }
  }, [busy, postText, url]);

  return (
    <>
      <button type="button" className="recipe-share" onClick={() => setOpen(true)}>
        生成食谱卡
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div className="share-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div
              className="share-panel"
              initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="创意食谱卡"
            >
              <div className="share-stage">
                <article className="share-card rc-card" ref={cardRef}>
                  <div className="sc-frame">
                    <div className="sc-head">
                      <span className="sc-brand">食候　苍洱食笺</span>
                      <span className="sc-term">创意素菜</span>
                    </div>
                    <div className="rule-cloud sc-cloud" aria-hidden="true"><span className="rule-cloud-mark" /></div>

                    <div className="rc-shot"><img src={recipe.photo} alt={recipe.name} crossOrigin="anonymous" /></div>

                    <h2 className="rc-name">{recipe.name}</h2>
                    <div className="rc-author">@{recipe.author}</div>

                    <div className="rc-mats">
                      <span>食材</span>
                      <p>{recipe.ingredients || "见详情"}</p>
                    </div>

                    <div className="fishtail-row sc-fishtail" aria-hidden="true">
                      <svg viewBox="0 0 40 14" width="40" height="14"><path d="M0 1 L17 7 L0 13 Z" fill="currentColor" /><path d="M40 1 L23 7 L40 13 Z" fill="currentColor" /><path d="M20 0 L23 7 L20 14 L17 7 Z" fill="currentColor" /></svg>
                    </div>

                    <div className="sc-foot">
                      <div className="sc-qr">
                        <img src={`/api/qr?text=${encodeURIComponent(url)}`} alt="" width={104} height={104} />
                        <span>扫码看做法</span>
                      </div>
                      <div className="rc-price">
                        <strong>{recipe.price}</strong>
                        <span>稻米解锁做法</span>
                      </div>
                      <div className="sc-seal" aria-hidden="true">食候</div>
                    </div>

                    <div className="sc-rule" aria-hidden="true" />
                    <div className="sc-meta">大理　二十四番风候　·　食候创意食谱广场</div>
                  </div>
                </article>
              </div>

              <div className="share-actions">
                <button type="button" className="share-btn primary" onClick={save} disabled={busy === "save"}>
                  {busy === "save" ? "导出中" : "保存图片"}
                </button>
                <button type="button" className="share-btn" onClick={copy}>复制链接</button>
                <button type="button" className="share-btn seal" onClick={post} disabled={busy === "post"}>
                  {busy === "post" ? "发送中" : "发到乡建 DAO"}
                </button>
                <button type="button" className="share-close" onClick={() => setOpen(false)} aria-label="关闭">×</button>
              </div>
              {note ? <p className="share-note" role="status">{note}</p> : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
