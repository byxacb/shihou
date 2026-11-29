"use client";

/* 刻本纹样：云纹、回纹、鱼尾、苍山、角花
   全部 1.5px 线描，currentColor，只做骨不做花。 */

export function CloudRule({ className = "" }) {
  return (
    <div className={`rule-cloud ${className}`} role="presentation" aria-hidden="true">
      <span className="rule-cloud-mark" />
    </div>
  );
}

export function FretRule({ className = "" }) {
  return (
    <div className={`rule-fret ${className}`} role="presentation" aria-hidden="true" />
  );
}

export function FishTail({ className = "" }) {
  return (
    <svg className={`orn-fishtail ${className}`} viewBox="0 0 40 14" aria-hidden="true" focusable="false">
      <path d="M0 1 L17 7 L0 13 Z" fill="currentColor" />
      <path d="M40 1 L23 7 L40 13 Z" fill="currentColor" />
      <path d="M20 0 L23 7 L20 14 L17 7 Z" fill="currentColor" />
    </svg>
  );
}

export function MountainMark({ className = "" }) {
  return (
    <svg className={`orn-mountain ${className}`} viewBox="0 0 520 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 118 L46 74 L74 92 L118 38 L150 66 L178 52 L214 88 L248 30 L286 78 L318 58 L352 90 L392 44 L424 72 L462 56 L520 118" />
      <path d="M0 118 L60 96 L104 110 L156 84 L208 104 L262 76 L316 106 L372 88 L428 108 L486 92 L520 118" opacity="0.5" />
    </svg>
  );
}

export function CornerMark({ className = "", turn = "tl" }) {
  const rot = { tl: 0, tr: 90, br: 180, bl: 270 }[turn] || 0;
  return (
    <svg className={`orn-corner orn-corner-${turn} ${className}`} viewBox="0 0 28 28" aria-hidden="true" focusable="false" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="M1 27 V9 Q1 1 9 1 H27" />
      <path d="M7 27 V13 Q7 7 13 7 H27" opacity="0.6" />
      <circle cx="5.5" cy="5.5" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function WaterMark({ className = "" }) {
  return (
    <svg className={`orn-water ${className}`} viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 7 Q15 1 30 7 T60 7 T90 7 T120 7" />
    </svg>
  );
}

export function Plate({ ear, folio, children, className = "" }) {
  return (
    <div className={`plate ${className}`}>
      {ear ? <span className="plate-ear" aria-hidden="true">{ear}</span> : null}
      {folio ? <span className="plate-folio" aria-hidden="true">{folio}</span> : null}
      {children}
    </div>
  );
}

export function TermWatermark({ text }) {
  return <span className="term-watermark" aria-hidden="true">{text}</span>;
}

