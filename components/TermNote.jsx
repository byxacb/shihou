"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

function sentences(text, n = 2) {
  return String(text || "").split("。").filter(Boolean).slice(0, n).join("。") + "。";
}

export default function TermNote({ term, hou }) {
  const [tab, setTab] = useState("origin");
  const reduce = useReducedMotion();
  const poem = term.poetry || {};
  const customs = term.cultureCustoms || [];
  const regional = sentences(term.cultureRegional, 1);

  return (
    <section className="term-note" aria-label={`${term.name}节气笺`}>
      <aside className="term-note-side">
        <span className="term-note-vertical">节气笺</span>
        <span className="term-note-seal">{term.name}</span>
      </aside>
      <div className="term-note-main">
        <div className="term-note-head">
          <div>
            <h3>{term.name}</h3>
          </div>
          <span className="term-note-hou">{term.index ? `第 ${term.index} 个节气 · ` : ""}{hou}</span>
        </div>

        <div className="term-note-tabs" role="tablist" aria-label="节气内容">
          {[["origin", "由来"], ["custom", "风俗"], ["poem", "诗"]].map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              className={tab === k ? "active" : ""}
              onClick={() => setTab(k)}
            >
              {label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            className="term-note-text"
            initial={reduce ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {tab === "origin" ? <p>{sentences(term.cultureHistory, 2)}</p> : null}
            {tab === "custom" ? (
              <ul>
                {customs.map((c) => <li key={c}>{c}</li>)}
              </ul>
            ) : null}
            {tab === "poem" ? (
              <blockquote>
                {poem.text ? <p>{sentences(poem.text, 2)}</p> : null}
                <cite>{poem.author || ""}{poem.title ? `《${poem.title}》` : ""}</cite>
              </blockquote>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <p className="term-note-regional">大理 · {regional.replace(/^大理[，,、·\s]*/, "")}</p>
      </div>
    </section>
  );
}
