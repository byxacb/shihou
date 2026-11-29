"use client";

import { useState } from "react";

export default function VerifyPay({ refId }) {
  const [state, setState] = useState("idle");
  async function check() {
    setState("checking");
    try {
      const res = await fetch("/api/pay/verify", { method: "POST" });
      const j = await res.json();
      if (j.ok) {
        setState("paid");
        window.location.href = `/market/${refId}?paid=1`;
      } else if (j.reason === "no-order") setState("none");
      else setState("unpaid");
    } catch {
      setState("error");
    }
  }
  return (
    <div className="verify-row">
      <button type="button" className="verify-btn" onClick={check} disabled={state === "checking"}>
        {state === "checking" ? "查单中" : "已经付过了？点这里查"}
      </button>
      {state === "unpaid" ? <span className="verify-msg">还没收到款，付完再点一次</span> : null}
      {state === "none" ? <span className="verify-msg">这台设备没有待核的订单</span> : null}
      {state === "error" ? <span className="verify-msg">网络没通，再试一次</span> : null}
    </div>
  );
}
