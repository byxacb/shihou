"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { uploadPhoto } from "@/lib/imageClient";

const SLOTS = [
  ["breakfast", "早"],
  ["lunch", "午"],
  ["dinner", "晚"],
];

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function CustomCheckin({ open, date, existing, onClose, onSaved }) {
  const reduce = useReducedMotion();
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const inputs = useRef({});

  useEffect(() => {
    if (!open) return;
    const base = SLOTS.map(([slot, label]) => {
      const found = (existing || []).find((x) => x.slot === slot);
      return { slot, label, name: found?.name || "", photo: found?.photo || "", note: found?.note || "" };
    });
    setItems(base);
    setNote("");
  }, [open, existing]);

  function patch(slot, key, value) {
    setItems((prev) => prev.map((x) => (x.slot === slot ? { ...x, [key]: value } : x)));
  }

  async function pick(slot, file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      setNote("选一张图片文件");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setNote("这张太大了，换一张");
      return;
    }
    setBusy(slot);
    setNote("");
    try {
      const res = await uploadPhoto(file);
      if (res.ok) patch(slot, "photo", res.url);
      else setNote(res.reason === "too-big" ? "压完还是太大" : "图片没传上去");
    } catch {
      setNote("上传失败，再试一次");
    } finally {
      setBusy("");
    }
  }

  function save() {
    const filled = items.filter((x) => x.name.trim() || x.photo);
    if (!filled.length) {
      setNote("至少写一道菜");
      return;
    }
    for (const x of filled) {
      if (!x.name.trim()) {
        setNote(`${x.label}餐还差菜名`);
        return;
      }
    }
    onSaved?.(filled.map((x) => ({ slot: x.slot, name: x.name.trim().slice(0, 16), photo: x.photo, note: x.note.trim().slice(0, 20) })));
    onClose?.();
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="share-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="custom-panel"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="记下我今天吃的"
          >
            <div className="custom-head">
              <div>
                <div className="custom-kicker">自己记</div>
                <h2 className="custom-title">今天吃了什么</h2>
              </div>
              <button type="button" className="custom-close" onClick={onClose} aria-label="关闭">×</button>
            </div>

            <div className="custom-rows">
              {items.map((it) => (
                <div className="custom-row" key={it.slot}>
                  <span className="custom-slot">{it.label}</span>
                  <button
                    type="button"
                    className={it.photo ? "custom-shot has" : "custom-shot"}
                    onClick={() => inputs.current[it.slot]?.click()}
                    aria-label={`${it.label}餐照片`}
                  >
                    {it.photo ? <img src={it.photo} alt="" /> : <span>{busy === it.slot ? "上传中" : "选照片"}</span>}
                  </button>
                  <input
                    className="custom-name"
                    value={it.name}
                    onChange={(e) => patch(it.slot, "name", e.target.value)}
                    placeholder="菜名，比如宫保豆腐"
                    maxLength={16}
                    aria-label={`${it.label}餐菜名`}
                  />
                  <input
                    className="custom-note"
                    value={it.note}
                    onChange={(e) => patch(it.slot, "note", e.target.value)}
                    placeholder="一句做法（可空）"
                    maxLength={20}
                    aria-label={`${it.label}餐做法`}
                  />
                  <input
                    ref={(el) => { inputs.current[it.slot] = el; }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(e) => pick(it.slot, e.target.files?.[0])}
                  />
                </div>
              ))}
            </div>

            {note ? <p className="custom-note-msg" role="status">{note}</p> : null}

            <div className="custom-actions">
              <button type="button" className="custom-save" onClick={save}>记下并打卡</button>
              <button type="button" className="custom-cancel" onClick={onClose}>先不记</button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
