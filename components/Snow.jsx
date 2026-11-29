"use client";

import { useMemo } from "react";
import { useReducedMotion } from "motion/react";

/* 小雪：标题上方落一阵细雪，只在纸面走，不挡字 */
export default function Snow({ count = 16, className = "" }) {
  const reduce = useReducedMotion();
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (n) => {
          const x = Math.sin((i + 1) * n) * 10000;
          return x - Math.floor(x);
        };
        return {
          id: i,
          left: 2 + r(12.9898) * 96,
          size: 1.6 + r(78.233) * 2.2,
          delay: r(43.7585) * 9,
          duration: 7 + r(93.9898) * 7,
          drift: -14 + r(27.6) * 28,
          opacity: 0.25 + r(11.7) * 0.35,
        };
      }),
    [count]
  );

  if (reduce) return null;

  return (
    <span className={`snow ${className}`} aria-hidden="true">
      {flakes.map((f) => (
        <i
          key={f.id}
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDelay: `${f.delay}s`,
            animationDuration: `${f.duration}s`,
            "--drift": `${f.drift}px`,
          }}
        />
      ))}
    </span>
  );
}
