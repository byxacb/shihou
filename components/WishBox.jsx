"use client";

import { useEffect, useRef, useState } from "react";

export default function WishBox({ value, onApply, onClear, busy }) {
  const [text, setText] = useState(value || "");
  const [listening, setListening] = useState(false);
  const [voice, setVoice] = useState(false);
  const recRef = useRef(null);

  useEffect(() => {
    setText(value || "");
  }, [value]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setVoice(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    return () => {
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, []);

  function listen() {
    if (!voice || listening) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "zh-CN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const said = Array.from(e.results || []).map((r) => r[0]?.transcript || "").join("");
      if (said) setText((prev) => (prev ? prev + "，" : "") + said);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  function submit(e) {
    e?.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    onApply?.(t.slice(0, 120));
  }

  return (
    <form className="wish" onSubmit={submit} aria-label="说说今天想吃什么">
      <span className="wish-label">想吃</span>
      <input
        className="wish-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="手边有什么食材、想吃什么口味、有什么忌口"
        maxLength={120}
        aria-label="今天想吃什么"
      />
      {voice ? (
        <button
          type="button"
          className={listening ? "wish-mic is-on" : "wish-mic"}
          onClick={listen}
          aria-label={listening ? "正在听" : "说话输入"}
          aria-pressed={listening}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
            <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.4" />
            <path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V21" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
      ) : null}
      <button type="submit" className="wish-go" disabled={busy || !text.trim()}>
        {busy ? "在配" : "按这个配"}
      </button>
      {value ? (
        <button type="button" className="wish-clear" onClick={() => { setText(""); onClear?.(); }}>
          清掉
        </button>
      ) : null}
    </form>
  );
}
