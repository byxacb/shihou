"use client";

/* 食候印记：苍山 · 洱海 · 日轮，收在一枚手刻朱印里 */
export function LogoMark({ size = 42 }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3 1.4h38.2c.9 0 1.4.5 1.4 1.4v38.4c0 .8-.6 1.4-1.4 1.4H2.4c-.7 0-1-.4-1-1.1V3c0-1 .5-1.6 1.6-1.6Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M8.6 27.8 15.9 17.2l5.6 7.1 5.1-9.1 8.8 12.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8.6 32.3c3-2.1 6-2.1 9 0s6 2.1 9 0 6-2.1 9 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M8.6 36.6c3-1.9 6-1.9 9 0s6 1.9 9 0 6-1.9 9 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
      <circle cx="33.2" cy="11.4" r="2.5" fill="currentColor" />
    </svg>
  );
}

export default LogoMark;
