"use client";

import { useEffect, useState } from "react";

export default function Account({ compact = false }) {
  const [state, setState] = useState({ loaded: false, signedIn: false, user: null, configured: false, loginUrl: "/api/auth/xjdao/start", loginLabel: "稻米登录" });

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (alive) setState({ loaded: true, signedIn: Boolean(j?.signedIn), user: j?.user || null, configured: Boolean(j?.configured), loginUrl: j?.loginUrl || "/api/auth/xjdao/start", loginLabel: j?.loginLabel || "稻米登录" });
      })
      .catch(() => {
        if (alive) setState({ loaded: true, signedIn: false, user: null, configured: false });
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!state.loaded) return <span className="account is-idle" aria-hidden="true" />;

  if (!state.signedIn) {
    return (
      <span className={`account${compact ? " is-compact" : ""}`}>
        <a className="account-entry" href={state.loginUrl} aria-label="登录乡建账号" title="登录">
          <span className="account-seal" aria-hidden="true">米</span>
          <span className="account-label">{state.loginLabel}</span>
        </a>
      </span>
    );
  }

  const handle = state.user?.handle || "稻米账号";
  return (
    <span className={`account${compact ? " is-compact" : ""}`}>
      <span className="account-entry is-in">
        <span className="account-seal" aria-hidden="true">{Array.from(handle)[0]}</span>
        <span className="account-name">{handle}</span>
      </span>
      <form method="post" action="/api/auth/xjdao/logout">
        <button type="submit" className="account-out">退出</button>
      </form>
    </span>
  );
}
